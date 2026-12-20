// Each route rotates on delivery, so an unfinished order survives trips and reloads.
const contracts = (() => {
  const counts = P.contracts ??= [0, 0, 0, 0, 0]
  // Rows contain crop slots followed by kitchen or town product IDs.
  const routes = [
    [[0, 1], [1, 2, 6], [0, 3, 14], [2, 4, 9]],
    [[0, 2], [1, 3, 7], [2, 4, 15], [0, 5, 8]],
    [[1, 2], [0, 3, 9], [2, 4, 14], [1, 5, 6]],
    [[0, 4], [2, 3, 8], [1, 5, 15], [3, 4, 7]],
    [[0, 1, 2, 4, 6, 14], [1, 2, 0, 3, 7, 9], [2, 5, 4, 0, 8, 15], [3, 4, 1, 5, 9, 14]],
  ]
  function available(route) {
    return Number.isInteger(route) && (route === 4 ? s.land === 64 : !!s.zones[route])
  }
  function manifest(route, turn) {
    const list = routes[route]
    return list[turn % list.length].map((n, i) =>
      n < 6 ? { n, region: route === 4 ? i : route } : { n })
  }
  function offer(route) {
    if (!available(route)) return null
    const turn = counts[route]
    const need = manifest(route, turn)
    const items = findGoods(need)
    const tour = route === 4
    const bonus = portBonus(tour ? 500 : need.length === 2 ? 150 : 300)
    return {
      turn, need, items, ready: items.every(Boolean), bonus,
      total: items.reduce((sum, q) => sum + (q?.v ?? 0), bonus),
      stamps: portStamps(tour ? 5 : need.length), xp: tour ? contractXP.tour : contractXP.local,
    }
  }
  function deliver(route, turn, ids) {
    const deal = offer(route)
    if (!deal?.ready || turn !== deal.turn || !Array.isArray(ids) ||
        ids.length !== deal.items.length || deal.items.some((q, i) => q.id !== ids[i])) return false
    // Lock in past growth before changing the rate of an island.
    if (route === 4 && turn < 4) advance(gameTime())
    useGoods(deal.items)
    counts[route]++
    s.cash += deal.total
    P.stamps += deal.stamps
    farmClub.gain(25)
    return true
  }
  return { offer, deliver, available, manifest }
})()
