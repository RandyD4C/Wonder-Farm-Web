const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const source = ['farm/mutations.js', 'social/exchange.js']
  .map(file => readFileSync(join(__dirname, '../src', file), 'utf8')).join('\n')
const script = new vm.Script(source + '\n;({createExchange, createPracticeMarket, exchangeGood, exchangeName})')
const me = 'ABCDEFGH'
const egg = { n: 10, v: 65 }
const berry = { n: 1, k: 0, region: 3, mass: 1, v: 150 }
const stored = { ...egg, name: '鸡蛋', id: 6 }
const initial = () => ({
  cash: 160, journal: { revision: 9 }, port: { store: [{ ...stored }], serial: 7, harvests: 1 },
  book: { '0-0': 1 }, records: [{ w: 3.28 }], trophies: {},
  mutations: { entries: {}, trialUsed: false },
})
const copy = x => JSON.parse(JSON.stringify(x))
const lost = new Error('lost response')
const gone = { ok: false, error: 'gone' }

// Model localStorage by serializing each successful write. A reload starts
// from that snapshot alone, without retaining the old pending object.
function browser(farm = initial(), responses = [], failWrite = 0) {
  const api = script.runInNewContext({
    mods: ['', '', '雷电', '冰晶', '月光', '星尘'], kinds: ['普通', '巨型'],
    fruitRows: [['西瓜'], [], [], ['星纹瓜', '月光莓']], recipes: [['日落蜜酱']],
    fruitEN: [['Melon']], qualityEN: ['Normal', 'Giant'],
    tName: n => ['鸡蛋', '牛奶'][n - 10], s: farm, P: farm.port,
  })
  const requests = [], writes = []
  let serial = farm.journal.revision
  const exchange = api.createExchange(farm, {
    freshId: () => (++serial).toString(16).padStart(32, '0'),
    persist: next => {
      if (writes.length + 1 === failWrite) throw Error('storage')
      writes.push(copy(next))
    },
    async request(target) {
      requests.push(copy(target))
      const result = { me, mine: [], offers: [], purchases: [], receipt: null }
      if (target.op === 'browse') return result
      const reply = responses.shift()
      if (reply instanceof Error) throw reply
      assert.ok(reply, 'unexpected request')
      result.receipt = { rid: target.rid, id: target.id, ...reply }
      return result
    },
  })
  return { api, farm, exchange, writes, requests }
}

test('unaffordable purchases, invalid prices and missing stock fail before reserving or sending', async () => {
  const { farm, exchange, writes, requests } = browser()
  await assert.rejects(exchange.trade(me, 'buy', { id: 3, price: 161 }), /cash/)
  await assert.rejects(exchange.trade(me, 'post', { id: 50, price: 80 }), /missing/)
  for (const price of [0, -30, '20', 2.5, 100000000]) {
    await assert.rejects(exchange.trade(me, 'post', { id: 6, price }), /price/)
  }
  assert.deepEqual(farm, initial())
  assert.deepEqual(writes, [])
  assert.deepEqual(requests, [])
})

test('a purchase credits a fresh warehouse ID without granting a harvest, album entry or record', async () => {
  const { farm, exchange, requests, writes } = browser(initial(), [{ ok: true, good: berry }])
  const { journal, port } = farm
  await exchange.trade(me, 'buy', { id: 99, price: 100 })
  assert.equal(writes[0].cash, 60)
  assert.deepEqual(writes[0].pendingTrade, { me, target: requests[0] })
  assert.equal(farm.port, port)
  assert.equal(farm.journal, journal)
  const expected = initial()
  expected.cash = 60
  expected.journal.revision += 2
  expected.port.serial++
  expected.port.store.push({ ...berry, id: 7, name: '月光莓' })
  assert.deepEqual(copy(farm), expected)
  assert.deepEqual({ pendingTrade: null, ...writes[1] }, { ...expected, pendingTrade: null })
})

