const { existsSync, readFileSync } = require('node:fs')
const { parseEnv } = require('node:util')
const { stripeCheckout, paypalCheckout } = require('../payments/config.cjs')

function providers(settings) {
  const result = {}
  const key = settings.STRIPE_TEST_SECRET_KEY
  const webhook = settings.STRIPE_TEST_WEBHOOK_SECRET
  const clientId = settings.PAYPAL_SANDBOX_CLIENT_ID
  const secret = settings.PAYPAL_SANDBOX_CLIENT_SECRET

  if (key || webhook) {
    if (!key?.startsWith('sk_test_')) throw Error('STRIPE_TEST_SECRET_KEY must start with sk_test_.')
    if (webhook && !webhook.startsWith('whsec_')) throw Error('Invalid STRIPE_TEST_WEBHOOK_SECRET.')
    result.stripe = stripeCheckout(key, webhook, false)
  }

  const planId = settings.PAYPAL_SANDBOX_PLAN_ID
  const webhookId = settings.PAYPAL_SANDBOX_WEBHOOK_ID
  if (clientId || secret || planId || webhookId) {
    if (!clientId || !secret) throw Error('Set PAYPAL_SANDBOX_CLIENT_ID and PAYPAL_SANDBOX_CLIENT_SECRET together.')
    result.paypal = paypalCheckout({ clientId, secret, planId, webhook: webhookId, live: false })
  }
  return result
}

function localProviders() {
  const file = '.env.payments'
  return existsSync(file) ? providers(parseEnv(readFileSync(file, 'utf8'))) : {}
}

module.exports = { localProviders, providers }
