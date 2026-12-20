const assert = require('node:assert/strict')
const Stripe = require('stripe')
const { stripeProvider } = require('../server/payments/stripe.cjs')
const { firebase } = require('../server/firebase.cjs')
const { integration: test, start, token, saveCommand, legacy } = require('./firebase.cjs')

const profile = { name: 'Fern', avatar: 1, best: null, album: [0, 0, 0, 0] }

async function payment(api, key, command, status = 200) {
  const response = await fetch(api.base + '/api/payments', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  })
  const result = await response.json()
  assert.equal(response.status, status, JSON.stringify(result))
  return result
}

function gateway() {
  const orders = new Map()
  const paid = new Set()
  const provider = {
    async create(order) {
      orders.set(order.id, order)
      return { external: 'test_' + order.id, url: 'https://checkout.stripe.com/c/pay/' + order.id }
    },
    async inspect(order, cancel) {
      if (paid.has(order.id)) return { status: 'paid', transaction: 'charge_' + order.id }
      return { status: cancel ? 'cancelled' : 'open' }
    },
  }
  return { orders, paid, provider }
}

async function player(api) {
  const key = await token()
  await api.request(key, saveCommand(profile))
  return key
}

test('checkout credits an authenticated farm once after confirmation and a stale save cannot erase the gems', async t => {
  const stripe = gateway()
  const api = await start(t, { stripe: stripe.provider })
  const key = await player(api)
  const other = await player(api)
  const buy = { action: 'start', provider: 'stripe', product: 'gems200' }
  const order = await payment(api, key, buy)
  assert.equal(order.status, 'open')
  assert.equal(stripe.orders.get(order.id).sen, 1800)
  assert.equal((await payment(api, key, buy)).id, order.id)
  const check = { action: 'check', id: order.id }
  await payment(api, other, check, 404)
  assert.equal((await payment(api, key, check)).status, 'open')
  const before = await api.request(key, { action: 'load' })
  assert.equal(before.wallet.gems, 0)

  stripe.paid.add(order.id)
  const replies = await Promise.all([payment(api, key, check), payment(api, key, check)])
  assert.ok(replies.every(result => result.status === 'paid'))
  const after = await api.request(key, { action: 'load' })
  assert.equal(after.version, before.version + 1)
  assert.equal(after.wallet.gems, 200)
  assert.equal(after.progress.market.gems, 200)
  assert.deepEqual(after.progress.market.owned, ['chick'])
  assert.equal(after.progress.market.records.length, 1)
  assert.equal((await api.request(other, { action: 'load' })).wallet.gems, 0)
  await api.request(key, saveCommand(profile, before.version, before.progress), 409)

  const spend = saveCommand(profile, after.version, after.progress)
  spend.actions = [[after.clock, 'outfit', 'sakura']]
  spend.progress.market.gems = 170
  spend.progress.market.owned.push('sakura')
  spend.progress.market.records.unshift({
    at: after.clock, delta: -30, balance: 170, type: 'buy', i: 'sakura',
  })
  await api.request(key, spend)
  await payment(api, key, check)
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 170)
})

test('each pack includes the advertised bonus, while the first-purchase companion is granted once', async t => {
  const paypal = gateway()
  const api = await start(t, { paypal: paypal.provider })
  const key = await player(api)
  let balance = 0
  for (const [product, price, gems] of [
    ['gems60', 600, 60], ['gems200', 1800, 200], ['gems360', 3000, 360], ['gems880', 6800, 880],
  ]) {
    const order = await payment(api, key, { action: 'start', product, provider: 'paypal' })
    assert.equal(paypal.orders.get(order.id).sen, price)
    paypal.paid.add(order.id)
    const receipt = await payment(api, key, { action: 'check' })
    assert.equal(receipt.first, balance === 0)
    balance += gems
    const load = await api.request(key, { action: 'load' })
    assert.equal(load.wallet.gems, balance)
    assert.deepEqual(load.progress.market.owned, ['chick'])
  }
})

