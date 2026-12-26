const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const source = [
  'core/initial', 'core/state', 'core/save', 'islands/progression', 'farm/mutations', 'core/adventures', 'core/manor',
  'farm/growth', 'farm/fields', 'farm/controls', 'farm/actions', 'port/orders', 'port/flavors', 'port/shows',
  'port/demand', 'farm/setup', 'town/deliveries',
].map(file => readFileSync(join(__dirname, '../src', file + '.js'), 'utf8')).join('\n')
const game = new vm.Script(source + `
  const barn = s.barn ??= { feed: 8, counts: [0,0] }
  const T = s.town ??= { jobs:[0,0,0], collected:0, wood:0, trips:0 }
  s.ocean ??= { catches:0, records:[], expedition:{ pearls:0, best:0, relics:[] } }
  ;({ s, m:manor, save, advance, sale, plant, harvestField, sowField, recipeFor, costLand, cost, purchaseSeed,
      acceptOrder, tRequest, tManifest, mutation:plantMutations, travel, owned, adopt, stale:()=>staleBook,
      annex, sweep: sweepPlan, seedShortfall })
`)
function start(store = {}) {
  const nodes = {
    'save-data': { textContent: JSON.stringify({ key:'wf' }) },
    water: { click() {} },
    cargoList: { querySelectorAll: selector => selector === 'input' ? [] : [{ value:1 },{ value:2 }] },
  }
  return game.runInNewContext({
    localStorage: { getItem: k => store[k], setItem: (k,v) => { store[k] = v } },
    document: { getElementById: id => nodes[id] ??= { getContext() {} }, querySelectorAll: () => [] },
    matchMedia: () => ({ addEventListener() {} }), ResizeObserver: class {},
    farmClub: { harvest() {}, planted() {} }, performance, tBoost: () => 10,
    note() {}, closeModal() {}, burst() {}, num: String,
  })
}
const copy = obj => JSON.parse(JSON.stringify(obj))

test('a sweep skips valuable sales, never reaches outside the island, and can safely store the same crops', () => {
  const { s, sweep, annex } = start()
  const ripe = { n: 1, kind: 0, g: 1, mods: [] }
  s.plots[6] = ripe
  s.plots[9] = { ...ripe, kind: 2 }
  s.plots[10] = { ...ripe, n: 5 }
  s.plots[1] = ripe // Unowned land.
  annex(21)
  s.plots[21] = ripe
  const swipe = [6, 5, 6, 9, 1, 10, 21]
  assert.deepEqual([...sweep('sell', swipe).plots], [6])
  assert.deepEqual([...sweep('store', swipe).plots], [6, 5, 9, 10])
})

test('replant follows each harvested plot and reserves each seed only once in swipe order', () => {
  const { s, sweep, harvestField } = start()
  s.plots[6] = { ...s.plots[5], n: 1 }
  s.bag = [1, 1, 0, 0, 0, 0]
  harvestField(5, false)
  harvestField(6, true)
  const path = [9, 6, 10, 5, 6] // Growing grapes and a never-planted field.
  assert.deepEqual([...sweep('plant', path).plots], [6])
  assert.deepEqual([...sweep('replant', path).plots], [6, 5])
  assert.deepEqual(s.bag, [1, 1, 0, 0, 0, 0])
})

test('a mixed replant quotes only the missing seeds of each harvested crop', () => {
  const { s, sweep, harvestField, seedShortfall } = start()
  s.plots[6] = { ...s.plots[5], n: 1 }
  s.plots[9] = { ...s.plots[5], n: 0 }
  s.bag.fill(0)
  for (const i of [5, 6, 9]) harvestField(i, true)
  const plan = sweep('replant', [6, 5, 9, 10])
  assert.deepEqual([...plan.missing], [1, 0, 0])
  assert.equal(seedShortfall(0, true), 2)
  assert.equal(seedShortfall(1, true), 1)
  assert.equal(seedShortfall(0, false), 4)
})

test('reloading between harvesting and replanting remembers the crop on each cleared plot', () => {
  const store = {}
  const first = start(store)
  first.s.plots[6] = { ...first.s.plots[5], n: 1 }
  first.s.bag[1] = 0
  first.harvestField(5, false)
  first.harvestField(6, true)
  first.save()
  const restored = start(store)
  const plan = restored.sweep('replant', [5, 6, 10])
  assert.deepEqual([...plan.plots], [5])
  assert.deepEqual([...plan.missing], [1])
})

