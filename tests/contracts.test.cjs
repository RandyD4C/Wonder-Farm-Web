const { test } = require('node:test')
const assert = require('node:assert/strict')
const { baseline, verify } = require('../server/authority.cjs')
const { game } = require('../server/game.cjs')
const { goods } = require('../server/goods.cjs')
const { timing } = require('../server/timing.cjs')

const now = Date.UTC(2026, 11, 20, 8)
const profile = { name: 'Jade', avatar: 4, best: null, album: [0, 0, 0, 0] }
function port(land = 4) {
  const state = baseline(null, null, now)
  const rules = game(state)
  const { farm } = state
  farm.land = land
  if (land === 64) farm.zones.fill(true)
  rules.manor.sync()
  const add = (n, region, v = 100) => {
    const item = { n, v, id: rules.P.serial++ }
    if (region != null) Object.assign(item, { region, k: 0, mass: 1, mods: [] })
    rules.P.store.push(item)
    return item.id
  }
  return { state, farm, add, rules, ship: goods(state, rules).contract }
}

test('an island order uses its own fruit and pays for the exact goods shown, then rotates', () => {
  const { farm, rules, add, ship } = port()
  const far = add(0, 1, 70), berry = add(1, 0, 150)
  assert.ok(!rules.contracts.offer(0).ready)
  assert.throws(() => ship(0, 0, [far, berry]), /unverified/)
  const prize = add(0, 0, 820), melon = add(0, 0, 95)
  const deal = rules.contracts.offer(0)
  assert.deepEqual(deal.items.map(q => q.id), [melon, berry])
  assert.throws(() => ship(0, 0, [prize, berry]), /unverified/)
  ship(0, 0, [melon, berry])
  assert.equal(farm.cash, 160 + 95 + 150 + 350)
  assert.deepEqual(farm.port.store.map(q => q.id), [far, prize])
  assert.equal(farm.port.stamps, 2)
  const next = rules.contracts.offer(0)
  assert.ok(next.need.some(q => q.n === 6)) // Cook a batch of Sunset Jam next.
  assert.throws(() => ship(0, 0, [melon, berry]), /unverified/)
  assert.equal(farm.port.contracts[0], 1)
})

test('Trade, Lantern Lights and the level 15 stamp apply to contracts without multiplying the goods', () => {
  const { farm, rules, add, ship } = port(64)
  farm.journal.planted = 1000
  rules.manor.sync()
  for (let i = 0; i < 20; i++) assert.ok(rules.manor.upgrade('trade'))
  farm.port.owned[1] = true
  const ids = [add(0, 1, 153), add(2, 1, 338)]
  ship(1, 0, ids)
  assert.equal(farm.cash, 160 + 153 + 338 + 270 + 80 + 200)
  assert.equal(farm.port.stamps, 3)
  const tour = rules.contracts.offer(4)
  assert.equal(tour.bonus, 3980)
  assert.equal(tour.stamps, 6)
})

test('regional orders respect locked farms, and a full estate gains one lasting upgrade per tour', () => {
  const start = port()
  assert.equal(start.rules.contracts.offer(1), null)
  assert.throws(() => start.ship(1, 0, []), /unverified/)
  assert.equal(port(63).rules.contracts.offer(4), null)
  const { add, rules, state, farm, ship } = port(64)
  const base = farm.manor.xp
  const manifests = []
  for (let round = 0; round < 4; round++) {
    const { need } = rules.contracts.offer(4)
    const fruit = need.filter(q => q.n < 6)
    assert.deepEqual(fruit.map(q => q.region).sort(), [0, 1, 2, 3])
    assert.equal(new Set(fruit.map(q => q.n)).size, 4)
    assert.equal(need.filter(q => q.n >= 6).length, 2)
    for (const earlier of manifests) assert.notDeepEqual(need, earlier)
    manifests.push(need)
    const ids = need.map(({ n, region }) => add(n, region))
    assert.throws(() => ship(4, round + 1, ids), /unverified/)
    ship(4, round, ids)
    assert.equal(farm.port.store.length, 0)
    assert.equal(farm.port.contracts[4], round + 1)
    rules.manor.sync()
  }
  const restored = game(structuredClone(state))
  assert.equal(restored.manor.state.xp, base + 4 * 120)
  // The third tour brings this farm to level 15. The fourth earns the extra stamp.
  assert.equal(farm.port.stamps, 21)
  assert.equal(restored.plantMutations.chance({ region: 2, wet: true }), 46)
  assert.equal(restored.contracts.offer(4).turn, 4)
  for (const need of manifests) assert.notDeepEqual(restored.contracts.offer(4).need, need)
  assert.ok(!restored.contracts.offer(4).ready)
})

