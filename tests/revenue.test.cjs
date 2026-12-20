const assert = require('node:assert/strict')
const { integration: test, register, start } = require('./firebase.cjs')
const { firebase } = require('../server/firebase.cjs')
const { readRevenue } = require('../server/revenue.cjs')

const path = '/api/admin/revenue'
const overview = { action: 'overview' }
const day = 86400000

async function reporting(t, admins) {
  const previous = process.env.REVENUE_ADMIN_UIDS
  try {
    if (admins) process.env.REVENUE_ADMIN_UIDS = admins
    else delete process.env.REVENUE_ADMIN_UIDS
    return await start(t)
  } finally {
    if (previous === undefined) delete process.env.REVENUE_ADMIN_UIDS
    else process.env.REVENUE_ADMIN_UIDS = previous
  }
}

async function request(api, token, status, body = overview, headers = {}) {
  const result = await fetch(api.base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }), ...headers },
    body: JSON.stringify(body),
  })
  assert.equal(result.status, status)
  assert.equal(result.headers.get('cache-control'), 'no-store')
  return result.json()
}

test('revenue reports require a current account on the server allowlist, even with billing disabled', async t => {
  const admin = await register()
  const other = await register()
  const locked = await reporting(t)
  assert.deepEqual(await request(locked, admin.idToken, 403), { error: 'forbidden' })

  const api = await reporting(t, 'first, ' + admin.localId + ' , ')
  const config = await (await fetch(api.base + '/api/config')).text()
  assert.ok(!config.includes(admin.localId))
  assert.equal((await fetch(api.base + path)).status, 405)
  assert.equal((await fetch(api.base + '/server/revenue.cjs')).status, 404)
  await request(api, null, 401)
  await request(api, 'invalid', 401)
  await request(api, other.idToken, 403, { action: 'overview', uid: admin.localId })
  await request(api, admin.idToken, 403, overview, { Origin: 'https://other.example' })
  await request(api, admin.idToken, 400, { action: 'overview', mode: 'live' })
  await request(api, admin.idToken, 400, { action: 'refund' })
  const data = await request(api, admin.idToken, 200)
  assert.equal(data.mode, 'sandbox')
  assert.deepEqual(data.receipts, [])
  await firebase().auth.updateUser(admin.localId, { disabled: true })
  await request(api, admin.idToken, 401)
})

test('report requests have a separate per-user budget from the farm', async t => {
  const admin = await register()
  const api = await reporting(t, admin.localId)
  for (let i = 0; i < 6; i++) await request(api, admin.idToken, 200)
  assert.deepEqual(await request(api, admin.idToken, 429), { error: 'limit' })
  await api.request(admin.idToken, { action: 'load', offset: -480 })
})

