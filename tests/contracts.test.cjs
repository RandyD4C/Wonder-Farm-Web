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

test('a three-shipment festival survives trading, rotates host and awards a permanent island lantern', () => {
  const farm = port(64)
  const { farm: s, state, rules, ship } = farm
  const board = rules.contracts
  s.port.contracts[4] = 39
  assert.equal(board.offer(6), null)
  assert.throws(() => ship(6, 0, []), /unverified/)
  ship(4, 39, fill(farm, 4))
  rules.manor.sync()
  const xp = s.manor.xp
  const garden = rules.createGarden(s, () => [])
  assert.ok(!garden.unlocked('bellLight'))
  const first = board.offer(6)
  assert.ok(first.need.every(q => q.n < 6))
  assert.ok(first.need.filter(q => q.region === 0).length >= 2)
  const shipment = fill(farm, 6)
  ship(6, 0, shipment)
  assert.throws(() => ship(6, 0, shipment), /unverified/)
  const second = board.offer(6)
  assert.ok(second.need.some(q => q.n >= 6 && q.n <= 9))
  ship(4, 40, fill(farm, 4))
  assert.deepEqual(game(structuredClone(state)).contracts.offer(6).need, second.need)
  ship(6, 1, fill(farm, 6))
  assert.ok(!garden.unlocked('bellLight'))
  const finale = board.offer(6)
  assert.equal(new Set(finale.need.filter(q => q.n < 6).map(q => q.region)).size, 4)
  assert.ok(finale.need.some(q => q.n === 14 || q.n === 15))
  const ids = fill(farm, 6)
  const previous = structuredClone(state)
  ship(6, 2, ids)
  rules.manor.sync()
  assert.equal(s.manor.xp, xp + 120 + 3 * 100)
  assert.equal(s.port.contracts[4], 41)
  assert.equal(board.marks(), 36)
  assert.ok(garden.unlocked('bellLight'))
  assert.ok(!garden.unlocked('sunLight'))
  assert.ok(board.offer(6).need.filter(q => q.region === 1).length >= 2)
  const progress = { ...s, garden: { unlocked: [], layouts: [[{ id:'bellLight', tile:1, turn:0 }], [], [], []] } }
  verify(previous, { profile, progress, actions: [[now, 'contract', 6, 2, ids]] }, now)
  const fake = structuredClone(progress)
  fake.port.festivalSteps += 3
  assert.throws(() => verify(previous, { profile, progress: fake }, now), /unverified/)
  const locked = structuredClone(progress)
  locked.garden.layouts[0][0].id = 'sunLight'
  assert.throws(() => verify(previous, { profile, progress: locked }, now), /unverified/)
})

test('festival orders can always be farmed, and the next visit to an island asks for a different harvest', () => {
  const farm = port(64)
  const { rules, ship } = farm
  farm.farm.port.contracts[4] = 40
  const rounds = []
  for (let turn = 0; turn < 36; turn++) {
    const { need } = rules.contracts.offer(6)
    const set = new Set(need.map(q => q.region + '/' + q.n))
    assert.equal(set.size, need.length)
    if (turn >= 12) assert.notDeepEqual(need, rounds[turn-12])
    rounds.push(need)
    ship(6, turn, fill(farm, 6))
  }
  assert.equal(rules.contracts.offer(6).turn, 36)
  assert.ok(!farm.farm.adventures)
})

