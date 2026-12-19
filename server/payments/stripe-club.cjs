const { ApiError } = require('../profile.cjs')

function checkSubscription(subscription, order, live) {
  if (subscription.id !== order.subscription || subscription.livemode !== live ||
      subscription.metadata?.farm_order !== order.id) {
    throw new ApiError('payment_mismatch', 409)
  }
}

function verifyInvoice(order, subscription, live) {
  const invoice = subscription.latest_invoice
  const item = subscription.items?.data?.[0]
  const price = item?.price
  const line = invoice.lines?.data?.[0]
  const period = line?.period
  const payment = invoice.payments?.data?.[0]

  if (subscription.items?.data?.length !== 1 || item.quantity !== 1 ||
      price?.currency !== 'myr' || price.unit_amount !== order.sen ||
      price.recurring?.interval !== 'day' || price.recurring.interval_count !== 30) {
    throw new ApiError('payment_mismatch', 409)
  }

  if (!invoice.id || invoice.livemode !== live || invoice.currency !== 'myr' ||
      invoice.parent?.subscription_details?.subscription !== subscription.id ||
      !['subscription_create', 'subscription_cycle'].includes(invoice.billing_reason) ||
      invoice.amount_paid !== order.sen || invoice.amount_paid_off_stripe ||
      invoice.lines?.data?.length !== 1 || line.amount !== order.sen ||
      line.pricing?.price_details?.price !== price.id ||
      !Number.isSafeInteger(period?.end) || period.end - period.start !== 30 * 86400 ||
      period.end !== item.current_period_end) {
    throw new ApiError('payment_mismatch', 409)
  }

  if (invoice.payments?.data?.length !== 1 || payment.status !== 'paid' ||
      payment.livemode !== live || payment.currency !== 'myr' || payment.amount_paid !== order.sen ||
      payment.payment?.type !== 'payment_intent' || !payment.payment.payment_intent) {
    throw new ApiError('payment_mismatch', 409)
  }

  return {
    status: 'paid',
    invoice: invoice.id,
    transaction: payment.payment.payment_intent,
    paidUntil: period.end * 1000,
  }
}

function stripeClub(stripe, live) {
  async function membership(order) {
    const subscription = await stripe.subscriptions.retrieve(order.subscription, {
      expand: ['latest_invoice.payments'],
    })
    checkSubscription(subscription, order, live)

    const stopped = subscription.cancel_at_period_end ||
      ['canceled', 'incomplete_expired'].includes(subscription.status)
    const renewal = stopped ? 'stopped' : subscription.status === 'active' ? 'active' : 'past_due'
    const result = { subscription: subscription.id, renewal }
    if (subscription.latest_invoice?.status !== 'paid' || !['active', 'canceled'].includes(subscription.status)) {
      return { ...result, status: 'pending' }
    }

    return { ...result, ...verifyInvoice(order, subscription, live) }
  }

  async function cancelRenewal(order) {
    const current = await stripe.subscriptions.retrieve(order.subscription)
    checkSubscription(current, order, live)
    if (current.cancel_at_period_end || current.status === 'canceled') return

    const updated = await stripe.subscriptions.update(order.subscription,
      { cancel_at_period_end: true },
      { idempotencyKey: 'stop-' + order.id },
    )
    checkSubscription(updated, order, live)
    if (!updated.cancel_at_period_end) throw new ApiError('unavailable', 503)
  }

  return { membership, cancelRenewal }
}

module.exports = { stripeClub }