function fill({ add, rules }, route, price = 100) {
  const deal = rules.contracts.offer(route)
  return deal.need.map(({ n, region }) => add(n, region, price))
}

test('a day pays for one full local rotation per island, with a bigger premium for processing', () => {
  const farm = port(64)
  const { state, rules, ship } = farm
  for (let turn = 0; turn < 4; turn++) {
    const before = state.farm.cash
    const ids = fill(farm, 0)
    ship(0, turn, ids)
    assert.equal(state.farm.cash - before - ids.length * 100, turn === 0 ? 350 : 1500)
  }
  const resumed = game(structuredClone(state))
  assert.equal(resumed.contracts.offer(0).bonus, 150)
  assert.equal(resumed.contracts.offer(1).bonus, 350)
  // Repeats still pay full resale and the regular order bonus.
  const before = state.farm.cash
  ship(0, 4, fill(farm, 0, 3100))
  assert.equal(state.farm.cash - before, 6200 + 150)
  assert.equal(rules.contracts.offer(0).bonus, 300)
  state.last += 86400000
  assert.equal(rules.contracts.offer(0).bonus, 1500)
  ship(0, 5, fill(farm, 0))
  assert.equal(rules.contracts.offer(0).remaining, 3)
})

test('the shared fourth milestone opens a more demanding alternative and spending goods rotates both offers', () => {
  const farm = port(64)
  const { rules, ship } = farm
  assert.equal(rules.contracts.offer(5), null)
  assert.throws(() => ship(5, 0, []), /unverified/)
  farm.farm.port.contracts[4] = 4
  const trade = rules.contracts.offer(4), collection = rules.contracts.offer(5)
  assert.ok(trade.bonus > collection.bonus)
  assert.ok(collection.need.length > trade.need.length)
  assert.equal(new Set(collection.need.filter(q => q.n < 6).map(q => q.region)).size, 4)
  assert.ok(collection.need.some(q => q.n >= 14) && collection.need.some(q => q.n >= 6 && q.n <= 9))
  const ids = fill(farm, 5)
  assert.throws(() => ship(4, 4, ids), /unverified/)
  const cash = farm.farm.cash
  ship(5, 4, ids)
  assert.equal(farm.farm.cash - cash, 100 * ids.length + collection.bonus)
  assert.equal(rules.contracts.offer(4).turn, 5)
  assert.equal(rules.contracts.offer(5).turn, 5)
  assert.equal(rules.contracts.marks(), 3)
  assert.throws(() => ship(5, 4, ids), /unverified/)
  ship(4, 5, fill(farm, 4))
  assert.equal(game(structuredClone(farm.state)).contracts.marks(), 4)
  assert.equal(farm.farm.port.contracts[4], 6)
})

test('a cloud receipt grants farmer XP once and rejects an invented Grand Tour milestone', () => {
  const { state, farm, add } = port()
  const ids = [add(0, 0), add(1, 0)]
  const progress = structuredClone(farm)
  verify(state, { profile, progress }, now)
  progress.port.contracts[4] = 1
  assert.throws(() => verify(state, { profile, progress }, now), /unverified/)
  const client = structuredClone(state)
  const local = game(client)
  goods(client, local).contract(0, 0, ids)
  local.manor.sync()
  verify(state, { profile, progress: client.farm, actions: [[now, 'contract', 0, 0, ids]] }, now)
  assert.equal(farm.manor.xp, 40)
  assert.equal(game(state).manor.state.xp, 40)
  const reset = structuredClone(farm)
  delete reset.port.contractDay
  assert.throws(() => verify(state, { profile, progress: reset }, now), /unverified/)
})

