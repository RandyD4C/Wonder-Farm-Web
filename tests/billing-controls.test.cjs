const assert = require('node:assert/strict')
const { integration: test, register, start, saveCommand } = require('./firebase.cjs')
const { firebase } = require('../server/firebase.cjs')
const { controls } = require('../server/payments/controls.cjs')
const { openStore } = require('../server/store.cjs')
const { openPayments } = require('../server/payments/orders.cjs')

const profile = { name: 'Fern', avatar: 1, best: null, album: [0, 0, 0, 0] }
const path = '/api/admin/billing'
const shop = '/api/payments'
const help = '/api/payment-help'
const get = { action: 'get' }
const check = { action: 'check' }
const buy = { action: 'start', provider: 'paypal', product: 'gems60' }
const save = { action: 'save', version: 0, audience: 'allowlist', players: [], products: ['gems60'], supportEmail: '' }

async function setup(t) {
  const editor = await register()
  const reader = await register()
  const player = await register()
  const other = await register()
  const previous = [process.env.REVENUE_ADMIN_UIDS, process.env.BILLING_ADMIN_UIDS]
  let api
  const calls = []
  const paypal = {
    async cancelRenewal() {},
    async create(order) {
      calls.push(order.id)
      return { external: 'test-' + order.id, url: 'https://www.sandbox.paypal.com/' + order.id }
    },
    async inspect(order, cancel) {
      return cancel ? { status: 'cancelled' } : { status: 'paid', transaction: 'sale-' + order.id }
    },
  }
  try {
    process.env.REVENUE_ADMIN_UIDS = [editor.localId, reader.localId].join(',')
    process.env.BILLING_ADMIN_UIDS = [editor.localId, other.localId].join(',')
    api = await start(t, { paypal })
  } finally {
    for (const [i, key] of ['REVENUE_ADMIN_UIDS', 'BILLING_ADMIN_UIDS'].entries()) {
      if (previous[i] == null) delete process.env[key]
      else process.env[key] = previous[i]
    }
  }
  async function post(user, route, command, status = 200) {
    const r = await fetch(api.base + route, {
      method: 'POST', headers: { Authorization: 'Bearer ' + user.idToken, 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
    })
    const data = await r.json()
    assert.equal(r.status, status, route + ' ' + command.action + ' ' + data.error)
    return data
  }
  const { id } = await api.request(player.idToken, saveCommand(profile))
  await api.request(other.idToken, saveCommand(profile))
  return { api, player, other, reader, editor, id, post, paypal, calls }
}

test('billing edits require both roles, a current version and verified player codes', async t => {
  const { editor, reader, player, other, post, id } = await setup(t)
  assert.equal((await post(reader, path, get)).editable, false)
  await post(reader, path, save, 403)
  await post(player, path, get, 403)
  await post(other, path, save, 403)
  await post(editor, path, { ...save, paypal: 'live' }, 400)
  for (const change of [
    { products: ['gift'] }, { products: ['gems60', 'gems60'] }, { players: ['*'] },
    { players: [id, id] }, { audience: 'everyone' }, { supportEmail: 'x@example.org\nbcc:test' },
  ]) await post(editor, path, { ...save, ...change }, 400)
  assert.equal((await post(editor, path, { ...save, players: ['ZZZZZZZZ'] }, 409)).error, 'unknown_player')
  const stored = await post(editor, path, { ...save, players: [id] })
  assert.equal(stored.editable, true)
  assert.equal(stored.version, 1)
  assert.equal(stored.history[0].playerCount, 1)
  assert.ok(!JSON.stringify(stored).includes(editor.localId))
  assert.equal((await post(editor, path, save, 409)).error, 'conflict')
  const { db, auth } = firebase()
  assert.equal((await db.doc('testSettings/paypal/changes/1').get()).get('actor'), editor.localId)
  await auth.updateUser(editor.localId, { disabled: true })
  await post(editor, path, get, 401)
})

test('per-farm PayPal offers and reservation checks enforce all toggles even with a stale client', async t => {
  const { api, editor, player, other, id, post, paypal, calls } = await setup(t)
  const policy = { ...save, players: [id] }
  await post(editor, path, policy)
  const cfg = await (await fetch(api.base + '/api/config')).json()
  assert.ok(!JSON.stringify(cfg).includes(id))
  const view = await post(player, shop, check)
  assert.deepEqual(view.options.products.gems60, ['paypal'])
  assert.deepEqual(view.options.products.gems200, [])
  assert.deepEqual((await post(other, shop, check)).options.methods, [])
  assert.ok(!JSON.stringify(view).includes(id))
  await post(other, shop, buy, 409)
  await post(other, shop, { ...buy, uid: player.localId }, 400)
  for (const product of ['gems200', 'gems360', 'gems880', 'pass', 'member']) {
    await post(player, shop, { ...buy, product, action: product === 'member' ? 'subscribe' : 'start' }, 409)
  }
  assert.equal(calls.length, 0)
  const open = await post(player, shop, buy)
  assert.equal(open.status, 'open')
  await post(editor, path, { ...policy, audience: 'closed', version: 1 })
  await post(player, shop, buy, 409)
  assert.equal((await post(player, shop, { ...check, id: open.id })).status, 'paid')
  assert.equal((await api.request(player.idToken, { action: 'load' })).wallet.gems, 60)
  assert.equal(calls.length, 1)
  await post(editor, path, { ...save, version: 2, audience: 'all', products: ['member'] })
  const member = (await post(other, shop, check)).options
  assert.deepEqual(member.products.member, ['paypal'])
  assert.deepEqual(member.products.gems60, [])
  assert.deepEqual(member.subscriptions, ['paypal'])
  await post(editor, path, { ...save, version: 3, audience: 'all', products: ['pass'] })
  const pass = (await post(other, shop, check)).options
  assert.deepEqual(pass.products.pass, ['paypal'])
  assert.deepEqual(pass.subscriptions, [])
  paypal.paused = true
  assert.deepEqual((await post(player, shop, check)).options.methods, [])
  await post(player, shop, { ...buy, product: 'pass' }, 409)
  assert.equal((await post(editor, path, get)).paypal, 'paused')
})

test('live PayPal defaults closed and cannot be enabled by sandbox settings or override a provider pause', async t => {
  const { editor, player, id, paypal, post, calls } = await setup(t)
  const { db } = firebase()
  const uid = player.localId
  const providers = { paypal, stripe: { cancelRenewal() {} } }
  const live = controls(db, providers, true)
  const billing = openPayments(db, openStore(db).paymentFarm, providers, true)
  await post(editor, path, { ...save, audience: 'all' })
  assert.equal((await live.admin(editor.localId, true, get)).audience, 'closed')
  await assert.rejects(billing.execute(uid, buy, 'https://example.com'), /unavailable_product/)
  assert.deepEqual((await live.choices(uid)).products.gems60, ['stripe'])
  await live.admin(editor.localId, true, { ...save, players: [id] })
  assert.deepEqual((await live.choices(uid)).products.gems60, ['paypal', 'stripe'])
  assert.deepEqual((await live.choices(uid)).products.member, ['stripe'])
  assert.deepEqual((await live.choices(uid)).products.gift, [])
  paypal.paused = true
  await assert.rejects(billing.execute(uid, buy, 'https://example.com'), /unavailable_product/)
  assert.equal(calls.length, 0)
  paypal.paused = false
  assert.equal((await billing.execute(uid, buy, 'https://example.com')).status, 'open')
  assert.equal(calls.length, 1)
})

test('a stale checkout without an approval URL cannot create a session after its SKU closes', async t => {
  const { editor, player, paypal, post, calls } = await setup(t)
  paypal.create = async () => {
    calls.push('attempt')
    throw Error('no session')
  }
  const order = await post(player, shop, buy)
  assert.equal(order.status, 'unavailable')
  await post(editor, path, { ...save, audience: 'all', products: ['pass'] })
  assert.equal((await post(player, shop, check)).status, 'unavailable')
  assert.deepEqual(calls, ['attempt'])
  assert.equal((await post(player, shop, { action: 'cancel', id: order.id })).status, 'cancelled')
  const policy = controls(firebase().db, { paypal }, false)
  const results = await Promise.allSettled([1, 2].map(() =>
    policy.admin(editor.localId, true, { ...save, version: 1 })))
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1)
  assert.equal(results.find(result => result.status === 'rejected').reason.message, 'conflict')
  assert.deepEqual((await post(player, shop, check)).options.methods, [])
})

