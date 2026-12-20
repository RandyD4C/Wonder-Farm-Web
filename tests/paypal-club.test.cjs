const assert = require('node:assert/strict')
const { test } = require('node:test')
const { Client, Environment, OrdersController, SubscriptionsController } = require('@paypal/paypal-server-sdk')
const { paypalProvider } = require('../server/payments/paypal.cjs')

const order = {
  id: '32ab'.repeat(8), name: 'Farm Club', product: 'member', sen: 1290, recurring: true,
  origin: 'https://wonder-farm.web.app',
}
const id = 'I-123456789012'
const planId = 'P-123456789012345678901234'
const approval = 'https://www.paypal.com/webapps/billing/subscriptions?ba_token=fixture'
const amount = { currency_code: 'MYR', value: '12.90' }
const paidAt = Date.now() - 60000
const time = new Date(paidAt).toISOString()
const paidUntil = paidAt + 30 * 86400000
const saved = { ...order, external: id, subscription: id, planId }

function fixture() {
  const plan = {
    id: planId, status: 'ACTIVE', quantity_supported: false,
    payment_preferences: { auto_bill_outstanding: false, payment_failure_threshold: 1 },
    billing_cycles: [{
      tenure_type: 'REGULAR', total_cycles: 0, sequence: 1,
      frequency: { interval_unit: 'DAY', interval_count: 30 }, pricing_scheme: { fixed_price: amount },
    }],
  }
  const subscription = {
    id, plan_id: planId, custom_id: order.id, status: 'APPROVAL_PENDING', start_time: time,
    subscriber: { payer_id: 'PAYER' }, links: [{ rel: 'approve', href: approval, method: 'GET' }],
    billing_info: {
      outstanding_balance: { currency_code: 'MYR', value: '0.00' }, failed_payments_count: 0,
      last_payment: { amount, time }, next_billing_time: new Date(paidUntil).toISOString(),
      cycle_executions: [{ tenure_type: 'REGULAR', sequence: 1, cycles_completed: 1, total_cycles: 0 }],
    },
  }
  const sale = {
    id: 'SALE001', status: 'COMPLETED', time, amount_with_breakdown: { gross_amount: amount },
  }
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
        let data = subscription
        if (config.url.includes('/billing/plans/')) data = plan
        if (config.url.includes('/transactions')) data = { transactions: [sale] }
        if (config.url.endsWith('/cancel')) {
          subscription.status = 'CANCELLED'
          return { status: 204, data: '', headers: {}, config }
        }
        return { status: 200, data: JSON.stringify(data), headers: { 'content-type': 'application/json' }, config }
      },
    },
  })
  const gateway = paypalProvider(new OrdersController(client), {
    live: true, merchantId: 'merchant', subscriptions: new SubscriptionsController(client), planId,
  })
  return { gateway, subscription, sale, plan, requests }
}

test('PayPal creates a hosted 30-day plan subscription and requires an actual completed sale before granting time', async () => {
  const { gateway, requests, subscription, sale } = fixture()
  const created = await gateway.create(order)
  assert.deepEqual(created, { external: id, subscription: id, url: approval, planId })
  const request = requests[1]
  assert.equal(request.url, 'https://api-m.paypal.com/v1/billing/subscriptions')
  assert.equal(request.headers.get('paypal-request-id'), order.id)
  const body = JSON.parse(request.data)
  assert.equal(body.plan_id, planId)
  assert.equal(body.custom_id, order.id)
  assert.equal(body.application_context.return_url, order.origin + '/?checkout=' + order.id)
  assert.equal(body.application_context.shipping_preference, 'NO_SHIPPING')
  assert.equal(body.application_context.user_action, 'SUBSCRIBE_NOW')
  assert.equal(body.application_context.payment_method.payee_preferred, 'IMMEDIATE_PAYMENT_REQUIRED')
  assert.equal((await gateway.inspect(saved)).status, 'open')

  subscription.status = 'APPROVED'
  assert.equal((await gateway.inspect(saved)).status, 'pending')
  subscription.status = 'ACTIVE'
  sale.status = 'PENDING'
  assert.equal((await gateway.inspect(saved)).status, 'pending')
  sale.status = 'COMPLETED'
  const paid = await gateway.inspect(saved)
  assert.deepEqual(paid, {
    status: 'paid', subscription: id, renewal: 'active', paidUntil, transaction: sale.id,
  })
  const url = new URL(requests.at(-1).url)
  assert.ok(url.pathname.endsWith('/' + id + '/transactions'))
  assert.ok(Date.parse(url.searchParams.get('start_time')) < paidAt)
  assert.ok(Date.parse(url.searchParams.get('end_time')) > paidAt)
  subscription.status = 'SUSPENDED'
  assert.equal((await gateway.membership({ ...saved, paidUntil })).renewal, 'past_due')
  await gateway.cancelRenewal(saved)
  await gateway.cancelRenewal(saved)
  assert.equal(requests.filter(item => item.url.endsWith('/cancel')).length, 1)
  assert.equal((await gateway.membership({ ...saved, paidUntil })).renewal, 'stopped')
})