test('a stock refill charges only the remaining discounted seeds at half price', () => {
  const { s, cost, purchaseSeed } = start()
  s.cash = 500
  s.bought = 2
  // Pumpkin costs 60 in the first market rotation. Just one discount remains.
  assert.equal(cost(2, 4), 210)
  assert.equal(purchaseSeed(2, 210, 4), true)
  assert.equal(s.cash, 290)
  assert.equal(cost(2), 60)
  assert.equal(cost(1, 3), 105)
})

test('new farms get four usable fields, a first point at harvest and the new adoption fee', () => {
  const store = {}, { s, m, save, sale, harvestField, owned, adopt } = start(store)
  assert.equal(s.land, 4)
  assert.ok(s.plots.every((crop, i) => !crop || owned(i)))
  assert.equal(s.plots.filter(Boolean).length, 3)
  assert.equal(m.level(), 1)
  const prices = [0,1,2,3,4,5].map(kind => sale({ n:0, kind, mods:[], w:1 }))
  assert.ok(prices.every((price, i) => price > (prices[i - 1] ?? 0)))
  assert.equal(m.upgrade('plant'), false)
  harvestField(5, false)
  save()
  assert.equal(s.cash, 980)
  assert.equal(m.state.xp, 39)
  assert.equal(m.level(), 2)
  assert.equal(m.points(), 1)
  assert.equal(m.upgrade('plant'), true)
  assert.equal(m.upgrade('trade'), false)
  save()
  const restored = start(store)
  assert.equal(restored.m.state.xp, 39)
  assert.equal(restored.m.points(), 0)
  assert.equal(restored.m.rank('plant'), 1)
  s.cash = 3499
  adopt()
  assert.equal(s.pet, false)
  s.cash++
  adopt()
  assert.equal(s.cash, 0)
  adopt()
  assert.equal(s.cash, 0)
  assert.equal(s.pet, true)
})

test('legacy XP includes each lifetime record exactly once and preserves owned plots, goods and balances', () => {
  const old = start().s
  delete old.manor
  old.cash = 2300
  old.pet = true
  old.land = 18
  old.zones[1] = true
  old.plots[5].value = 1230
  old.port.store.push({ n:0, k:1, region:0, mass:3.28, v:984 })
  old.port.harvests = 8
  old.book = { '0-1':7, '1-1':3 }
  old.journal.planted = 12
  old.port.jobs = [1,1,2,0,0]
  old.town.jobs = [1,0,0]
  old.barn.counts = [3,5]
  old.town.collected = 6
  old.town.trips = 2
  old.ocean = { catches:2, records:[{count:2}], expedition:{ relics:[true], best:182, pearls:5 } }
  const store = { wf: JSON.stringify(old) }
  const { s, m, save } = start(store)
  const total = 12*3 + 10*7 + 12*15 + 2*10 + 8*6 + 6*6 + 5*16 + 2*24 + 2*10 + 20 + 60 + 182
  assert.equal(m.state.xp, total)
  assert.equal(m.points(), m.level() - 1)
  assert.equal(s.land, 18)
  assert.equal(s.zones[1], true)
  assert.equal(s.pet, true)
  assert.equal(s.cash, 2300)
  assert.equal(s.plots[5].value, 1230)
  assert.equal(s.port.store[0].v, 984)
  save()
  save()
  assert.equal(start(store).m.state.xp, total)
})

test('a stale tab cannot overwrite a harvest and its earned XP on pagehide', () => {
  const store = {}, first = start(store)
  first.save()
  const second = start(store)
  first.harvestField(5, true)
  first.save()
  second.save()
  assert.ok(second.stale())
  const restored = start(store)
  assert.equal(restored.m.level(), 2)
  assert.equal(restored.s.port.store[0].v, 820)
})

