const { ApiError } = require('../profile.cjs')
const { paypalClub, matchesAmount } = require('./paypal-club.cjs')

function amount(order) {
  return { currencyCode: 'MYR', value: (order.sen / 100).toFixed(2) }
}

function validate(order, details, merchantId) {
  const unit = details.purchaseUnits?.[0]
  if (details.id !== order.external || details.intent !== 'CAPTURE' ||
      details.purchaseUnits?.length !== 1 || unit.customId !== order.id ||
      (merchantId && unit.payee?.merchantId !== merchantId) ||
      !matchesAmount(unit.amount, order.sen)) {
    throw new ApiError('payment_mismatch', 409)
  }
  return unit
}

function instrumentDeclined(error) {
  const failure = error?.result
  return error?.statusCode === 422 && failure?.name === 'UNPROCESSABLE_ENTITY' &&
    Array.isArray(failure.details) && failure.details.some(item => item?.issue === 'INSTRUMENT_DECLINED')
}

function paypalProvider(orders, { live = false, merchantId, notification, subscriptions, planId } = {}) {
  const host = live ? 'https://www.paypal.com/' : 'https://www.sandbox.paypal.com/'

  const club = subscriptions && paypalClub(subscriptions, planId, host, live)

  async function create(order) {
    if (order.recurring) return club.create(order)
    const back = order.origin + '/?checkout=' + order.id
    const { result } = await orders.createOrder({
      paypalRequestId: order.id,
      body: {
        intent: 'CAPTURE',
        purchaseUnits: [{
          amount: amount(order), customId: order.id, description: 'Wonder Farm · ' + order.name,
        }],
        paymentSource: {
          paypal: {
            experienceContext: {
              shippingPreference: 'NO_SHIPPING',
              userAction: 'PAY_NOW',
              paymentMethodPreference: 'IMMEDIATE_PAYMENT_REQUIRED',
              returnUrl: back,
              cancelUrl: back + '&cancel=1',
            },
          },
        },
      },
    })

    const url = result.links?.find(link => ['payer-action', 'approve'].includes(link.rel))?.href
    if (!result.id || !url?.startsWith(host)) {
      throw new ApiError('payment_mismatch', 409)
    }
    return { external: result.id, url }
  }

  async function inspect(order, cancel, beginCapture, recordDecline) {
    if (order.recurring) return club.inspect(order, cancel)
    const id = order.external
    let result
    try {
      result = (await orders.getOrder({ id })).result
    } catch (error) {
      // A missing PayPal order can be abandoned only before capture.
      if (!order.capturing && error.statusCode === 404 && error.result?.name === 'RESOURCE_NOT_FOUND') {
        return { status: cancel ? 'cancelled' : 'unavailable' }
      }
      throw error
    }

    let unit = validate(order, result, merchantId)
    let declined = order.captureDeclined
    if (result.status === 'VOIDED') return { status: 'cancelled' }
    if (!declined && ['CREATED', 'PAYER_ACTION_REQUIRED'].includes(result.status)) {
      if (order.capturing) return { status: 'pending' }
      return { status: cancel ? 'cancelled' : 'open' }
    }

    if (!declined && result.status === 'APPROVED' && cancel) {
      return { status: order.capturing ? 'pending' : 'cancelled' }
    }

    // Approval alone does not pay for the order. Retry the same capture ID
    // if the response was lost, and never capture on a cancellation request.
    if (live) {
      const country = result.paymentSource?.paypal?.address?.countryCode || result.payer?.address?.countryCode
      if (!declined && result.status === 'APPROVED' && country !== 'MY') return { status: 'ineligible' }
      if (country && country !== 'MY') throw new ApiError('payment_mismatch', 409)
    }

    if (!declined && result.status === 'APPROVED') {
      if (beginCapture && !await beginCapture()) return { status: 'cancelled' }
      try {
        const capture = await orders.captureOrder({
          id, body: {}, paypalRequestId: 'cap-' + order.id,
        })
        if (capture.result.id !== id) throw new ApiError('payment_mismatch', 409)
      } catch (error) {
        // PayPal requires a fresh checkout after a funding-source decline.
        // A timeout or any other ambiguous result must keep the original
        // reservation and capture request ID for reconciliation.
        if (!instrumentDeclined(error)) throw error
        await recordDecline?.()
        declined = true
      }

      // A capture acknowledgement may contain only the order ID and status.
      // Read the complete order to verify the settled amount and receipt.
      result = (await orders.getOrder({ id })).result
      unit = validate(order, result, merchantId)
    }

    const captures = unit.payments?.captures
    if (declined && !captures?.length && ['CREATED', 'APPROVED', 'PAYER_ACTION_REQUIRED', 'VOIDED'].includes(result.status)) {
      return { status: 'declined' }
    }
    if (result.status !== 'COMPLETED' || !captures?.length) return { status: 'pending' }
    const [capture] = captures
    if (captures.length !== 1 || !capture.id || !matchesAmount(capture.amount, order.sen) ||
        capture.finalCapture === false) {
      throw new ApiError('payment_mismatch', 409)
    }
    if (['REFUNDED', 'PARTIALLY_REFUNDED'].includes(capture.status)) {
      return { status: 'reversed', transaction: capture.id, reason: 'PAYMENT.CAPTURE.REFUNDED' }
    }
    if (['DECLINED', 'DENIED', 'FAILED'].includes(capture.status)) return { status: 'declined' }
    if (capture.status !== 'COMPLETED') return { status: 'pending' }
    return { status: 'paid', transaction: capture.id }
  }

  return { create, inspect, notification, membership: club?.membership, cancelRenewal: club?.cancelRenewal }
}

module.exports = { paypalProvider }
