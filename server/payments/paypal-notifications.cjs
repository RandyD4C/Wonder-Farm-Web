const { ApiError } = require('../profile.cjs')

function reviewTransaction(type, resource) {
  switch (type) {
    case 'PAYMENT.CAPTURE.REFUNDED': {
      const parent = resource.links?.find(link => link.rel === 'up')
      return resource.supplementary_data?.related_ids?.capture_id ||
        parent?.href?.match(/\/captures\/([\w-]+)(?:$|\?)/)?.[1]
    }
    case 'PAYMENT.CAPTURE.REVERSED':
      return resource.id
    case 'PAYMENT.SALE.REFUNDED':
    case 'PAYMENT.SALE.REVERSED':
      return resource.sale_id || resource.id
    case 'CUSTOMER.DISPUTE.CREATED':
      return resource.disputed_transactions?.[0]?.seller_transaction_id
  }
}

function identify({ id, event_type: type, resource }) {
  if (!resource || typeof type !== 'string') return

  if (type === 'CHECKOUT.ORDER.APPROVED') return { external: resource.id }
  if (type === 'CHECKOUT.PAYMENT-APPROVAL.REVERSED') return { external: resource.id, cancel: true }

  const declined = type === 'PAYMENT.CAPTURE.DECLINED' || type === 'PAYMENT.CAPTURE.DENIED'
  if (type === 'PAYMENT.CAPTURE.COMPLETED' || declined) {
    const external = resource.supplementary_data?.related_ids?.order_id
    const notice = external ? { external } : { id: resource.custom_id }
    // Inspect the matching order without initiating another capture.
    if (declined) notice.cancel = true
    return notice
  }

  if (type === 'PAYMENT.SALE.COMPLETED') {
    return { subscription: resource.billing_agreement_id, sale: resource.id }
  }

  if (type.startsWith('BILLING.SUBSCRIPTION.')) {
    return { subscription: resource.id }
  }

  const review = reviewTransaction(type, resource)
  if (review) return { review, event: id, reason: type }
}

function paypalNotifications(client, webhookId) {
  // The SDK has no webhook controller. Use its authenticated request builder
  // so verification uses the same app, fixed API host and timeout as checkout.
  const request = client.getRequestBuilderFactory()
  return async function notification(bytes, headers) {
    const signature = {
      transmission_id: headers['paypal-transmission-id'],
      transmission_time: headers['paypal-transmission-time'],
      transmission_sig: headers['paypal-transmission-sig'],
      cert_url: headers['paypal-cert-url'],
      auth_algo: headers['paypal-auth-algo'],
      webhook_id: webhookId,
    }
    if (Object.values(signature).some(value => typeof value !== 'string' || !value)) {
      throw new ApiError('invalid_signature')
    }

    const raw = bytes.toString('utf8')
    let event
    try {
      event = JSON.parse(raw)
    } catch {
      throw new ApiError('invalid_signature')
    }

    if (!event?.id || !event.event_type) throw new ApiError('invalid_signature')
    const verify = request('POST', '/v1/notifications/verify-webhook-signature')
    verify.authenticate([{ oauth2: true }])
    verify.header('Content-Type', 'application/json')
    // Preserve original whitespace and number formatting inside webhook_event.
    verify.text(JSON.stringify(signature).slice(0, -1) + ',"webhook_event":' + raw + '}')
    const response = await verify.callAsText()
    if (JSON.parse(response.result).verification_status !== 'SUCCESS') {
      throw new ApiError('invalid_signature')
    }
    return identify(event)
  }
}

module.exports = { paypalNotifications }
