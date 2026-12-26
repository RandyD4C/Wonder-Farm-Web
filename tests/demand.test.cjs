const { test } = require('node:test')
const assert = require('node:assert/strict')
const { baseline, verify } = require('../server/authority.cjs')
const { game } = require('../server/game.cjs')
const { fields } = require('../server/fields.cjs')
const { timing } = require('../server/timing.cjs')

const now = Date.UTC(2026, 11, 26, 8)
function orchard(land) {
  const state = baseline(null, null, now)
  const { farm } = state
  farm.land = land
  farm.plots.fill(null)
  game(state).manor.sync()
  return state
}
function play(state) {
  const rules = game(state)
  const { harvest } = fields(state, rules, timing(state, now))
  function grow(n, region = 0) {
    const i = rules.fieldsIn(region).find(i => !state.farm.plots[i])
    state.farm.plots[i] = { ...rules.plant(n), region, g: 1, kind: 0, value: rules.crops[n][3] }
    return i
  }
  return { demand: rules.islandDemand, harvest, grow, rules }
}

test('an incomplete island and an entire field of peaches still pay the ordinary sale value', () => {
  const state = orchard(31)
  const { demand, harvest, grow } = play(state)
  const cash = state.farm.cash
  assert.equal(demand.offer(1), null)
  const peaches = Array.from({ length: 16 }, () => grow(4))
  for (const i of peaches) harvest(i, false)
  harvest(grow(0, 1), false)
  assert.equal(state.farm.cash, cash + 16 * 620 + 100)
  assert.deepEqual(demand.offer(0).picks.map(p => p.left), [6, 6])
})

test('a mixed harvest pays once, keeps stored produce intact and rotates only the finished island', () => {
  const state = orchard(32)
  const { demand, harvest, grow } = play(state)
  const cash = state.farm.cash
  const citrus = demand.offer(1)
  const { picks: [a, b], bonus } = demand.offer(0)
  assert.ok(bonus > 0)
  for (let i = 0; i < 12; i++) harvest(grow(b.n), true)
  for (let i = 0; i < 5; i++) harvest(grow(a.n), false)
  assert.equal(state.farm.cash, cash + 5 * 100)
  const copy = structuredClone(state)
  const resumed = play(copy)
  assert.deepEqual(resumed.demand.offer(0).picks.map(p => p.left), [1, 0])
  const last = resumed.grow(a.n)
  resumed.harvest(last, true)
  assert.throws(() => resumed.harvest(last, true), /unverified/)
  assert.equal(copy.farm.cash, cash + 5 * 100 + bonus)
  assert.equal(copy.farm.port.store.length, 13)
  assert.equal(copy.farm.port.store.at(-1).v, 100)
  assert.deepEqual(resumed.demand.offer(1), citrus)
  const next = resumed.demand.offer(0).picks
  assert.deepEqual(next.map(p => p.left), [6, 6])
  assert.deepEqual(new Set([a.n, b.n, ...next.map(p => p.n)]), new Set([0, 1, 2, 3]))
})

test('cloud replay awards demand from actual picks and rejects invented progress or coins', () => {
  const state = orchard(16)
  const { farm } = state
  const { harvest, grow, rules, demand } = play(state)
  const plots = demand.offer(0).picks.flatMap(p => Array.from({ length: p.left }, () => grow(p.n)))
  const before = structuredClone(state), actions = []
  for (const i of plots) {
    harvest(i, true)
    rules.manor.sync()
    actions.push([now, 'harvest', i, true])
  }
  const profile = { name: 'Lin', avatar: 1, album: [2, 0, 0, 0], best: { n: 2, w: 1, k: 0, r: 0 } }
  verify(structuredClone(before), { profile, progress: farm, actions }, now)
  for (const alter of [p => p.cash++, p => { delete p.port.demand }]) {
    const progress = structuredClone(farm)
    alter(progress)
    assert.throws(() => verify(structuredClone(before), { profile, progress, actions }, now), /unverified/)
  }
})

test('the four spare plots can start the advertised next pair after the previous pair is picked', () => {
  const { demand, grow, harvest } = play(orchard(16))
  const { picks, next } = demand.offer(0)
  const field = picks.flatMap(p => Array.from({ length: p.left }, () => grow(p.n)))
  const extra = next.flatMap(n => [grow(n), grow(n)])
  harvest(extra.shift(), true)
  for (const i of field) harvest(i, true)
  for (const i of extra) harvest(i, true)
  const following = demand.offer(0).picks
  assert.deepEqual(following.map(q => q.n), next)
  assert.deepEqual(following.map(q => q.left), [5, 4])
})