test('order help is private and idempotent while paused, with audited replies and no financial writes', async t => {
  const { editor, reader, player, other, paypal, id, post } = await setup(t)
  const { db } = firebase()
  const order = await post(player, shop, buy)
  const ref = db.doc('testOrders/' + order.id)
  const before = (await ref.get()).data()
  paypal.paused = true
  await post(editor, path, { ...save, players: [id], supportEmail: 'shop@example.com' })
  const report = { action: 'report', id: order.id, reason: 'missing' }
  await post(other, help, report, 404)
  await post(player, help, { ...report, reason: 'credit' }, 400)
  await post(player, help, { ...report, uid: other.localId }, 400)
  assert.deepEqual((await post(other, help, { action: 'orders' })).orders, [])
  const [a, b] = await Promise.all([post(player, help, report), post(player, help, report)])
  assert.deepEqual(a, b)
  const reply = { action: 'reply', id: order.id, updated: a.ticket.updated, reply: 'Please check the original order.' }
  await post(reader, path, reply, 403)
  await post(editor, path, { ...reply, reply: '  ' }, 400)
  const view = await post(editor, path, reply)
  assert.equal(view.tickets.length, 1)
  assert.equal(view.tickets[0].status, 'answered')
  await post(editor, path, reply, 409)
  const result = await post(player, help, { action: 'orders' })
  assert.equal(result.supportEmail, 'shop@example.com')
  assert.equal(result.orders[0].ticket.reply, reply.reply)
  assert.equal(result.orders[0].id, order.id)
  assert.ok(!JSON.stringify(result).includes(player.localId))
  assert.ok(!JSON.stringify(result).includes('https://'))
  assert.equal((await post(player, help, { ...report, reason: 'refund' })).ticket.status, 'open')
  assert.equal((await db.collection('testTickets/' + order.id + '/events').get()).size, 3)
  assert.deepEqual((await ref.get()).data(), before)
  assert.equal((await db.collection('testReceipts').get()).size, 0)
})
