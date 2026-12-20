const { ApiError } = require('../profile.cjs')

const day = 86400000

function matchesAmount(amount, sen) {
  return amount?.currencyCode === 'MYR' && /^\d+(\.\d{1,2})?$/.test(amount.value) &&
    Number(amount.value) === sen / 100
}

function validatePlan(plan, planId, order) {
  const cycle = plan.billingCycles?.[0]
  const preferences = plan.paymentPreferences
  if (plan.id !== planId || plan.status !== 'ACTIVE' || plan.quantitySupported ||
      plan.billingCycles?.length !== 1 || cycle.tenureType !== 'REGULAR' || cycle.totalCycles !== 0 ||
      cycle.frequency?.intervalUnit !== 'DAY' || cycle.frequency.intervalCount !== 30 ||
      !matchesAmount(cycle.pricingScheme?.fixedPrice, order.sen) ||
      preferences?.autoBillOutstanding !== false || preferences.paymentFailureThreshold !== 1 ||
      (preferences.setupFee && !matchesAmount(preferences.setupFee, 0)) ||
      (plan.taxes && Number(plan.taxes.percentage) !== 0)) {
    throw new ApiError('payment_mismatch', 409)
  }
}

function validateContract(details, order) {
  if (details.id !== order.subscription || details.customId !== order.id ||
      details.planId !== order.planId || details.planOverridden ||
      (details.quantity && Number(details.quantity) !== 1) ||
      (details.shippingAmount && !matchesAmount(details.shippingAmount, 0))) {
    throw new ApiError('payment_mismatch', 409)
  }
}

function paypalClub(api, planId, host, live) {
  async function create(order) {
    const plan = await api.getBillingPlan(planId)
    validatePlan(plan.result, planId, order)
    const back = order.origin + '/?checkout=' + order.id
    const { result } = await api.createSubscription({
      paypalRequestId: order.id,
      prefer: 'return=representation',
      body: {
        planId,
        customId: order.id,
        applicationContext: {
          brandName: 'Wonder Farm',
          shippingPreference: 'NO_SHIPPING',
          userAction: 'SUBSCRIBE_NOW',
          paymentMethod: { payeePreferred: 'IMMEDIATE_PAYMENT_REQUIRED' },
          returnUrl: back,
          cancelUrl: back + '&cancel=1',
        },
      },
    })

    const url = result.links?.find(link => link.rel === 'approve')?.href
    if (!result.id || result.status !== 'APPROVAL_PENDING' || !url?.startsWith(host)) {
      throw new ApiError('payment_mismatch', 409)
    }
    return { external: result.id, subscription: result.id, url, planId }
  }

  async function read(order) {
    const { result } = await api.getSubscription({ id: order.subscription })
    validateContract(result, order)
    return result
  }

  async function cancelRenewal(order) {
    const details = await read(order)
    if (['CANCELLED', 'EXPIRED'].includes(details.status)) return
    await api.cancelSubscription({
      id: order.subscription,
      body: { reason: 'Player cancelled Farm Club renewal.' },
    })
  }

  // last_payment has an amount and time but no sale ID. The subscription's
  // transaction history supplies the unique receipt, including on a browser
  // return that arrived before the PAYMENT.SALE.COMPLETED notification.
  async function paidPeriod(order, details) {
    const billing = details.billingInfo
    const last = billing?.lastPayment
    if (!last) return
    const time = Date.parse(last.time)
    if (!Number.isSafeInteger(time) || !matchesAmount(last.amount, order.sen)) {
      throw new ApiError('payment_mismatch', 409)
    }

    const { result } = await api.listSubscriptionTransactions({
      id: order.subscription,
      startTime: new Date(time - day).toISOString(),
      endTime: new Date(Math.min(Date.now(), time + day)).toISOString(),
    })
    const sales = result.transactions?.filter(item =>
      item.status === 'COMPLETED' && Math.abs(Date.parse(item.time) - time) < day,
    )
    if (!sales?.length) return
    const [sale] = sales
    if (sales.length !== 1 || !sale.id || !matchesAmount(sale.amountWithBreakdown?.grossAmount, order.sen)) {
      throw new ApiError('payment_mismatch', 409)
    }

    // PayPal may omit next_billing_time after cancellation. Preserve the
    // already purchased period even if the cancellation notification won.
    const cycles = billing.cycleExecutions?.find(cycle => cycle.tenureType === 'REGULAR')?.cyclesCompleted
    const paidUntil = billing.nextBillingTime
      ? Date.parse(billing.nextBillingTime)
      : Date.parse(details.startTime) + cycles * 30 * day
    if (!Number.isSafeInteger(paidUntil) || paidUntil <= time || paidUntil > time + 31 * day) {
      throw new ApiError('payment_mismatch', 409)
    }
    return { status: 'paid', transaction: sale.id, paidUntil }
  }

  async function membership(order) {
    const details = await read(order)
    const stopped = ['CANCELLED', 'EXPIRED'].includes(details.status)
    const failed = details.status === 'SUSPENDED' || details.billingInfo?.failedPaymentsCount > 0
    const renewal = stopped ? 'stopped' : failed ? 'past_due' : 'active'
    const base = { subscription: details.id, renewal }

    if (details.status === 'APPROVAL_PENDING') return { status: 'open' }
    if (stopped && !details.billingInfo?.lastPayment) {
      return order.paidUntil ? { ...base, status: 'pending' } : { status: 'cancelled' }
    }
    if (!stopped && (details.status !== 'ACTIVE' || failed)) return { ...base, status: 'pending' }

    // PayPal enforces MYR in-country eligibility at hosted approval. Digital
    // subscriptions do not necessarily include a shipping address.
    const subscriber = details.subscriber
    const country = subscriber?.shippingAddress?.address?.countryCode
    if (live && (!subscriber?.payerId || subscriber.paymentSource?.card || (country && country !== 'MY'))) {
      throw new ApiError('payment_mismatch', 409)
    }
    const period = await paidPeriod(order, details)
    return { ...base, ...period, status: period ? 'paid' : 'pending' }
  }

  async function inspect(order, cancel) {
    const result = await membership(order)
    if (cancel && result.status === 'open') {
      await cancelRenewal(order)
      // A sale may have settled between the initial status read and this
      // cancellation. Re-check the agreement before closing the reservation.
      return membership(order)
    }
    return result
  }

  return { create, inspect, membership, cancelRenewal }
}

module.exports = { paypalClub, matchesAmount }
