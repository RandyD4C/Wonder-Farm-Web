const { test } = require('node:test')
const assert = require('node:assert/strict')
const { baseline, verify } = require('../server/authority.cjs')

const now = Date.UTC(2026, 10, 1, 11)
function starter() {
  return {
    progress: {
      cash: 160, market: { gems: 0, owned: [], records: [] },
      records: [], book: {}, heist: { bakery: 0, ranch: 0 },
      journal: { revision: 0 }, plots: [],
    },
    profile: { name: 'Fern', avatar: 2, best: null, album: [0, 0, 0, 0] },
    actions: [],
  }
}

test('the first online save cannot bootstrap currency, paid perks or a score', () => {
  for (const change of [
    ({ progress }) => { progress.cash++ },
    ({ progress }) => { progress.market.gems = 1 },
    ({ progress }) => { progress.market.owned.push('cat') },
    ({ progress }) => { progress.club = { month: { end: 50000 } } },
    ({ progress, profile }) => {
      progress.heist.bakery = 1
      profile.heist = progress.heist
    },
    ({ progress, profile }) => {
      progress.book['0-1'] = 1
      progress.records.push({ w: 5, k: 1, n: 0, region: 0, v: 1500 })
      profile.album[0] = 1
      profile.best = { w: 5, n: 0, k: 1, r: 0 }
    },
  ]) {
    const command = starter()
    change(command)
    assert.throws(() => verify(baseline(null, null, now), command, now), /unverified/)
  }
})

test('edited reward eligibility, paid cosmetics and invented production cannot be saved for later use', () => {
  for (const change of [
    p => { p.journal.total = 6 },
    p => { p.club = { owned: ['lucky'] } },
    p => { p.market.wear = { pet: 'chick' } },
    p => { p.market.records = [{ type: 'first', delta: 60, balance: 60 }] },
    p => { p.bag = Array(6).fill(99) },
    p => { p.garden = { unlocked: ['statue'] } },
    p => { p.plots = [{ n: 5, g: 1, kind: 5, value: 400000 }] },
    p => { p.barn = { feed: 400 } },
    p => { p.town = { train: { cash: 500, end: 1 } } },
    p => { p.ocean = { records: [{ kept: 1, value: 999 }] } },
  ]) {
    const command = starter()
    change(command.progress)
    assert.throws(() => verify(baseline(null, null, now), command, now), /unverified/)
  }
})

test('an existing farm keeps its stored scores and balances but can never choose its baseline again', () => {
  const old = starter()
  old.progress.cash = 130004
  old.progress.market.gems = 42
  old.progress.heist.ranch = 9
  old.profile.heist = old.progress.heist
  const state = baseline(old.progress, old.profile, now)
  const next = structuredClone(old)
  next.profile.name = 'Sage'
  assert.equal(verify(state, next, now).heist.ranch, 9)
  next.progress.cash++
  next.progress.authority = { cash: next.progress.cash }
  assert.throws(() => verify(state, next, now), /unverified/)
})

function harvest() {
  const command = starter()
  command.actions.push([now, 'harvest', 5, false])
  command.progress.cash += 820
  command.progress.records.push({ name: '日焰巨型西瓜', w: 3.28, n: 0, k: 1, region: 0, v: 820, mutation: 0 })
  command.progress.book['0-1'] = 1
  command.profile.best = { w: 3.28, n: 0, k: 1, r: 0 }
  command.profile.album[0] = 1
  return command
}

test('manor progression is replayed before spending points, including in a single save', () => {
  const state = baseline(null, null, now)
  const command = harvest()
  const m = command.progress.manor = structuredClone(state.farm.manor)
  command.actions.push([now, 'skill', 'plant'])
  m.xp = 39
  m.level = 2
  m.skills.plant = 1
  verify(state, command, now)
  assert.deepEqual(state.farm.manor, m)
  const attempt = (...actions) => verify(structuredClone(state), { ...command, actions }, now)
  assert.throws(() => attempt([now, 'skill', 'research']), /unverified/)
  assert.throws(() => attempt([now, 'manorRewards']), /unverified/)
  m.skills.plant = 0
  m.resetUsed = true
  command.actions = [[now, 'resetSkills', 0]]
  verify(state, command, now)
  m.skills.research = 1
  command.actions = [[now, 'skill', 'research']]
  verify(state, command, now)
  assert.throws(() => attempt([now, 'resetSkills', 0]), /unverified/)
  command.progress.cash -= 200
  m.skills.research = 0
  command.actions = [[now, 'resetSkills', 200]]
  verify(state, command, now)
  assert.equal(state.farm.cash, 780)
})

