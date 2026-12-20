// A mutation is separate from quality and weather traits. Zero is Sunflare.
const plantMutations = (() => {
  const types = [
    { zh: '日焰', en: 'Sunflare', factor: 1.25, pollen: 2 },
    { zh: '凝露', en: 'Dewdrop', factor: 1.4, pollen: 2 },
    { zh: '雷羽', en: 'Stormwing', factor: 1.6, pollen: 3 },
    { zh: '霜花', en: 'Frostbloom', factor: 1.8, pollen: 3 },
    { zh: '月蝶', en: 'Moonwing', factor: 2, pollen: 4 },
    { zh: '星环', en: 'Starfall', factor: 2.5, pollen: 5 },
  ]
  const inRange = (i, list) => Number.isInteger(i) && i >= 0 && i < list.length
  const valid = id => inRange(id, types)
  const name = (id, english = bookState.language === 'en') => valid(id) ? types[id][english ? 'en' : 'zh'] : ''
  const factor = id => valid(id) ? types[id].factor : 1
  // Display only. Sale pricing rounds once, after weight and weather are applied.
  const comboFactor = (k, id) => Number((mult[k] * factor(id)).toFixed(2))
  const album = s.mutations ??= { entries: {}, trialUsed: false }
  const count = (r, n, id) => album.entries[bookKey(r, n, id)] || 0
  const found = (r, n) => types.filter((_, id) => count(r, n, id)).length
  const collected = r => crops.reduce((sum, _, n) => sum + found(r, n), 0)
  const total = () => islandNames.reduce((sum, _, r) => sum + collected(r), 0)

  // Require a harvest that shows both the quality and the mutation on the same plant.
  const comboKey = (r, n, k, id) => bookKey(r, n, k) + '-' + id
  const validCombo = (r, n, k, id) =>
    valid(id) && inRange(r, islandNames) && inRange(n, crops) && inRange(k, kinds)
  const validBest = best => Number.isFinite(best?.w) && best.w > 0 && Number.isSafeInteger(best.v) && best.v > 0
  function combo(r, n, k, id) {
    if (!validCombo(r, n, k, id)) return null
    const best = album.combos?.[comboKey(r, n, k, id)]
    return validBest(best) ? best : null
  }
  function comboCount(r, n) {
    if (!album.combos) return 0
    if (r === undefined && n === undefined) return islandNames.reduce((sum, _, i) => sum + comboCount(i), 0)
    if (!inRange(r, islandNames)) return 0
    if (n === undefined) return crops.reduce((sum, _, i) => sum + comboCount(r, i), 0)
    if (!inRange(n, crops)) return 0
    let matches = 0
    for (let k = 0; k < kinds.length; k++) {
      for (let id = 0; id < types.length; id++) {
        if (validBest(album.combos[comboKey(r, n, k, id)])) matches++
      }
    }
    return matches
  }
  function remember(r, n, k, id, w, v) {
    if (!validCombo(r, n, k, id) || !validBest({ w, v })) return false
    const combos = album.combos ??= {}
    const key = comboKey(r, n, k, id)
    const best = combos[key]
    if (!validBest(best)) {
      combos[key] = { w, v }
      return true
    }
    best.w = Math.max(best.w, w)
    best.v = Math.max(best.v, v)
    return false
  }
  // Older saves only prove combinations in the player's own top ten and trophy cabinet.
  // Warehouse fruit can be bought, so it is deliberately excluded.
  if (!album.combos || typeof album.combos !== 'object' || Array.isArray(album.combos)) {
    delete album.combos
    for (const p of [...(s.records || []), ...Object.values(s.trophies || {})]) {
      if (p) remember(p.region ?? 0, p.n, p.k, p.mutation, p.w, p.v)
    }
  }

  function record(p) {
    if (!valid(p?.mutation)) return null
    const r = p.region ?? 0
    if (!inRange(r, islandNames) || !inRange(p.n, crops)) return null
    const key = bookKey(r, p.n, p.mutation)
    const fresh = !album.entries[key]
    album.entries[key] = (album.entries[key] || 0) + 1
    const complete = fresh && found(r, p.n) === types.length
    if (complete) s.bag[5]++
    const comboFresh = remember(r, p.n, p.kind, p.mutation, p.w, p.value)
    return { fresh, complete, comboFresh }
  }

  const chance = p => (p.wet ? 16 : 8) + manor.rank('research') * .5 +
    (p.wet && p.region === 2 ? islandPerk(2) : 0)
  function ripen(p, climate, draw = Math.random) {
    if (valid(p.infusion)) p.mutation = p.infusion
    else if (draw() * 100 < chance(p)) p.mutation = climate
    delete p.infusion
  }
  const free = () => !album.trialUsed
  const cost = (id, climate) => free() ? 0 :
    Math.max(1, types[id].pollen - Number(id === climate) - manor.pollen())
  const eligible = p => p && p.g < 1 && !valid(p.infusion)
  function infuse(p, id, climate, shown) {
    if (!eligible(p) || !valid(id) || shown !== cost(id, climate) || s.mat[p.n] < shown) return false
    s.mat[p.n] -= shown
    album.trialUsed = true
    p.infusion = id
    return true
  }
  return {
    types, name, factor, valid, record, count, found, collected, total, combo, comboCount, comboFactor,
    chance, ripen, free, cost, eligible, infuse,
  }
})()
