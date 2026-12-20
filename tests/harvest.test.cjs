const { test } = require('node:test')
const assert = require('node:assert/strict')
const { baseline } = require('../server/authority.cjs')
const { game } = require('../server/game.cjs')
const { fields } = require('../server/fields.cjs')
const { goods } = require('../server/goods.cjs')
const { timing } = require('../server/timing.cjs')
const { validTarget } = require('../bazaar.cjs')

// Replay the first three harvests, free Starfall treatment and perfect Tea Party
// shipment. Hold mass, weather and the other ingredient fixed across Wishes.
function shipment(wish) {
  const state = baseline(null, null, Date.UTC(2026, 10, 1))
  const rules = game(state)
  const plots = fields(state, rules, timing(state, state.last))
  const kitchen = () => goods(state, rules, timing(state, state.last))
  state.rolls[6].fill(0.5)
  state.rolls[9].fill(0.5)
  plots.harvest(5, false)
  state.last += 30000
  plots.grow()
  plots.harvest(6, false)
  plots.harvest(9, true)
  plots.breed(0, 1)
  plots.sow(10, 5, null)
  state.rolls[10].fill(0.5)
  state.rolls[10][2] = 0.54 // 1.14 kg
  state.rolls[10][4] = wish
  plots.infuse(10, 5)
  plots.wish(10)
  plots.harvest(10, true)
  kitchen().brew(2)
  state.last += 650
  kitchen().heat()
  kitchen().bottle()
  const before = state.farm.cash
  kitchen().order(2)
  return state.farm.cash - before
}

test('a routine first Wish shipment still leaves a choice between Milo and the rest of Windbell', () => {
  const crystal = shipment(0.8)
  const rainbow = shipment(0.4)
  const golden = shipment(0.1)
  const cosmic = shipment(0.01)
  const both = 3500 + 4590
  assert.ok(crystal >= 3500 && crystal < rainbow)
  assert.ok(rainbow < golden && golden < both)
  assert.ok(cosmic > both && cosmic < 2 * both)
})

test('cooking adds value to ordinary ingredients without multiplying a legacy jackpot', () => {
  const { jamPrice } = game(baseline(null, null, Date.now()))
  assert.equal(jamPrice([{ v: 100 }, { v: 260 }]), 540)
  assert.equal(jamPrice([{ v: 450 }, { v: 239360 }]), 240310)
})

test('new high-value harvests and mixed-vintage jam can be traded alongside older fruit', () => {
  const sell = good => validTarget({ op: 'post', price: 100, good })
  const fruit = { n: 5, k: 2, region: 0, mass: 1.14, mods: [], mutation: 5 }
  assert.ok(sell({ ...fruit, v: 2323 }))
  assert.ok(sell({ ...fruit, v: 12540 }))
  assert.ok(!sell({ ...fruit, v: 2324 }))
  // An old 5,231,250-coin grape plus the new Starfruit, cooked with perfect heat.
  assert.ok(sell({ n: 8, v: 6280888, special: true }))
})
