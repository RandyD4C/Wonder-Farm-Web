const { ApiError } = require('../profile.cjs')
const { stripeClub } = require('./stripe-club.cjs')

function validate(session, order, live) {
  const prefix = live ? 'cs_live_' : 'cs_test_'
  if (session.livemode !== live || !session.id?.startsWith(prefix) ||
      session.client_reference_id !== order.id || session.mode !== (order.recurring ? 'subscription' : 'payment') ||
      session.currency !== 'myr' || session.amount_total !== order.sen) {
    throw new ApiError('payment_mismatch', 409)
  }
}

function stripeProvider(stripe, signingSecret, { live = false } = {}) {
  const sessions = stripe.checkout.sessions
  const club = stripeClub(stripe, live)

  async function create(order) {
    const back = order.origin + '/?checkout=' + order.id
    const price = {
      currency: 'myr', unit_amount: order.sen,
      product_data: { name: 'Wonder Farm · ' + order.name },
    }
    if (order.recurring) price.recurring = { interval: 'day', interval_count: 30 }

    const request = {
      mode: order.recurring ? 'subscription' : 'payment',
      allowed_payment_method_types: ['card'],
      adaptive_pricing: { enabled: false },
      client_reference_id: order.id,
      line_items: [{ quantity: 1, price_data: price }],
      success_url: back,
      cancel_url: back + '&cancel=1',
    }
    if (order.recurring) request.subscription_data = { metadata: { farm_order: order.id } }
    if (order.expires) {
      // Stripe requires a session lifetime between 30 minutes and 24 hours.
      const deadline = Math.min(order.expires, order.created + 86400000)
      if (deadline - Date.now() <= 30 * 60000) throw new ApiError('season_ending', 409)
      request.expires_at = Math.floor(deadline / 1000)
    }

    const session = await sessions.create(request, { idempotencyKey: order.id })

    validate(session, order, live)
    if (!session.url?.startsWith('https://checkout.stripe.com/')) throw new ApiError('payment_mismatch', 409)
    return { external: session.id, url: session.url }
  }

  async function inspect(order, cancel) {
    const options = order.recurring ? {} : { expand: ['payment_intent.latest_charge'] }
    const session = await sessions.retrieve(order.external, options)
    validate(session, order, live)
    if (session.id !== order.external) throw new ApiError('payment_mismatch', 409)
    if (session.status === 'expired') return { status: 'cancelled' }
    if (session.status === 'open') {
      if (!cancel) return { status: 'open' }
      const expired = await sessions.expire(order.external)
      if (expired.status !== 'expired') throw new ApiError('unavailable', 503)
      return { status: 'cancelled' }
    }

    if (session.status !== 'complete') return { status: 'pending' }
    if (order.recurring) {
      if (typeof session.subscription !== 'string' || !session.subscription) throw new ApiError('payment_mismatch', 409)
      if (session.payment_status !== 'paid') {
        return { status: 'pending', subscription: session.subscription, renewal: 'past_due' }
      }
      return club.membership({ ...order, subscription: session.subscription })
    }

    if (session.payment_status !== 'paid') return { status: 'pending' }
    const intent = session.payment_intent
    if (!intent?.id || intent.livemode !== live || intent.status !== 'succeeded' ||
        intent.currency !== 'myr' || intent.amount_received !== order.sen) {
      throw new ApiError('payment_mismatch', 409)
    }
    const charge = intent.latest_charge
    if (charge?.disputed || charge?.refunded || charge?.amount_refunded > 0) {
      const reason = charge.disputed ? 'charge.dispute.created' : 'charge.refunded'
      return { status: 'reversed', transaction: intent.id, reason }
    }
    return { status: 'paid', transaction: intent.id }
  }

  function notification(bytes, signature) {
    let event
    try {
      event = stripe.webhooks.constructEvent(bytes, signature, signingSecret)
    } catch {
      throw new ApiError('invalid_signature', 400)
    }

    if (event.livemode !== live) throw new ApiError('payment_mismatch', 409)
    const object = event.data.object
    if (['charge.refunded', 'charge.dispute.created'].includes(event.type)) {
      const intent = object.payment_intent
      if (intent) return { review: intent, event: event.id, reason: event.type }
      return
    }

    if (['invoice.paid', 'invoice.payment_failed'].includes(event.type)) {
      const details = object.parent?.subscription_details
      if (!details?.subscription) return
      const notice = { subscription: details.subscription, id: details.metadata?.farm_order }
      if (event.type === 'invoice.paid') notice.invoice = object.id
      return notice
    }

    if (['customer.subscription.updated', 'customer.subscription.deleted'].includes(event.type)) {
      return { subscription: object.id, id: object.metadata?.farm_order }
    }

    if (['checkout.session.completed', 'checkout.session.expired'].includes(event.type)) {
      return { id: object.client_reference_id, external: object.id }
    }
  }

  return { create, inspect, ...club, notification: signingSecret ? notification : undefined }
}

module.exports = { stripeProvider }