test('gift, non-renewing club and season pass are purchased once and can earn real gameplay rewards', async t => {
  const paypal = gateway()
  const api = await start(t, { paypal: paypal.provider })
  const key = await player(api)
  const date = (await api.request(key, { action: 'load' })).clock
  for (const [product, price] of [['gift', 390], ['member', 1290], ['pass', 1990]]) {
    const purchase = { action: 'start', provider: 'paypal', product }
    const order = await payment(api, key, purchase)
    assert.equal(paypal.orders.get(order.id).sen, price)
    paypal.paid.add(order.id)
    assert.equal((await payment(api, key, { action: 'check' })).status, 'paid')
    await payment(api, key, purchase, 409)
  }
  const { wallet, progress, version, clock } = await api.request(key, { action: 'load' })
  assert.equal(wallet.gems, 100)
  assert.deepEqual(progress.club.owned, ['lucky', 'frameGold', 'spark'])
  assert.equal(progress.club.gift, true)
  assert.equal(progress.club.month.end, Math.floor(date / 86400000) + 30)
  assert.equal(progress.club.season.premium, true)
  assert.equal(progress.club.season.xp, 0)
  assert.deepEqual(progress.market.owned, ['chick'])
  const daily = saveCommand(profile, version, progress)
  daily.actions = [[clock, 'memberGift']]
  daily.progress.club.month.claimed = Math.floor(clock / 86400000)
  daily.progress.market.gems = 110
  daily.progress.market.records.unshift({ at: clock, delta: 10, balance: 110, type: 'club-day', i: 0 })
  assert.equal((await api.request(key, daily)).wallet.gems, 110)
})

test('unavailable products, changed prices, unconfirmed purchases and cancellation cannot mint rewards', async t => {
  const stripe = gateway()
  const api = await start(t, { stripe: stripe.provider })
  const key = await player(api)
  const buy = { action: 'start', provider: 'stripe', product: 'gems60' }
  await payment(api, null, buy, 401)
  for (const changes of [{ provider: 'paypal' }, { product: 'unknown' }, { sen: 1 }, { gems: 12345 }]) {
    await payment(api, key, { ...buy, ...changes }, 400)
  }
  assert.equal(stripe.orders.size, 0)
  const order = await payment(api, key, buy)
  await payment(api, key, { ...buy, product: 'gift' }, 409)
  await payment(api, key, { action: 'check', id: order.id, status: 'paid' }, 400)
  const result = await payment(api, key, { action: 'cancel', id: order.id })
  assert.equal(result.status, 'cancelled')
  assert.equal((await payment(api, key, { action: 'check' })).status, 'none')
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 0)
})

test('an interrupted session creation can be retried with the same order or abandoned before redirect', async t => {
  const stripe = gateway()
  const create = stripe.provider.create
  let connected = false
  stripe.provider.create = async order => {
    const session = await create(order)
    if (!connected) throw Error('connection lost')
    return session
  }
  const api = await start(t, { stripe: stripe.provider })
  const key = await player(api)
  const buy = { action: 'start', provider: 'stripe', product: 'gems60' }

  const retry = await payment(api, key, buy)
  assert.equal(retry.status, 'unavailable')
  assert.ok(retry.id)
  assert.equal(retry.url, undefined)
  connected = true
  const resumed = await payment(api, key, { action: 'check' })
  assert.equal(resumed.id, retry.id)
  assert.equal(resumed.status, 'open')
  assert.equal(stripe.orders.size, 1)
  await payment(api, key, { action: 'cancel', id: resumed.id })

  connected = false
  const interrupted = await payment(api, key, buy)
  assert.equal(interrupted.status, 'unavailable')
  const cancelled = await payment(api, key, { action: 'cancel', id: interrupted.id })
  assert.equal(cancelled.status, 'cancelled')
  assert.equal((await payment(api, key, { action: 'check' })).status, 'none')
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 0)
})

test('one provider transaction cannot credit two different orders and a pending payment cannot be spent', async t => {
  const stripe = gateway()
  let paid = false
  stripe.provider.inspect = async () => paid ? { status: 'paid', transaction: 'shared' } : { status: 'pending' }
  const api = await start(t, { stripe: stripe.provider })
  const key = await player(api)
  const other = await player(api)
  const buy = { action: 'start', provider: 'stripe', product: 'gems200' }
  await payment(api, key, buy)
  await payment(api, other, buy)
  assert.equal((await payment(api, key, { action: 'check' })).status, 'pending')
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 0)

  paid = true
  assert.equal((await payment(api, key, { action: 'check' })).status, 'paid')
  await payment(api, other, { action: 'check' }, 409)
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 200)
  assert.equal((await api.request(other, { action: 'load' })).wallet.gems, 0)
})

test('an expired season cannot start a new pass checkout', async t => {
  const stripe = gateway()
  const api = await start(t, { stripe: stripe.provider })
  const key = await token()
  const day = Math.floor(Date.now() / 86400000)
  const old = await legacy(key, profile, {
    club: {
      latest: day - 1, gift: false, month: null, owned: [], wear: {},
      season: { start: day - 30, number: 2, xp: 0, claimed: [], premium: false },
    },
  })
  await api.request(key, { action: 'load' })
  await payment(api, key, { action: 'start', provider: 'stripe', product: 'pass' }, 409)
  assert.equal((await api.request(key, { action: 'load' })).version, old.version)
})

