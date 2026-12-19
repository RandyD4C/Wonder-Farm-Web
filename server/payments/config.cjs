const { stripeProvider } = require('./stripe.cjs')
const { paypalProvider } = require('./paypal.cjs')
const { paypalNotifications } = require('./paypal-notifications.cjs')

function stripeCheckout(key, webhook, live) {
  const Stripe = require('stripe')
  const stripe = new Stripe(key, { timeout: 7000, maxNetworkRetries: 1 })
  return stripeProvider(stripe, webhook, { live })
}

function paypalCheckout({ clientId, secret, webhook, planId, merchantId, live }) {
  const { Client, Environment, OrdersController, SubscriptionsController } = require('@paypal/paypal-server-sdk')
  const client = new Client({
    environment: live ? Environment.Production : Environment.Sandbox,
    timeout: 7000,
    clientCredentialsAuthCredentials: { oAuthClientId: clientId, oAuthClientSecret: secret },
  })

  return paypalProvider(new OrdersController(client), {
    live, merchantId, planId,
    subscriptions: planId ? new SubscriptionsController(client) : undefined,
    notification: webhook ? paypalNotifications(client, webhook) : undefined,
  })
}

function billingMode(value) {
  if (!value || value === 'off') return 'off'
  if (value === 'paused' || value === 'live') return value
  throw Error('Billing mode must be off, paused or live.')
}

// Secrets alone never open the store. Keep checkouts that were already
// approved, webhooks and subscriber cancellation working during a sales pause.
function productionProviders(config, env) {
  const stripe = billingMode(env.STRIPE_BILLING)
  const paypal = billingMode(env.PAYPAL_BILLING)
  if (stripe === 'off' && paypal === 'off') return {}

  if (config.emulator || env.FIREBASE_AUTH_EMULATOR_HOST || env.FIRESTORE_EMULATOR_HOST ||
      env.NODE_ENV !== 'production' || env.K_SERVICE !== 'wonder-farm-api' ||
      config.projectId !== 'wonder-farm' || env.GAME_ORIGIN !== 'https://wonder-farm.web.app') {
    throw Error('Billing requires the production Wonder Farm Cloud Run service.')
  }

  const providers = {}
  if (stripe !== 'off') {
    const key = env.STRIPE_LIVE_SECRET_KEY
    const webhook = env.STRIPE_LIVE_WEBHOOK_SECRET
    if (!/^(sk|rk)_live_\S+$/.test(key) || !/^whsec_\S+$/.test(webhook)) {
      throw Error('Configure the Stripe live API key and endpoint signing secret.')
    }
    providers.stripe = stripeCheckout(key, webhook, true)
    providers.stripe.paused = stripe === 'paused'
  }

  if (paypal !== 'off') {
    const clientId = env.PAYPAL_LIVE_CLIENT_ID
    const secret = env.PAYPAL_LIVE_CLIENT_SECRET
    const webhook = env.PAYPAL_LIVE_WEBHOOK_ID
    const planId = env.PAYPAL_LIVE_PLAN_ID
    const merchantId = env.PAYPAL_LIVE_MERCHANT_ID
    const credentials = [clientId, secret, webhook, merchantId]
    if (credentials.some(value => !value || /\s/.test(value)) || !/^P-[A-Z0-9]+$/.test(planId)) {
      throw Error('Configure the PayPal live app, merchant ID, webhook ID and Farm Club plan.')
    }
    providers.paypal = paypalCheckout({ clientId, secret, webhook, planId, merchantId, live: true })
    providers.paypal.paused = paypal === 'paused'
  }
  return providers
}

function paymentOptions(providers, live) {
  const methods = Object.keys(providers).filter(name => !providers[name].paused)
  const subscriptions = methods.filter(name => providers[name].cancelRenewal)
  return { methods, subscriptions, sandbox: !live }
}

module.exports = { productionProviders, paymentOptions, stripeCheckout, paypalCheckout }
