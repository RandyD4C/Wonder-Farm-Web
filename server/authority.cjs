const { randomInt } = require('node:crypto')
const { isDeepStrictEqual } = require('node:util')

const { cleanProfile } = require('./profile.cjs')
const { checkProgress } = require('./progress.cjs')
const { timing } = require('./timing.cjs')
const { check } = require('./check.cjs')
const { goods } = require('./goods.cjs')
const { settle, reserve } = require('./trades.cjs')
const { defense } = require('./defense.cjs')
const { ocean } = require('./ocean.cjs')
const { ranch } = require('./ranch.cjs')
const { replay } = require('./heists.cjs')
const { replaySling } = require('./sling.cjs')
const { game, initial } = require('./game.cjs')
const { fields, draws } = require('./fields.cjs')

function heists(data) {
  return { bakery: data?.bakery ?? 0, ranch: data?.ranch ?? 0 }
}

function scores(farm) {
  const record = farm.records[0]
  const best = record
    ? { w: record.w, n: record.n, k: record.k, r: record.region ?? 0 }
    : null
  const album = [0, 0, 0, 0]
  for (const [key, count] of Object.entries(farm.book)) {
    const entry = /^(?:([1-3]):)?[0-5]-[0-5]$/.exec(key)
    if (entry && count > 0) album[Number(entry[1] || 0)]++
  }
  return { best, album, heist: heists(farm.heist) }
}

function baseline(progress, profile, now, offset = 0) {
  const farm = {
    ...initial(now),
    cash: progress?.cash ?? 160,
    market: {
      gems: progress?.market?.gems ?? 0,
      owned: progress?.market?.owned ?? [],
      records: progress?.market?.records ?? [],
      wear: {},
    },
    records: progress?.records ?? [],
    book: progress?.book ?? {},
    heist: heists(progress?.heist),
    heistStars: {
      bakery: progress?.heistStars?.bakery ?? {},
      ranch: progress?.heistStars?.ranch ?? {},
    },
    club: progress?.club,
  }

  if (progress) {
    for (const key of [
      'initialized', 'start', 'last', 'land', 'order', 'zones', 'pet', 'bag', 'plots',
      'mat', 'stock', 'bought', 'charge', 'mutations', 'port', 'town', 'barn', 'garden', 'pendingTrade', 'ocean', 'adventures',
    ]) {
      if (progress[key] !== undefined) farm[key] = progress[key]
    }
  }

  farm.journal = {
    revision: 0,
    planted: progress?.journal?.planted ?? 0,
    claims: progress?.journal?.claims ?? {},
    day: progress?.journal?.day ?? 0,
    total: progress?.journal?.total ?? 0,
  }

  const ranks = scores(farm)
  if (profile) {
    if (profile.best?.w > (ranks.best?.w || 0)) ranks.best = profile.best
    ranks.album = ranks.album.map((n, i) => Math.max(n, profile.album[i]))
    for (const job of ['bakery', 'ranch']) {
      ranks.heist[job] = Math.max(ranks.heist[job], profile.heist?.[job] || 0)
      farm.heist[job] = ranks.heist[job]
    }
  }

  const state = {
    farm: structuredClone(farm),
    ranks, offset, last: now, lastWin: now, diveTime: now,
    rolls: { starts: {} }, delays: {},
  }
  for (const round of ['fair', 'guard', 'cast', 'dive', 'dig']) state.rolls[round] = randomInt(2 ** 32)

  const { invasion } = game(state)
  const defenseState = invasion.state
  state.nextRaid = now + (defenseState.practice?.remaining ?? defenseState.remaining)
  state.farm.plots.forEach((p, i) => {
    if (p && p.g < 1) state.rolls[i] = draws()
  })
  return state
}

