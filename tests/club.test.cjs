const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const script = new vm.Script(readFileSync(join(__dirname, '../src/market/club.js'), 'utf8') + '\n;farmClub')

function farm(s = { records: [], cash: 0, market: { owned: [], wear: {}, gems: 0 } }, gameTime) {
  let offset = 0
  const barn = { feed: 0, autoFeed: false }
  const club = script.runInNewContext({
    Date: class extends Date { constructor() { super(2026, 11, 16 + offset, 12) } },
    s, barn, gameTime, T: { wood: 0, brick: 0 }, bookState: { revision: 0 },
    bookKey: (r, n, k) => (r ? r + ':' : '') + n + '-' + k,
    market: { earn(amount) { s.market.gems += amount } },
    staleBook: false, olderJournal: () => false, save() {}, refresh() {},
  })
  return { s, barn, club, day(n) { offset = n; club.tick() } }
}

test('starter gift and first purchase pet are each granted once per save', () => {
  const { s, club } = farm()
  assert.equal(club.purchase('member'), true)
  assert.deepEqual(s.market.owned, ['chick'])
  assert.equal(club.purchase('gift'), true)
  assert.equal(club.worn('pet'), 'lucky')
  assert.equal(club.frame(), 'gold')
  assert.equal(club.worn('harvest'), 'spark')
  const restored = farm(structuredClone(s))
  assert.equal(restored.club.purchase('gift'), false)
  assert.equal(restored.s.market.gems, 100)
  assert.deepEqual(restored.s.market.owned, ['chick'])
})

test('club daily gems follow local calendar days and membership perks expire before renewal', () => {
  const { s, club, barn, day } = farm()
  club.purchase('member')
  barn.autoFeed = true
  assert.equal(club.remaining(), 30)
  assert.equal(club.purchase('member'), false)
  assert.equal(club.daily(), true)
  assert.equal(club.daily(), false)
  day(29)
  assert.equal(club.remaining(), 1)
  assert.equal(club.daily(), true)
  day(28)
  assert.equal(club.daily(), false)
  assert.equal(s.market.gems, 20)
  day(30)
  assert.equal(club.daily(), false)
  assert.equal(barn.autoFeed, false)
  assert.equal(club.worn('pet'), '')
  assert.equal(club.equip('bunny'), false)
  assert.equal(club.purchase('member'), true)
  assert.equal(club.remaining(), 30)
  assert.equal(club.worn('pet'), 'bunny')
  assert.equal(club.daily(), true)
})

test('a paid Club period displays at most 30 days and lasts until the exact provider expiry', () => {
  let now = Date.UTC(2026, 11, 20, 7)
  const { club } = farm(undefined, () => now)
  const paidUntil = Date.UTC(2027, 0, 19, 10) // 30 days and 3 hours after payment
  club.subscribe(paidUntil, true)
  assert.equal(club.remaining(), 30)
  assert.equal(club.state.month.paidUntil, paidUntil)
  now = paidUntil - 29 * 86400000
  assert.equal(club.remaining(), 29)
  now = paidUntil - 1
  assert.equal(club.remaining(), 1)
  assert.equal(club.active(), true)
  now = paidUntil
  assert.equal(club.remaining(), 0)
  assert.equal(club.active(), false)
})

test('premium unlocks past levels without repeating free rewards or advancing XP', () => {
  const { club, s } = farm()
  club.gain(400)
  assert.equal(club.level(), 5)
  assert.deepEqual({ ...club.claim(1) }, { coin: 100, hay: 4, wood: 3, brick: 2, gems: 6 })
  assert.equal(club.purchase('pass', 1), true)
  assert.equal(club.purchase('pass', 1), false)
  assert.equal(club.level(), 5)
  assert.deepEqual({ ...club.claim(1) }, { coin: 200, hay: 8, wood: 6, brick: 4, sprout: 1 })
  assert.equal(club.claim(1), undefined)
  assert.equal(s.cash, 300)
  assert.equal(s.market.gems, 6)
  club.gain(5000)
  assert.equal(club.level(), 50)
  assert.equal(club.claim(1).moon, 1)
  assert.equal(new Set(s.club.season.claimed).size, 100)
})

test('rollover settles pending loot once, keeps outfits and rejects expired pass confirmations', () => {
  const { club, s, day } = farm()
  club.purchase('pass', 1)
  club.gain(400)
  day(30)
  assert.equal(club.available('sprout'), true)
  assert.equal(s.cash, 300)
  assert.equal(s.market.gems, 6)
  assert.equal(club.state.season.premium, false)
  assert.equal(club.level(), 1)
  assert.equal(club.purchase('pass', 1), false)
  assert.equal(club.claim(1), undefined)
  assert.equal(club.purchase('pass', 2), true)
  club.gain(400)
  assert.equal(club.claim(2).gems, 36) // 6 free gems and 30 for a duplicate outfit
  day(91)
  assert.equal(club.state.season.number, 4)
  assert.equal(club.seasonDays(), 29)
  assert.equal(s.cash, 600)
  assert.equal(s.market.gems, 42)
})

test('cabinet migrates legacy records and retains the heaviest crop per island and album entry', () => {
  const old = { n: 0, k: 0, w: 3 }
  const { club, s } = farm({ records: [old, { ...old, w: 1 }, { ...old, region: 1, w: 4 }] })
  assert.equal(s.trophies['0-0'].w, 3)
  club.harvest({ ...old, w: 5 })
  club.harvest({ ...old, k: 1, w: 2 })
  const restored = farm(structuredClone(s))
  assert.equal(restored.s.trophies['0-0'].w, 5)
  assert.equal(restored.s.trophies['0-1'].w, 2)
  assert.equal(restored.s.trophies['1:0-0'].w, 4)
})
