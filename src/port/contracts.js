// Each route rotates on delivery, so an unfinished order survives trips and reloads.
const contracts = (() => {
  const counts = P.contracts ??= [0, 0, 0, 0, 0]
  const marks = () => tourMarks(P)
  const nextDesign = () => tourDesigns.find(item => item.marks > marks())
  // Rows contain crop slots followed by kitchen or town product IDs.
  const routes = [
    [[0, 1], [1, 2, 6], [0, 3, 14], [2, 4, 9]],
    [[0, 2], [1, 3, 7], [2, 4, 15], [0, 5, 8]],
    [[1, 2], [0, 3, 9], [2, 4, 14], [1, 5, 6]],
    [[0, 4], [2, 3, 8], [1, 5, 15], [3, 4, 7]],
    [[0, 1, 2, 4, 6, 14], [1, 2, 0, 3, 7, 9], [2, 5, 4, 0, 8, 15], [3, 4, 1, 5, 9, 14]],
  ]
  // Both offers advance the same tour. Each island sees all six crops
  // before taking the next island's planting sequence.
  const shipments = [[6, 15], [7, 14], [8, 9], [9, 15], [6, 14], [7, 8]]
  // Each Collector order swaps two products. A complete set takes twelve
  // of these orders, using every kitchen and town product equally often.
  const commissions = [
    [6, 7, 14, 15], [7, 8, 9, 14], [6, 7, 9, 15], [6, 8, 14, 15],
    [7, 8, 9, 15], [6, 7, 9, 14], [8, 9, 14, 15], [6, 7, 8, 15],
    [6, 8, 9, 14], [7, 9, 14, 15], [6, 7, 8, 14], [6, 8, 9, 15],
  ]
  function available(route) {
    if (route === 5) return s.land === 64 && counts[4] >= 4 && !!nextDesign()
    return Number.isInteger(route) && (route === 4 ? s.land === 64 : !!s.zones[route])
  }
  function manifest(route, turn) {
    if (route >= 4 && turn >= 4) {
      const step = turn - 4, collector = route === 5
      // Neither route repeats the previous crop, even when switching routes.
      const pattern = collector ? [5, 3, 0, 4] : [2, 0, 4, 1]
      const products = collector ? commissions : shipments
      const fruit = pattern.map((_, region) => ({
        n: (pattern[(region + Math.floor(step / 6)) % 4] + step) % 6, region,
      }))
      return fruit.concat(products[step % products.length].map(n => ({ n })))
    }
    const list = routes[route]
    return list[turn % list.length].map((n, i) =>
      n < 6 ? { n, region: route === 4 ? i : route } : { n })
  }
  function offer(route) {
    if (!available(route)) return null
    const tour = route >= 4
    const turn = counts[tour ? 4 : route]
    const need = manifest(route, turn)
    const items = findGoods(need)
    // Pay for planning, independently of crop rarity and Trade rank. Only
    // the first pass through the four local recipes gets the daily premium.
    const day = journeyRewards.today()
    const paid = P.contractDay?.day >= day ? P.contractDay.paid[route] : 0
    const remaining = tour ? 0 : routes[route].length - paid
    const pair = need.length === 2
    const premium = tour ? (route === 5 ? 750 : 3000) : remaining ? (pair ? 200 : 1200) : 0
    const bonus = portBonus(tour ? 500 : pair ? 150 : 300) + premium
    const reward = tour && turn >= 4 ? Math.min(route === 5 ? 3 : 1, tourDesigns.at(-1).marks - marks()) : 0
    return {
      turn, need, items, ready: items.every(Boolean), bonus, day, remaining, reward,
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
    if (route < 4 && deal.remaining) {
      if (!P.contractDay || P.contractDay.day < deal.day) P.contractDay = { day: deal.day, paid: [0, 0, 0, 0] }
      P.contractDay.paid[route]++
    }
    if (route === 5) P.collectorTrips = (P.collectorTrips ?? 0) + 1
    counts[route === 5 ? 4 : route]++
    s.cash += deal.total
    P.stamps += deal.stamps
    farmClub.gain(25)
    return true
  }
  return { offer, deliver, available, manifest, marks, nextDesign }
})()
