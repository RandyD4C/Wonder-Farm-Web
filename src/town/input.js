const pressedTown = new Map()
let tPinch = 0,
  tDragged = false,
  tStartXY
function toTownXY(e) {
  let b = C.getBoundingClientRect()
  return [((e.clientX - b.left) * 480) / b.width, ((e.clientY - b.top) * 380) / b.height]
}
function worldAt(x, y) {
  return [(x - 240) / tView.z + tView.x, (y - 190) / tView.z + tView.y]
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
function tZoom(mult, x = 240, y = 190) {
  let [wx, wy] = worldAt(x, y)
  tView.z = Math.max(0.43, Math.min(1.6, tView.z * mult))
  tView.x = wx - (x - 240) / tView.z
  tView.y = wy - (y - 190) / tView.z
  tPosView()
}
function tSpread() {
  let [a, b] = [...pressedTown.values()]
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}
C.addEventListener('pointerdown', (e) => {
  if (!inTown || e.button !== 0) return
  let point = toTownXY(e)
  if (!pressedTown.size) {
    tDragged = false
    tStartXY = point
  }
  pressedTown.set(e.pointerId, point)
  C.setPointerCapture(e.pointerId)
  if (pressedTown.size === 2) {
    tPinch = tSpread()
    tDragged = true
  }
})
C.addEventListener('pointermove', (e) => {
  if (!inTown) return
  let pt = toTownXY(e),
    prev = pressedTown.get(e.pointerId)
  if (!prev) {
    tHover = tHit(...pt)
    return
  }
  pressedTown.set(e.pointerId, pt)
  if (pressedTown.size >= 2) {
    let dist = tSpread(),
      [a, b] = [...pressedTown.values()]
    if (tPinch > 0) tZoom(dist / tPinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    tPinch = dist
    return
  }
  if (!tDragged && Math.hypot(pt[0] - tStartXY[0], pt[1] - tStartXY[1]) < 4) return
  C.classList.add('panning')
  tDragged = true
  tHover = -1
  tView.x -= (pt[0] - prev[0]) / tView.z
  tView.y -= (pt[1] - prev[1]) / tView.z
  tPosView()
})
function tRelease(e) {
  let active = pressedTown.delete(e.pointerId)
  if (!pressedTown.size) C.classList.remove('panning')
  if (inTown && active && e.type === 'pointerup' && !tDragged) tTap(tHit(...toTownXY(e)))
}
for (let event of ['pointerup', 'pointercancel', 'lostpointercapture']) C.addEventListener(event, tRelease)
C.addEventListener('pointerleave', () => (tHover = -1))
C.addEventListener(
  'wheel',
  (e) => {
    if (!inTown) return
    e.preventDefault()
    tZoom(e.deltaY < 0 ? 1.14 : 1 / 1.14, ...toTownXY(e))
  },
  { passive: false },
)
$('toTown').onclick = () => ranchSwitch(false, true, true)
$('zoomIn').onclick = () => tZoom(1.22)
$('zoomOut').onclick = () => tZoom(1 / 1.22)
$('recenter').onclick = () => {
  tView = { x: 0, y: 250, z: 0.465 }
  tPosView()
}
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
