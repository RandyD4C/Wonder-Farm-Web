const { test } = require('node:test')
const assert = require('node:assert/strict')
const { stripeProvider } = require('../server/payments/stripe.cjs')

const order = {
  id: 'ab'.repeat(16), name: 'Farm Club', product: 'member', sen: 1290,
  recurring: true, origin: 'https://wonder-farm.web.app',
}
const period = { start: 1800000000, end: 1800000000 + 30 * 86400 }

function fixture() {
  const requests = []
  const session = {
    id: 'cs_live_fixture', mode: 'subscription', livemode: true,
    client_reference_id: order.id, currency: 'myr', amount_total: 1290,
    status: 'complete', payment_status: 'paid', subscription: 'sub_1',
    url: 'https://checkout.stripe.com/c/pay/cs_live_fixture',
  }
  const price = {
    id: 'price_1', currency: 'myr', unit_amount: 1290, recurring: { interval: 'day', interval_count: 30 },
  }
  const payment = {
    status: 'paid', amount_paid: 1290, livemode: true, currency: 'myr',
    payment: { type: 'payment_intent', payment_intent: 'pi_1' },
  }
  const invoice = {
    id: 'in_1', status: 'paid', livemode: true, amount_paid: 1290, currency: 'myr',
    billing_reason: 'subscription_cycle', parent: { subscription_details: { subscription: 'sub_1' } },
    payments: { data: [payment] },
    lines: { data: [{ period, amount: 1290, pricing: { price_details: { price: price.id } } }] },
  }
  const subscription = {
    id: 'sub_1', metadata: { farm_order: order.id }, status: 'active', livemode: true,
    cancel_at_period_end: false, latest_invoice: invoice,
    items: { data: [{ price, quantity: 1, current_period_end: period.end }] },
  }
  const gateway = stripeProvider({
    checkout: { sessions: {
      async create(body, options) {
        requests.push({ body, options })
        return session
      },
      async retrieve(id) {
        assert.equal(id, session.id)
        return session
      },
    } },
    subscriptions: {
      async retrieve(id) {
        assert.equal(id, subscription.id)
        return subscription
      },
      async update(id, body, options) {
        requests.push({ id, body, options })
        Object.assign(subscription, body)
        return subscription
      },
    },
  }, null, { live: true })
  return { requests, session, price, payment, invoice, subscription, gateway }
}

test('Stripe Club creates a card-only 30-day subscription bound to the original order and checks the paid invoice', async () => {
  const { gateway, requests, session, invoice, subscription } = fixture()
  const created = await gateway.create(order)
  const { body, options } = requests[0]
  assert.equal(body.mode, 'subscription')
  assert.deepEqual(body.allowed_payment_method_types, ['card'])
  assert.deepEqual(body.line_items[0].price_data.recurring, { interval: 'day', interval_count: 30 })
  assert.equal(body.line_items[0].price_data.currency, 'myr')
  assert.equal(body.line_items[0].price_data.unit_amount, order.sen)
  assert.equal(body.subscription_data.metadata.farm_order, order.id)
  assert.equal(options.idempotencyKey, order.id)

  const first = await gateway.inspect({ ...order, ...created })
  assert.deepEqual(first, {
    status: 'paid', subscription: 'sub_1', renewal: 'active',
    transaction: 'pi_1', invoice: 'in_1', paidUntil: period.end * 1000,
  })

  const saved = { ...order, ...created, subscription: first.subscription, paidUntil: first.paidUntil }
  invoice.status = 'open'
  subscription.status = 'past_due'
  assert.deepEqual(await gateway.membership(saved), {
    status: 'pending', renewal: 'past_due', subscription: 'sub_1',
  })
  session.payment_status = 'unpaid'
  assert.equal((await gateway.inspect({ ...order, ...created })).status, 'pending')
  await gateway.cancelRenewal(saved)
  assert.deepEqual(requests[1], {
    id: 'sub_1', body: { cancel_at_period_end: true }, options: { idempotencyKey: 'stop-' + order.id },
  })
  assert.equal((await gateway.membership(saved)).renewal, 'stopped')
})

test('Stripe rejects unverified, off-platform, mismatched or non-30-day Club charges', async () => {
  for (const mutate of [
    ({ subscription }) => { subscription.metadata.farm_order = 'different' },
    ({ subscription }) => { subscription.livemode = false },
    ({ subscription }) => { subscription.items.data[0].quantity = 2 },
    ({ price }) => { price.recurring = { interval: 'month', interval_count: 1 } },
    ({ price }) => { price.unit_amount = 1200 },
    ({ payment }) => { payment.amount_paid = 0 },
    ({ payment }) => { payment.status = 'open' },
    ({ invoice }) => { invoice.amount_paid_off_stripe = 1290 },
    ({ invoice }) => { invoice.parent.subscription_details.subscription = 'another' },
    ({ invoice }) => { invoice.currency = 'usd' },
    ({ invoice }) => { invoice.lines.data[0].period = { start: period.start, end: period.end + 86400 } },
    ({ invoice }) => { invoice.lines.data[0].pricing.price_details.price = 'another' },
  ]) {
    const state = fixture()
    mutate(state)
    await assert.rejects(state.gateway.membership({ ...order, subscription: 'sub_1' }), /payment_mismatch/)
  }
})