test('the server grants manor supplies once and rejects fabricated XP and skill credits', () => {
  const command = starter()
  command.progress.journal.planted = 70
  const state = baseline(command.progress, null, now)
  const m = command.progress.manor = structuredClone(state.farm.manor)
  assert.equal(m.level, 5)
  m.claimed = 5
  command.actions = [[now, 'manorRewards']]
  verify(state, command, now)
  assert.equal(state.farm.barn.feed, 18)
  assert.throws(() => verify(structuredClone(state), command, now), /unverified/)
  command.actions = []
  for (const change of [
    p => { p.manor.xp += 100 },
    p => { p.manor.skills.explore++ },
    p => { p.manor.fruit = 99 },
    p => { p.manor.aurora = true },
    p => { p.barn = { feedCredit: 99 } },
    p => { p.barn = { yieldCredit: [99, 99] } },
  ]) {
    const fake = structuredClone(command)
    change(fake.progress)
    assert.throws(() => verify(structuredClone(state), fake, now), /unverified/)
  }
})

test('backdating inputs after a long absence cannot generate hours of production or daily gifts', () => {
  const later = now + 7 * 86400000
  const timers = starter()
  timers.actions = [[now, 'feed', 0], [now + 18000, 'take', 0, true]]
  timers.progress.cash += 65
  assert.throws(() => verify(baseline(null, null, now), timers, later), /unverified|pending/)

  const daily = starter()
  daily.actions = [[now, 'reward', 'daily'], [now + 86400000, 'reward', 'daily']]
  daily.progress.cash += 120
  assert.throws(() => verify(baseline(null, null, now), daily, later), /unverified/)
})

test('a lapsed membership cannot collect gems by reporting an earlier date', () => {
  const day = Math.floor(now / 86400000)
  const { progress, profile } = starter()
  progress.club = {
    latest: day, gift: false, month: { end: day + 3, claimed: day - 1 }, owned: [], wear: {},
    season: { start: day, number: 1, xp: 0, claimed: [], premium: false },
  }
  const state = baseline(progress, profile, now)
  progress.club.month.claimed = day
  progress.market.gems = 10
  progress.market.records = [{ at: now, type: 'club-day', i: 0, delta: 10, balance: 10 }]
  const claim = { progress, profile, actions: [[now, 'memberGift']] }
  assert.throws(() => verify(state, claim, now + 10 * 86400000), /unverified/)
})

test('a harvest awaiting confirmation overnight retains its payout and album credit', () => {
  const state = baseline(null, null, now)
  const pending = harvest()
  pending.progress.club = structuredClone(state.farm.club)
  pending.progress.club.season.xp = 8
  const tomorrow = now + 86400000
  const verified = verify(state, pending, tomorrow)
  assert.equal(state.farm.cash, 980)
  assert.deepEqual(verified.album, [1, 0, 0, 0])
})

test('returning after two seasons pays only the last played season and preserves earned premium loot', () => {
  const day = Math.floor(now / 86400000)
  const { progress, profile } = starter()
  progress.club = {
    latest: day, gift: false, month: null, owned: [], wear: {},
    season: { start: day, number: 1, xp: 0, claimed: [], premium: true },
  }
  const state = baseline(progress, profile, now)
  const skipped = now + 30 * 86400000
  const returning = now + 60 * 86400000
  const entry = at => ({ at, type: 'club-roll', i: 0, delta: 0, balance: 0 })
  progress.club.latest = day + 60
  progress.club.season = { start: day + 60, number: 3, xp: 0, claimed: [], premium: false }
  progress.cash += 400
  progress.market.records = [entry(returning), entry(skipped)]
  const actions = [[skipped, 'calendar'], [returning, 'calendar']]
  assert.throws(() => verify(structuredClone(state), { progress, profile, actions }, returning), /unverified/)

  progress.cash -= 100
  progress.market.records = [entry(returning)]
  verify(state, { progress, profile, actions: [[returning, 'calendar']] }, returning)
  assert.equal(state.farm.cash, 460)
})

test('a fish sale needs a real session, enough reeling time, and an unsold catch', () => {
  const state = baseline(null, null, now)
  const start = starter()
  start.actions = [[now, 'cast', 94, 213]]
  verify(state, start, now)
  const fake = starter()
  fake.actions = [[now, 'catch', [0, 500]]]
  assert.throws(() => verify(structuredClone(state), fake, now), /unverified/)
  fake.actions = [[now, 'fishSale', 'all']]
  fake.progress.cash += 500
  assert.throws(() => verify(structuredClone(state), fake, now), /unverified/)
})

