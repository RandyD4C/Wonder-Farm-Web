const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const script = new vm.Script(readFileSync(join(__dirname, '../src/ocean/fishing.js'), 'utf8') + '\n;createFishery')
const fishery = script.runInNewContext()

function bite(game, spot = false) {
  assert.equal(game.cast(spot), true)
  assert.equal(game.line.phase, 'casting')
  assert.equal(game.cast(spot), false)
  assert.equal(game.hook(), false)
  game.tick(.6, false)
  assert.equal(game.line.phase, 'waiting')
  assert.equal(game.hook(), false)
  game.tick(game.line.wait, false)
  assert.equal(game.line.phase, 'bite')
}

function reel(game) {
  assert.equal(game.hook(), true)
  assert.equal(game.hook(), false)
  // Follow the target using the same hold/release inputs available to a player.
  for (let i = 0; i < 600 && game.line.phase === 'reeling'; i++)
    game.tick(1 / 30, game.line.tension < game.line.target)
  assert.equal(game.line.phase, 'caught')
  return game.data.latest
}

test('legacy farms gain an empty album and reloads preserve only settled catches and boat position', () => {
  const save = { cash: 40, barn: { feed: 5 } }
  const game = fishery(save, () => 0)
  assert.equal(game.data.records.length, 20)
  assert.equal(game.found(), 0)
  assert.equal(game.sell('last'), 0)
  game.data.x = 321
  game.data.y = 265
  bite(game)
  const first = reel(game)
  bite(game)
  const restored = fishery(JSON.parse(JSON.stringify(save)))
  assert.equal(restored.line.phase, 'idle')
  assert.equal(restored.hook(), false)
  assert.equal(restored.data.x, 321)
  assert.equal(restored.data.y, 265)
  assert.equal(restored.data.catches, 1)
  assert.equal(restored.found(), 1)
  assert.equal(restored.sell('last'), first.price)
  assert.equal(save.barn.feed, 5)
  assert.equal(save.cash, 40)
})

test('boat boundaries select the correct pool and a fishing spot improves the same rarity roll', () => {
  const game = fishery({ cash: 0 }, () => .98)
  for (const [x, zone] of [[159, 0], [160, 1], [319, 1], [320, 2]]) {
    game.data.x = x
    assert.equal(game.zone(), zone)
    bite(game)
    assert.equal(game.line.fish.zone, zone)
    game.reset()
  }
  game.data.x = 90
  bite(game)
  assert.equal(game.line.fish.tier, 3)
  game.reset()
  bite(game, true)
  assert.equal(game.line.fish.tier, 4)
  assert.equal(game.data.catches, 0)
})

test('exploration boosts the rare pool on top of shoals and takes effect at the next cast', () => {
  let rank = 0, roll = .83
  const create = script.runInNewContext({ manor:{rank(id) {
    assert.equal(id,'explore')
    return rank
  }} })
  const game = create({cash:0},()=>roll)
  assert.equal(game.rareBoost(),0)
  bite(game)
  rank = 20
  assert.equal(game.rareBoost(),60)
  assert.equal(game.line.fish.tier,1)
  game.reset()
  bite(game)
  assert.equal(game.line.fish.tier,2)
  game.reset()
  roll = .76
  bite(game,true)
  assert.equal(game.line.fish.tier,2)
  game.reset()
  rank = 0
  bite(game,true)
  assert.equal(game.line.fish.tier,1)
})

test('all twenty species can be hooked and landed in their home waters', () => {
  let roll = 0
  const game = fishery({ cash: 0 }, () => roll)
  const seen = new Set()
  for (let zone = 0; zone < 3; zone++) {
    game.data.x = zone * 160 + 80
    // Probe the actual catch distribution without copying its weight formula.
    for (let i = 0; i < 200; i++) {
      roll = i / 200
      bite(game)
      const fish = game.line.fish
      assert.equal(fish.zone, zone)
      if (seen.has(fish.id)) {
        game.reset()
        continue
      }
      const catchInfo = reel(game)
      assert.equal(catchInfo.id, fish.id)
      assert.equal(catchInfo.fresh, true)
      assert.ok(catchInfo.weight >= fish.min && catchInfo.weight <= fish.max)
      seen.add(catchInfo.id)
    }
  }
  assert.equal(game.found(), 20)
  assert.equal(game.bag().count, 20)
})

test('missing the bite or keeping the line too loose or tight loses the fish without credit', () => {
  const game = fishery({ cash: 0 }, () => 0)
  bite(game)
  game.tick(3, false)
  assert.equal(game.line.phase, 'lost')
  assert.equal(game.line.reason, 'late')
  assert.equal(game.hook(), false)
  for (const held of [true, false]) {
    bite(game)
    game.hook()
    game.tick(.1, true)
    const raised = game.line.tension
    assert.ok(raised > .34)
    game.tick(.1, false)
    assert.ok(game.line.tension < raised)
    for (let i = 0; i < 40; i++) game.tick(.1, held)
    assert.equal(game.line.phase, 'lost')
    assert.equal(game.line.reason, held ? 'tight' : 'loose')
  }
  assert.equal(game.data.latest, null)
  assert.equal(game.bag().count, 0)
  assert.equal(game.found(), 0)
})

test('only a heavier catch changes the record and completed casts cannot pay twice', () => {
  let weightRoll = 0
  const game = fishery({ cash: 0 }, () => weightRoll)
  function catchAt(size) {
    weightRoll = 0
    bite(game)
    weightRoll = size
    return reel(game)
  }
  const first = catchAt(0)
  assert.equal(first.weight, game.species[0].min)
  assert.equal(first.record, true)
  assert.equal(first.fresh, true)
  const big = catchAt(.999)
  assert.equal(big.weight, game.species[0].max)
  assert.equal(big.record, true)
  assert.equal(big.fresh, false)
  assert.equal(catchAt(.4).record, false)
  game.tick(30, true)
  assert.equal(game.hook(), false)
  assert.equal(game.data.records[0].best, big.weight)
  assert.equal(game.data.records[0].count, 3)
  assert.equal(game.data.catches, 3)
  assert.equal(game.found(), 1)
})

test('latest, species and whole-bag sales reconcile cash, prevent resale and keep the album', () => {
  const save = { cash: 123 }
  const game = fishery(save, () => 0)
  function catchIn(zone) {
    game.data.x = zone * 160 + 80
    bite(game)
    return reel(game)
  }
  const a = catchIn(0), b = catchIn(1), c = catchIn(0)
  const total = a.price + b.price + c.price
  assert.equal(game.bag().value, total)
  assert.equal(game.sell('last'), c.price)
  assert.equal(game.sell('last'), 0)
  assert.equal(game.sell(-1), 0)
  assert.equal(game.sell(a.id), a.price)
  assert.equal(game.sell(a.id), 0)
  const d = catchIn(1)
  assert.equal(game.sell(d.id), b.price + d.price)
  assert.equal(game.sell('last'), 0)
  const e = catchIn(0), f = catchIn(2)
  assert.equal(game.sell('all'), e.price + f.price)
  assert.equal(game.sell('all'), 0)
  assert.equal(game.sell('last'), 0)
  assert.equal(save.cash, 123 + total + d.price + e.price + f.price)
  assert.equal(game.bag().value, 0)
  assert.equal(game.bag().count, 0)
  assert.equal(game.found(), 3)
  assert.equal(game.data.catches, 6)
  assert.equal(game.data.records[f.id].best, f.weight)
})
