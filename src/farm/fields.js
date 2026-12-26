const adoptionFee = 3500
function initializePlots() {
  if (s.initialized) return
  s.initialized = true
  for (let [i, n, g] of [
    [5, 0, 1],
    [6, 1, 0.84],
    [9, 3, 0.55],
  ]) {
    let p = (s.plots[i] = plant(n))
    p.g = g
    if (g === 1) {
      p.infusion = 0
      ripe(p, 0, 1)
      p.w = 3.28
      p.value = sale(p)
    }
  }
}

function cost(i, count = 1) {
  const base = crops[i][1]
  const discounted = stock() === i ? Math.min(count, 3 - s.bought) : 0
  return discounted * Math.floor(base / 2) + (count - discounted) * base
}
const canRescue = () => !s.plots.some(Boolean) && !s.bag.some(Boolean) && s.cash < crops[0][1]

function nameOf(p) {
  return (
    plantMutations.name(p.mutation, false) + p.mods.map((i) => mods[i]).join('') +
    (p.kind > 0 ? kinds[p.kind] : '') + speciesName(p.n, p.region || 0)
  )
}

function collectCrop(i, store) {
  const p = s.plots[i]
  if (store) stash(p)
  else s.cash += p.value
  const extra = manor.extraFruit()
  if (extra) stash({ n: p.n, region: p.region, kind: 0, mods: [], w: 1, value: crops[p.n][3] })
  s.mat[p.n]++
  const tag = bookKey(p.region || 0, p.n, p.kind)
  const fresh = !s.book[tag]
  s.book[tag] = (s.book[tag] || 0) + 1
  const record = { name: nameOf(p), w: p.w, v: p.value, n: p.n, k: p.kind, region: p.region }
  const mutation = plantMutations.record(p)
  if (mutation) record.mutation = p.mutation
  s.records.push(record)
  farmClub.harvest(record, i)
  s.records.sort((a, b) => b.w - a.w || b.v - a.v)
  s.records.length = Math.min(10, s.records.length)
  barn.feed++
  P.harvests++
  islandShows.harvest(p)
  const demandBonus = islandDemand.harvest(p)
  s.cash += demandBonus
  const prevCharge = s.charge
  s.charge = Math.min(5, s.charge + (P.owned[2] && P.harvests % 3 === 0 ? 2 : 1))
  const charging = prevCharge < 5 && s.charge === 5
  const complete = fresh && regionCount(s.isle) === 36
  s.plots[i] = null
  return { fresh, charging, complete, mutation, extra, demandBonus }
}