test('returning hosts let a grower and a cook take turns without double claiming one festival stage', () => {
  const farm = port(64)
  const { state, rules, ship } = farm
  const { contracts } = rules, { port: ledger } = state.farm
  ledger.contracts[4] = 40
  ledger.festivalSteps = 11
  rules.manor.sync()
  assert.equal(contracts.offer(7), null)
  ship(6, 11, fill(farm, 6))
  assert.equal(contracts.offer(7), null)
  ship(6, 12, fill(farm, 6))
  const market = contracts.offer(6), workshop = contracts.offer(7)
  assert.ok(workshop)
  assert.ok(market.need.every(q => q.n < 10))
  assert.ok(workshop.need.some(q => q.n >= 14))
  assert.ok(market.stamps > workshop.stamps)
  assert.ok(market.bonus < workshop.bonus)
  const ids = fill(farm, 6)
  assert.throws(() => ship(7, 13, ids), /unverified/)
  ship(6, 13, ids)
  assert.throws(() => ship(7, 13, ids), /unverified/)
  const feast = contracts.offer(7)
  assert.equal(feast.event.host, 0)
  assert.equal(feast.event.stage, 2)
  assert.ok(feast.need.filter(q => q.n >= 6).length > contracts.offer(6).need.filter(q => q.n >= 6).length)
  const batch = fill(farm, 7), previous = structuredClone(state)
  ship(7, 14, batch)
  rules.manor.sync()
  verify(previous, { profile, progress: state.farm, actions: [[now, 'contract', 7, 14, batch]] }, now)
  assert.equal(previous.farm.port.festivalSteps, 15)
  assert.equal(contracts.offer(7), null)
  assert.equal(contracts.offer(6).event.host, 1)
  assert.equal(ledger.store.length, 0)
})

test('one pass covers only one missing crafted product, with no resale for the absent item', () => {
  const farm = port(64)
  const { rules, add, ship, state } = farm
  const s = state.farm, board = rules.contracts
  s.port.contracts[4] = 4
  const order = board.offer(5)
  const pack = q => add(q.n, q.region, 225)
  const ids = order.need.map((q, i, list) => i === list.length - 1 ? null : pack(q))
  rules.adventureLoot.grant(s, 'fair', true)
  assert.throws(() => ship(5, 4, ids), /unverified/)
  rules.adventureLoot.grant(s, 'sling')
  const before = s.cash
  assert.throws(() => ship(5, 4, [null, ...ids.slice(1)]), /unverified/)
  assert.throws(() => ship(5, 4, [...ids.slice(0, -1), 999]), /unverified/)
  ship(5, 4, ids)
  assert.equal(s.cash, before + 225*(ids.length-1) + order.bonus)
  assert.equal(s.port.store.length, 0)
  assert.equal(board.marks(), 3)
  const more = board.offer(5).need.map((q,i,a) => i === a.length-1 ? null : pack(q))
  assert.throws(() => ship(5, 5, more), /unverified/)
  rules.adventureLoot.grant(s, 'bakery', true, 1)
  more[more.length-1] = pack(board.offer(5).need.at(-1))
  assert.throws(() => ship(5, 5, [...more.slice(0,-1), null]), /unverified/)
  ship(5, 5, more)
  const third = board.offer(5).need.map((q,i) => i === 0 || i === 6 ? null : pack(q))
  assert.throws(() => ship(5, 6, third), /unverified/)
  third[6] = pack(board.offer(5).need[6])
  assert.throws(() => ship(5, 6, third), /unverified/)
  third[0] = pack(board.offer(5).need[0])
  ship(5, 6, third)
  ship(4, 7, board.offer(4).need.map(q => q.n === 15 ? null : pack(q)))
})

test('delivery passes have their own shared daily limit, expire at farm midnight and persist across reloads', () => {
  const farm = port(64)
  const { rules, state } = farm
  const s = state.farm
  state.offset = -480
  state.last = Date.UTC(2026, 11, 20, 15, 59)
  const win = (game, first = false) => rules.adventureLoot.grant(s, game, first, 1)
  win('fair', true)
  for (let i=0;i<3;i++) win('fair')
  assert.equal(rules.adventureLoot.passes().left, 0)
  win('sling')
  win('bakery')
  win('guard')
  win('ranch', true)
  assert.equal(game(structuredClone(state)).adventureLoot.passes().left, 3)
  assert.equal(s.adventures.repeats, 3)
  const packed = () => rules.contracts.offer(4).need.map((q,i,a) => i === a.length-1 ? null : farm.add(q.n, q.region))
  const ids = packed()
  state.last += 60000
  assert.throws(() => farm.ship(4, 0, ids), /unverified/)
  win('guard')
  farm.ship(4, 0, ids)
  assert.equal(rules.adventureLoot.passes().left, 0)
  for (let i=1; i<3; i++) {
    win('sling')
    farm.ship(4, i, packed())
  }
  win('bakery', true)
  assert.throws(() => farm.ship(4, 3, packed()), /unverified/)
})
