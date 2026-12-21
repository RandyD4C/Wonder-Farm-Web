function fifthMap(root, session, choose) {
  const t = labelOf
  const { width, height } = fifthScene
  const canvas = root.querySelector('#fiMap')
  const g = canvas.getContext('2d')
  const viewport = root.querySelector('#fiViewport')
  const points = new Map()
  let zoom = 1
  let autoZoom = true
  let dragged = false
  let start
  let state
  let cursor = 0
  const ferry = root.querySelector('#fiFerry')
  const boat = ferry.querySelector('canvas').getContext('2d')
  const nav = root.querySelector('#fiContent')
  const head = root.querySelector('.fiHead')
  const view = { left: 0, top: 0, width, height }
  let scale = 1
  let offsetX = 0
  let offsetY = 0

  // The world has fixed coordinates. Expand the sky to the shape of the
  // screen and keep all interactive ground between the floating controls.
  function camera() {
    const w = viewport.clientWidth
    const h = viewport.clientHeight
    if (!w || !h) return
    const home = root.classList.contains('fiHome')
    const above = home ? head.offsetHeight + head.offsetTop : 0
    const below = home ? h - nav.offsetTop : 0
    const available = Math.max(140, h - above - below)
    const fitScale = Math.min(w / width, available / 342)
    const portrait = home && w < 560 && available > w
    if (autoZoom) zoom = portrait ? Math.min(1.55, available / fitScale / 485) : 1
    scale = fitScale * zoom
    view.width = Math.max(1, Math.round(w / scale))
    view.height = Math.max(1, Math.round(h / scale))

    // At 1× the camera is fixed. Zooming opens extra room for panning.
    const limitX = Math.max(0, (width - view.width) / 2)
    const limitY = Math.max(0, (342 - available / scale) / 2)
    offsetX = Math.min(limitX, Math.max(-limitX, offsetX))
    offsetY = Math.min(limitY, Math.max(-limitY, offsetY))
    view.left = Math.round((width - view.width) / 2 + offsetX)
    view.top = Math.round(199 - (above + available / 2) / scale + offsetY)
    view.tall = portrait && available > 475 * scale

    if (!ferry.hidden) {
      const boatWidth = Math.max(64, Math.min(162, 82 * scale))
      const dockX = (62 - view.left) * scale
      const dockY = (325 - view.top) * scale
      const left = view.tall ? Math.max(boatWidth / 2 + 8, dockX) : dockX
      const top = view.tall ? (392 - view.top) * scale : dockY
      ferry.style.width = boatWidth + 'px'
      ferry.style.left = left + 'px'
      ferry.style.top = Math.min(top, h - below - boatWidth * .43 - 19) + 'px'
    }
  }

  function centeredAt(x, y) {
    offsetX = x * width - width / 2
    offsetY = y * height - 199
    camera()
  }

  function fit(factor, anchorX, anchorY) {
    autoZoom = false
    const bounds = viewport.getBoundingClientRect()
    const next = Math.max(1, Math.min(3.5, factor))
    if (anchorX != null && anchorY != null) {
      const change = 1 - zoom / next
      offsetX += (view.left + (anchorX - bounds.left) / scale - width / 2 - offsetX) * change
      offsetY += (view.top + (anchorY - bounds.top) / scale - 199 - offsetY) * change
    }

    zoom = next
    camera()
  }

  function turn(action) {
    fit(action === 'in' ? zoom * 1.35 : action === 'out' ? zoom / 1.35 : 1)
  }

  ferry.onfocus = () => {
    const bounds = ferry.getBoundingClientRect()
    if (bounds.left < 0 || bounds.top < 0) turn('fit')
  }

  viewport.onwheel = e => {
    if (e.deltaY === 0) return
    e.preventDefault()
    fit(zoom * (e.deltaY > 0 ? 1 / 1.15 : 1.15), e.clientX, e.clientY)
  }

  viewport.onpointerdown = e => {
    if (e.button !== 0) return
    if (points.size === 0) {
      dragged = false
      start = e
    } else dragged = true
    points.set(e.pointerId, e)
    viewport.setPointerCapture(e.pointerId)
  }

  viewport.onpointermove = e => {
    const before = points.get(e.pointerId)
    if (!before) return
    if (!dragged && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) < 6) return
    dragged = true
    autoZoom = false
    points.set(e.pointerId, e)
    offsetX += (before.clientX - e.clientX) / points.size / scale
    offsetY += (before.clientY - e.clientY) / points.size / scale
    camera()
    if (points.size === 2) {
      const other = [...points.values()].find(point => point !== e)
      const distance = p => Math.hypot(other.clientX - p.clientX, other.clientY - p.clientY)
      if (distance(before) > 0) {
        fit(zoom * distance(e) / distance(before), (e.clientX + other.clientX) / 2, (e.clientY + other.clientY) / 2)
      }
    }
  }

  function tap(x, y) {
    if (!state) return
    const hit = fifthScene.hit(x, y, state)
    if (!hit) return
    if (state.decorating) {
      if (hit.kind === 'ground' && hit.index != null) choose(hit)
      return
    }
    if (hit.kind === 'ground') session.move(fifthScene.destination(x, y))
    else choose(hit)
  }

  // A touch generates a click after pointerup. Open the next screen on
  // that click, so it can't land on a newly positioned crop or gift button.
  viewport.onpointerup = e => points.delete(e.pointerId)
  viewport.onlostpointercapture = e => points.delete(e.pointerId)
  viewport.onpointercancel = e => points.delete(e.pointerId)
  viewport.onclick = e => {
    if (points.size || dragged) return
    const rect = canvas.getBoundingClientRect()
    const x = view.left + (e.clientX - rect.left) * view.width / rect.width
    const y = view.top + (e.clientY - rect.top) * view.height / rect.height
    tap(x, y)
  }

  function moveCursor(dx, dy) {
    const { cells } = fifthGeometry
    const origin = cells[cursor]
    const forward = cells.filter(point => {
      if (dx) return point.y === origin.y && (point.x - origin.x) * dx > 0
      return (point.y - origin.y) * dy > 0
    })
    const distance = point => Math.abs(point.y - origin.y) * width + Math.abs(point.x - origin.x)
    const closest = forward.sort((a, b) => distance(a) - distance(b))[0]
    if (!closest) return
    cursor = closest.index
    centeredAt(closest.x / width, closest.y / height)
  }

  canvas.onkeydown = e => {
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const axis = arrows[e.key]
    if (!state) return
    if (state.decorating && ['Enter', ' '].includes(e.key)) {
      e.preventDefault()
      return choose({ kind: 'ground', index: cursor })
    }
    if (!axis) return
    e.preventDefault()
    const [dx, dy] = axis
    if (state.decorating) return moveCursor(dx, dy)
    const me = state.presence.find(person => person.id === state.me)
    if (!me) return
    const next = fifthScene.destination(me.x * width + dx * 26, me.y * height + dy * 22)
    session.move(next)
    if (zoom > 1) centeredAt(next.x, next.y)
  }

  function draw(page, id, ms) {
    const { island, me } = session.data
    const { game, members } = island
    camera()

    // Resizing clears the canvas. Apply only the last zoom of this frame.
    if (canvas.width !== view.width) canvas.width = view.width
    if (canvas.height !== view.height) canvas.height = view.height

    if (!state || Boolean(state.decorating) !== (page === 'decor')) {
      canvas.setAttribute('aria-label', page === 'decor'
        ? t('选择布置的位置，方向键移动，回车放置。', 'Select a spot with the arrow keys and press Enter to decorate.')
        : t('点草地移动，点田地或建筑互动。方向键移动。',
          'Tap grass or use arrows to walk. Select a plot, building or friend to interact.'))
    }
    const now = gameTime()
    const season = fifthCatalog.seasonAt(now).season
    const night = game.starsUntil > now || Math.floor((now - game.started) / 90000) % 2 === 1
    state = {
      game, members, me, now, season, night, view,
      tidekeeper: !!game.adventures.ocean?.best,
      weather: game.starsUntil > now ? 5 : undefined,
      presence: session.presence,
      celebrating: game.celebrateUntil > now,
      selected: { kind: page, id, index: Number(id) },
      decorating: page === 'decor' ? id : null,
    }
    const time = motionPreference.matches ? 0 : sceneClock(ms)
    g.save()
    g.translate(-view.left, -view.top)
    fifthScene.draw(g, state, time)
    if (!ferry.hidden) fifthLand.ferry(boat, time, night)
    if (page === 'decor' && document.activeElement === canvas) {
      const { x, y } = fifthGeometry.cells[cursor]
      g.strokeStyle = '#fff86d'
      g.lineWidth = 3
      g.strokeRect(x - 14, y - 10, 28, 20)
    }
    g.restore()
  }

  function join(id) {
    const seat = fifthScene.join(id, state)
    if (!seat) return false
    session.move({ ...seat, with: id })
    centeredAt(seat.x, seat.y)
    return true
  }

  return { turn, draw, join }
}
