const assert = require('node:assert/strict')
const { test } = require('node:test')
const { productionProviders, paymentOptions } = require('../server/payments/config.cjs')

const project = { projectId: 'wonder-farm' }
const cloud = {
  NODE_ENV: 'production',
  K_SERVICE: 'wonder-farm-api',
  GAME_ORIGIN: 'https://wonder-farm.web.app',
  STRIPE_LIVE_SECRET_KEY: 'sk_live_fixture',
  STRIPE_LIVE_WEBHOOK_SECRET: 'whsec_fixture',
  PAYPAL_LIVE_CLIENT_ID: 'client-fixture',
  PAYPAL_LIVE_CLIENT_SECRET: 'secret-fixture',
  PAYPAL_LIVE_WEBHOOK_ID: 'webhook-fixture',
  PAYPAL_LIVE_PLAN_ID: 'P-123456789012345678901234',
  PAYPAL_LIVE_MERCHANT_ID: 'ABCDEFGHJKLMN',
}

test('deploying with credentials alone cannot enable any paid checkout or webhook', () => {
  assert.deepEqual(productionProviders(project, cloud), {})
  assert.deepEqual(productionProviders(project, {
    ...cloud, STRIPE_BILLING: 'off', PAYPAL_BILLING: 'off',
  }), {})
  assert.throws(() => productionProviders(project, { ...cloud, STRIPE_BILLING: 'enabled' }))
})

test('real billing fails closed outside the designated production service and with missing verification settings', () => {
  const active = { ...cloud, STRIPE_BILLING: 'live', PAYPAL_BILLING: 'live' }
  for (const change of [
    { NODE_ENV: 'development' }, { K_SERVICE: undefined }, { GAME_ORIGIN: 'http://127.0.0.1:8000' },
    { FIRESTORE_EMULATOR_HOST: 'localhost:8080' }, { FIREBASE_AUTH_EMULATOR_HOST: 'localhost:9099' },
    { STRIPE_LIVE_SECRET_KEY: 'sk_test_fixture' }, { STRIPE_LIVE_WEBHOOK_SECRET: '' },
    { PAYPAL_LIVE_WEBHOOK_ID: '' }, { PAYPAL_LIVE_MERCHANT_ID: '' }, { PAYPAL_LIVE_PLAN_ID: '' },
    { PAYPAL_LIVE_CLIENT_SECRET: '' },
  ]) {
    assert.throws(() => productionProviders(project, { ...active, ...change }))
  }
  assert.throws(() => productionProviders({ projectId: 'demo-wonder-farm' }, active))
  assert.throws(() => productionProviders({ ...project, emulator: 'localhost:9099' }, active))
})

test('each provider can stop taking new orders while keeping renewals, cancellation and webhooks available', () => {
  const providers = productionProviders(project, { ...cloud, STRIPE_BILLING: 'paused', PAYPAL_BILLING: 'live' })
  assert.equal(typeof providers.stripe.notification, 'function')
  assert.equal(typeof providers.stripe.cancelRenewal, 'function')
  assert.equal(typeof providers.paypal.notification, 'function')
  assert.equal(typeof providers.paypal.cancelRenewal, 'function')
  assert.deepEqual(paymentOptions(providers, true), {
    methods: ['paypal'], subscriptions: ['paypal'], sandbox: false,
  })
  const card = productionProviders(project, { ...cloud, STRIPE_BILLING: 'live' })
  assert.deepEqual(paymentOptions(card, true), {
    methods: ['stripe'], subscriptions: ['stripe'], sandbox: false,
  })
})