test('island relics pay only on first discovery and a dive cannot skip to treasure', () => {
  const state = baseline(null, null, now)
  const first = starter()
  first.actions = [[now, 'visit', 0, true]]
  verify(state, first, now)
  const find = starter()
  const goal = state.farm.ocean.expedition.digs[0].goal
  find.actions = [[now, 'dig', goal]]
  find.progress.cash += 120
  find.progress.adventures = { clears: 1, repeats: 0, day: 20261101, paid: 0 }
  verify(state, find, now)
  assert.equal(state.farm.bag[5], 1)
  assert.throws(() => verify(structuredClone(state), find, now), /unverified/)
  const start = structuredClone(find)
  start.actions = [[now, 'launch']]
  verify(state, start, now)
  start.actions = [[now, 'dive', Array.from({ length: 100 }, () => [2, 0.1])]]
  assert.throws(() => verify(state, start, now), /unverified/)
})

test('a raid needs real elapsed time, an unlocked squad and a win before any defense income', () => {
  const state = baseline(null, null, now)
  const raid = starter()
  raid.actions = [[now, 'raid']]
  assert.throws(() => verify(structuredClone(state), raid, now), /unverified/)
  raid.actions = [[now + 40000, 'raid'], [now + 40000, 'deploy', ['villager']]]
  verify(state, raid, now + 40000)
  raid.actions = [[now + 40000, 'finishRaid']]
  raid.progress.cash += 450
  assert.throws(() => verify(structuredClone(state), raid, now + 40000), /unverified/)
  raid.progress.cash -= 450
  verify(state, raid, now + 40000)
  assert.throws(() => verify(state, raid, now + 40000), /unverified/)
})

test('ranch sales consume feed and respect the production timer and the single free treat', () => {
  const state = baseline(null, null, now)
  const feed = starter()
  feed.actions = [[now, 'feed', 0], [now, 'treat', 0]]
  verify(state, feed, now)
  const collect = starter()
  collect.progress.cash += 130
  collect.actions = [[now + 17000, 'take', 0, true]]
  assert.throws(() => verify(structuredClone(state), collect, now + 17000), /unverified/)
  collect.actions = [[now + 18000, 'take', 0, true]]
  verify(state, collect, now + 18000)
  collect.actions = [[now + 18000, 'feed', 0], [now + 18000, 'treat', 0]]
  assert.throws(() => verify(state, collect, now + 18000), /unverified/)
})

test('the warehouse and train cannot pay for invented, duplicated or unreturned cargo', () => {
  const state = baseline(null, null, now)
  const wheat = { id: 1, n: 12, name: '小麦', v: 42 }
  const work = starter()
  work.actions = [[now, 'work', 77]]
  work.progress.port = { store: [wheat], serial: 2 }
  verify(state, work, now)

  const trip = starter()
  trip.actions = [[now, 'depart', [1, 1]]]
  assert.throws(() => verify(structuredClone(state), trip, now), /unverified/)
  trip.actions = [[now, 'depart', [1]]]
  verify(state, trip, now)
  const collect = starter()
  collect.progress.cash += 107
  collect.actions = [[now + 24999, 'unload']]
  assert.throws(() => verify(structuredClone(state), collect, now + 24999), /unverified/)
  collect.actions = [[now + 25000, 'unload']]
  verify(state, collect, now + 25000)
  assert.throws(() => verify(state, collect, now + 25000), /unverified/)
  const fake = starter()
  fake.progress.port = { store: [wheat] }
  assert.throws(() => verify(baseline(null, null, now), fake, now), /unverified/)
})

test('a buyer must reserve real coins and can only recover the exact failed purchase', () => {
  const state = baseline(null, null, now)
  const command = starter()
  const target = { op: 'buy', id: 19, price: 100, rid: 'a'.repeat(32) }
  command.progress.pendingTrade = { me: 'FARMCODE', target }
  assert.throws(() => verify(structuredClone(state), command, now), /unverified/)
  command.progress.cash = 60
  verify(state, command, now)
  const refund = { rid: target.rid, ok: false, error: 'gone' }
  assert.throws(() => verify(structuredClone(state), starter(), now), /unverified/)
  verify(state, starter(), now, refund)
  const extra = starter()
  extra.progress.cash += 100
  assert.throws(() => verify(state, extra, now, refund), /unverified/)
})

test('only earned daily gifts and unlocked quests can pay, once per eligible claim', () => {
  const state = baseline(null, null, now)
  const first = starter()
  first.progress.cash += 120
  first.actions = [[now, 'reward', 'daily']]
  verify(state, first, now)
  assert.throws(() => verify(state, first, now), /unverified/)
  const unearned = structuredClone(first)
  unearned.progress.market.gems = 15
  unearned.progress.town = { trips: 1 }
  unearned.actions = [[now, 'reward', 'rail']]
  assert.throws(() => verify(state, unearned, now), /unverified/)
  const later = harvest()
  later.actions.push([now, 'reward', 'crop'])
  later.progress.cash += 120 + 80
  verify(state, later, now)
})