test('a delayed payment for a past season never unlocks the next pass or grants a first purchase bonus', async t => {
  const stripe = gateway()
  const api = await start(t, { stripe: stripe.provider })
  const key = await token()
  const day = Math.floor(Date.now() / 86400000)
  await legacy(key, profile, {
    club: {
      latest: day, gift: false, month: null, owned: [], wear: {},
      season: { start: day, number: 2, xp: 0, claimed: [], premium: false },
    },
  })
  const before = await api.request(key, { action: 'load' })
  const order = await payment(api, key, { action: 'start', product: 'pass', provider: 'stripe' })

  // Seed an outstanding order from season one in the disposable emulator.
  await firebase().db.collection('testOrders').doc(order.id).update({ season: 1 })
  stripe.paid.add(order.id)
  const check = { action: 'check', id: order.id }
  assert.equal((await payment(api, key, check)).status, 'review')

  assert.equal((await payment(api, key, check)).status, 'review')
  assert.equal((await payment(api, key, { action: 'check' })).status, 'none')
  const after = await api.request(key, { action: 'load' })
  assert.deepEqual(after.progress, before.progress)
  assert.equal(after.version, before.version)
})

test('a signed Stripe notification can complete checkout without a browser and races safely with the return', async t => {
  const stripe = new Stripe('sk_test_local')
  const secret = 'whsec_local'
  const local = gateway()
  local.provider.notification = stripeProvider(stripe, secret).notification
  const api = await start(t, { stripe: local.provider })
  const key = await player(api)
  const buy = { action: 'start', provider: 'stripe', product: 'gems60' }
  const order = await payment(api, key, buy)
  const send = async (external, signed = true) => {
    const payload = JSON.stringify({
      livemode: false, type: 'checkout.session.completed',
      data: { object: { id: external, client_reference_id: order.id } },
    }, null, 2)
    const signature = stripe.webhooks.generateTestHeaderString({ payload, secret })
    const response = await fetch(api.base + '/api/payments/stripe', {
      method: 'POST', body: payload,
      headers: { 'Content-Type': 'application/json', 'Stripe-Signature': signed ? signature : 'invalid' },
    })
    await response.text()
    return response.status
  }

  const session = 'test_' + order.id
  local.paid.add(order.id)
  assert.equal(await send(session, false), 400)
  assert.equal(await send('test_other'), 200)
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 0)
  assert.equal(await send(session), 200)
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 60)
  await Promise.all([send(session), payment(api, key, { action: 'check', id: order.id })])
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 60)
})

test('a farm without configured sandbox providers exposes no checkout or webhook', async t => {
  const api = await start(t)
  const config = await (await fetch(api.base + '/api/config')).json()
  assert.equal(config.payments, undefined)
  await payment(api, await token(), { action: 'start', provider: 'stripe', product: 'gift' }, 404)
  assert.equal((await fetch(api.base + '/api/payments/stripe', { method: 'POST' })).status, 404)
})

test('only the hosted catalogue is available to live orders, even with a sandbox-only product ID', async t => {
  const { openPayments } = require('../server/payments/orders.cjs')
  const { openStore } = require('../server/store.cjs')
  const api = await start(t)
  const key = await player(api)
  const { auth, db } = firebase()
  const { uid } = await auth.verifyIdToken(key)
  const local = gateway()
  const store = openStore(db)
  const billing = openPayments(db, store.paymentFarm, { stripe: local.provider }, true)
  const origin = 'https://wonder-farm.web.app'
  const buy = product => billing.execute(uid, { action: 'start', provider: 'stripe', product }, origin)
  await assert.rejects(buy('gift'), /unavailable_product/)
  await assert.rejects(buy('member'), /unavailable_product/)
  assert.equal(local.orders.size, 0)

  const pack = await buy('gems200')
  local.paid.add(pack.id)
  await billing.execute(uid, { action: 'check', id: pack.id }, origin)
  const pass = await buy('pass')
  local.paid.add(pass.id)
  await billing.execute(uid, { action: 'check', id: pass.id }, origin)
  const farm = await api.request(key, { action: 'load' })
  assert.equal(farm.progress.club.season.premium, true)
  assert.equal(farm.wallet.gems, 200)
  assert.equal(farm.progress.market.records[0].type, 'purchase')
  assert.equal((await db.collection('testReceipts').get()).size, 0)
  const receipts = await db.collection('paymentReceipts').get()
  assert.equal(receipts.size, 2)
  assert.deepEqual(receipts.docs.map(doc => doc.get('sen')).sort(), [1800, 1990])
})

