// One request per full island. Six of each fits a Seed House refill
// and leaves four plots for deliveries, shows or a favourite fruit.
const islandDemand = (() => {
  const size = 6
  // Pair a quick crop with a slower one. Lower value pairs pay more.
  const pairs = [
    [0, 2, 8400],
    [1, 3, 6600],
    [0, 3, 7200],
    [1, 2, 7800],
  ]
  function offer(region) {
    if (fieldsIn(region).length !== 16) return null
    const { turn = 0, counts = [0, 0], repeats = 0 } = P.demand?.[region] ?? {}
    const index = (turn + region) % pairs.length
    const [a, b, full] = pairs[index]
    const bonus = full / [1, 4, 10][repeats]
    const picks = [a, b].map((n, i) => ({ region, n, left: size - counts[i] }))
    const next = pairs[(index + 1) % pairs.length].slice(0, 2)
    return { picks, bonus, full, next }
  }
  function harvest({ region = 0, n }) {
    const request = offer(region)
    if (!request) return 0
    const slot = request.picks.findIndex(p => p.n === n && p.left > 0)
    if (slot < 0) return 0
    P.demand ??= {}
    const round = P.demand[region] ??= { turn: 0, counts: [0, 0] }
    round.counts[slot]++
    if (round.counts.some(count => count < size)) return 0
    round.turn++
    round.counts.fill(0)
    // Start counting only after the gates. Old rotations and unfinished
    // requests carry no penalty, even for a long-established farm.
    if (islandShows.unlocked()) round.repeats = Math.min(2, (round.repeats ?? 0) + 1)
    return request.bonus
  }
  function renewals(need) {
    if (!islandShows.unlocked()) return []
    const regions = new Set(need.filter(q => q.n < 6).map(q => q.region))
    return [...regions].filter(r => P.demand?.[r]?.repeats)
  }
  return { size, offer, harvest, renewals }
})()
