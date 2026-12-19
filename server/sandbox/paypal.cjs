const { ApiError } = require('../profile.cjs')

function amount(order) {
  return { currencyCode: 'MYR', value: (order.sen / 100).toFixed(2) }
}

function validate(order, details) {
  const unit = details.purchaseUnits?.[0]
  if (details.id !== order.external || details.intent !== 'CAPTURE' ||
      details.purchaseUnits?.length !== 1 || unit.customId !== order.id ||
      unit.amount?.currencyCode !== 'MYR' || unit.amount.value !== amount(order).value) {
    throw new ApiError('payment_mismatch', 409)
  }
  return unit
}

function paypalProvider(orders) {
  async function create(order) {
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
    if (!result.id || !url?.startsWith('https://www.sandbox.paypal.com/')) {
      throw new ApiError('payment_mismatch', 409)
    }
    return { external: result.id, url }
  }

  async function inspect(order, cancel) {
    const id = order.external
    let result
    try {
      result = (await orders.getOrder({ id })).result
    } catch (error) {
      // A removed sandbox order cannot be resumed. Keep it retrievable if
      // the owner wants to restore their original merchant settings first.
      if (error.statusCode === 404 && error.result?.name === 'RESOURCE_NOT_FOUND') {
        return { status: cancel ? 'cancelled' : 'unavailable' }
      }
      throw error
    }

    let unit = validate(order, result)
    if (result.status === 'VOIDED') return { status: 'cancelled' }
    if (['CREATED', 'PAYER_ACTION_REQUIRED'].includes(result.status)) {
      return { status: cancel ? 'cancelled' : 'open' }
    }

    // Approval alone does not pay for the order. Retry the same capture ID
    // if the response was lost, and never capture on a cancellation request.
    if (result.status === 'APPROVED' && !cancel) {
      const capture = await orders.captureOrder({
        id, body: {}, paypalRequestId: 'cap-' + order.id,
      })
      if (capture.result.id !== id) throw new ApiError('payment_mismatch', 409)

      // A capture acknowledgement may contain only the order ID and status.
      // Read the complete order to verify the settled amount and receipt.
      result = (await orders.getOrder({ id })).result
      unit = validate(order, result)
    }

    const captures = unit.payments?.captures
    if (result.status !== 'COMPLETED' || !captures?.length) return { status: 'pending' }
    const [capture] = captures
    if (captures.length !== 1 || !capture.id || capture.amount?.currencyCode !== 'MYR' ||
        capture.amount.value !== amount(order).value || capture.finalCapture === false) {
      throw new ApiError('payment_mismatch', 409)
    }
    if (capture.status === 'PENDING') return { status: 'pending' }
    if (capture.status !== 'COMPLETED') return { status: 'cancelled' }
    return { status: 'paid', transaction: capture.id }
  }

  return { create, inspect }
}

module.exports = { paypalProvider }