test('a PayPal approval webhook can settle an order without a browser and a pause blocks new orders only', async t => {
  const paypal = gateway()
  paypal.provider.notification = async (body, headers) => {
    assert.equal(headers['paypal-transmission-id'], 'verified')
    return JSON.parse(body)
  }
  const api = await start(t, { paypal: paypal.provider })
  const key = await player(api)
  const buy = { action: 'start', product: 'gems60', provider: 'paypal' }
  const order = await payment(api, key, buy)
  const notify = async event => {
    const response = await fetch(api.base + '/api/webhooks/paypal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'paypal-transmission-id': 'verified' },
      body: JSON.stringify(event),
    })
    assert.equal(response.status, 200, await response.text())
  }
  paypal.paid.add(order.id)
  paypal.provider.paused = true
  await notify({ external: 'another-order' })
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 0)
  const event = { external: 'test_' + order.id }
  await Promise.all([notify(event), notify(event), payment(api, key, { action: 'check', id: order.id })])
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 60)
  await payment(api, key, buy, 409)
  assert.equal(paypal.orders.size, 1)
})

test('a refunded purchase is privately flagged for review without undoing later gameplay', async t => {
  const stripe = gateway()
  stripe.provider.notification = body => JSON.parse(body)
  const api = await start(t, { stripe: stripe.provider })
  const key = await player(api)
  const buy = { action: 'start', product: 'gems60', provider: 'stripe' }
  const order = await payment(api, key, buy)
  stripe.paid.add(order.id)
  await payment(api, key, { action: 'check' })
  const before = await api.request(key, { action: 'load' })

  const event = { review: 'charge_' + order.id, event: 'evt_test', reason: 'charge.refunded' }
  const notify = async () => {
    const response = await fetch(api.base + '/api/webhooks/stripe', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    })
    assert.equal(response.status, 200, await response.text())
  }
  await Promise.all([notify(), notify()])
  const records = await firebase().db.collection('testReviews').get()
  assert.equal(records.size, 1)
  assert.equal(records.docs[0].get('order'), order.id)
  assert.equal(records.docs[0].get('reason'), 'charge.refunded')
  const after = await api.request(key, { action: 'load' })
  assert.equal(after.version, before.version)
  assert.deepEqual(after.progress, before.progress)
  const check = await payment(api, key, { action: 'check' })
  assert.ok(!JSON.stringify(check).includes(event.review))
  assert.equal(check.onHold, true)
  const denied = await payment(api, key, buy, 409)
  assert.equal(denied.error, 'payment_review')
  const other = await player(api)
  assert.equal((await payment(api, other, buy)).status, 'open')

  // A resolved case should not reopen when the gateway retries the same event.
  const { uid } = await firebase().auth.verifyIdToken(key)
  await firebase().db.collection('testCheckouts').doc(uid).update({ holds: [] })
  await notify()
  assert.equal((await payment(api, key, buy)).status, 'open')
})

function clubProvider() {
  const local = gateway()
  const subscriptions = new Map()
  const cancellations = []
  local.provider.inspect = async order => subscriptions.get(order.id) || { status: 'pending' }
  local.provider.membership = order => local.provider.inspect(order)
  local.provider.cancelRenewal = async order => {
    const current = subscriptions.get(order.id)
    cancellations.push(order.subscription)
    current.renewal = 'stopped'
  }
  local.provider.notification = body => JSON.parse(body)
  return { ...local, subscriptions, cancellations }
}

async function clubNotice(api, subscription) {
  const response = await fetch(api.base + '/api/webhooks/stripe', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription }),
  })
  assert.equal(response.status, 200, await response.text())
}

