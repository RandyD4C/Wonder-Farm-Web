const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const source = ['core/adventures', 'ocean/fishing', 'ocean/expedition']
  .map(file => readFileSync(join(__dirname, '../src', file + '.js'), 'utf8'))
  .join('\n')
const { createFishery, createExpedition } = vm.runInNewContext(source + '\n;({ createFishery, createExpedition })',
  { journeyRewards: { today: () => 20261220 } })

// Fixed rolls put pickups in the center lane, with jellyfish in lanes 4 and 0.
function play(input = { cash: 0 }) {
  const save = JSON.parse(JSON.stringify(input))
  save.bag ??= Array(6).fill(0)
  const fishery = createFishery(save)
  const game = createExpedition(save, () => .4)
  return { save, fishery, game, log: game.log }
}

function legacyOcean() {
  const save = { cash: 40, barn: { feed: 5 }, bag: Array(6).fill(0) }
  const { data } = createFishery(save)
  data.catches = 5
  data.records[0] = { count: 3, best: 38, kept: 3, value: 91 }
  data.records[1] = { count: 2, best: 45, kept: 2, value: 70 }
  data.latest = { id: 1, weight: 45, price: 44, sold: false }
  return save
}

test('old catches retain their value and displayed fish survive last, species and bulk sales', () => {
  const old = legacyOcean()
  const { save, fishery, game, log } = play(old)
  assert.equal(log.tank.length, 0)
  assert.equal(fishery.bag().value, 161)
  assert.equal(game.exhibit(0), true)
  assert.equal(game.exhibit(1), true)
  assert.deepEqual(Array.from(log.tank, f => f.value), [30, 44])
  assert.equal(game.exhibit(1), false)
  assert.equal(game.exhibit(2), false)
  assert.equal(fishery.bag().count, 3)
  assert.equal(fishery.sell('last'), 0)
  assert.equal(fishery.sell(0), 61)
  assert.equal(fishery.sell('all'), 26)
  const restored = play(save)
  assert.equal(restored.game.has(1), true)
  assert.equal(restored.fishery.sell('last'), 0)
  assert.equal(restored.game.retrieve(1), true)
  assert.equal(restored.game.retrieve(1), false)
  assert.equal(restored.fishery.sell('last'), 44)
  assert.equal(restored.game.retrieve(0), true)
  assert.equal(restored.fishery.sell('all'), 30)
  assert.equal(restored.save.cash, old.cash + 161)
  assert.equal(restored.fishery.bag().count, 0)
  assert.equal(restored.fishery.found(), 2)
  assert.equal(restored.save.ocean.records[1].best, 45)
  assert.equal(restored.save.barn.feed, 5)
})

test('aquarium holds six different species without consuming an extra catch', () => {
  const { game, save, fishery } = play()
  for (let i=0; i<7; i++) save.ocean.records[i] = { count: 1, best: 100, kept: 1, value: 70 }
  for (let i=0; i<6; i++) assert.equal(game.exhibit(i), true)
  assert.equal(game.exhibit(6), false)
  assert.equal(fishery.bag().value, 70)
  assert.equal(game.retrieve(3), true)
  assert.equal(game.exhibit(6), true)
  assert.equal(fishery.sell('all'), 70)
})

test('island clues persist independently and an island pays once per completed dig', () => {
  const { game, save, log } = play()
  assert.equal(game.decorate(1), false)
  assert.equal(game.visit(-1), false)
  game.visit(0)
  assert.equal(game.dig(0), true)
  assert.equal(log.digs[0].clues[0].distance, 3)
  assert.equal(game.possible(3), true)
  assert.equal(game.dig(1), false)
  assert.equal(game.dig(0), false)
  assert.equal(log.digs[0].clues.length, 1)
  game.visit(1)
  game.dig(0)
  const next = play(save)
  next.game.visit(0, true)
  assert.equal(next.log.digs[0].clues.length, 1)
  assert.equal(next.game.dig(3), true)
  assert.equal(next.game.possible(9), false)
  assert.equal(next.game.dig(6), true)
  assert.equal(next.save.cash, 120)
  assert.equal(next.game.capacity(), 20)
  const won = play(next.save)
  won.game.visit(0)
  assert.equal(won.game.dig(6), false)
  won.game.visit(0, true)
  assert.equal(won.game.dig(6), true)
  assert.equal(won.game.dig(6), false)
  assert.equal(won.save.cash, 120)
  assert.equal(won.log.pearls, 1)
  won.game.visit(1)
  assert.equal(won.log.digs[1].clues.length, 1)
  won.game.dig(10)
  assert.equal(won.game.total(), 2)
  assert.equal(won.game.decorate(1), true)
  assert.equal(play(won.save).log.theme, 1)
  assert.equal(won.game.decorate(2), false)
})