test('a report separates test payments from live, counts each renewal and omits private fields', async t => {
  const admin = await register()
  const api = await reporting(t, admin.localId)
  const { db } = firebase()
  const uid = 'private-farmer'
  const now = Date.now() - 1000
  const paidUntil = now + 30 * day
  const order = { uid, product: 'member', provider: 'paypal', sen: 1290, created: now - 31 * day }
  const charge = { uid, order: 'club', product: 'member', currency: 'MYR', sen: 1290 }
  const club = { id: 'club', provider: 'paypal', sen: 1290, paidUntil, renewal: 'active' }
  const batch = db.batch()
  batch.set(db.doc('testOrders/club'), { ...order, status: 'paid', subscription: 'private-contract' })
  batch.set(db.doc('testOrders/waiting'), { ...order, status: 'open', url: 'private-link', capturing: true })
  batch.set(db.doc('testReceipts/paypal_a'), { ...charge, at: now - 30 * day, paidUntil: now })
  batch.set(db.doc('testReceipts/paypal_b'), { ...charge, at: now, paidUntil, invoice: 'private-invoice' })
  batch.set(db.doc('testCheckouts/' + uid), { club, holds: ['private-hold'] })
  batch.set(db.doc('testCheckouts/other'), { id: 'waiting' })
  batch.set(db.doc('testReviews/paypal_b'), {
    at: now, reason: 'CUSTOMER.DISPUTE.CREATED', uid, order: 'club', events: ['private-event'],
  })
  batch.set(db.doc('paymentReceipts/stripe_live'), { ...charge, sen: 600, product: 'gems60', at: now })
  batch.set(db.doc('paymentCheckouts/owner'), { club })
  batch.set(db.doc('paymentOrders/abandoned'), { ...order, status: 'cancelled' })
  batch.set(db.doc('paymentReviews/stripe_live'), { at: now, reason: 'charge.refunded' })
  await batch.commit()

  const report = await request(api, admin.idToken, 200)
  assert.ok(!JSON.stringify(report).includes('private-'))
  assert.equal(report.receipts.length, 2)
  assert.equal(report.receipts.reduce((n, item) => n + item.sen, 0), 2580)
  const player = report.receipts[0].player
  assert.match(player, /^WF-[0-9A-F]{10}$/)
  assert.deepEqual(report.receipts[0], {
    id: 'paypal_b', order: 'club', player, product: 'member', provider: 'paypal', at: now, sen: 1290, paidUntil,
  })
  assert.deepEqual(report.orders, [{
    id: 'waiting', player, product: 'member', provider: 'paypal', at: order.created, sen: 1290, status: 'pending',
  }])
  assert.deepEqual(report.subscriptions, [{ ...club, player }])
  assert.deepEqual(report.reviews, [{
    id: 'paypal_b', order: 'club', player, reason: 'CUSTOMER.DISPUTE.CREATED', at: now,
    provider: 'paypal', product: 'member', sen: 1290,
  }])
  const live = await readRevenue(db, false)
  assert.equal(live.mode, 'live')
  assert.deepEqual(live.receipts.map(row => row.id), ['stripe_live'])
  assert.deepEqual(live.orders.map(row => row.id), ['abandoned'])
  assert.deepEqual(live.reviews.map(row => row.id), ['stripe_live'])
  assert.equal(live.subscriptions.length, 1)
  assert.notEqual(live.subscriptions[0].player, player)
})

test('the Malaysian 60-day window excludes older sales even if a recent review references them', async () => {
  const { db } = firebase()
  const now = Date.UTC(2026, 11, 31, 16, 1)
  const since = Date.UTC(2026, 11, 31, 16) - 59 * day
  const charge = { order: 'order', uid: 'buyer', product: 'gems200', currency: 'MYR', sen: 1800 }
  const batch = db.batch()
  batch.set(db.doc('testReceipts/paypal_old'), { ...charge, at: since - 1 })
  batch.set(db.doc('testReceipts/paypal_first'), { ...charge, at: since })
  batch.set(db.doc('testReceipts/paypal_future'), { ...charge, at: now + 1 })
  batch.set(db.doc('testReviews/paypal_old'), { reason: 'PAYMENT.CAPTURE.REFUNDED', at: now })
  batch.set(db.doc('testReviews/paypal_early'), { reason: 'CUSTOMER.DISPUTE.CREATED', at: since })
  batch.set(db.doc('testReviews/paypal_prior'), { reason: 'PAYMENT.CAPTURE.REVERSED', at: since - 1 })
  await batch.commit()
  const result = await readRevenue(db, true, now)
  assert.equal(result.since, since)
  assert.deepEqual(result.receipts.map(row => row.id), ['paypal_first'])
  assert.deepEqual(result.reviews.map(row => row.sen), [1800, null])
  assert.equal(result.reviews[1].player, null)
  assert.equal(result.reviews[1].order, null)
})

test('an oversized review set fails the entire report instead of truncating it', async () => {
  const { db } = firebase()
  const at = Date.now()
  for (let i = 0; i < 1001; i += 500) {
    const batch = db.batch()
    for (let j = i; j < Math.min(i + 500, 1001); j++) {
      batch.set(db.doc('testReviews/paypal_' + j), { at, reason: 'CUSTOMER.DISPUTE.CREATED' })
    }
    await batch.commit()
  }
  await assert.rejects(readRevenue(db, true), { message: 'report_too_large', status: 503 })
})