test('only an explicit subscription can start Club and each verified cycle extends access once', async t => {
  const stripe = clubProvider()
  const api = await start(t, { stripe: stripe.provider, paypal: gateway().provider })
  const key = await player(api)
  const buy = { action: 'subscribe', provider: 'stripe', product: 'member' }
  await payment(api, key, { ...buy, action: 'start' }, 409)
  await payment(api, key, { ...buy, provider: 'paypal' }, 409)
  await payment(api, key, { ...buy, product: 'gems60' }, 409)
  const order = await payment(api, key, buy)
  const reserved = stripe.orders.get(order.id)
  assert.equal(reserved.sen, 1290)
  assert.equal(reserved.recurring, true)
  const check = { action: 'check', id: order.id }
  assert.equal((await payment(api, key, check)).status, 'pending')
  const before = await api.request(key, { action: 'load' })
  assert.ok(!before.progress.club?.month)

  const subscription = 'sub_secret'
  const paidUntil = Date.now() + 28 * 86400000
  const first = { status: 'paid', renewal: 'active', subscription, transaction: 'pi_1', paidUntil }
  stripe.subscriptions.set(order.id, first)
  const receipt = await payment(api, key, check)
  assert.equal(receipt.status, 'paid')
  assert.equal(receipt.club.paidUntil, paidUntil)
  assert.equal(receipt.club.renewal, 'active')
  assert.ok(!JSON.stringify(receipt).includes(subscription))
  const after = await api.request(key, { action: 'load' })
  assert.equal(after.progress.club.month.paidUntil, paidUntil)
  assert.equal(after.progress.club.wear.pet, 'bunny')
  assert.equal(after.version, before.version + 1)
  await payment(api, key, buy, 409)

  const claim = saveCommand(profile, after.version, after.progress)
  claim.actions = [[after.clock, 'memberGift']]
  claim.progress.club.month.claimed = Math.floor(after.clock / 86400000)
  claim.progress.club.month.claims = 1
  claim.progress.market.gems = 10
  claim.progress.market.records.unshift({ at: after.clock, delta: 10, balance: 10, type: 'club-day', i: 0 })
  await api.request(key, claim)
  const pack = await payment(api, key, { action: 'start', provider: 'paypal', product: 'gems60' })
  const second = { ...first, transaction: 'pi_2', paidUntil: paidUntil + 31 * 86400000 }
  stripe.subscriptions.set(order.id, second)
  await Promise.all([clubNotice(api, subscription), clubNotice(api, subscription)])
  const renewed = await api.request(key, { action: 'load' })
  assert.equal(renewed.progress.club.month.paidUntil, second.paidUntil)
  assert.equal(renewed.progress.club.month.claimed, claim.progress.club.month.claimed)
  assert.equal(renewed.progress.market.records.length, 3)
  assert.equal(renewed.version, after.version + 2)
  assert.equal(renewed.wallet.gems, 10)

  stripe.subscriptions.set(order.id, first)
  await clubNotice(api, subscription)
  stripe.subscriptions.set(order.id, { ...second, paidUntil: second.paidUntil + 86400000 })
  await clubNotice(api, subscription)
  assert.equal((await api.request(key, { action: 'load' })).version, renewed.version)
  const interrupted = await payment(api, key, { action: 'check' })
  assert.equal(interrupted.id, pack.id)
  assert.equal(interrupted.club.paidUntil, second.paidUntil)
})

test('failed renewals leave paid time intact and only the owner can stop future billing, even during a sales pause', async t => {
  const stripe = clubProvider()
  const api = await start(t, { stripe: stripe.provider })
  const key = await player(api)
  const other = await player(api)
  const buy = { action: 'subscribe', provider: 'stripe', product: 'member' }
  const order = await payment(api, key, buy)
  const subscription = 'sub_active'
  const paidUntil = Date.now() + 86400000
  const paid = { status: 'paid', renewal: 'active', subscription, transaction: 'pi_club', paidUntil }
  stripe.subscriptions.set(order.id, paid)
  await payment(api, key, { action: 'check' })
  const before = await api.request(key, { action: 'load' })
  stripe.subscriptions.set(order.id, { status: 'pending', subscription, renewal: 'past_due' })
  await clubNotice(api, subscription)
  const missed = await payment(api, key, { action: 'check' })
  assert.equal(missed.club.renewal, 'past_due')
  assert.equal(missed.club.paidUntil, paidUntil)

  stripe.provider.paused = true
  const stop = { action: 'cancelRenewal', id: order.id }
  await payment(api, other, stop, 404)
  await payment(api, key, { ...stop, subscription: 'sub_other' }, 400)
  assert.equal(stripe.cancellations.length, 0)
  assert.equal((await payment(api, key, stop)).club.renewal, 'stopped')
  await payment(api, key, stop)
  assert.deepEqual(stripe.cancellations, [subscription])
  stripe.subscriptions.set(order.id, paid)
  await clubNotice(api, subscription)
  const result = await payment(api, key, { action: 'check' })
  assert.equal(result.club.renewal, 'stopped')
  const after = await api.request(key, { action: 'load' })
  assert.equal(after.version, before.version)
  assert.equal(after.progress.club.month.paidUntil, paidUntil)
})

