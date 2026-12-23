// Ranks sync the highest clear. The farm save also keeps each level's best rating.
const heistProgress = (() => {
  const places = ['bakery', 'ranch']
  const valid = n => Number.isSafeInteger(n) && n >= 0
  const best = s.heist ??= {}
  const stars = s.heistStars ??= {}
  for (const place of places) {
    if (!valid(best[place])) best[place] = 0
    stars[place] ??= {}
  }
  const bestStars = (place, level) => stars[place][level] || 0
  const latest = place => Math.min(best[place] + 1, Number.MAX_SAFE_INTEGER)
  const canPlay = (place, level) => places.includes(place) && valid(level) && level > 0 && level <= latest(place)

  function win(h) {
    // The same victory panel is rendered again after watching the recording.
    if (h.phase !== 'won' || Object.hasOwn(h, 'farmReward') || !canPlay(h.place, h.map.level)) return false
    const improved = h.stars > bestStars(h.place, h.map.level)
    return update({ [h.place]: h.map.level }, improved ? h : null, h)
  }

  function update(scores, award, run) {
    const higher = places.filter(place => valid(scores?.[place]) && scores[place] > best[place])
    if (!higher.length && !award && !run) return false
    if (staleBook || olderJournal()) {
      staleBook = true
      note(labelOf('其他页面已更新存档，请刷新。', 'Another tab saved progress. Refresh to sync.'))
      return false
    }
    if (run) {
      run.farmReward = adventureLoot.grant(s, run.place, higher.length > 0, run.map.level)
      if (!run.farmReward && !award) return false
    }
    if (run && globalThis.farmCloud) {
      const attempts = [...run.records.map(record => record.inputs), run.inputs]
      globalThis.farmCloud.record('heist', run.place, run.map.level, attempts)
    }
    for (const place of higher) best[place] = scores[place]
    if (award) stars[award.place][award.map.level] = award.stars
    bookState.revision++
    save()
    return higher.length > 0
  }
  return { places, valid, best, bestStars, latest, canPlay, update, win }
})()
