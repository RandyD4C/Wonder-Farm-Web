// Each paid entry is keyed by its permanent kite number, including the
// current sponsorship. Leaving the show and coming back never charges again.
const starShows = (() => {
  const themes = ['echo', 'prism', 'phoenix']
  const fee = turn => 4 + turn % 4
  const edition = turn => P.events?.starShows?.[turn]?.theme
  function balance() {
    const { slots, stars } = farmMastery.stats()
    if (slots < 3) return 0
    const spent = Object.values(P.events.starShows ?? {}).reduce((sum, entry) => sum + entry.price, 0)
    return Math.max(0, stars - 20 - spent)
  }
  // Only completed shows have a technique. The ticket for a show in
  // progress has already been paid, but cannot award a ribbon yet.
  function ribbons(theme) {
    const seen = new Set()
    const kites = P.events?.kites ?? []
    for (let i = 0; i < kites.length && seen.size < 3; i++) {
      if (edition(i) === theme) seen.add(kites[i])
    }
    return seen
  }

  const mirror = (choices, start) => [0, 1, 2, 1, 0].map(i => choices[(i + start) % 3])

  // All three shows are playable with ordinary fruit. The initial pair
  // fixes a reachable sweetness before the opening pick or dish can change.
  function offer(theme, turn) {
    const host = turn % 4
    const seed = Math.floor(turn / 4) + host
    const crop = (offset, region = host) => ({ n: (seed + offset) % 5, region })
    let picks = [crop(0), crop(1)]
    if (theme === 'prism') {
      const flavors = ['fresh', 'tart', 'rich', 'floral']
      picks = flavors.map((_, i) => {
        const note = flavors[(seed + i) % flavors.length]
        const n = crops.findIndex((_, n) => chefMenu.note({ region: host, n }) === note)
        return { n, region: host }
      })
    }
    const base = chefMenu.sweetness(picks[0].n) + chefMenu.sweetness(picks[1].n)
    const target = Math.max(3, Math.min(5, base + (turn + 1) % 3 - 1))
    const run = P.events?.run
    if (theme === 'echo') picks = mirror([...picks, crop(2)], run?.opening ?? 0)
    if (theme === 'phoenix' && run?.style != null) {
      const { count, region } = finale(turn, run.style)
      for (let i = 0; i < count; i++) picks.push(crop(i + 2, region))
    }
    return { theme, host, guest: null, turn, target, picks, price: fee(turn) }
  }
  function finale(turn, style) {
    const distance = (turn + style + 1) % 3
    return { region: (turn + distance) % 4, count: 3 - distance }
  }
  // A Prism stop is a flavor. Prefer a ripe or growing match over
  // suggesting another planting, without changing the chef's menu.
  function suggestion(q) {
    const note = chefMenu.note(q)
    let best
    for (const crop of s.plots) {
      if (!crop || chefMenu.note(crop) !== note) continue
      if (!best || crop.g > best.g || (crop.g === best.g && crop.region === s.isle)) best = crop
    }
    return best || q
  }
  return { themes, fee, edition, balance, ribbons, mirror, offer, finale, suggestion }
})()
