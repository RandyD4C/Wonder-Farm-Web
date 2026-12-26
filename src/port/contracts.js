// Each route rotates on delivery, so an unfinished order survives trips and reloads.
const festivalRoute = 6, craftRoute = 7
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
  // After all four lanterns are earned, a Market or Feast can be supplied
  // by the orchards or the workshops. Both menus complete the same step.
  const menuChoice = turn => turn >= 12 && turn % 3 !== 0
  function available(route) {
    if (route === craftRoute) return available(festivalRoute) && menuChoice(P.festivalSteps)
    if (route === festivalRoute) return s.land === 64 && !nextDesign()
    if (route === 5) return s.land === 64 && counts[4] >= 4 && !!nextDesign()
    return Number.isInteger(route) && (route === 4 ? s.land === 64 : !!s.zones[route])
  }
  // Trade can fund construction between festival deliveries. Only the
  // festival's own counter advances its host, menu and stage.
  function festival(turn, route) {
    const visit = Math.floor(turn / 3), host = visit % 4, stage = turn % 3
    const circuit = Math.floor(visit / 4), menu = host + circuit
    const fruit = (offset, island = 0) => ({ n: (menu + offset) % 6, region: (host + island) % 4 })
    const kitchen = offset => ({ n: 6 + (menu + offset) % 4 })
    const town = offset => ({ n: 14 + (menu + offset) % 2 })
    let need
    if (stage === 0) {
      need = [fruit(0), fruit(1), fruit(2), fruit(3, 1)]
    } else if (!menuChoice(turn)) {
      need = stage === 1 ? [fruit(3), fruit(4, 2), kitchen(0), town(0)] :
        [fruit(5), fruit(4, 1), fruit(0, 2), fruit(2, 3), kitchen(1), kitchen(2), town(1)]
    } else if (route === craftRoute) {
      need = stage === 1 ? [fruit(3), kitchen(0), town(0), town(1)] :
        [fruit(5), fruit(4, 1), kitchen(1), kitchen(2), town(0), town(1)]
      if (stage === 2 && circuit >= 2) need.push(kitchen(3))
    } else {
      need = stage === 1 ? [fruit(3), fruit(4, 2), fruit(5, 1), fruit(0, 3), kitchen(0)] :
        [fruit(5), fruit(4, 1), fruit(0, 2), fruit(2, 3), fruit(3, 2), kitchen(1), kitchen(2)]
      if (stage === 2 && circuit >= 2) need.push(fruit(4))
    }
    return { host, stage, need }
  }
  function manifest(route, turn) {
    if (route >= festivalRoute) return festival(turn, route).need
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
    const tour = route === 4 || route === 5
    const turn = route >= festivalRoute ? P.festivalSteps ?? 0 : counts[tour ? 4 : route]
    const event = route >= festivalRoute ? festival(turn, route) : null
    const need = event ? event.need : manifest(route, turn)
    const items = findGoods(need)
    const missing = need.filter((_, i) => !items[i])
    const craft = missing.find(q => (q.n >= 6 && q.n <= 9) || q.n === 14 || q.n === 15)
    const assist = route >= 4 && !!craft && missing.length === 1 && adventureLoot.passes().left > 0
    // Pay for planning, independently of crop rarity and Trade rank. Only
    // the first pass through the four local recipes gets the daily premium.
    const day = journeyRewards.today()
    const paid = P.contractDay?.day >= day ? P.contractDay.paid[route] : 0
    const remaining = route >= 4 ? 0 : routes[route].length - paid
    let bonus
    if (event) bonus = portBonus(300) + [400, 1200, 2000][event.stage] + (route === craftRoute ? 800 : 0)
    else if (tour) bonus = portBonus(500) + (route === 5 ? 750 : 3000)
    else if (need.length === 2) bonus = portBonus(150) + (remaining ? 200 : 0)
    else bonus = portBonus(300) + (remaining ? 1200 : 0)
    const reward = tour && turn >= 4 ? Math.min(route === 5 ? 3 : 1, tourDesigns.at(-1).marks - marks()) : 0
    // Only a Trade or a Market/Feast (fruit and production together)
    // can renew one of its supplying islands. No banked refills.
    const renewals = route === 4 || event?.stage ? islandDemand.renewals(need) : []
    return {
      turn, need, items, ready: !missing.length, bonus, day, remaining, reward, event, renewals,
      assist, craft,
      total: items.reduce((sum, q) => sum + (q?.v ?? 0), bonus),
      stamps: portStamps(tour ? 5 : need.length),
      xp: event ? contractXP.festival : tour ? contractXP.tour : contractXP.local,
    }
  }
  function deliver(route, turn, ids, renew = null) {
    const deal = offer(route)
    if (!deal || (!deal.ready && !deal.assist) || turn !== deal.turn || !Array.isArray(ids) ||
        ids.length !== deal.items.length || deal.items.some((q, i) => (q?.id ?? null) !== ids[i])) return false
    if (renew !== null && !deal.renewals.includes(renew)) return false
    if (deal.assist && !adventureLoot.usePass()) return false
    // Lock in past growth before changing the rate of an island.
    if (route === 4 && turn < 4) advance(gameTime())
    useGoods(deal.items.filter(Boolean))
    if (renew !== null) P.demand[renew].repeats = 0
    if (route < 4 && deal.remaining) {
      if (!P.contractDay || P.contractDay.day < deal.day) P.contractDay = { day: deal.day, paid: [0, 0, 0, 0] }
      P.contractDay.paid[route]++
    }
    if (route === 5) P.collectorTrips = (P.collectorTrips ?? 0) + 1
    if (deal.event) P.festivalSteps = turn + 1
    else counts[route === 5 ? 4 : route]++
    s.cash += deal.total
    P.stamps += deal.stamps
    farmClub.gain(25)
    return true
  }
  return { offer, deliver, available, manifest, marks, nextDesign }
})()
