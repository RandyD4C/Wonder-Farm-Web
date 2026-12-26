// Land scenes pan in world coordinates. Farm and Ranch keep their original
// pixel canvases for drawing and postcards, and zoom only their displayed image.
const gameMap = (() => {
  const viewport = $('mapViewport')
  const mobile = matchMedia('(max-width: 900px)')
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
  const zoomLimit = (z, town) => town ? clamp(z, 0.43, 1.6) : clamp(z, 0.75, 3.2)

  // World bounds around the center of the 480 × 380 canvas. Include the outer
  // plot edges on Farm and room for moving animals and their badges on Ranch.
  function fitZoom() {
    if (!mobile.matches || !C.clientWidth) return 1
    const width = grazing ? 352 : 336
    const height = grazing ? 224 : springs.funded(s.isle) ? 298 : 260
    let k = Math.min(viewport.clientWidth / width, viewport.clientHeight / height)
    if (!grazing && sceneDetails.card() && viewport.clientWidth < 480 && islandProjects.level(s.isle)) {
      // When the plot card reduces the map height, leave the outcrop and
      // the front row above the two bottom toolbars.
      const room = viewport.clientHeight / 2 - $('travelTools').offsetHeight - 9
      k = Math.min(k, room / (projectArt.base - 190))
    }
    return zoomLimit(k * 480 / C.clientWidth, false)
  }

  // Camera preferences belong to this browser and save, outside the gameplay journal.
  const viewKey = name => key + ':view:' + name
  function readView(name) {
    try {
      const saved = JSON.parse(localStorage.getItem(viewKey(name)))
      if (!saved) return
      const { x, y, z } = saved
      if ([x, y, z].every(Number.isFinite) && zoomLimit(z, name === 'town') === z) return { x, y, z }
    } catch {
      // A corrupt preference or disabled storage should not prevent play.
    }
  }
  const islandView = () => ({ x: 240, y: 190, z: 1, fit: true })
  const farm = readView('farm') ?? islandView()
  const ranch = readView('ranch') ?? islandView()
  Object.assign(tView, readView('town'))
  const camera = () => inTown ? tView : grazing ? ranch : farm
  const scale = () => (C.clientWidth / 480) * camera().z

  // Batch continuous gestures and flush the last position even on immediate reload.
  const pending = new Map()
  let saveTimer
  function flush() {
    clearTimeout(saveTimer)
    try {
      for (const [name, { x, y, z, fit }] of pending) {
        if (fit) localStorage.removeItem(viewKey(name))
        else localStorage.setItem(viewKey(name), JSON.stringify({ x, y, z }))
      }
    } catch {
      // Views still work in memory if the browser cannot save preferences.
    }
    pending.clear()
  }
  function remember() {
    if (sailing) return
    pending.set(inTown ? 'town' : grazing ? 'ranch' : 'farm', camera())
    clearTimeout(saveTimer)
    saveTimer = setTimeout(flush, 200)
  }
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush()
  })

  function refresh() {
    // Keep all three fishing grounds visible without changing the farm camera.
    if (sailing) {
      C.classList.remove('zoomed')
      C.style.transform = ''
      return
    }
    const view = camera()
    if (view.fit) {
      if (!sceneDetails.card()) Object.assign(view, islandView())
      view.z = fitZoom()
    }
    C.classList.toggle('zoomed', !inTown && view.z > 1)
    if (inTown) {
      C.style.transform = ''
      tPosView()
      return
    }
    view.x = clamp(view.x, 40, 440)
    view.y = clamp(view.y, 40, 340)
    const k = scale()
    C.style.transform = `translate(${(240 - view.x) * k}px, ${(190 - view.y) * k}px) scale(${view.z})`
    const zoomText = Math.round(view.z * 100) + '%'
    if ($('zoomText').textContent !== zoomText) $('zoomText').textContent = zoomText
  }

  function keepSelectionVisible() {
    const view = camera()
    const farmFit = view.fit && !grazing && !inTown && (islandProjects.level(s.isle) > 0 || springs.funded(s.isle))
    if (farmFit) {
      Object.assign(view, islandView())
      refresh()
    }
    const k = scale()
    if (!k) return
    const [x, y] = inTown ? tPoint(tSel) : grazing ? ranchSpot[spot] : plotPoint(selected)
    const { x: oldX, y: oldY } = view
    const width = viewport.clientWidth, height = viewport.clientHeight
    // Leave room for the sprite above its tile and the controls at the edges.
    const side = Math.min(width / 2, Math.max(inTown ? 60 : 0, (width - C.clientWidth) / 2) + 35 * k)
    const crop = s.plots[selected]
    const headroom = !farmFit || crop?.kind === 1 ? 65 : crop ? 48 : 25
    const header = farmFit && height < 235 && width >= 480 ? 0 : 36
    const top = Math.min(height * 0.7, header + headroom * k)
    const bottom = Math.min(height * 0.3, 44 + 22 * k)
    // A portrait plot card brings the zoom controls up below the spring.
    // Leave room for its basin when the selected crop also fits.
    if (farmFit && width < 480 && springs.funded(s.isle)) {
      const room = height / 2 - $('sceneTools').offsetHeight - 12
      view.y = Math.max(view.y, springArt.base + 6 - room / k)
    }
    view.x = clamp(view.x, x - (width / 2 - side) / k, x + (width / 2 - side) / k)
    view.y = clamp(view.y, y - (height / 2 - bottom) / k, y + (height / 2 - top) / k)
    refresh()
    if (!view.fit && (view.x !== oldX || view.y !== oldY)) remember()
  }
  new ResizeObserver(() => {
    if (sceneDetails.card()) keepSelectionVisible()
    else if (!inTown) refresh()
  }).observe(viewport)
  mobile.addEventListener('change', () => refresh())

  // Preserve the point beneath the cursor or the midpoint of a pinch.
  function zoom(factor, x, y) {
    if (sailing) return
    const view = camera()
    const before = scale()
    if (!before) return
    if (!inTown) view.fit = false
    view.z = zoomLimit(view.z * factor, inTown)
    if (x !== undefined) {
      const b = viewport.getBoundingClientRect()
      const shift = 1 / before - 1 / scale()
      view.x += (x - b.left - b.width / 2) * shift
      view.y += (y - b.top - b.height / 2) * shift
    }
    if (x === undefined && sceneDetails.card()) keepSelectionVisible()
    else refresh()
    remember()
  }
  $('zoomIn').onclick = () => zoom(1.22)
  $('zoomOut').onclick = () => zoom(1 / 1.22)
  $('recenter').onclick = () => {
    if (inTown) tView = { x: 0, y: 250, z: 0.465 }
    else Object.assign(camera(), islandView())
    refresh()
    remember()
  }
  viewport.addEventListener('wheel', e => {
    e.preventDefault()
    farmSweep.cancel()
    zoom(e.deltaY < 0 ? 1.14 : 1 / 1.14, e.clientX, e.clientY)
  }, { passive: false })

  const pressed = new Map()
  let dragged = false, start
  function clearHover() {
    hover = tHover = -1
  }
  viewport.oncontextmenu = e => {
    e.preventDefault()
    farmSweep.cancel()
    dragged = true
  }
  viewport.ondragstart = e => e.preventDefault()
  viewport.onpointerdown = e => {
    if (e.button !== 0) return
    if (!pressed.size) {
      start = e
      dragged = farmSweep.begin(e)
    } else {
      farmSweep.cancel()
      dragged = true
    }
    pressed.set(e.pointerId, e)
    viewport.setPointerCapture(e.pointerId)
  }
  viewport.onpointermove = e => {
    const prev = pressed.get(e.pointerId)
    if (!prev) {
      if (sailing || e.target !== C) clearHover()
      else if (inTown) tHover = tHit(...toTownXY(e))
      else if (!grazing) hover = pointer(e)[0] ?? -1
      return
    }
    if (farmSweep.tracing()) return farmSweep.move(e)
    if (!dragged && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) < 5) return
    dragged = true
    clearHover()
    if (sailing) return
    C.classList.add('panning')
    pressed.set(e.pointerId, e)
    const k = scale()
    if (!k) return
    const view = camera()
    if (!inTown) view.fit = false
    view.x -= (e.clientX - prev.clientX) / (k * pressed.size)
    view.y -= (e.clientY - prev.clientY) / (k * pressed.size)
    if (pressed.size === 2) {
      const other = [...pressed.values()].find(p => p !== e)
      const distance = p => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY)
      if (distance(prev) > 0) {
        zoom(distance(e) / distance(prev), (e.clientX + other.clientX) / 2, (e.clientY + other.clientY) / 2)
        return
      }
    }
    refresh()
  }
  function release(e) {
    if (!pressed.delete(e.pointerId) || pressed.size) return
    C.classList.remove('panning')
    if (farmSweep.tracing()) return farmSweep.finish(e)
    if (dragged) remember()
    const held = e.pointerType === 'touch' && e.timeStamp - start.timeStamp >= 550
    if (e.type !== 'pointerup' || held) dragged = true
  }
  // Wait for the browser's click before shifting the toolbar under a lifted finger.
  viewport.onclick = e => {
    if (dragged || pressed.size || farmSweep.active()) return
    if (start?.target !== C && e.target !== C) return sceneDetails.close()
    if (inTown) tTap(tHit(...toTownXY(e)))
    else farmTap(e)
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) viewport.addEventListener(event, release)
  viewport.onpointerleave = clearHover
  return { refresh, keepSelectionVisible, remember }
})()