function verify(state, { progress, profile, actions = [] }, now, receipt) {
  const clean = cleanProfile(profile)
  const { farm, ranks } = state
  check(Array.isArray(actions) && actions.length <= 256)

  const time = timing(state, now)
  const rules = game(state)
  if (receipt) settle(farm, rules, receipt)

  const handlers = {
    ...fields(state, rules, time),
    ...goods(state, rules, time),
    ...ranch(state, rules, time),
    ...defense(state, rules, time),
    ...ocean(state, rules, now),
    skill(id) {
      rules.advance(state.last)
      check(rules.manor.upgrade(id))
    },
    resetSkills(fee) {
      rules.advance(state.last)
      check(rules.manor.reset(fee))
    },
    manorRewards: () => check(rules.manor.claim()),
    reward(id) {
      if (id === 'daily') check(time.isToday())
      check(rules.journeyRewards.collect(id))
    },
    calendar: () => check(rules.farmClub.tick()),
    memberGift() {
      const paidUntil = farm.club.month?.paidUntil
      if (paidUntil) check(time.approvedTime() < paidUntil)
      check(time.isToday() && rules.farmClub.daily())
    },
    seasonLoot: season => check(rules.farmClub.claim(season)),
    outfit(id) {
      check(typeof id === 'string' && Object.hasOwn(rules.outfits, id))
      const { cost } = rules.outfits[id]
      const wallet = farm.market
      check(cost > 0 && !wallet.owned.includes(id) && wallet.gems >= cost)
      rules.recordGems(wallet, -cost, 'buy', id)
      wallet.owned.push(id)
    },
    heist: (place, level, attempts) => replay(state, now, place, level, attempts, rules.adventureLoot),
    sling: (seed, powers, flights) => replaySling(state, rules, now, seed, powers, flights),
  }

  for (const event of actions) {
    check(Array.isArray(event) && event.length >= 2 && event.length <= 8)
    const [at, type, ...args] = event
    check(Number.isSafeInteger(at) && at >= state.last && at <= now + 1000)
    check(typeof type === 'string' && Object.hasOwn(handlers, type))
    state.last = at

    // A delayed ordinary action can cross midnight. It may not earn XP
    // on an expired pass or trigger payouts for skipped seasons.
    const season = farm.club.season
    const xp = season.xp
    handlers[type](...args)
    // Later actions in a coalesced save may already use the new point or perk.
    if (type !== 'grow') rules.manor.sync()
    if (farm.club.season !== season || season.xp !== xp) {
      check(rules.farmClub.seasonDays(time.today()) > 0)
    }
  }

  reserve(farm, rules, progress.pendingTrade)
  checkProgress(progress, farm, rules)
  return ranking(farm, ranks, progress, clean)
}

function ranking(farm, ranks, progress, clean) {
  check(isDeepStrictEqual(progress.records, farm.records))
  check(isDeepStrictEqual(progress.book ?? {}, farm.book))
  check(isDeepStrictEqual(heists(progress.heist), farm.heist))
  check(isDeepStrictEqual(progress.heistStars ?? { bakery: {}, ranch: {} }, farm.heistStars))
  const earned = scores(farm)
  check(isDeepStrictEqual(clean.best, earned.best))
  check(isDeepStrictEqual(clean.album, earned.album))
  check(isDeepStrictEqual(heists(clean.heist), earned.heist))

  // Older versions occasionally kept a higher score on the public board.
  // Keep that record until the verified farm beats it.
  if ((earned.best?.w || 0) > (ranks.best?.w || 0)) ranks.best = earned.best
  ranks.album = earned.album.map((n, i) => Math.max(n, ranks.album[i]))
  for (const job of ['bakery', 'ranch']) {
    ranks.heist[job] = Math.max(earned.heist[job], ranks.heist[job])
  }
  clean.best = ranks.best
  clean.album = ranks.album
  if (clean.heist || ranks.heist.bakery || ranks.heist.ranch) clean.heist = ranks.heist
  return clean
}

module.exports = { baseline, verify }
