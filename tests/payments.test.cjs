const assert = require('node:assert/strict')
const Stripe = require('stripe')
const { stripeProvider } = require('../server/sandbox/stripe.cjs')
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
