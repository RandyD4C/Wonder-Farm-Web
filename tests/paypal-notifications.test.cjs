const assert = require('node:assert/strict')
const { test } = require('node:test')
const { Client, Environment } = require('@paypal/paypal-server-sdk')
const { paypalNotifications } = require('../server/payments/paypal-notifications.cjs')

const headers = {
  'paypal-transmission-id': 'message-id',
  'paypal-transmission-time': '2026-12-01T01:23:45Z',
  'paypal-transmission-sig': 'fixture',
  'paypal-auth-algo': 'SHA256withRSA',
  'paypal-cert-url': 'https://api.paypal.com/v1/notifications/certs/CERT-1234',
}

function verifier(status = 'SUCCESS') {
  const requests = []
  const client = new Client({
    environment: Environment.Production,
    clientCredentialsAuthCredentials: {
      oAuthClientId: 'test', oAuthClientSecret: 'test',
      oAuthTokenProvider: async () => ({ accessToken: 'test', tokenType: 'Bearer' }),
    },
    unstable_httpClientOptions: {
      async adapter(config) {
        requests.push(config)
        return {
          status: 200, data: JSON.stringify({ verification_status: status }),
          headers: { 'content-type': 'application/json' }, config,
        }
      },
    },
  })
  return { requests, verify: paypalNotifications(client, 'hook-id') }
}

function payload(type, resource) {
  return Buffer.from(JSON.stringify({ id: 'WH-1234', event_type: type, resource }, null, 2))
}

test('PayPal verifies the original event with the configured merchant app before accepting an approval', async () => {
  const { requests, verify } = verifier()
  const bytes = payload('CHECKOUT.ORDER.APPROVED', { id: 'ORDER-ID' })
  await assert.rejects(verify(bytes, {}), /invalid_signature/)
  await assert.rejects(verify(Buffer.from('{'), headers), /invalid_signature/)
  assert.equal(requests.length, 0)
  await assert.rejects(verifier('FAILURE').verify(bytes, headers), /invalid_signature/)
  assert.deepEqual(await verify(bytes, headers), { external: 'ORDER-ID' })
  const [request] = requests
  assert.equal(request.url, 'https://api-m.paypal.com/v1/notifications/verify-webhook-signature')
  assert.equal(request.headers.get('authorization'), 'Bearer test')
  assert.match(request.headers.get('content-type'), /application\/json/)
  assert.ok(request.data.includes(bytes.toString()))
  assert.deepEqual(JSON.parse(request.data), {
    transmission_id: 'message-id',
    transmission_time: headers['paypal-transmission-time'],
    transmission_sig: 'fixture',
    cert_url: headers['paypal-cert-url'],
    auth_algo: 'SHA256withRSA',
    webhook_id: 'hook-id',
    webhook_event: JSON.parse(bytes),
  })
})

test('PayPal links captures, club renewals, refunds and disputes to their original transactions', async () => {
  const { verify } = verifier()
  const event = (type, resource) => verify(payload(type, resource), headers)
  const related = { supplementary_data: { related_ids: { order_id: 'ORDER-ID' } } }
  assert.deepEqual(await event('PAYMENT.CAPTURE.COMPLETED', { ...related, id: 'CAPTURE' }), { external: 'ORDER-ID' })
  for (const type of ['PAYMENT.CAPTURE.DECLINED', 'PAYMENT.CAPTURE.DENIED']) {
    assert.deepEqual(await event(type, { ...related, id: 'CAPTURE' }), { external: 'ORDER-ID', cancel: true })
    assert.deepEqual(await event(type, { custom_id: 'LOCAL-ID' }), { id: 'LOCAL-ID', cancel: true })
  }
  assert.deepEqual(await event('PAYMENT.SALE.COMPLETED', {
    id: 'SALE', billing_agreement_id: 'I-1234',
  }), { subscription: 'I-1234', sale: 'SALE' })
  assert.deepEqual(await event('BILLING.SUBSCRIPTION.CANCELLED', { id: 'I-1234' }), { subscription: 'I-1234' })
  const refund = await event('PAYMENT.CAPTURE.REFUNDED', {
    id: 'REFUND', links: [{ rel: 'up', href: 'https://api.paypal.com/v2/payments/captures/CAPTURE' }],
  })
  assert.deepEqual(refund, { review: 'CAPTURE', event: 'WH-1234', reason: 'PAYMENT.CAPTURE.REFUNDED' })
  const dispute = await event('CUSTOMER.DISPUTE.CREATED', {
    disputed_transactions: [{ seller_transaction_id: 'SALE' }],
  })
  assert.equal(dispute.review, 'SALE')
  assert.equal((await event('PAYMENT.SALE.REFUNDED', { id: 'REFUND', sale_id: 'SALE' })).review, 'SALE')
  assert.equal(await event('BILLING.PLAN.CREATED', {}), undefined)
})
