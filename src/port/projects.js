// Built on the host island, usable across the whole farm. An old save
// without a construction ledger has every site at ground level.
const islandProjects = (() => {
  const sites = [
    { zh: '种子屋', en: 'Seed House', costs: [8000, 24000] },
    { zh: '果酱坊', en: 'Jam Works', costs: [14000, 42000] },
    { zh: '牧场粮仓', en: 'Feed Silo', costs: [20000, 60000] },
    { zh: '星辰钟楼', en: 'Clock Tower', costs: [28000, 84000] },
  ]
  const open = () => s.land === 64 && P.contracts[4] >= 4
  const level = r => P.projects?.[r] ?? 0
  function build(r, stage, price) {
    if (!open() || !Number.isInteger(r) || !sites[r] || stage !== level(r) ||
        !Number.isSafeInteger(price) || price !== sites[r].costs[stage] || s.cash < price) return false
    P.projects ??= [0, 0, 0, 0]
    s.cash -= price
    P.projects[r]++
    return true
  }
  const seedTarget = stage => stage === 1 ? 2 : 6
  function refill() {
    if (!level(0)) return null
    const target = seedTarget(level(0))
    const counts = s.bag.slice(0, 5).map(n => Math.max(0, target - n))
    const total = counts.reduce((sum, n, i) => sum + cost(i, n), 0)
    return total ? { counts, target, total } : null
  }
  function restock(price) {
    const quote = refill()
    if (!quote || price !== quote.total || s.cash < price) return false
    s.cash -= price
    s.bought = Math.min(3, s.bought + quote.counts[stock()])
    quote.counts.forEach((n, i) => { s.bag[i] += n })
    return true
  }
  const cookSeconds = j => recipes[j][3] * (1 - level(1) / 4)
  const townSeconds = recipe => recipe[2] - (recipe[0] == null ? 0 : 3 * level(3))
  return { sites, open, level, build, seedTarget, refill, restock, cookSeconds, townSeconds }
})()
