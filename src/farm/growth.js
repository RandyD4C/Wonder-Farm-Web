const zone = (t) => Math.floor((t - s.start) / 45000),
  weather = (t) => [0, 1, 2, 0, 3, 4, 1, 5][((zone(t) % 8) + 8) % 8],
  owned = (i) => validPlot(i) && order.indexOf(i) < s.land,
  price = costLand
const isNight = (t) => Math.floor((t - s.start) / 90000) % 2 === 1 || [4, 5].includes(weather(t))
function plant(n) {
  return { n, region: s.isle, g: 0, wet: s.pet, kind: -1, mods: [], w: 1 }
}
function sale(p) {
  return Math.round(crops[p.n][3] * mult[p.kind] * p.w * (1 + p.mods.length * 0.5) * plantMutations.factor(p.mutation))
}
function ripe(p, w, k) {
  let r = Math.random()
  p.kind = r < 0.001 ? 5 : r < 0.01 ? 4 : r < 0.05 ? 3 : r < 0.15 ? 2 : r < 0.35 ? 1 : 0
  if (w === 5 && Math.random() < 0.06) p.kind = 5
  p.kind = qualityWhenRipe(p, k ?? p.kind)
  p.w = +((0.65 + Math.random() * 0.9) * (p.kind === 1 ? 4 : 1)).toFixed(2)
  plantMutations.ripen(p, w)
  p.value = sale(p)
  p.g = 1
}
function advance(t) {
  if (t <= s.last) return
  let a = s.last
  while (a < t && s.plots.some((p) => p && p.g < 1)) {
    let w = weather(a),
      end = Math.min(t, s.start + (zone(a) + 1) * 45000)
    for (let p of s.plots)
      if (p && p.g < 1) {
        if (p.seen !== zone(a)) {
          p.seen = zone(a)
          if (w >= 2 && Math.random() < 0.32 && !p.mods.includes(w)) p.mods.push(w)
        }
        p.g += ((travel() * (end - a)) / 1000 / crops[p.n][2]) * (p.wet ? 1.65 : 1) * (w === 1 ? 2 : 1)
        if (p.g >= 1) ripe(p, w)
      }
    a = end
  }
  s.last = t
}
function stock() {
  let round = Math.floor((Date.now() - s.start) / 90000)
  if (round !== s.stock) {
    s.stock = round
    s.bought = 0
  }
  return 2 + (((round % 3) + 3) % 3)
}
