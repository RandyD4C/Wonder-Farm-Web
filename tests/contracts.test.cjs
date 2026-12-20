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
  assert.equal(farm.cash, 160 + 95 + 150 + 150)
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
  assert.equal(farm.cash, 160 + 153 + 338 + 270 + 80)
  assert.equal(farm.port.stamps, 3)
  const tour = rules.contracts.offer(4)
  assert.equal(tour.bonus, 980)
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
  assert.deepEqual(restored.contracts.offer(4).need, manifests[0])
  assert.ok(!restored.contracts.offer(4).ready)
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
