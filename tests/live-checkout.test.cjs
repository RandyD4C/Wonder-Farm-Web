const assert = require('node:assert/strict')
const { test } = require('node:test')
const Stripe = require('stripe')
const { stripeProvider } = require('../server/payments/stripe.cjs')
const { paypalProvider } = require('../server/payments/paypal.cjs')

const purchase = {
  id: '12ab'.repeat(8), name: '60 gems', product: 'gems60', sen: 600,
  origin: 'https://wonder-farm.web.app',
}

test('live Stripe accepts only live card payments for the reserved order, independently of the redirect', async () => {
  const session = {
    id: 'cs_live_fixture', mode: 'payment', client_reference_id: purchase.id, livemode: true,
    amount_total: 600, currency: 'myr', status: 'open', payment_status: 'unpaid',
    url: 'https://checkout.stripe.com/c/pay/cs_live_fixture',
  }
  const provider = stripeProvider({
    checkout: { sessions: {
      async create(body) {
        assert.equal(body.mode, 'payment')
        assert.deepEqual(body.allowed_payment_method_types, ['card'])
        assert.equal(body.line_items[0].price_data.unit_amount, 600)
        assert.equal(body.line_items[0].price_data.currency, 'myr')
        assert.equal(body.success_url, purchase.origin + '/?checkout=' + purchase.id)
        return session
      },
      async retrieve() { return session },
    } },
  }, null, { live: true })

  const order = { ...purchase, ...await provider.create(purchase) }
  session.status = 'complete'
  assert.equal((await provider.inspect(order)).status, 'pending')
  session.payment_status = 'paid'
  session.payment_intent = {
    id: 'pi_fixture', livemode: true, status: 'succeeded', currency: 'myr', amount_received: 600,
  }
  assert.deepEqual(await provider.inspect(order), { status: 'paid', transaction: 'pi_fixture' })
  session.payment_intent.latest_charge = { amount_refunded: 600 }
  assert.equal((await provider.inspect(order)).status, 'reversed')
  session.payment_intent.latest_charge = { disputed: true }
  assert.equal((await provider.inspect(order)).status, 'reversed')
  session.payment_intent.livemode = false
  await assert.rejects(provider.inspect(order), /payment_mismatch/)
  session.livemode = false
  session.id = 'cs_test_fixture'
  await assert.rejects(provider.create(purchase), /payment_mismatch/)
})

test('a verified Stripe dispute or refund is attributed to the charged PaymentIntent, never to a browser account', () => {
  const stripe = new Stripe('sk_test_fixture')
  const secret = 'whsec_fixture'
  const provider = stripeProvider(stripe, secret, { live: true })
  function send(type, livemode) {
    const payload = JSON.stringify({
      id: 'evt_1', livemode, type, data: { object: { payment_intent: 'pi_123' } },
    })
    const signature = stripe.webhooks.generateTestHeaderString({ payload, secret })
    return provider.notification(Buffer.from(payload), signature)
  }
  assert.throws(() => send('charge.refunded', false), /payment_mismatch/)
  for (const reason of ['charge.refunded', 'charge.dispute.created']) {
    assert.deepEqual(send(reason, true), { review: 'pi_123', event: 'evt_1', reason })
  }
})

test('PayPal live orders require the intended merchant and a single final MYR capture', async () => {
  const amount = { currencyCode: 'MYR', value: '6.00' }
  const unit = { customId: purchase.id, amount, payee: { merchantId: 'someone-else' } }
  const result = {
    id: 'ORDER', intent: 'CAPTURE', status: 'APPROVED', purchaseUnits: [unit],
    payer: { address: { countryCode: 'MY' } },
    links: [{ rel: 'payer-action', href: 'https://www.paypal.com/checkoutnow?token=ORDER' }],
  }
  let captures = 0
  const provider = paypalProvider({
    async createOrder({ body }) {
      assert.equal(body.purchaseUnits[0].customId, purchase.id)
      assert.deepEqual(body.purchaseUnits[0].amount, amount)
      return { result }
    },
    async getOrder() { return { result } },
    async captureOrder() {
      captures++
      result.status = 'COMPLETED'
      unit.payments = { captures: [{ id: 'CAPTURE', amount, status: 'COMPLETED', finalCapture: true }] }
      return { result }
    },
  }, { live: true, merchantId: 'merchant' })

  const order = { ...purchase, ...await provider.create(purchase) }
  await assert.rejects(provider.inspect(order), /payment_mismatch/)
  assert.equal(captures, 0)
  unit.payee.merchantId = 'merchant'
  result.payer.address.countryCode = 'AU'
  assert.equal((await provider.inspect(order)).status, 'ineligible')
  delete result.payer.address.countryCode
  assert.equal((await provider.inspect(order)).status, 'ineligible')
  assert.equal(captures, 0)
  result.payer.address.countryCode = 'MY'
  assert.deepEqual(await provider.inspect(order), { status: 'paid', transaction: 'CAPTURE' })
  assert.equal(captures, 1)
  unit.payments.captures[0].status = 'REFUNDED'
  assert.equal((await provider.inspect(order)).status, 'reversed')
  for (const status of ['DECLINED', 'DENIED', 'FAILED']) {
    unit.payments.captures[0].status = status
    assert.equal((await provider.inspect(order)).status, 'declined')
  }
  for (const status of ['PENDING', 'UNKNOWN']) {
    unit.payments.captures[0].status = status
    assert.equal((await provider.inspect(order)).status, 'pending')
  }
  unit.payments.captures[0].finalCapture = false
  await assert.rejects(provider.inspect(order), /payment_mismatch/)
  result.links[0].href = 'https://www.sandbox.paypal.com/checkoutnow?token=ORDER'
  await assert.rejects(provider.create(purchase), /payment_mismatch/)
})

test('Stripe cannot leave a Harvest Pass checkout payable into the next season', async () => {
  let request
  const provider = stripeProvider({
    checkout: { sessions: {
      async create(body) {
        request = body
        return {
          id: 'cs_live_pass', mode: 'payment', client_reference_id: purchase.id, livemode: true,
          amount_total: 1990, currency: 'myr', url: 'https://checkout.stripe.com/c/pay/cs_live_pass',
        }
      },
    } },
  }, null, { live: true })
  const created = Date.now()
  const pass = { ...purchase, product: 'pass', name: 'Harvest Pass', sen: 1990, created }
  await assert.rejects(provider.create({ ...pass, expires: created + 15 * 60000 }), /season_ending/)
  assert.equal(request, undefined)
  const expires = created + 3600000
  await provider.create({ ...pass, expires })
  assert.equal(request.expires_at, Math.floor(expires / 1000))
})
