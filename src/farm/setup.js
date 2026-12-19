document.querySelectorAll('[data-icon]').forEach((e) => drawIcon(e, e.dataset.icon))
if (!s.initialized) {
  s.initialized = true
  for (let [i, n, g] of [
    [5, 0, 1],
    [6, 1, 0.84],
    [4, 2, 1],
    [9, 3, 0.55],
    [1, 4, 0.28],
  ]) {
    let p = (s.plots[i] = plant(n))
    p.g = g
    if (g === 1) {
      if (i === 5) p.infusion = 0
      ripe(p, 0, i === 5 ? 1 : 0)
      p.w = i === 5 ? 3.28 : 1
      p.value = sale(p)
    }
  }
}
// On older saves, recover the last expanded plot if it is still empty.
if (s.newField === undefined)
  s.newField = s.land > 6 && !s.plots[order[s.land - 1]] ? order[s.land - 1] : null
selected =
  validPlot(s.newField) && owned(s.newField) && isleOf(s.newField) === s.isle && !s.plots[s.newField]
    ? s.newField
    : (localReady(s.isle)[0] ?? fieldsIn()[0])
function wake() {
  advance(Date.now())
  refresh()
}
