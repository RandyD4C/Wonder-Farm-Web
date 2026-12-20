const zone = (t) => Math.floor((t - s.start) / 45000),
  weather = (t) => [0, 1, 2, 0, 3, 4, 1, 5][((zone(t) % 8) + 8) % 8],
  owned = (i) => validPlot(i) && order.indexOf(i) < s.land,
  price = costLand
const isNight = (t) => Math.floor((t - s.start) / 90000) % 2 === 1 || [4, 5].includes(weather(t))
function plant(n) {
  return { n, region: s.isle, g: 0, wet: s.pet, kind: -1, mods: [], w: 1 }
}
function growthBonus(p, i, t) {
  const r = p.region
  if (r === 0 && p.wet && p.n < 3) return islandPerk(r)
  if (r === 3 && isNight(t)) return islandPerk(r)
  if (r !== 1) return 0
  // Only shared edges count. A ripe neighbour still helps its partner.
  for (const j of [i - 4, i + 4, i - 1, i + 1]) {
    if (isleOf(j) !== r || Math.abs(i % 4 - j % 4) > 1) continue
    if (s.plots[j] && s.plots[j].n !== p.n) return islandPerk(r)
  }
  return 0
}
function growthRate(p, w, bonus) {
  return travel() * (p.wet ? 1.65 : 1) * (w === 1 ? 2 : 1) * (1 + bonus / 100)
}
function sale(p) {
  return harvestCoins(cropValue(p.n, mult[p.kind], p.w, p.mods.length, plantMutations.factor(p.mutation)))
}
function cropDraw(p, index) {
  const cloud = globalThis.farmCloud
  if (!cloud) return Math.random()
  // Starter crops are already mature. All other draws are issued at planting.
  return cloud.rolls[s.plots.indexOf(p)]?.[index] ?? 0.5
}
function ripe(p, w, k) {
  let r = cropDraw(p, 0)
  p.kind = r < 0.001 ? 5 : r < 0.01 ? 4 : r < 0.05 ? 3 : r < 0.15 ? 2 : r < 0.35 ? 1 : 0
  if (w === 5 && cropDraw(p, 1) < 0.06) p.kind = 5
  p.kind = qualityWhenRipe(p, k ?? p.kind)
  p.w = +((0.65 + cropDraw(p, 2) * 0.9) * (p.kind === 1 ? 4 : 1)).toFixed(2)
  plantMutations.ripen(p, w, () => cropDraw(p, 3))
  p.value = sale(p)
  p.g = 1
}
function advance(t) {
  if (t <= s.last) return
  if (globalThis.farmCloud) {
    if (s.plots.some((p, i) => p && p.g < 1 && !globalThis.farmCloud.rolls[i])) return
    globalThis.farmCloud.record('grow')
  }
  let a = s.last
  const starts = globalThis.farmCloud?.rolls.starts
  // A delayed planting request may have been approved after the last frame.
  if (starts && Object.keys(starts).length) {
    const first = Math.min(...s.plots.map((p, i) => p && p.g < 1 ? starts[i] ?? a : Infinity))
    if (Number.isFinite(first)) a = Math.max(a, first)
  }
  while (a < t && s.plots.some((p) => p && p.g < 1)) {
    let w = weather(a),
      end = Math.min(t, s.start + (zone(a) + 1) * 45000)
    for (let [i, p] of s.plots.entries())
      if (p && p.g < 1) {
        const from = Math.max(a, starts?.[i] ?? a)
        if (from >= end) continue
        if (p.seen !== zone(a)) {
          p.seen = zone(a)
          if (w >= 2 && cropDraw(p, 3 + w) < 0.32 && !p.mods.includes(w)) p.mods.push(w)
        }
        p.g += growthRate(p, w, growthBonus(p, i, from)) * (end - from) / 1000 / crops[p.n][2]
        if (p.g >= 1) ripe(p, w)
      }
    a = end
  }
  s.last = t
}
function stock() {
  let round = Math.floor((gameTime() - s.start) / 90000)
  if (round !== s.stock) {
    s.stock = round
    s.bought = 0
  }
  return 2 + (((round % 3) + 3) % 3)
}
