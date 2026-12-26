const { isDeepStrictEqual } = require('node:util')
const { check } = require('./check.cjs')

// The private verifier never reads these values from a submitted save. Also
// reject mismatched copies so another device doesn't load items it can't use.
// Old clients may omit features that hadn't been introduced when they saved.
function match(actual, expected, keys) {
  for (const key of keys) {
    if (actual && Object.hasOwn(actual, key)) {
      check(isDeepStrictEqual(actual[key], expected?.[key]))
    }
  }
}

function checkPlots(plots, farm) {
  if (!plots.length) return
  check(plots.length === farm.plots.length)
  for (const [i, crop] of plots.entries()) {
    const expected = farm.plots[i]
    if (!crop || !expected) {
      check(crop === expected)
      continue
    }
    // The browser can process more intermediate frames before a save.
    check(Number.isFinite(crop.g) && Math.abs(crop.g - expected.g) < 1e-9)
    check(isDeepStrictEqual({ ...crop, g: expected.g }, expected))
  }
}

function checkWallet(progress, farm, rules) {
  check(progress.cash === farm.cash && Number.isSafeInteger(farm.cash) && farm.cash >= 0)
  check(Number.isSafeInteger(farm.market.gems) && farm.market.gems >= 0)
  check((progress.market?.gems ?? 0) === farm.market.gems)
  check(isDeepStrictEqual(progress.market?.owned ?? [], farm.market.owned))
  check(isDeepStrictEqual(progress.club?.month ?? null, farm.club?.month ?? null))
  check((progress.club?.gift ?? false) === (farm.club?.gift ?? false))
  check((progress.club?.season?.premium ?? false) === (farm.club?.season?.premium ?? false))

  match(progress.market, farm.market, ['records'])
  match(progress.club, farm.club, ['owned', 'season', 'latest', 'lastClubClaim'])
  for (const id of Object.values(progress.market?.wear ?? {})) {
    check(!id || farm.market.owned.includes(id))
  }
  for (const id of Object.values(progress.club?.wear ?? {})) {
    check(!id || rules.farmClub.available(id))
  }
}

function checkProgress(progress, farm, rules) {
  checkWallet(progress, farm, rules)
  checkPlots(progress.plots, farm)
  match(progress, farm, ['start', 'land', 'pet', 'bag', 'mat', 'charge', 'order', 'zones'])
  match(progress.journal, farm.journal, ['planted', 'claims', 'day', 'total'])
  check(isDeepStrictEqual(progress.adventures ?? null, farm.adventures ?? null))
  match(progress.mutations, farm.mutations, ['entries', 'trialUsed'])
  if (progress.manor !== undefined) {
    // Only the sky is cosmetic. XP, rank, refunds and payouts come from replay.
    const { aurora, ...submitted } = progress.manor || {}
    const { aurora: unused, ...expected } = farm.manor
    check(isDeepStrictEqual(submitted, expected))
    check(aurora === undefined || aurora === false || (aurora === true && rules.manor.level() === 100))
  } else {
    check(!farm.manor.resetUsed && farm.manor.claimed === 1 && !farm.manor.fruit &&
      rules.manor.points() === rules.manor.level() - 1)
  }
  check((progress.barn?.feedCredit ?? 0) === (farm.barn.feedCredit ?? 0))
  check(isDeepStrictEqual(progress.barn?.yieldCredit ?? [0, 0], farm.barn.yieldCredit ?? [0, 0]))

  const designs = progress.garden?.unlocked ?? []
  check(Array.isArray(designs) && designs.every(id => typeof id === 'string'))
  check(isDeepStrictEqual(designs.toSorted(), (farm.garden?.unlocked ?? []).toSorted()))
  // Positions are cosmetic. The design on each tile must still be earned.
  if (progress.garden?.layouts) {
    const studio = rules.createGarden({ ...farm, garden: { unlocked: designs } }, () => [])
    const { layouts } = progress.garden
    check(Array.isArray(layouts) && layouts.every(rows =>
      Array.isArray(rows) && rows.every(row => studio.unlocked(row?.id))))
  }

  check(isDeepStrictEqual(progress.port?.store ?? [], farm.port.store))
  check(isDeepStrictEqual(progress.port?.contracts ?? [0, 0, 0, 0, 0], farm.port.contracts))
  check(isDeepStrictEqual(progress.port?.contractDay ?? null, farm.port.contractDay ?? null))
  check((progress.port?.collectorTrips ?? 0) === (farm.port.collectorTrips ?? 0))
  check((progress.port?.festivalSteps ?? 0) === (farm.port.festivalSteps ?? 0))
  check(isDeepStrictEqual(progress.port?.projects ?? null, farm.port.projects ?? null))
  check(isDeepStrictEqual(progress.port?.springs ?? null, farm.port.springs ?? null))
  check(isDeepStrictEqual(progress.port?.events ?? null, farm.port.events ?? null))
  check(isDeepStrictEqual(progress.port?.demand ?? null, farm.port.demand ?? null))
  if (progress.port) check(progress.port.serial === farm.port.serial)
  match(progress.port, farm.port, ['jobs', 'stamps', 'owned', 'pot', 'harvests'])
  match(progress.barn, farm.barn, ['feed', 'pens', 'counts', 'fair'])
  match(progress.town, farm.town, [
    'grid', 'wood', 'brick', 'stock', 'trips', 'train', 'jobs', 'xp', 'built', 'collected', 'guardSeed',
  ])
  match(progress.town?.defense, farm.town.defense, ['unlocked', 'squad', 'battle', 'alert', 'lineup'])
  match(progress.ocean, farm.ocean, ['latest', 'catches', 'records'])
  match(progress.ocean?.expedition, farm.ocean.expedition, [
    'tank', 'pearls', 'relics', 'island', 'digs', 'airLevel', 'best', 'report',
  ])
}

module.exports = { checkProgress }
