const { ApiError } = require('../profile.cjs')

function validate(session, order) {
  if (session.livemode !== false || !session.id?.startsWith('cs_test_') ||
      session.client_reference_id !== order.id || session.mode !== 'payment' ||
      session.currency !== 'myr' || session.amount_total !== order.sen) {
    throw new ApiError('payment_mismatch', 409)
  }
}

function stripeProvider(stripe, signingSecret) {
  const sessions = stripe.checkout.sessions

  async function create(order) {
    const back = order.origin + '/?checkout=' + order.id
    const session = await sessions.create({
      mode: 'payment',
      allowed_payment_method_types: ['card'],
      adaptive_pricing: { enabled: false },
      client_reference_id: order.id,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'myr', unit_amount: order.sen,
          product_data: { name: 'Wonder Farm · ' + order.name },
        },
      }],
      success_url: back,
      cancel_url: back + '&cancel=1',
    }, { idempotencyKey: order.id })

    validate(session, order)
    if (!session.url?.startsWith('https://checkout.stripe.com/')) throw new ApiError('payment_mismatch', 409)
    return { external: session.id, url: session.url }
  }

  async function inspect(order, cancel) {
    const session = await sessions.retrieve(order.external, { expand: ['payment_intent'] })
    validate(session, order)
    if (session.id !== order.external) throw new ApiError('payment_mismatch', 409)
    if (session.status === 'expired') return { status: 'cancelled' }
    if (session.status === 'open') {
      if (!cancel) return { status: 'open' }
      const expired = await sessions.expire(order.external)
      if (expired.status !== 'expired') throw new ApiError('unavailable', 503)
      return { status: 'cancelled' }
    }

    if (session.status !== 'complete' || session.payment_status !== 'paid') return { status: 'pending' }
    const intent = session.payment_intent
    if (!intent?.id || intent.livemode !== false || intent.status !== 'succeeded' ||
        intent.currency !== 'myr' || intent.amount_received !== order.sen) {
      throw new ApiError('payment_mismatch', 409)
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

    if (event.livemode !== false) throw new ApiError('payment_mismatch', 409)
    if (!['checkout.session.completed', 'checkout.session.expired'].includes(event.type)) return
    const session = event.data.object
    return { id: session.client_reference_id, external: session.id }
  }

  return { create, inspect, notification: signingSecret ? notification : undefined }
}

module.exports = { stripeProvider }