test('a reversal that arrives before the purchase prevents fulfillment and holds future sales for that farm', async t => {
  const paypal = gateway()
  paypal.provider.notification = body => JSON.parse(body)
  const api = await start(t, { paypal: paypal.provider })
  const key = await player(api)
  const buy = { action: 'start', product: 'gems880', provider: 'paypal' }
  const order = await payment(api, key, buy)
  const response = await fetch(api.base + '/api/webhooks/paypal', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ review: 'charge_' + order.id, event: 'WH-1', reason: 'PAYMENT.CAPTURE.REVERSED' }),
  })
  assert.equal(response.status, 200)
  paypal.paid.add(order.id)
  const result = await payment(api, key, { action: 'check' })
  assert.equal(result.status, 'review')
  assert.equal(result.onHold, true)
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 0)
  await payment(api, key, buy, 409)
})

test('PayPal never captures an order after a competing cancellation has committed', async t => {
  const { paypalProvider } = require('../server/payments/paypal.cjs')
  const waiting = Promise.withResolvers()
  const release = Promise.withResolvers()
  let orderId
  let reads = 0
  let captures = 0
  const paypal = paypalProvider({
    async createOrder({ body }) {
      orderId = body.purchaseUnits[0].customId
      return { result: {
        id: 'ORDER1', links: [{ rel: 'approve', href: 'https://www.sandbox.paypal.com/checkoutnow' }],
      } }
    },
    async getOrder() {
      const first = ++reads === 1
      if (first) {
        waiting.resolve()
        await release.promise
      }
      return { result: {
        id: 'ORDER1', intent: 'CAPTURE', status: first ? 'APPROVED' : 'CREATED',
        purchaseUnits: [{ customId: orderId, amount: { currencyCode: 'MYR', value: '6.00' } }],
      } }
    },
    async captureOrder() {
      captures++
      return { result: { id: 'ORDER1' } }
    },
  })
  const api = await start(t, { paypal })
  const key = await player(api)
  const { id } = await payment(api, key, { action: 'start', provider: 'paypal', product: 'gems60' })
  const confirmation = payment(api, key, { action: 'check', id })
  await waiting.promise
  const cancelled = await payment(api, key, { action: 'cancel', id })
  release.resolve()
  assert.equal(cancelled.status, 'cancelled')
  const result = await confirmation
  assert.equal(captures, 0)
  assert.equal(result.status, 'cancelled')
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 0)
})

test('a cancellation cannot discard an in-flight PayPal capture or its verified credit', async t => {
  const { paypalProvider } = require('../server/payments/paypal.cjs')
  const waiting = Promise.withResolvers()
  const release = Promise.withResolvers()
  const unit = { amount: { currencyCode: 'MYR', value: '6.00' } }
  let reads = 0
  const paypal = paypalProvider({
    async createOrder({ body }) {
      unit.customId = body.purchaseUnits[0].customId
      return { result: {
        id: 'ORDER1', links: [{ rel: 'approve', href: 'https://www.sandbox.paypal.com/checkoutnow' }],
      } }
    },
    async getOrder() {
      const status = ['APPROVED', 'CREATED', 'COMPLETED'][reads++]
      return { result: { id: 'ORDER1', intent: 'CAPTURE', status, purchaseUnits: [unit] } }
    },
    async captureOrder() {
      waiting.resolve()
      await release.promise
      unit.payments = { captures: [{ id: 'RECEIPT', status: 'COMPLETED', amount: unit.amount }] }
      return { result: { id: 'ORDER1' } }
    },
  })
  const api = await start(t, { paypal })
  const key = await player(api)
  const { id } = await payment(api, key, { action: 'start', provider: 'paypal', product: 'gems60' })
  const confirmation = payment(api, key, { action: 'check', id })
  await waiting.promise
  const cancel = await payment(api, key, { action: 'cancel', id })
  release.resolve()
  const result = await confirmation
  assert.equal(cancel.status, 'pending')
  assert.equal(result.status, 'paid')
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 60)
})

