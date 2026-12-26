const { test } = require('node:test')
const assert = require('node:assert/strict')
const { baseline, verify } = require('../server/authority.cjs')
const { game } = require('../server/game.cjs')
const { goods } = require('../server/goods.cjs')
const { timing } = require('../server/timing.cjs')

const now = Date.UTC(2026, 11, 22, 11)
const profile = { name: 'Lin', avatar: 1, best: null, album: [0, 0, 0, 0] }
function kitchen() {
  const state = baseline(null, null, now)
  const rules = game(state), { farm } = state
  const add = (n, region, v) => {
    const q = { id: farm.port.serial++, n, region, v, k: 0, mods: [], mass: 1 }
    farm.port.store.push(q)
    return q.id
  }
  return { state, rules, farm, add, actions: goods(state, rules, timing(state, now)) }
}

test('quick cooking pays the shown fee for a stored regular jar and preserves the contract fruit', () => {
  const { farm, state, add, rules, actions } = kitchen()
  // Windbell's second delivery calls for a berry, a pumpkin and Sunset Jam.
  farm.port.contracts[0] = 1
  const berry = add(1, 0, 150), promised = add(2, 0, 260)
  const melon = add(0, 0, 100), spare = add(2, 1, 300)
  const ids = [melon, spare], cash = farm.cash
  const before = structuredClone(state)
  assert.throws(() => actions.quickCook(0, 0, [melon, promised], 80), /unverified/)
  assert.throws(() => actions.quickCook(0, 0, ids, 0), /unverified/)
  actions.quickCook(0, 0, ids, 80)
  assert.equal(farm.cash, cash - 80)
  assert.equal(farm.port.pot, null)
  const order = rules.contracts.offer(0)
  assert.ok(order.ready)
  assert.deepEqual(order.items.map(q => q.id), [berry, promised, 5])
  assert.equal(order.items[2].v, 600)
  assert.throws(() => actions.quickCook(0, 0, ids, 80), /unverified/)
  rules.manor.sync()
  verify(before, { profile, progress: farm, actions: [[now, 'quickCook', 0, 0, ids, 80]] }, now)
})

test('a busy pot or insufficient cash cannot consume a second set of ingredients', () => {
  const { farm, add, actions } = kitchen()
  const ids = [add(0, 0, 100), add(2, 0, 260)]
  farm.cash = 79
  assert.throws(() => actions.quickCook(0, null, ids, 80), /unverified/)
  assert.equal(farm.port.store.length, 2)
  farm.cash = 100
  add(1, 0, 150)
  add(4, 0, 620)
  actions.brew(1, null)
  assert.throws(() => actions.quickCook(0, null, ids, 80), /unverified/)
  assert.equal(farm.port.pot.n, 7)
  assert.equal(farm.cash, 100)
  assert.deepEqual(farm.port.store.map(q => q.id), ids)
})

test('a chef order accepts different fruit and style combinations, and refuses stale or mismatched servings', () => {
  const { farm, rules, add, actions } = kitchen()
  const melon = add(0, 0, 100), berry = add(1, 0, 150), pumpkin = add(2, 0, 260)
  const cash = farm.cash
  const { ticket, target } = rules.islandShows.special()
  assert.equal(target, 4)
  assert.throws(() => actions.serve(ticket, [melon, berry], -1), /unverified/)
  assert.throws(() => actions.serve(ticket, [berry, berry], 0), /unverified/)
  assert.throws(() => actions.serve(ticket, [melon, berry], 2), /unverified/)
  assert.equal(farm.port.store.length, 3)
  actions.serve(ticket, [melon, pumpkin], 0)
  assert.equal(farm.cash, cash + 360 + 100)
  assert.deepEqual(farm.port.store.map(q => q.id), [berry])
  assert.notEqual(rules.islandShows.special().target, target)
  const other = add(2, 0, 260)
  assert.throws(() => actions.serve(ticket, [berry, other], -1), /unverified/)
  assert.equal(farm.port.store.length, 2)
})

test('a chef visit from a delivery can serve a spare, never its reserved fruit', () => {
  const { farm, add, actions, rules } = kitchen()
  farm.port.contracts[0] = 1
  const melon = add(0, 0, 100), promised = add(2, 0, 200), spare = add(2, 0, 300)
  const { ticket } = rules.islandShows.special()
  const cash = farm.cash
  assert.throws(() => actions.serve(ticket, [melon, promised], 0, 0), /unverified/)
  assert.equal(farm.cash, cash)
  actions.serve(ticket, [melon, spare], 0, 0)
  assert.equal(farm.cash, cash + 500)
  assert.equal(rules.contracts.offer(0).items[1].id, promised)
})

test('two different preparations can serve the same flavor request without hitting sweetness', () => {
  // Fresh, rich and floral. The missing note comes from the technique.
  for (const [n, style] of [[0, 1], [2, -1]]) {
    const { farm, add, actions, rules, state } = kitchen()
    const ids = [add(n, 0, 160), add(3, 0, 450)]
    const cash = farm.cash
    const { ticket } = rules.islandShows.special()
    const before = structuredClone(state)
    assert.throws(() => actions.serve(ticket, ids, style * -1), /unverified/)
    assert.equal(farm.port.store.length, 2)
    actions.serve(ticket, ids, style)
    assert.equal(farm.cash, cash + 610 + 300)
    assert.equal(farm.port.store.length, 0)
    rules.manor.sync()
    verify(before, { profile, progress: farm, actions: [[now, 'serve', ticket, ids, style]] }, now)
  }
})

test('the best tip requires both flavor and sweetness and cannot carry over to another order', () => {
  const { farm, add, actions, rules } = kitchen()
  const ids = [add(0, 0, 100), add(4, 0, 620)]
  const cash = farm.cash
  const { ticket } = rules.islandShows.special()
  actions.serve(ticket, ids, 1)
  assert.equal(farm.cash, cash + 720 + 500)
  const spare = [add(0, 0, 100), add(4, 0, 620)]
  assert.throws(() => actions.serve(ticket, spare, 1), /unverified/)
  assert.throws(() => actions.serve(rules.islandShows.special().ticket, spare, 1), /unverified/)
  assert.equal(farm.port.store.length, 2)
})
