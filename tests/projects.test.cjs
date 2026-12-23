const { test } = require('node:test')
const assert = require('node:assert/strict')
const { baseline, verify } = require('../server/authority.cjs')
const { game } = require('../server/game.cjs')
const { goods } = require('../server/goods.cjs')
const { ranch } = require('../server/ranch.cjs')
const { timing } = require('../server/timing.cjs')

const now = Date.UTC(2026, 11, 20, 8)
const profile = { name: 'Jade', avatar: 4, best: null, album: [0, 0, 0, 0] }
function estate(tours = 4, cash = 300000) {
  const state = baseline(null, null, now)
  const rules = game(state)
  const { farm } = state
  farm.land = 64
  farm.zones.fill(true)
  farm.cash = cash
  farm.port.contracts[4] = tours
  rules.manor.sync()
  const time = timing(state, now)
  return { state, rules, farm, actions: goods(state, rules, time), pens: ranch(state, rules, time) }
}

test('funding a landmark requires four tours, the current quote and enough coins for that stage', () => {
  const { state, farm, actions } = estate(3, 32000)
  assert.throws(() => actions.project(0, 0, 8000), /unverified/)
  farm.port.contracts[4]++
  game(state).manor.sync()
  const original = structuredClone(state)
  for (const args of [[0, 1, 24000], [0, 0, 1], [4, 0, 0]]) {
    assert.throws(() => actions.project(...args), /unverified/)
  }
  actions.project(0, 0, 8000)
  assert.throws(() => actions.project(0, 0, 8000), /unverified/)
  assert.equal(farm.cash, 24000)
  const resumed = structuredClone(state)
  goods(resumed, game(resumed)).project(0, 1, 24000)
  assert.equal(resumed.farm.cash, 0)
  assert.throws(() => goods(resumed, game(resumed)).project(1, 0, 14000), /unverified/)
  const log = [[now, 'project', 0, 0, 8000], [now, 'project', 0, 1, 24000]]
  verify(original, { profile, progress: resumed.farm, actions: log }, now)
  assert.equal(original.farm.port.projects[0], 2)
  const forged = structuredClone(original.farm)
  forged.port.projects[1] = 1
  assert.throws(() => verify(original, { profile, progress: forged }, now), /unverified/)
  original.farm.cash = 100000
  assert.throws(() => goods(original, game(original)).project(0, 2, 0), /unverified/)
})

test('the seed house quotes only the missing standard seeds and applies the rotating discount', () => {
  const { farm, actions, rules } = estate()
  farm.bag = [0, 1, 2, 4, 0, 0]
  assert.equal(rules.islandProjects.refill(), null)
  actions.project(0, 0, 8000)
  const first = rules.islandProjects.refill()
  assert.deepEqual(first.counts, [2, 1, 0, 0, 2])
  assert.equal(first.total, 2 * rules.cost(0) + rules.cost(1) + 2 * rules.cost(4))
  const cash = farm.cash
  assert.throws(() => actions.refill(first.total - 1), /unverified/)
  actions.refill(first.total)
  assert.deepEqual(farm.bag, [2, 2, 2, 4, 2, 0])
  assert.equal(farm.cash, cash - first.total)
  assert.throws(() => actions.refill(first.total), /unverified/)
  farm.bag = [2, 2, 2, 2, 7, 0]
  assert.equal(rules.islandProjects.refill(), null)
  actions.project(0, 1, 24000)
  assert.deepEqual(rules.islandProjects.refill().counts, [4, 4, 4, 4, 0])
  const second = rules.islandProjects.refill()
  actions.refill(second.total)
  assert.equal(farm.bought, 3)
  assert.equal(rules.cost(2), 60)
  assert.deepEqual(farm.bag, [6, 6, 6, 6, 7, 0])
})

test('building mid-batch leaves existing timers intact, then speeds up new kitchen, ranch and town work', () => {
  const { farm, actions, rules, pens, state } = estate()
  const mill = farm.town.grid.findIndex(b => b?.k === 'mill')
  for (const n of [0, 2, 1, 4, 12, 12]) farm.port.store.push({ id: farm.port.serial++, n, v: 42 })
  actions.brew(0, null)
  pens.feed(0)
  actions.work(mill)
  actions.project(1, 0, 14000)
  actions.project(2, 0, 20000)
  actions.project(3, 0, 28000)
  assert.equal(farm.port.pot.end - now, 12000)
  pens.pet(0)
  assert.equal(farm.barn.pens[0].end - now, 13500)
  assert.equal(farm.town.grid[mill].run.end - now, 10000)
  state.last += 20000
  const time = timing(state, state.last)
  const resumed = goods(state, rules, time)
  resumed.bottle()
  resumed.work(mill)
  ranch(state, rules, time).take(0, false)
  resumed.project(1, 1, 42000)
  resumed.project(2, 1, 60000)
  resumed.project(3, 1, 84000)
  resumed.brew(1, null)
  resumed.work(mill)
  pens.feed(0)
  assert.equal(farm.port.pot.end - state.last, 9000)
  assert.equal(farm.barn.pens[0].end - state.last, 10000)
  assert.equal(farm.town.grid[mill].run.end - state.last, 4000)
})