test('milestone supplies can be collected in stages and only once, even across reloads', () => {
  const store = {}, { s, m, save } = start(store)
  assert.equal(m.claim(), false)
  s.port.harvests = 30
  save()
  assert.equal(m.level(), 5)
  assert.equal(m.claim(), true)
  assert.equal(s.barn.feed, 18)
  assert.equal(s.bag[5], 0)
  s.port.harvests = 10000
  save()
  assert.equal(m.level(), 100)
  assert.equal(m.points(), 99)
  assert.equal(m.progress().percent, 100)
  assert.equal(m.pending().length, 5)
  assert.equal(m.claim(), true)
  assert.equal(s.barn.feed, 18)
  assert.equal(s.bag[5], 3)
  assert.equal(s.port.stamps, 5)
  assert.equal(s.town.wood, 20)
  assert.equal(s.ocean.expedition.pearls, 10)
  assert.deepEqual([...s.mat], [5,5,5,5,5,5])
  save()
  const restored = start(store)
  assert.equal(restored.m.claim(), false)
  assert.deepEqual(copy(restored.s.mat), copy(s.mat))
})

test('rank limits and paid resets respect the point budget, shown fee and wallet', () => {
  const store = {}, { s, m, save } = start(store)
  s.port.harvests = 10000
  save()
  assert.equal(m.upgrade('bogus'), false)
  for (let i = 0; i < 20; i++) assert.ok(m.upgrade('trade'))
  assert.equal(m.upgrade('trade'), false)
  assert.equal(m.points(), 79)
  assert.ok(m.reset(0))
  assert.equal(m.points(), 99)
  assert.equal(m.reset(0), false)
  for (const id of m.branches) for (let i = 0; i < 20; i++) m.upgrade(id)
  assert.equal(m.rank('explore'), 19)
  assert.equal(m.points(), 0)
  save()
  const restored = start(store)
  assert.equal(restored.m.resetFee(), 19800)
  assert.equal(restored.m.reset(19800), false)
  restored.s.cash = 20000
  assert.equal(restored.m.reset(0), false)
  assert.ok(restored.m.reset(19800))
  assert.equal(restored.s.cash, 200)
  assert.equal(restored.m.points(), 99)
})

test('plant perks affect elapsed growth and stored extra fruit, without extra harvest credit', () => {
  const store = {}, { s, m, save, travel, plant, advance, harvestField } = start(store)
  s.port.harvests = 1000
  save()
  for (let i = 0; i < 20; i++) m.upgrade('plant')
  assert.equal(travel(), 1.4)
  const crop = s.plots[10] = plant(0)
  advance(s.start + 10000)
  assert.equal(crop.g, .7)
  s.port.owned[0] = true
  assert.equal(travel(), 1.15 * 1.4)
  for (let i = 0; i < 4; i++) {
    s.plots[5] = { ...plant(0), kind:4, g:1, value:5000 }
    assert.equal(harvestField(5, false).extra, false)
  }
  save()
  const g = start(store)
  g.s.plots[5] = { ...g.plant(1), kind:5, g:1, mutation:1, value:42000 }
  assert.equal(g.harvestField(5, true).extra, true)
  assert.deepEqual([...g.s.port.store].map(q=>q.v), [42000,150])
  assert.equal(g.s.port.harvests, 1005)
  assert.equal(g.s.book['1-5'], 1)
  assert.equal(g.s.book['1-0'], undefined)
  assert.equal(g.s.mat[1], 1)
  assert.equal(g.m.state.fruit, 0)
})

test('research discounts, outer plots and commercial rewards use the values shown in previews', () => {
  const { s, m, mutation, recipeFor, costLand, acceptOrder, tRequest, tManifest } = start()
  s.isle = 1
  assert.equal(costLand(), 800)
  assert.equal(recipeFor(1,0,5).pollen, 8)
  s.port.harvests = 3000
  m.sync()
  for (let i=0; i<20; i++) {
    assert.ok(m.upgrade('research'))
    assert.ok(m.upgrade('trade'))
  }
  assert.equal(costLand(), 720)
  assert.equal(recipeFor(1,0,5).pollen, 6)
  assert.equal(recipeFor(1,0,4).pollen, 3)
  assert.equal(mutation.chance({wet:true}), 26)
  assert.equal(mutation.chance({wet:false}), 18)
  assert.equal(mutation.cost(5,5), 0)
  s.mutations.trialUsed = true
  assert.equal(mutation.cost(5,5), 2)
  assert.equal(mutation.cost(0,0), 1)
  s.port.store = [{ id:1, n:0, v:100 }, { id:2, n:1, v:150 }]
  assert.equal(acceptOrder(0).total, 145)
  assert.equal(acceptOrder(0).marks, 2)
  assert.equal(acceptOrder(1).total, 448)
  assert.equal(tRequest(0).bonus, Math.round(42 * 1.1 * 1.8))
  assert.equal(tManifest().cash, 500)
})
