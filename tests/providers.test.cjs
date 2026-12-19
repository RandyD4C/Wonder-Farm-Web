const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createServer } = require('node:http')
const { once } = require('node:events')
const { text } = require('node:stream/consumers')
const Stripe = require('stripe')
const { Client, Environment, OrdersController } = require('@paypal/paypal-server-sdk')

const order = {
  id: '12ab'.repeat(8), name: 'Farm Club', product: 'member', sen: 1290,
  origin: 'http://127.0.0.1:8000', uid: 'private_owner',
}

test('emulator checkout is opt-in, refuses live Stripe keys and requires both PayPal credentials', () => {
  const { providers } = require('../server/sandbox/providers.cjs')
  assert.deepEqual(providers({}), {})
  assert.throws(() => providers({ STRIPE_TEST_SECRET_KEY: 'sk_live_invalid' }), /sk_test_/)
  assert.throws(() => providers({ PAYPAL_SANDBOX_CLIENT_ID: 'incomplete' }), /PAYPAL_SANDBOX_CLIENT_SECRET/)
  assert.deepEqual(Object.keys(providers({
    STRIPE_TEST_SECRET_KEY: 'sk_test_local', PAYPAL_SANDBOX_CLIENT_ID: 'sandbox',
    PAYPAL_SANDBOX_CLIENT_SECRET: 'fixture',
  })), ['stripe', 'paypal'])
})

test('Stripe Checkout requests a one-time MYR payment, then requires the matching test payment and exact amount', async t => {
  const { stripeProvider } = require('../server/payments/stripe.cjs')
  const external = 'cs_test_123'
  const base = {
    id: external, mode: 'payment', client_reference_id: order.id, livemode: false,
    amount_total: 1290, currency: 'myr', status: 'open', payment_status: 'unpaid',
    url: 'https://checkout.stripe.com/c/pay/' + external,
  }
  const paid = {
    ...base, status: 'complete', payment_status: 'paid',
    payment_intent: { id: 'pi_123', livemode: false, amount_received: 1290, currency: 'myr', status: 'succeeded' },
  }
  let response = base
  const requests = []
  const server = createServer(async (req, res) => {
    requests.push({ url: req.url, method: req.method, headers: req.headers, body: await text(req) })
    if (req.url.endsWith('/expire')) response = { ...base, status: 'expired' }
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify(response))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const stripe = new Stripe('sk_test_local', {
    host: '127.0.0.1', protocol: 'http', port: server.address().port, maxNetworkRetries: 0,
  })
  const service = stripeProvider(stripe, 'whsec_fixture')
  const payment = { ...order, ...await service.create(order) }
  assert.equal(payment.url, base.url)
  assert.equal(payment.external, external)
  const req = requests[0]
  const form = new URLSearchParams(req.body)
  assert.equal(req.url, '/v1/checkout/sessions')
  assert.equal(req.headers['idempotency-key'], order.id)
  assert.equal(form.get('mode'), 'payment')
  assert.equal(form.get('client_reference_id'), order.id)
  assert.equal(form.get('line_items[0][price_data][unit_amount]'), '1290')
  assert.equal(form.get('line_items[0][price_data][currency]'), 'myr')
  assert.equal(form.get('allowed_payment_method_types[0]'), 'card')
  assert.equal(form.get('success_url'), order.origin + '/?checkout=' + order.id)
  assert.ok(!req.body.includes(order.uid))
  assert.equal((await service.inspect(payment)).status, 'open')
  assert.equal((await service.inspect(payment, true)).status, 'cancelled')
  assert.equal(requests.at(-1).method, 'POST')
  assert.equal(requests.at(-1).url, '/v1/checkout/sessions/' + external + '/expire')
  assert.equal((await service.inspect(payment)).status, 'cancelled')

  response = paid
  assert.deepEqual(await service.inspect(payment), { status: 'paid', transaction: 'pi_123' })
  for (const mismatch of [
    { livemode: true }, { client_reference_id: 'different' }, { amount_total: 900 },
    { currency: 'usd' }, { payment_intent: { ...paid.payment_intent, amount_received: 1 } },
  ]) {
    response = { ...paid, ...mismatch }
    await assert.rejects(service.inspect(payment), /payment_mismatch/)
  }
  response = { ...base, url: 'https://example.com/stripe' }
  await assert.rejects(service.create(order), /payment_mismatch/)
})

test('Stripe only accepts signed checkout events in test mode, including verification of the original bytes', () => {
  const { stripeProvider } = require('../server/payments/stripe.cjs')
  const stripe = new Stripe('sk_test_fixture')
  const secret = 'whsec_fixture'
  const service = stripeProvider(stripe, secret)
  const event = {
    type: 'checkout.session.completed', livemode: false,
    data: { object: { id: 'cs_test_123', client_reference_id: order.id } },
  }
  const payload = JSON.stringify(event, null, 2)
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret })
  assert.deepEqual(service.notification(Buffer.from(payload), signature), { id: order.id, external: 'cs_test_123' })
  assert.throws(() => service.notification(Buffer.from(JSON.stringify(event)), signature), /invalid_signature/)
  const live = JSON.stringify({ ...event, livemode: true })
  const liveHeader = stripe.webhooks.generateTestHeaderString({ payload: live, secret })
  assert.throws(() => service.notification(Buffer.from(live), liveHeader), /payment_mismatch/)
})

