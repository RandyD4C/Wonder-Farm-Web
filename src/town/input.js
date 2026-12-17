// Extend the portrait view vertically while keeping the camera center on a whole pixel.
new ResizeObserver(([{ contentRect: { width, height } }]) => {
  if (!inTown || !width || !height) return
  const pixels = Math.max(760, Math.round((240 * height) / width) * 4)
  if (C.height === pixels) return
  C.height = pixels
  c.imageSmoothingEnabled = false
}).observe(C)

function toTownXY(e) {
  let b = C.getBoundingClientRect()
  return [((e.clientX - b.left) * 480) / b.width, ((e.clientY - b.top) * C.height) / (2 * b.height)]
}
function worldAt(x, y) {
  return [(x - 240) / tView.z + tView.x, (y - townMidY()) / tView.z + tView.y]
}
function tHit(x, y) {
  let [u, v] = worldAt(x, y)
  if (!tChoice) {
    for (let i of tTiles.slice().reverse()) {
      let b = T.grid[i]
      if (!b || ['road', 'tree'].includes(b.k)) continue
      let [a, d] = tPoint(i),
        h = b.k === 'wheat' ? 17 : b.k === 'park' ? 23 : 34
      if (abs(u - a) < 24 && v > d - h && v < d + 8) return i
    }
  }
  let i = round((v * 2 + u) / 80),
    j = round((v * 2 - u) / 80)
  return i >= 0 && i < 12 && j >= 0 && j < 12 ? tCell(i, j) : -1
}
$('toTown').onclick = () => ranchSwitch(false, true, true)
$('townLog').onclick = $('townGuide').onclick = tGuide
$('townOrders').onclick = () => tShowOrders()
$('townRail').onclick = () => tRail()
$('townStock').onclick = () => port(2)
$('townWorks').onclick = () => tOpenWorks()
$('townRoad').onclick = () => tPick('road')
$('townHint').onclick = () => {
  const ruins = invasion.ruins()
  if (ruins.length) return tFocus(ruins[(ruins.indexOf(tSel) + 1) % ruins.length])
  if (T.train || (!T.trips && P.store.length)) return tRail()
  if (!T.trips) return tGoSource(12)
  if (!T.built) return tPick('home')
  if (tUnlock() && T.grid.some(tReady)) return tOpenWorks()
  tShowOrders()
}
tIcons(document)