test('PayPal rejects a plan with a different interval, fee, trial, tax, quantity, currency or price before approval', async () => {
  for (const mutate of [
    plan => { plan.status = 'INACTIVE' },
    plan => { plan.billing_cycles[0].frequency.interval_count = 31 },
    plan => { plan.billing_cycles[0].frequency.interval_unit = 'MONTH' },
    plan => { plan.billing_cycles[0].total_cycles = 12 },
    plan => { plan.billing_cycles[0].tenure_type = 'TRIAL' },
    plan => { plan.payment_preferences.setup_fee = amount },
    plan => { plan.payment_preferences.auto_bill_outstanding = true },
    plan => { plan.payment_preferences.payment_failure_threshold = 5 },
    plan => { delete plan.payment_preferences.payment_failure_threshold },
    plan => { plan.taxes = { percentage: '6', inclusive: false } },
    plan => { plan.quantity_supported = true },
    plan => { plan.billing_cycles[0].pricing_scheme.fixed_price = { ...amount, currency_code: 'USD' } },
    plan => { plan.billing_cycles[0].pricing_scheme.fixed_price = { ...amount, value: '12.91' } },
  ]) {
    const { gateway, plan, requests } = fixture()
    mutate(plan)
    await assert.rejects(gateway.create(order), /payment_mismatch/)
    assert.equal(requests.length, 1)
  }
})

test('a mismatched PayPal sale, account or customized contract cannot unlock or extend Club', async () => {
  for (const mutate of [
    ({ subscription }) => { subscription.plan_id = 'different' },
    ({ subscription }) => { subscription.custom_id = 'different' },
    ({ subscription }) => { subscription.plan_overridden = true },
    ({ subscription }) => { subscription.quantity = '2' },
    ({ subscription }) => { subscription.subscriber.shipping_address = { address: { country_code: 'US' } } },
    ({ subscription }) => { subscription.billing_info.last_payment.amount = { ...amount, value: '1.00' } },
    ({ sale }) => { sale.amount_with_breakdown.gross_amount = { ...amount, currency_code: 'USD' } },
    ({ subscription }) => { subscription.billing_info.next_billing_time = new Date(paidUntil + 90 * 86400000).toISOString() },
  ]) {
    const state = fixture()
    state.subscription.status = 'ACTIVE'
    mutate(state)
    await assert.rejects(state.gateway.inspect(saved), /payment_mismatch/)
  }
})

test('PayPal confirms a late renewal sale even when cancellation reached the server first', async () => {
  const { subscription, gateway } = fixture()
  subscription.status = 'CANCELLED'
  delete subscription.billing_info.next_billing_time
  const result = await gateway.membership({ ...saved, paidUntil: paidAt })
  assert.equal(result.status, 'paid')
  assert.equal(result.renewal, 'stopped')
  assert.equal(result.transaction, 'SALE001')
  assert.equal(result.paidUntil, paidUntil)
})

test('closing PayPal approval checks for a first sale that settled during cancellation', async () => {
  const { gateway, subscription } = fixture()
  const result = await gateway.inspect(saved, true)
  assert.equal(subscription.status, 'CANCELLED')
  assert.equal(result.renewal, 'stopped')
  assert.equal(result.status, 'paid')
  assert.equal(result.transaction, 'SALE001')

  const abandoned = fixture()
  delete abandoned.subscription.billing_info
  assert.equal((await abandoned.gateway.inspect(saved, true)).status, 'cancelled')
})