test('PayPal requests MYR, captures an approved order once and accepts only a matching completed capture', async () => {
  const { paypalProvider } = require('../server/payments/paypal.cjs')
  const requests = []
  const amount = { currency_code: 'MYR', value: '12.90' }
  const purchase = { custom_id: order.id, amount }
  const external = '5O190127TN364715T'
  const url = 'https://www.sandbox.paypal.com/checkoutnow?token=' + external
  const base = {
    id: external, intent: 'CAPTURE', status: 'PAYER_ACTION_REQUIRED', purchase_units: [purchase],
    links: [{ rel: 'payer-action', href: url, method: 'GET' }],
  }
  const captured = { id: 'CAPTURE001', status: 'COMPLETED', amount, final_capture: true }
  function complete(capture) {
    return {
      ...base, status: 'COMPLETED',
      purchase_units: [{ ...purchase, payments: { captures: [capture] } }],
    }
  }

  let response = base
  let status = 200
  // Exercise the SDK's actual request serialization and response parsing.
  // The HTTP transport is local and never contacts PayPal.
  const client = new Client({
    environment: Environment.Sandbox,
    clientCredentialsAuthCredentials: {
      oAuthClientId: 'test', oAuthClientSecret: 'test',
      oAuthTokenProvider: async () => ({ accessToken: 'test', tokenType: 'Bearer' }),
    },
    unstable_httpClientOptions: {
      async adapter(config) {
        requests.push(config)
        let data = response
        if (config.url.endsWith('/capture')) {
          response = complete(captured)
          // PayPal can return the minimal acknowledgement on capture.
          data = { id: external, status: 'COMPLETED' }
        }
        return { status, data: JSON.stringify(data), headers: { 'content-type': 'application/json' }, config }
      },
    },
  })
  const service = paypalProvider(new OrdersController(client))
  const created = await service.create(order)
  assert.deepEqual(created, { external, url })
  const payment = { ...order, ...created }
  const req = requests[0]
  assert.equal(req.url, 'https://api-m.sandbox.paypal.com/v2/checkout/orders')
  assert.equal(req.headers.get('paypal-request-id'), order.id)
  const body = JSON.parse(req.data)
  assert.equal(body.intent, 'CAPTURE')
  assert.equal(body.purchase_units[0].custom_id, order.id)
  assert.deepEqual(body.purchase_units[0].amount, amount)
  assert.equal(body.payment_source.paypal.experience_context.shipping_preference, 'NO_SHIPPING')
  assert.equal(body.payment_source.paypal.experience_context.return_url, order.origin + '/?checkout=' + order.id)
  assert.ok(!req.data.includes(order.uid))
  assert.equal((await service.inspect(payment)).status, 'open')
  assert.equal((await service.inspect(payment, true)).status, 'cancelled')
  response = { ...base, status: 'APPROVED', purchase_units: [{ ...purchase, custom_id: 'another' }] }
  await assert.rejects(service.inspect(payment), /payment_mismatch/)
  assert.ok(requests.every(req => !req.url.endsWith('/capture')))
  response = { ...base, status: 'APPROVED' }
  assert.deepEqual(await service.inspect(payment), { status: 'paid', transaction: captured.id })
  assert.deepEqual(await service.inspect(payment), { status: 'paid', transaction: captured.id })
  const captures = requests.filter(req => req.url.endsWith('/capture'))
  assert.equal(captures.length, 1)
  assert.equal(captures[0].headers.get('paypal-request-id'), 'cap-' + order.id)
  response = complete({ ...captured, status: 'PENDING' })
  assert.equal((await service.inspect(payment)).status, 'pending')
  response = complete({ ...captured, amount: { ...amount, value: '1.00' } })
  await assert.rejects(service.inspect(payment), /payment_mismatch/)
  response = complete({ ...captured, amount: { ...amount, currency_code: 'USD' } })
  await assert.rejects(service.inspect(payment), /payment_mismatch/)
  response = { ...base, links: [{ rel: 'approve', href: 'https://www.paypal.com/checkoutnow' }] }
  await assert.rejects(service.create(order), /payment_mismatch/)

  status = 404
  response = { name: 'RESOURCE_NOT_FOUND', message: 'Unknown order' }
  assert.equal((await service.inspect(payment)).status, 'unavailable')
  assert.equal((await service.inspect(payment, true)).status, 'cancelled')
  status = 503
  response = { name: 'SERVICE_UNAVAILABLE', message: 'Try later' }
  await assert.rejects(service.inspect(payment, true), { statusCode: 503 })
})

test('Stripe billing events identify a subscription but cannot declare the paid amount or new expiration', () => {
  const { stripeProvider } = require('../server/payments/stripe.cjs')
  const stripe = new Stripe('sk_test_fixture')
  const secret = 'whsec_fixture'
  const service = stripeProvider(stripe, secret)
  function notify(type, object) {
    const payload = JSON.stringify({ livemode: false, type, data: { object } })
    const signature = stripe.webhooks.generateTestHeaderString({ payload, secret })
    return service.notification(Buffer.from(payload), signature)
  }

  const metadata = { farm_order: order.id }
  const invoice = {
    id: 'in_club', amount_paid: 999999, parent: { subscription_details: { subscription: 'sub_club', metadata } },
  }
  assert.deepEqual(notify('invoice.paid', invoice), {
    subscription: 'sub_club', id: order.id, invoice: 'in_club',
  })
  assert.deepEqual(notify('invoice.payment_failed', invoice), { subscription: 'sub_club', id: order.id })
  assert.deepEqual(notify('customer.subscription.deleted', { id: 'sub_club', metadata }), {
    subscription: 'sub_club', id: order.id,
  })
  assert.equal(notify('invoice.paid', { id: 'in_unrelated' }), undefined)
})
