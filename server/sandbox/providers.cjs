const { existsSync, readFileSync } = require('node:fs')
const { parseEnv } = require('node:util')
const { stripeProvider } = require('./stripe.cjs')

function providers(settings) {
  const result = {}
  const key = settings.STRIPE_TEST_SECRET_KEY
  const webhook = settings.STRIPE_TEST_WEBHOOK_SECRET
  const clientId = settings.PAYPAL_SANDBOX_CLIENT_ID
  const secret = settings.PAYPAL_SANDBOX_CLIENT_SECRET

  if (key || webhook) {
    if (!key?.startsWith('sk_test_')) throw Error('STRIPE_TEST_SECRET_KEY must start with sk_test_.')
    if (webhook && !webhook.startsWith('whsec_')) throw Error('Invalid STRIPE_TEST_WEBHOOK_SECRET.')
    const Stripe = require('stripe')
    const stripe = new Stripe(key, { timeout: 7000, maxNetworkRetries: 1 })
    result.stripe = stripeProvider(stripe, webhook)
  }

  if (clientId || secret) {
    if (!clientId || !secret) throw Error('Set PAYPAL_SANDBOX_CLIENT_ID and PAYPAL_SANDBOX_CLIENT_SECRET together.')
    const { paypalProvider } = require('./paypal.cjs')
    const { Client, Environment, OrdersController } = require('@paypal/paypal-server-sdk')
    const client = new Client({
      environment: Environment.Sandbox,
      timeout: 7000,
      clientCredentialsAuthCredentials: { oAuthClientId: clientId, oAuthClientSecret: secret },
    })
    result.paypal = paypalProvider(new OrdersController(client))
  }
  return result
}

function localProviders() {
  const file = '.env.payments'
  return existsSync(file) ? providers(parseEnv(readFileSync(file, 'utf8'))) : {}
}

module.exports = { localProviders, providers }
