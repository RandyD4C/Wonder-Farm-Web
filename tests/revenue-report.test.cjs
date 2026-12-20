const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const source = file => readFileSync(join(__dirname, '../src/admin', file), 'utf8')
const { report, demo } = new vm.Script(
  source('report.js') + '\n' + source('demo.js') + '\n;({ report: revenueReport, demo: demoRevenue })',
).runInNewContext()

const day = 86400000
const midnight = Date.UTC(2026, 11, 31, 16) // January 1 in Kuala Lumpur
const now = midnight + 135 * 60000
function data(receipts) {
  return { mode: 'live', now, since: midnight - 59 * day, receipts, orders: [], reviews: [], subscriptions: [] }
}
function charge(at, sen, player = 'WF-A') {
  return { id: 'paypal_' + at, order: 'order-' + at, player, provider: 'paypal', product: 'gems60', at, sen }
}

test('a Malaysian day starts at 16:00 UTC and hourly comparisons stop at the period boundary', () => {
  assert.equal(report.stamp(midnight - 1), '2026-12-31 23:59')
  assert.equal(report.stamp(midnight), '2027-01-01 00:00')
  assert.equal(report.midnight(now), midnight)
  const dataset = data([
    charge(midnight - day - 1, 800),
    charge(midnight - day, 100), charge(midnight - 1, 200, 'WF-B'),
    charge(midnight, 300), charge(now, 400), charge(now + 1, 500),
  ])
  const today = report.calculate(dataset, '1')
  const yesterday = report.calculate(dataset, 'yesterday')
  assert.equal(today.start, midnight)
  assert.equal(yesterday.end, midnight)
  assert.equal(today.current.sen, 700)
  assert.equal(today.current.players, 1)
  assert.equal(today.current.series.length, 24)
  assert.equal(today.current.series[0].sen, 300)
  assert.equal(today.current.series[2].sen, 400)
  assert.equal(today.previous.sen, 300)
  assert.equal(today.previous.players, 2)
  assert.equal(yesterday.current.sen, today.previous.sen)
  assert.equal(yesterday.current.series[23].sen, 200)
  assert.equal(yesterday.previous.sen, 800)
})

test('renewals sharing an order are independent receipts and reviews never count as extra sales', () => {
  const club = { product: 'member', order: 'contract' }
  const first = { ...charge(now - 30 * day, 1290), ...club }
  const renewal = { ...charge(now, 1290), ...club }
  const dataset = data([first, renewal, charge(midnight, 600)])
  dataset.reviews = [
    { id: renewal.id, order: club.order, at: now, sen: 1290, reason: 'CUSTOMER.DISPUTE.CREATED' },
    { id: 'paypal_unmatched', at: now, sen: null, reason: 'PAYMENT.CAPTURE.REFUNDED' },
  ]
  dataset.orders = [{ ...charge(midnight + 1, 600, 'WF-B'), status: 'pending' },
    { ...charge(midnight + 2, 600, 'WF-C'), status: 'declined' }]
  const result = report.calculate(dataset, 30)
  assert.equal(result.previous.sen, 1290)
  assert.equal(result.current.sen, 1890)
  assert.equal(result.current.count, 2)
  assert.equal(result.current.players, 1)
  assert.equal(result.reviews.length, 2)
  assert.equal(result.orders.length, 4)
  assert.equal(result.receipts[0].status, 'flagged')
  assert.equal(result.receipts[0].reason, 'CUSTOMER.DISPUTE.CREATED')
  assert.equal(result.receipts[1].status, 'paid')
  assert.equal(result.players[0].sen, 1890)
  assert.equal(result.products[0].product, 'member')
  assert.equal(result.products[0].count, 1)
  assert.equal(result.current.series[29].players, 1)
})

test('current Club access follows exact expiry even after stopping renewal', () => {
  const dataset = data([])
  dataset.subscriptions = [
    { id: 'cancelled', renewal: 'stopped', paidUntil: now + 1 },
    { id: 'due', renewal: 'active', paidUntil: now },
    { id: 'unpaid', renewal: 'active', paidUntil: 0 },
  ]
  const result = report.calculate(dataset, 'yesterday')
  assert.equal(result.fees, null)
  assert.equal(result.net, null)
  assert.deepEqual(Array.from(result.active, row => row.id), ['cancelled'])
  assert.deepEqual(Array.from(result.subscriptions, row => row.status), ['valid', 'expired', 'waiting'])
  assert.equal(result.current.sen, 0)
})

test('an unknown fee suppresses fee and net totals instead of estimating a settlement', () => {
  const dataset = data([charge(midnight, 600), { ...charge(now, 1800), fee: 270 }])
  const missing = report.calculate(dataset, 7)
  assert.equal(missing.current.sen, 2400)
  assert.equal(missing.fees, null)
  assert.equal(missing.net, null)
  dataset.receipts[0].fee = 0
  const known = report.calculate(dataset, 7)
  assert.equal(known.fees, 270)
  assert.equal(known.net, 2130)
})

test('the local demo reconciles product, player, day and prior-period totals without network access', () => {
  const dataset = demo(now)
  assert.equal(dataset.mode, 'demo')
  assert.equal(dataset.since, midnight - 59 * day)
  assert.equal(new Set(dataset.receipts.map(row => row.id)).size, dataset.receipts.length)
  assert.ok(dataset.receipts.every(row => row.at >= dataset.since && row.at <= now))
  const result = report.calculate(dataset, 30)
  const sum = rows => rows.reduce((total, row) => total + row.sen, 0)
  assert.equal(result.current.sen + result.previous.sen, sum(dataset.receipts))
  assert.equal(result.current.series.length, 30)
  assert.equal(sum(result.current.series), result.current.sen)
  assert.equal(sum(result.products), result.current.sen)
  assert.equal(sum(result.players), result.current.sen)
  assert.equal(result.players.length, result.current.players)
  assert.ok(result.fees > 0)
  assert.equal(result.net, result.current.sen - result.fees)
})

test('CSV escapes formulas after whitespace or controls and keeps quotes, commas and Chinese text intact', () => {
  const csv = report.csv([['=12', '  +7', '\t-1', '\u0000@name'], ['庄园月卡', 'a,"b"\nc', 1290, null]])
  assert.equal(csv, '\ufeff"\'=12","\'  +7","\'\t-1","\'\u0000@name"\r\n"庄园月卡","a,""b""\nc","1290",""\r\n')
})