test('tour deliveries, earned designs and repeat limits are verified from the cloud action log', () => {
  const farm = port(64)
  farm.farm.port.contracts[4] = 4
  farm.rules.manor.sync()
  const ids = fill(farm, 5)
  const snap = structuredClone(farm.state)
  const locked = structuredClone(farm.farm)
  locked.garden = { unlocked: [], layouts: [[{ id: 'chimes', tile: 1, turn: 0 }], [], [], []] }
  assert.throws(() => verify(snap, { profile, progress: locked }, now), /unverified/)
  farm.ship(5, 4, ids)
  farm.rules.manor.sync()
  const progress = { ...farm.farm, garden: locked.garden }
  verify(snap, { profile, progress, actions: [[now, 'contract', 5, 4, ids]] }, now)
  assert.equal(snap.farm.port.collectorTrips, 1)
  for (const n of [0, 2]) {
    const fake = structuredClone(progress)
    fake.port.collectorTrips = n
    assert.throws(() => verify(snap, { profile, progress: fake }, now), /unverified/)
  }
})

test('past tours count toward the collection and a finished estate can keep trading', () => {
  const farm = port(64)
  const { rules, ship } = farm
  farm.farm.port.contracts[4] = 7
  assert.equal(rules.contracts.marks(), 3)
  assert.equal(rules.contracts.nextDesign().id, 'cart')
  const used = new Set()
  for (let i = 0; i < 11; i++) {
    const { turn, need } = rules.contracts.offer(5)
    const list = need.filter(q => q.n >= 6).map(q => q.n).sort().join()
    assert.ok(!used.has(list), 'the same production list came up twice')
    used.add(list)
    ship(5, turn, fill(farm, 5))
  }
  const restored = game(structuredClone(farm.state))
  assert.equal(restored.contracts.nextDesign(), undefined)
  assert.equal(restored.contracts.offer(5), null)
  assert.equal(restored.contracts.offer(4).reward, 0)
  const cash = farm.farm.cash
  ship(4, 18, fill(farm, 4))
  assert.ok(farm.farm.cash > cash)
  assert.equal(rules.contracts.marks(), 36)
})

test('a mixed set of shipments credits the last mark once and keeps the chosen ingredients safe', () => {
  const farm = port(64)
  const { state, rules, ship } = farm
  // A returning player has one mark left. Neither route can grant excess credit.
  farm.farm.port.contracts[4] = 39
  assert.equal(rules.contracts.offer(5).reward, 1)
  assert.equal(rules.contracts.offer(4).reward, 1)
  const ids = fill(farm, 5)
  const spare = farm.add(0, 0, 700)
  const quote = rules.storage.quote(new Set([...ids, spare]), rules.contracts.offer(5).need)
  assert.deepEqual(quote.items.map(q => q.id), [spare])
  ship(5, 39, ids)
  assert.equal(rules.contracts.marks(), 36)
  assert.ok(!game(structuredClone(state)).contracts.available(5))
  assert.equal(farm.farm.port.store[0].id, spare)
})

test('choosing either route always gives each island a different crop on the following tour', () => {
  const { contracts } = port(64).rules
  // A player taking the slower route can see two full planting rotations.
  const crops = (route, turn) => contracts.manifest(route, turn).filter(q => q.n < 6)
  for (let turn = 3; turn < 51; turn++) {
    for (const route of turn === 3 ? [4] : [4, 5]) {
      const current = crops(route, turn)
      for (const choice of [4, 5]) {
        for (const { n, region } of crops(choice, turn + 1)) {
          assert.notEqual(n, current.find(q => q.region === region).n,
            `tour ${turn+1} to ${turn+2}, route ${route} to ${choice}, island ${region}`)
        }
      }
    }
  }
})

test('cooking for the Grand Tour leaves its specific fruit available for the delivery', () => {
  const { add, farm, rules, state, ship } = port(64)
  const fruit = [add(0, 0, 94), add(1, 1, 110), add(2, 2, 207), add(4, 3, 555)]
  const bread = add(14, null, 172)
  const kitchen = goods(state, rules, timing(state, now))
  // A normal jam could consume the Melon and White Squash, but these are promised.
  assert.throws(() => kitchen.brew(0, 4), /unverified/)
  assert.equal(farm.port.store.length, 5)
  add(0, 1, 148)
  add(2, 0, 301)
  kitchen.brew(0, 4)
  assert.deepEqual(farm.port.store.map(q => q.id), [...fruit, bread])
  const jar = farm.port.pot
  state.last = now + 13000
  goods(state, rules, timing(state, state.last)).bottle()
  ship(4, 0, [...fruit, jar.id, bread])
  assert.equal(farm.port.store.length, 0)
  assert.equal(farm.port.stamps, 5)
})