function descend(game, frames) {
  for (let i=0; i<frames && game.log.dive; i++) game.advance(.1)
}

test('a saved dive resumes without duplicating pickups and awards its first clear once', () => {
  const { game, save, log } = play()
  assert.equal(game.launch(), true)
  assert.equal(game.launch(), false)
  descend(game, 78)
  assert.equal(log.dive.chests, 1)
  assert.equal(log.dive.pearls, 4)
  assert.equal(log.pearls, 0)
  const next = play(save)
  assert.equal(next.log.dive.depth, 78)
  descend(next.game, 250)
  assert.equal(next.log.dive, null)
  assert.equal(next.log.report.first, true)
  assert.equal(next.log.report.cleared, true)
  assert.equal(next.log.best, 240)
  assert.equal(next.log.report.depthXP, 240)
  assert.equal(next.save.bag[5], 1)
  assert.equal(next.log.pearls, 16)
  assert.equal(next.save.cash, 135)
  assert.equal(next.game.decorate(2), true)
  const done = play(next.save)
  assert.equal(done.game.surface(), false)
  assert.equal(done.log.pearls, 16)
  assert.equal(done.save.cash, 135)
  done.game.launch()
  descend(done.game, 250)
  assert.equal(done.log.report.first, false)
  assert.equal(done.log.report.depthXP, 0)
  assert.equal(done.save.bag[5], 1)
  assert.equal(done.save.bag[3], 1)
})

test('surfacing voluntarily keeps all loot and an air bailout keeps half the pearls only', () => {
  const { game, save, log } = play()
  game.launch()
  descend(game, 78)
  const other = play(save)
  assert.equal(game.surface(), true)
  assert.equal(game.surface(), false)
  assert.equal(log.report.cleared, false)
  assert.equal(log.report.empty, false)
  assert.equal(log.pearls, 4)
  assert.equal(save.cash, 45)
  assert.equal(other.game.steer(5), false)
  assert.equal(other.game.steer(1), true)
  descend(other.game, 250)
  assert.equal(other.log.report.empty, true)
  assert.equal(other.log.report.cleared, false)
  assert.equal(other.log.pearls, 2)
  assert.equal(other.save.cash, 0)
  assert.equal(other.game.surface(), false)
})

test('island relics increase oxygen, reduce one jellyfish hit and double collected pearls', () => {
  for (const protectedDive of [false, true]) {
    const { game, log } = play()
    if (protectedDive) {
      for (const [id, tile] of [6, 10, 14].entries()) {
        game.visit(id)
        assert.equal(game.dig(tile), true)
      }
      assert.equal(game.total(), 3)
    }
    game.launch()
    assert.equal(log.dive.maxAir, protectedDive ? 20 : 18)
    descend(game, 12)
    assert.equal(log.dive.pearls, protectedDive ? 2 : 1)
    game.steer(4)
    descend(game, 14)
    const damage = log.dive.maxAir - 2.6 - log.dive.air
    assert.ok(Math.abs(damage - (protectedDive ? 3 : 5)) < .001)
  }
})

test('oxygen upgrades require enough pearls, persist and stop at level three', () => {
  const { game, save, log } = play()
  assert.equal(game.upgrade(), false)
  log.pearls = 50
  game.launch()
  assert.equal(game.upgrade(), false)
  game.surface()
  assert.equal(game.upgrade(), true)
  assert.equal(log.pearls, 42)
  const next = play(save)
  assert.equal(next.game.capacity(), 21)
  assert.equal(next.game.upgrade(), true)
  assert.equal(next.game.upgrade(), true)
  next.log.pearls += 100
  assert.equal(next.game.upgrade(), false)
  assert.equal(next.log.pearls, 102)
  next.game.launch()
  assert.equal(next.log.dive.air, 27)
})

test('skill air stacks with relics, stays fixed in a dive and Lv.30 pays extra only at full depth', () => {
  let rank = 3, level = 29
  const create = vm.runInNewContext(source + '\n;createExpedition', {
    journeyRewards: { today: () => 20261220 },
    manor:{ level:()=>level, rank(id) { assert.equal(id,'explore'); return rank } },
  })
  const save = legacyOcean(), game = create(save,()=>.4)
  const {log} = game
  assert.equal(game.capacity(),18)
  rank = 4
  assert.equal(game.capacity(),19)
  assert.equal(game.clearBonus(),4)
  log.relics[0] = true
  game.launch()
  rank = 20
  level = 30
  assert.equal(log.dive.maxAir,21)
  assert.equal(game.clearBonus(),6)
  descend(game,78)
  game.surface()
  assert.equal(log.pearls,4)
  game.launch()
  assert.equal(log.dive.maxAir,25)
  descend(game,250)
  assert.equal(log.report.pearls,18)
  assert.equal(log.pearls,22)
  assert.equal(game.surface(),false)
})