test('a lost purchase blocks a second trade, resumes with the same ID and delivers once or refunds', async () => {
  for (const reply of [{ ok: true, good: egg }, gone]) {
    const a = browser(initial(), [lost])
    await assert.rejects(a.exchange.trade(me, 'buy', { id: 8, price: 160 }), /lost response/)
    await assert.rejects(a.exchange.trade(me, 'buy', { id: 8, price: 160 }), /pending/)
    assert.equal(a.requests.length, 1)
    assert.equal(a.writes[0].cash, 0)
    const b = browser(a.writes[0], [reply])
    await b.exchange.read()
    await b.exchange.read()
    assert.deepEqual(b.requests, [{ op: 'browse' }, a.requests[0], { op: 'browse' }])
    assert.equal(b.farm.cash, reply.ok ? 0 : 160)
    assert.equal(b.farm.port.store.length, reply.ok ? 2 : 1)
    assert.equal(b.farm.pendingTrade, undefined)
  }
})

test('posting reserves the original item privately and rolls it back after a failed retry', async () => {
  const a = browser(initial(), [lost])
  await assert.rejects(a.exchange.trade(me, 'post', { id: 6, price: 55 }), /lost response/)
  assert.equal(a.farm.port.store.length, 0)
  assert.deepEqual(a.requests[0].good, egg)
  assert.deepEqual(a.writes[0].pendingTrade.item, stored)
  const b = browser(a.writes[0], [{ ok: false, error: 'limit' }])
  await b.exchange.read()
  await b.exchange.read()
  assert.deepEqual(b.requests[1], a.requests[0])
  assert.deepEqual(copy(b.farm.port), initial().port)
  assert.equal(b.farm.pendingTrade, undefined)
})

test('storage failures prevent transmission or leave the original reservation recoverable', async () => {
  const a = browser(initial(), [], 1)
  await assert.rejects(a.exchange.trade(me, 'post', { id: 6, price: 99 }), /storage/)
  assert.deepEqual(a.requests, [])
  assert.deepEqual(a.farm, initial())

  const reply = { ok: true, good: egg }
  const b = browser(initial(), [reply], 2)
  await assert.rejects(b.exchange.trade(me, 'buy', { id: 42, price: 20 }), /storage/)
  assert.deepEqual(copy(b.farm), b.writes[0])
  assert.deepEqual(b.farm.port, initial().port)
  const c = browser(b.writes[0], [reply])
  await c.exchange.read()
  assert.equal(c.farm.cash, 140)
  assert.equal(c.farm.port.store.length, 2)
  assert.deepEqual(c.requests[1], b.requests[0])
})

test('wrong receipts and a changed account cannot release another player’s reservation', async () => {
  const a = browser(initial(), [{ ...gone, rid: '0'.repeat(32) }])
  await assert.rejects(a.exchange.trade(me, 'buy', { id: 1, price: 99 }), /pending/)
  assert.equal(a.farm.cash, 61)
  const disk = a.writes[0]
  disk.pendingTrade.me = 'DEFGHJKL'
  const b = browser(disk)
  await assert.rejects(b.exchange.read(), /changed/)
  assert.deepEqual(b.requests, [{ op: 'browse' }])
  assert.deepEqual(b.writes, [])
})

test('withdrawal and claim retries credit the warehouse or wallet only once', async () => {
  for (const op of ['cancel', 'claim']) {
    const a = browser(initial(), [{ ok: true, id: 31 }, lost])
    await a.exchange.trade(me, 'post', { id: 6, price: 123 })
    assert.equal(a.farm.port.store.length, 0)
    await assert.rejects(a.exchange.trade(me, op, { id: 31 }), /lost response/)
    const reply = op === 'cancel' ? { ok: true, good: egg } : { ok: true, coins: 123 }
    const b = browser(a.writes.at(-1), [reply, gone])
    await b.exchange.read()
    assert.deepEqual(b.requests[1], a.requests[1])
    await b.exchange.trade(me, op, { id: 31 })
    assert.notEqual(b.requests[2].rid, a.requests[1].rid)
    assert.equal(b.farm.cash, op === 'cancel' ? 160 : 283)
    assert.deepEqual(copy(b.farm.port.store), op === 'cancel' ? [{ ...stored, id: 7 }] : [])
    assert.equal(b.farm.pendingTrade, undefined)
  }
})

