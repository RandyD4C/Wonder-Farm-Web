const { test } = require('node:test')
const assert = require('node:assert/strict')
const { baseline, verify } = require('../server/authority.cjs')
const { game } = require('../server/game.cjs')
const { goods } = require('../server/goods.cjs')

const now = Date.UTC(2026, 11, 20, 8)
const fruit = { n: 0, k: 0, region: 0, mass: 1, v: 100, mods: [] }
function warehouse(stock) {
  const state = baseline(null, null, now)
  const rules = game(state)
  for (const q of stock) rules.P.store.push({ ...q, id: rules.P.serial++ })
  return { state, rules, sale: goods(state, rules).sellBatch }
}

test('a default sale leaves unusual fruit and crafted batches alone, including the first mutation', () => {
  const { rules } = warehouse([
    fruit, { ...fruit, n: 5 }, { ...fruit, k: 1 }, { ...fruit, k: 2 }, { ...fruit, mutation: 0 },
    { ...fruit, mods: [2] }, { n: 6, v: 500 }, { n: 9, v: 302 }, { n: 11, v: 150 }, { n: 12, v: 42 },
    { n: 13, v: 80 }, { n: 14, v: 172 }, { n: 15, v: 280 },
  ])
  assert.deepEqual(rules.P.store.filter(rules.storage.ordinary).map(q => q.id), [1, 9, 10])
})

test('a contract keeps its local fruit and the ingredients for missing products until the products are stored', () => {
  const { rules } = warehouse([
    fruit, { ...fruit, region: 1, v: 130 }, { ...fruit, n: 2 }, { n: 12, v: 42 },
    { ...fruit, region: 2, v: 180 },
  ])
  const needs = [{ n: 0, region: 0 }, { n: 6 }, { n: 14 }]
  const sellable = () => rules.storage.quote(new Set(rules.P.store.map(q => q.id)), needs).items.map(q => q.id)
  assert.deepEqual(sellable(), [5])
  rules.P.store.push({ n: 6, v: 320, id: 6 }, { n: 13, v: 80, id: 7 })
  assert.deepEqual(sellable(), [2, 3, 4, 5])
  rules.P.store.push({ n: 14, v: 172, id: 8 })
  assert.deepEqual(sellable(), [2, 3, 4, 5, 7])
})

test('a reserve keeps the actual cheapest ingredients of each batch, even with part of a recipe missing', () => {
  const { rules, sale } = warehouse([
    { ...fruit, v: 125, mass: 1.25 }, fruit, { n: 11, v: 150 }, { n: 11, v: 165 }, { n: 11, v: 180 },
  ])
  const { items, total } = rules.storage.quote(new Set([1, 2, 3, 4, 5]), [0, 2, 10, 11, 11])
  sale(items.map(q => q.id), total)
  assert.equal(total, 305)
  assert.deepEqual(rules.P.store.map(q => q.id), [2, 3, 4])
})

test('a chef selection survives a bulk sale even when a cheaper match comes in later', () => {
  const { rules, sale } = warehouse([fruit, { ...fruit, v: 80 }, { ...fruit, v: 90 }])
  const dish = { id: 1, n: 0, region: 0 }
  const contract = { n: 0, region: 0 }
  const { items, total } = rules.storage.quote(new Set([1, 2, 3]), [contract, dish])
  sale(items.map(q => q.id), total)
  assert.equal(total, 90)
  assert.deepEqual(rules.P.store.map(q => q.id), [1, 2])
})

test('a storage sale larger than the save action limit can be confirmed in one server action', () => {
  const { state, rules } = warehouse(Array(301).fill(fruit))
  const progress = structuredClone(state.farm)
  const ids = progress.port.store.splice(1).map(q => q.id)
  progress.cash += 30000
  const profile = { name: 'Fern', avatar: 2, best: null, album: [0, 0, 0, 0] }
  const command = { progress, profile, actions: [[now, 'sellBatch', ids, 30000]] }
  verify(state, command, now)
  assert.equal(state.farm.cash, 30160)
  assert.deepEqual(rules.P.store.map(q => q.id), [1])
  assert.throws(() => verify(state, command, now), /unverified/)
  assert.equal(state.farm.cash, 30160)
})

test('missing, duplicate or misquoted goods cancel the whole batch before anything is sold', () => {
  const { state, sale } = warehouse([fruit, fruit])
  for (const [ids, price] of [[[1, 3], 200], [[1, 1], 200], [[1, 2], 100], [[], 0]]) {
    assert.throws(() => sale(ids, price), /unverified/)
    assert.equal(state.farm.cash, 160)
    assert.equal(state.farm.port.store.length, 2)
  }
})