function paypalCaptureFailure(error = Object.assign(Error('UNPROCESSABLE_ENTITY'), {
  statusCode: 422,
  result: { name: 'UNPROCESSABLE_ENTITY', details: [{ issue: 'INSTRUMENT_DECLINED' }] },
})) {
  const { paypalProvider } = require('../server/payments/paypal.cjs')
  const state = { captures: 0, reads: 0, afterCapture: 'APPROVED' }
  state.provider = paypalProvider({
    async createOrder({ body }) {
      const id = 'ORDER-' + body.purchaseUnits[0].customId
      state.order = { ...body, id, status: 'APPROVED', payer: { address: { countryCode: 'MY' } } }
      state.order.purchaseUnits[0].payee = { merchantId: 'merchant' }
      return { result: {
        id, links: [{ rel: 'approve', href: 'https://www.paypal.com/checkoutnow?token=' + id }],
      } }
    },
    async getOrder({ id }) {
      assert.equal(id, state.order.id)
      state.reads++
      if (state.reads === state.failReadAt) throw Error('order temporarily unavailable')
      return { result: structuredClone(state.order) }
    },
    async captureOrder({ id }) {
      assert.equal(id, state.order.id)
      state.captures++
      state.order.status = state.afterCapture
      throw error
    },
  }, { live: true, merchantId: 'merchant' })
  return state
}

test('a confirmed PayPal instrument decline releases the checkout without crediting the farm', async t => {
  const paypal = paypalCaptureFailure()
  const api = await start(t, { paypal: paypal.provider })
  const buy = { action: 'start', provider: 'paypal', product: 'gems60' }
  for (const status of ['APPROVED', 'PAYER_ACTION_REQUIRED']) {
    paypal.afterCapture = status
    const key = await player(api)
    const { id } = await payment(api, key, buy)
    const check = { action: 'check', id }
    const reads = paypal.reads
    assert.equal((await payment(api, key, check)).status, 'declined')
    assert.ok(paypal.reads >= reads + 2, 'recheck the PayPal order after the decline')
    assert.equal((await payment(api, key, check)).status, 'declined')
    assert.equal((await payment(api, key, { action: 'check' })).status, 'none')
    assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 0)
    const retry = await payment(api, key, buy)
    assert.equal(retry.status, 'open')
    assert.notEqual(retry.id, id)
  }
  assert.equal(paypal.captures, 2)
})

test('a PayPal decline survives a failed order lookup without attempting a second capture', async t => {
  const paypal = paypalCaptureFailure()
  paypal.failReadAt = 2
  const api = await start(t, { paypal: paypal.provider })
  const key = await player(api)
  const buy = { action: 'start', provider: 'paypal', product: 'gems60' }
  const { id } = await payment(api, key, buy)
  const check = { action: 'check', id }
  assert.equal((await payment(api, key, check, 503)).error, 'unavailable')
  delete paypal.order.payer
  const retry = await payment(api, key, buy)
  assert.equal(retry.status, 'pending')
  assert.equal(retry.url, undefined)
  assert.equal((await payment(api, key, check)).status, 'declined')
  assert.equal(paypal.captures, 1)
  assert.equal((await payment(api, key, { action: 'check' })).status, 'none')
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 0)
  assert.notEqual((await payment(api, key, buy)).id, id)
})

test('a PayPal capture timeout keeps the checkout reserved until a late payment is credited once', async t => {
  const paypal = paypalCaptureFailure(Object.assign(Error('capture timed out'), { code: 'ETIMEDOUT' }))
  const api = await start(t, { paypal: paypal.provider })
  const key = await player(api)
  const buy = { action: 'start', provider: 'paypal', product: 'gems60' }
  const { id } = await payment(api, key, buy)
  const check = { action: 'check', id }
  assert.equal((await payment(api, key, check, 503)).error, 'unavailable')
  assert.equal((await payment(api, key, { action: 'cancel', id })).status, 'pending')
  delete paypal.order.payer
  assert.equal((await payment(api, key, check)).status, 'pending')
  const retry = await payment(api, key, buy)
  assert.equal(retry.status, 'pending')
  assert.equal(retry.url, undefined)
  assert.equal((await payment(api, key, { ...buy, product: 'gems200' }, 409)).error, 'in_progress')
  const before = await api.request(key, { action: 'load' })
  assert.equal(before.wallet.gems, 0)

  const unit = paypal.order.purchaseUnits[0]
  paypal.order.status = 'COMPLETED'
  unit.payments = { captures: [{ id: 'LATE-CAPTURE', status: 'COMPLETED', amount: unit.amount }] }
  assert.equal((await payment(api, key, { action: 'check' })).status, 'paid')
  assert.equal((await payment(api, key, check)).status, 'paid')
  assert.equal(paypal.captures, 1)
  const after = await api.request(key, { action: 'load' })
  assert.equal(after.wallet.gems, 60)
  assert.equal(after.version, before.version + 1)
  assert.equal(after.progress.market.records.length, 1)
})