test('a legacy member can earn daily gems, spend them once at the listed price, and keep the outfit', () => {
  const old = starter()
  const day = Math.floor(now / 86400000)
  old.progress.club = {
    latest: day, gift: false, month: { end: day + 3, claimed: day - 1 }, owned: [],
    season: { start: day, xp: 0, number: 1, premium: true, claimed: [] }, wear: {},
  }
  old.progress.market.gems = 20
  const state = baseline(old.progress, old.profile, now)
  const claim = structuredClone(old)
  claim.actions = [[now, 'memberGift']]
  claim.progress.market.gems = 30
  claim.progress.market.records.push({ at: now, type: 'club-day', i: 0, delta: 10, balance: 30 })
  claim.progress.club.month.claimed = day
  verify(state, claim, now)
  assert.throws(() => verify(state, claim, now), /unverified/)
  claim.progress.market.gems = 0
  claim.progress.market.records.unshift({ at: now, type: 'buy', i: 'sakura', delta: -30, balance: 0 })
  claim.progress.market.owned = ['sakura']
  claim.actions = [[now, 'outfit', 'sakura']]
  verify(state, claim, now)
  assert.throws(() => verify(state, claim, now), /unverified/)
})

test('a ripe harvest pays its exact value once and earns one regional album entry and a weight record', () => {
  const state = baseline(null, null, now)
  const command = harvest()
  assert.deepEqual(verify(state, command, now), command.profile)
  assert.throws(() => verify(state, command, now), /unverified/)
  for (const change of [
    ({ actions }) => { actions[0][2] = 6 },
    ({ actions }) => { actions[0][0] += 90000 },
    ({ progress }) => { progress.cash++ },
    ({ progress, profile }) => { progress.records[0].w = profile.best.w = 6.2 },
    ({ progress, profile }) => { progress.book['3:5-5'] = 1; profile.album[3]++ },
  ]) {
    const wrong = harvest()
    change(wrong)
    assert.throws(() => verify(baseline(null, null, now), wrong, now), /unverified/)
  }
})

test('a Club payment expires at the provider timestamp even if a claim is backdated within the same farm day', () => {
  const day = Math.floor(now / 86400000)
  const { progress, profile } = starter()
  progress.club = {
    latest: day, gift: false, month: { paidUntil: now + 60000, claimed: -1 }, owned: [], wear: {},
    season: { start: day, number: 1, xp: 0, claimed: [], premium: false },
  }
  const active = baseline(progress, profile, now)
  const expired = structuredClone(active)
  progress.club.month.claimed = day
  progress.club.month.claims = 1
  progress.market.gems = 10
  progress.market.records = [{ at: now, type: 'club-day', i: 0, delta: 10, balance: 10 }]
  const claim = { progress, profile, actions: [[now, 'memberGift']] }
  verify(active, claim, now)
  assert.throws(() => verify(expired, claim, now + 120000), /unverified/)
})

test('renewing Club preserves today’s claim and outfit, even after a short gap in paid access', () => {
  const { game } = require('../server/game.cjs')
  const state = baseline(null, null, now)
  const { farmClub: club, barn } = game(state)
  club.subscribe(now + 60000, true)
  barn.autoFeed = true
  assert.equal(club.worn('pet'), 'bunny')
  assert.equal(club.daily(), true)
  club.equip('bunny')
  assert.equal(club.worn('pet'), '')
  club.subscribe(now + 120000, false)
  assert.equal(club.daily(), false)
  assert.equal(club.worn('pet'), '')
  assert.equal(club.remaining(), 1)

  state.last = now + 120000
  assert.equal(club.active(), false)
  assert.equal(club.tick(), true)
  assert.equal(barn.autoFeed, false)
  assert.equal(club.tick(), false)
  club.subscribe(now + 28 * 86400000, false)
  assert.equal(club.daily(), false)
  state.last += 86400000
  assert.equal(club.daily(), true)
  assert.equal(state.farm.market.gems, 20)
})

test('thirty days of paid Club time cannot grant a 31st daily gift on the last partial day', () => {
  const { game } = require('../server/game.cjs')
  const state = baseline(null, null, now)
  const { farmClub: club } = game(state)
  club.subscribe(now + 30 * 86400000, true)
  for (let day = 0; day < 30; day++) {
    state.last = now + day * 86400000
    assert.equal(club.daily(), true)
  }
  state.last = now + 30 * 86400000 - 3600000
  assert.equal(club.active(), true)
  assert.equal(club.daily(), false)
  assert.equal(state.farm.market.gems, 300)
  state.last += 3600000
  club.subscribe(now + 60 * 86400000, false)
  assert.equal(club.daily(), true)
  assert.equal(state.farm.market.gems, 310)
})