test('mutation zero survives harvest, listing, buyer storage and resale without granting discoveries', async () => {
  const good = { n: 0, k: 1, region: 0, mass: 3.28, mods: [2], mutation: 0, v: 1845 }
  const name = '日焰雷电巨型西瓜'
  const seller = browser(initial(), [{ ok: true, id: 12 }])
  const orders = readFileSync(join(__dirname, '../src/port/orders.js'), 'utf8')
  const { stash, goodPic } = vm.runInNewContext(orders + '\n;({stash,goodPic})', {
    s: seller.farm, nameOf: () => name, plotIcon: (...args) => args,
  })
  stash({ n: 0, kind: 1, region: 0, w: 3.28, mods: [2], mutation: 0, value: 1845 })
  assert.deepEqual(goodPic(seller.farm.port.store.at(-1)), [0, 1, 0, 0])
  await seller.exchange.trade(me, 'post', { id: 7, price: 100 })
  assert.deepEqual(seller.requests[0].good, good)
  const buyer = browser(initial(), [{ ok: true, good }, { ok: true, id: 13 }])
  await buyer.exchange.trade(me, 'buy', { id: 12, price: 100 })
  const received = buyer.farm.port.store.at(-1)
  assert.deepEqual(copy(received), { ...good, id: 7, name })
  assert.equal(buyer.api.exchangeName(received, true), 'Sunflare Electric Giant Melon')
  assert.equal(buyer.farm.port.harvests, 1)
  assert.deepEqual(buyer.farm.book, initial().book)
  assert.deepEqual(buyer.farm.mutations, initial().mutations)
  await buyer.exchange.trade(me, 'post', { id: 7, price: 150 })
  assert.deepEqual(buyer.requests[1].good, good)
})

test('legacy moon berries keep their fruit name separate from weather prefixes', () => {
  const { api } = browser()
  const ordinary = api.exchangeGood({ ...berry, name: '月光莓', id: 20 })
  const moon = api.exchangeGood({ ...berry, v: 225, name: '月光月光莓', id: 21 })
  const two = api.exchangeGood({ ...berry, v: 300, name: '星尘月光月光莓', id: 22 })
  assert.deepEqual(copy(ordinary.mods ?? []), [])
  assert.deepEqual(copy(moon.mods), [4])
  assert.deepEqual(copy(two.mods), [5, 4])
  assert.equal(api.exchangeName(ordinary), '月光莓')
  assert.equal(api.exchangeName(moon), '月光月光莓')
  assert.equal(api.exchangeName(two), '星尘月光月光莓')
  const jar = api.exchangeGood({ n: 6, name: '特酿日落蜜酱', v: 648, id: 23 })
  assert.deepEqual(copy(jar), { n: 6, v: 648, special: true })
  assert.equal(api.exchangeName(jar), '特酿日落蜜酱')
})

test('practice buying, reselling, simulating a sale and collecting stay in a separate session', () => {
  const { api, farm, writes, requests } = browser()
  const practice = api.createPracticeMarket()
  const original = copy(practice.wallet)
  const offer = practice.read().offers[0]
  assert.equal(offer.good.v, Math.round(150 * 15 * 0.96 * 1.25))
  assert.equal(practice.read().offers.find(row => row.good.k === 1).good.v, Math.round(100 * 2 * 3.28))
  practice.trade('buy', { id: offer.id })
  assert.equal(practice.wallet.cash, original.cash - offer.price)
  const posted = practice.trade('post', { id: practice.wallet.store.at(-1).id, price: 500 })
  assert.equal(posted.mine[0].good.mutation, 0)
  const id = posted.mine[0].id
  practice.trade('simulate', { id })
  practice.trade('claim', { id })
  assert.throws(() => practice.trade('claim', { id }), /gone/)
  assert.equal(practice.wallet.cash, original.cash - offer.price + 500)
  assert.deepEqual(copy(api.createPracticeMarket().wallet), original)
  assert.deepEqual(farm, initial())
  assert.deepEqual(writes, [])
  assert.deepEqual(requests, [])
})