test('a PayPal decline with only a custom ID waits for the capture status and never recaptures', async t => {
  const paypal = paypalCaptureFailure(Object.assign(Error('capture timed out'), { code: 'ETIMEDOUT' }))
  paypal.provider.notification = body => JSON.parse(body)
  const api = await start(t, { paypal: paypal.provider })
  const key = await player(api)
  const buy = { action: 'start', provider: 'paypal', product: 'gems60' }
  const { id } = await payment(api, key, buy)
  const check = { action: 'check', id }
  await payment(api, key, check, 503)
  const notify = async expected => {
    const response = await fetch(api.base + '/api/webhooks/paypal', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, cancel: true }),
    })
    assert.equal(response.status, expected, await response.text())
  }
  await notify(503)
  const unit = paypal.order.purchaseUnits[0]
  paypal.order.status = 'COMPLETED'
  unit.payments = { captures: [{ id: 'DECLINED-CAPTURE', status: 'DECLINED', amount: unit.amount }] }
  await notify(200)
  await notify(200)
  assert.equal((await payment(api, key, check)).status, 'declined')
  assert.equal((await payment(api, key, { action: 'check' })).status, 'none')
  assert.equal(paypal.captures, 1)
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 0)
})

test('a paid invoice is retried if the gateway is still reporting the previous period', async t => {
  const stripe = clubProvider()
  const api = await start(t, { stripe: stripe.provider })
  const key = await player(api)
  const order = await payment(api, key, { action: 'subscribe', provider: 'stripe', product: 'member' })
  const subscription = 'sub_late'
  const first = {
    status: 'paid', renewal: 'active', subscription, invoice: 'in_1', transaction: 'pi_1',
    paidUntil: Date.now() + 30 * 86400000,
  }
  stripe.subscriptions.set(order.id, first)
  await payment(api, key, { action: 'check' })
  const notify = async invoice => {
    const response = await fetch(api.base + '/api/webhooks/stripe', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription, invoice }),
    })
    await response.text()
    return response.status
  }

  assert.equal(await notify('in_2'), 503)
  const second = { ...first, invoice: 'in_2', transaction: 'pi_2', paidUntil: first.paidUntil + 30 * 86400000 }
  stripe.subscriptions.set(order.id, second)
  assert.equal(await notify('in_2'), 200)
  assert.equal(await notify('in_1'), 200)
  const load = await api.request(key, { action: 'load' })
  assert.equal(load.progress.club.month.paidUntil, second.paidUntil)
  assert.equal(load.progress.market.records.length, 2)
})

test('an active contract can be cancelled while its first payment is pending, without granting free time', async t => {
  const stripe = clubProvider()
  const api = await start(t, { stripe: stripe.provider })
  const key = await player(api)
  const { id } = await payment(api, key, { action: 'subscribe', product: 'member', provider: 'stripe' })
  const subscription = 'sub_pending'
  stripe.subscriptions.set(id, { status: 'pending', subscription, renewal: 'active' })
  const pending = await payment(api, key, { action: 'check', id })
  assert.equal(pending.status, 'pending')
  assert.equal(pending.club?.id, id)
  assert.equal(pending.club.paidUntil, 0)
  assert.ok(!(await api.request(key, { action: 'load' })).progress.club?.month)

  await payment(api, key, { action: 'cancelRenewal', id })
  assert.deepEqual(stripe.cancellations, [subscription])
  const paidUntil = Date.now() + 30 * 86400000
  stripe.subscriptions.set(id, { status: 'paid', subscription, transaction: 'pi_late', paidUntil, renewal: 'stopped' })
  await clubNotice(api, subscription)
  const result = await payment(api, key, { action: 'check' })
  assert.equal(result.club.renewal, 'stopped')
  assert.equal(result.club.paidUntil, paidUntil)
  assert.equal((await api.request(key, { action: 'load' })).progress.club.month.paidUntil, paidUntil)
})

test('a provider-reported refund on first inspection needs no separate notification to stop delivery', async t => {
  const paypal = gateway()
  paypal.provider.inspect = async () => ({
    status: 'reversed', transaction: 'REFUNDED-CAPTURE', reason: 'PAYMENT.CAPTURE.REFUNDED',
  })
  const api = await start(t, { paypal: paypal.provider })
  const key = await player(api)
  const purchase = { action: 'start', provider: 'paypal', product: 'gems200' }
  const { id } = await payment(api, key, purchase)
  const result = await payment(api, key, { action: 'check', id })
  assert.equal(result.onHold, true)
  assert.equal(result.status, 'review')
  assert.equal((await api.request(key, { action: 'load' })).wallet.gems, 0)
  await payment(api, key, purchase, 409)
})
