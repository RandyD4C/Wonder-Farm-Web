const fifthOceanArt = (() => {
  const { abs, cos, floor, max, min, round, sin, PI } = Math
  const { width: cols, height: rows, barred, turns } = fifthOcean
  const width = 468
  const height = 348
  const left = 18
  const top = 72
  const cw = 48
  const ch = 43
  const ink = '#292548'
  const cream = '#fffbd7'
  const gold = '#ffde55'
  const mint = '#77fff2'
  const colors = [
    ['#6ba0e7', '#ffe9b8', '#50d7c7', '#217dab', '#90da70', '#f8e69a'],
    ['#94589c', '#ffba64', '#66b9ca', '#40559b', '#f18b44', '#ffd379'],
    ['#281f57', '#bb80c5', '#428cc4', '#293775', '#866acb', '#dfb0ff'],
    ['#363064', '#7ddfc1', '#287b99', '#273269', '#467786', '#abdcdf'],
  ]
  let stamp

  // Draw the large sprites on their own pixel grid before scaling. Scaling
  // individual scanlines leaves thin seams at fractional zoom levels.
  function scaled(g, x, y, scale, paint) {
    if (!stamp) {
      stamp = document.createElement('canvas')
      stamp.width = 132
      stamp.height = 92
    }

    const brush = stamp.getContext('2d')
    brush.clearRect(0, 0, stamp.width, stamp.height)
    brush.save()
    brush.translate(66, 46)
    paint(brush)
    brush.restore()
    g.drawImage(stamp, round(x - 66 * scale), round(y - 46 * scale),
      round(stamp.width * scale), round(stamp.height * scale))
  }

  function center(index) {
    return [left + cw * (index % cols + 0.5), round(top + ch * (floor(index / cols) + 0.5))]
  }

  function cell(x, y) {
    const col = floor((x - left) / cw)
    const row = floor((y - top) / ch)
    return col < 0 || col >= cols || row < 0 || row >= rows ? -1 : row * cols + col
  }

  function disc(g, x, y, w, h, color) {
    const { ball } = portPaint(g)
    ball(x, y, w, h, ink)
    ball(x, y, w - 2, h - 2, color)
  }

  function sky(g, island, high) {
    const { box, ball, spark, glow, line } = portPaint(g)
    const [sky, horizon, surface, deep] = colors[island]
    const base = high ? 149 : 53
    const blend = (y, end, c1, c2) => {
      const gradient = g.createLinearGradient(0, y, 0, end)
      gradient.addColorStop(0, c1)
      gradient.addColorStop(1, c2)
      box(0, y, width, end - y, gradient)
    }
    blend(0, base, sky, horizon)
    blend(base, height, surface, deep)

    const night = island > 1
    const radius = high ? 30 : 16
    const y = high ? 61 : 24
    glow(width - 88, y, radius * 2, '#ffe69f88')
    ball(width - 88, y, radius, radius, cream)
    if (night) {
      ball(width - 94, y - 5, radius - 2, radius - 2, sky)
      for (let i = 1; i < 46; i++) spark(i * 67 % width, i * 31 % base, i % 3 ? 0 : 1, cream)
    }

    for (let i = 0; i < 9; i++) {
      const x = (i * 123 + 90) % width
      const y = base - (high ? 21 : 4) - i * 9 % (base - 16)
      ball(x, y, 26, 3, '#fff2ca70')
      ball(x - 7, y - 2, 12, 6, '#fff2ca70')
      ball(x + 9, y - 2, 8, 4, '#fff2ca70')
    }

    g.save()
    g.beginPath()
    g.rect(0, 0, width, base)
    g.clip()
    for (let i = 0; i < 64; i++) {
      const x = i * 31 % width
      const w = 8 + (i * 21) % 12
      const h = 2 + (i * 19) % 12 + (high ? 10 : 0)
      if (abs(x - 234) < 92) continue
      ball(x, base, w, h, '#58598c')
      if (i % 3 === 1) {
        line(x, base - h, x - 2, base - h - 6, '#58598c', 3)
        ball(x - 2, base - h - 7, 6, 2, '#58598c')
      }
    }

    g.restore()
    box(0, base, width, 3, '#edffc295')
    for (let i = 0; i < 390; i++) {
      const u = (i * 307 + 5) % width
      const v = base + (i * 67 + i * i * 13) % (height - base)
      box(u, v, 3 + i * 7 % 17, 1 + i % 2, i % 3 ? '#effff529' : '#17275c1c')
      if (i % 7 === 1) box(u + 3, v - 1, 5, 1, '#dcfff538')
    }

    if (high) return
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = left + col * cw
        const y = top + row * ch
        box(x, y, cw - 1, ch - 1, (row + col) % 2 ? '#16325418' : '#d5ffe610')
        box(x - 1, y - 1, 2, 2, '#e0ffe490')
      }
    }

    g.strokeStyle = '#d1ffdd69'
    g.lineWidth = 1
    g.strokeRect(left - 1.5, top - 1.5, cols * cw + 2, rows * ch + 2)
  }

  function rock(g, x, y, island, index) {
    const { box, ball, line, spark } = portPaint(g)
    const [,,,, leaf, rim] = colors[island]
    ball(x, y + 8, 23, 11, '#bffff9')
    ball(x + 1, y + 11, 19, 8, '#204c71')
    disc(g, x, y + 1, 21, 15, '#964d50')
    for (const u of [-15, -7, 2, 9]) {
      box(x + u, y + 4, 4, u === -15 ? 6 : 10, '#e38a52')
      box(x + u + 3, y + 8, 2, 6, '#682d4d')
    }

    disc(g, x, y - 4, 21, 12, rim)
    ball(x, y - 5, 17, 8, leaf)
    if (index % 3 === 1 || island === 3) {
      for (const u of [-5, 3]) {
        const size = u === 3 ? 6 : 9
        disc(g, x + u, y - 7, size, size, '#727fa4')
        box(x + u - 4, y - 11, 7, 2, '#c6d6df')
      }
    } else if (island === 0) {
      line(x, y - 4, x + 2, y - 18, ink, 5)
      line(x + 1, y - 4, x + 3, y - 18, '#c06a35', 3)
      for (const i of [-1, 1]) {
        disc(g, x + 3 + i * 6, y - 18, 9, 5, '#168354')
        ball(x + 3 + i * 7, y - 20, 5, 2, '#98e54d')
        line(x + 3, y - 18, x + 3 + i * 8, y - 11, '#338845', 3)
      }
    } else if (island === 1) {
      box(x - 7, y - 20, 14, 19, ink)
      box(x - 5, y - 19, 10, 16, '#e0803b')
      box(x - 5, y - 19, 3, 14, '#ffcd68')
      box(x - 10, y - 24, 20, 7, ink)
      box(x - 8, y - 22, 16, 3, '#ffdf86')
      box(x, y - 13, 3, 7, '#93403e')
    } else {
      for (const dx of [-7, 0, 7]) {
        const h = dx ? 9 : 15
        disc(g, x + dx, y - h + 1, 6, h - 2, '#aca8ff')
        box(x + dx - 2, y - h - 1, 3, h - 2, '#8c59da')
      }

      spark(x, y - 19, 4, cream)
    }
  }

  function coral(g, x, y) {
    const { line, ball } = portPaint(g)
    ball(x, y + 7, 19, 9, '#73fff569')
    ball(x, y + 6, 16, 8, '#155b7e')
    for (const color of [ink, '#ff7976']) {
      const r = color === ink ? 4 : 2
      for (const dx of [-10, 0, 10]) {
        const v = dx ? y - 6 : y - 12
        line(x + dx / 2, y + 8, x + dx, v, color, r + 1)
        line(x + dx, v + 6, x + dx + 5, v - 2, color, r)
        ball(x + dx, v, r, r, color)
      }
    }

    for (const dx of [-10, 0, 10]) ball(x + dx, dx ? y - 7 : y - 13, 2, 1, cream)
  }

  function backdrop(board, island) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const g = canvas.getContext('2d')
    g.imageSmoothingEnabled = false
    sky(g, island, !board)
    if (board) {
      for (const [index, tile] of [...board.tiles].entries()) {
        const [x, y] = center(index)
        if (tile === '#') rock(g, x, y, island, index)
        if (tile === '+') coral(g, x, y)
      }
    }

    return canvas
  }

  function sparkle(g, t, high) {
    const { box, spark } = portPaint(g)
    for (let i = 0; i < 38; i++) {
      const x = (i * 73 + 70) % width
      const y = high ? 154 + i * 83 % 192 : 54 + i * 83 % 15
      const a = sin(2 * t + i * 23)
      if (a > 0) box(x - a * 2, y, 2 + a * 6, 1, '#fffbd68c')
      if (a > 0.9) spark(x, y, 2, '#ffffd7')
    }

    for (let i = 0; i < 5; i++) {
      const x = (i * 22 + t * 7 + 37) % 540 - 40
      const y = (high ? 50 : 19) + 6 * sin(t + i)
      const w = 2 * sin(t * 4 + i)
      box(x, y, 3, 1, ink)
      box(x - 3, y + w, 3, 1, ink)
      box(x + 3, y + w, 3, 1, ink)
    }
  }

  // A sleeping whale follows the expedition. Each recovered relic lights
  // another constellation on its back. It opens its eyes at the last note.
  function whale(g, t, stars, awake) {
    const { box, ball, line, spark, glow } = portPaint(g)
    const blue = '#366bc0'
    const light = '#6fcbff'
    g.translate(0, round(sin(t * 1.6)))
    ball(-2, 14, 62, 5, '#ceeafdaf')
    ball(3, 13, 49, 5, '#29678b')
    const tail = round(3 * sin(t * 2))
    line(27, 7, 46, -7 + tail, ink, 8)
    line(28, 8, 47, -6 + tail, light, 6)
    for (const dx of [-6, 8]) {
      disc(g, 50 + dx, -8 + tail, 10, 6, blue)
      ball(50 + dx, -10 + tail, 6, 2, light)
    }

    disc(g, 0, 0, 40, 17, blue)
    disc(g, -11, -4, 32, 20, blue)
    ball(4, -1, 34, 15, blue)
    ball(-13, -7, 28, 15, light)
    ball(-9, -4, 31, 15, blue)
    ball(-14, 8, 25, 7, '#fff1b8')
    box(-39, 4, 11, 2, ink)
    if (awake) {
      disc(g, -28, -3, 4, 5, '#1d2843')
      box(-29, -5, 2, 2, cream)
      for (const side of [-1, 1]) {
        for (let i = 1; i <= 13; i++) {
          const a = (t * 0.8 + i / 13) % 1
          ball(-9 + side * a * a * 18, -24 - sin(a * 2.8) * 16, 2, 2, mint)
        }
      }
    } else {
      line(-33, -3, -30, -1, ink, 2)
      line(-30, -1, -26, -3, ink, 2)
    }

    ball(-22, 2, 4, 2, '#f389a0')
    disc(g, 5, 8, 11, 6, '#437ce1')
    line(0, 8, 8, 8, light, 2)
    for (let i = 0; i < 3; i++) {
      const u = -10 + i * 14
      const v = i === 1 ? -12 : -6
      if (i < stars) glow(u, v, 10, '#ffc239b0')
      spark(u, v, 3, i < stars ? gold : '#85b1ce')
    }
  }

  function ray(g, x, y, t, moving = false) {
    const { ball, line, box } = portPaint(g)
    const lift = round(sin(t * (moving ? 12 : 4)) * 3)
    ball(x, y + 8, 16, 5, '#153f676e')
    line(x, y + 2, x + lift, y + 17, ink, 2)
    for (const side of [-1, 1]) {
      for (let i = 1; i < 21; i++) {
        const h = round((21 - i) * 0.43)
        const v = round(y + i * (lift - 3) / 20)
        box(x + i * side, v - h, 1, 2 * h + 2, ink)
        if (i < 19) box(x + i * side, v - h + 1, 1, 2 * h, '#29c2be')
      }
    }

    disc(g, x, y, 10, 10, mint)
    for (const side of [-1, 1]) {
      ball(x + side * 4, y - 1, 1, 2, ink)
      box(x + side * 6 - 1, y + 1, 3, 2, '#ff8c86')
    }

    box(x - 1, y + 2, 3, 1, ink)
    box(x - 2, y - 6, 4, 2, cream)
  }

  function boat(g, x, y, t, direction, moving, scale = 0.52) {
    g.save()
    g.translate(round(x), round(y))
    g.scale(scale, scale)
    drawOceanBoat(g, 0, 0, t, direction, moving ? 0.7 : 0, 'idle')
    g.restore()
  }

  function avatar(g, role) {
    g.imageSmoothingEnabled = false
    if (role === 'boat') drawOceanIcon(g, 'boat', 22, 17, 34)
    else ray(g, 22, 15, 0)
  }

  function poster(g, t, won) {
    sparkle(g, t, true)
    const { spark, glow, line } = portPaint(g)
    scaled(g, 218, 134, 2.6, ctx => whale(ctx, t, won ? 3 : 0, won))
    for (let i = 0; i < 3; i++) {
      const x = 151 + 83 * i
      const y = 217 - (i % 2) * 10 + round(3 * sin(t * 2 + i))
      glow(x, y, 31, '#fff6a986')
      if (i) line(x - 69, i === 1 ? 217 : 207, x, y, '#ffef9280')
      drawIslandFind(g, i, x, y, 43, t)
    }

    boat(g, 73, 279, t, 1, false, 1.25)
    scaled(g, 385, 275, 2.3, ctx => ray(ctx, 0, 0, t))
    if (won) {
      for (let i = 1; i < 36; i++) {
        const y = 310 - (t * 34 + i * 79) % 306
        spark(i * 47 % width, y, 1 + i % 3, i % 2 ? gold : mint)
      }
    }
  }

  function arrow(g, x, y, direction, color) {
    const { box } = portPaint(g)
    g.save()
    g.translate(round(x), round(y))
    g.rotate(direction * PI / 2)
    for (let i = 0; i < 5; i++) box(-i, i - 3, 1 + i * 2, 1, color)
    box(-1, 1, 3, 4, color)
    g.restore()
  }

  function feature(g, tile, x, y, t, closed) {
    const { box, ball, line } = portPaint(g)
    const jet = turns.indexOf(tile)
    if (jet !== -1) {
      disc(g, x, y, 14, 14, '#107d9b')
      const shift = sin(t * 5) * 2
      arrow(g, x + shift * sin(jet * PI / 2), y - shift * cos(jet * PI / 2), jet, cream)
    } else if (tile === 's') {
      disc(g, x, y, 17, 12, '#a44697')
      drawIslandFind(g, 0, x, y - 4, 25, t)
    } else if (tile === 'g') {
      for (const dx of [-16, 16]) {
        box(x + dx - 4, y - 16, 9, 30, ink)
        box(x + dx - 2, y - 14, 5, 26, '#de89ca')
        box(x + dx - 1, y - 12, 2, 20, cream)
      }

      if (closed) {
        for (const dx of [-8, 0, 8]) box(x + dx - 2, y - 10, 5, 22, ink)
        box(x - 16, y - 5, 32, 9, '#a44697')
        drawIslandFind(g, 0, x, y, 19)
      } else ball(x, y + 7, 9, 3, mint)
    } else if (tile === 'x' || tile === 'y') {
      ball(x, y + 6, 18, 8, '#171747bd')
      for (let i = 0; i < 9; i++) {
        const phase = i * 0.7 + t * 2
        box(x + 15 * cos(phase), y + 6 + 7 * sin(phase), 3, 2, '#ff9dca')
      }

      if (closed) {
        for (let i = 0; i < 15; i++) {
          const u = x + sin(i * 0.35 + t) * 6
          const v = y + 5 - i * 1.6
          const r = 9 - floor(i / 2)
          ball(u, v, r, r, ink)
          ball(u, v, r - 1, r - 1, '#cb457e')
          if (i % 3 === 0) ball(u + r / 2, v + 2, 2, 2, '#ffb482')
        }
      }
    } else if (tile === 'o') {
      disc(g, x, y + 2, 8, 8, '#f9b6db')
      ball(x - 1, y, 5, 4, cream)
      box(x - 4, y - 2, 3, 2, '#ffffff')
    } else if (tile === 'G' || tile === 'S') {
      const color = tile === 'G' ? gold : mint
      disc(g, x, y + 2, 20, 15, color)
      disc(g, x, y + 2, 15, 10, '#2e5782')
      if (tile === 'G') drawOceanIcon(g, 'boat', x, y - 1, 24)
      else scaled(g, x, y + 1, 0.61, ctx => ray(ctx, 0, 0, t))
    }
  }

  function lanes(g, ship, view, t) {
    const { box, ball, line } = portPaint(g)
    const { focus, guides, hint } = view
    const routes = hint && hint.role !== view.role ? [hint] : guides
    for (const guide of routes) {
      const { role, path, direction } = guide
      const active = guide === focus || guide === hint
      const color = role === 'boat' ? gold : mint
      if (active) {
        let [a, b] = center(ship.position[role])
        for (const step of path) {
          const [x, y] = center(step)
          line(a, b, x, y, ink, 4)
          line(a + 1, b + 1, x + 1, y + 1, color, 2)
          a = x
          b = y
        }
      }

      const [x, y] = center(path.at(-1))
      const marker = active ? 22 : 19
      for (const dx of [-1, 1]) {
        for (const dy of [-1, 1]) {
          const u = x + marker * dx
          const v = y + (marker - 3) * dy
          box(u, v, -7 * dx, 2 * -dy, color)
          box(u, v, 2 * -dx, -7 * dy, color)
        }
      }

      const d = fifthOcean.directions.indexOf(direction)
      const offset = active ? 15 + sin(t * 5) * 2 : 14
      const u = x - offset * sin(d * PI / 2)
      const v = y + offset * cos(d * PI / 2)
      ball(u, v, 7, 7, ink)
      arrow(g, u, v, d, color)
    }
  }

  function actor(g, role, ship, view, t, ms) {
    const { spark, ball, glow } = portPaint(g)
    const route = view.trails[role]
    const moving = route && ms < route.until
    let [x, y] = center(ship.position[role])
    const captain = role === 'boat'
    const color = captain ? gold : mint
    if (moving) {
      const progress = 1 - (route.until - ms) / route.duration
      const step = max(0, progress) * (route.cells.length - 1)
      const i = floor(step)
      const [a, b] = center(route.cells[i])
      const [u, v] = center(route.cells[i + 1])
      x = round(a + (u - a) * (step - i))
      y = round(b + (v - b) * (step - i) - (route.leap ? 21 * sin(step * PI) : 0))
      for (let n = 1; n <= 7; n++) {
        const at = step - n * 0.07
        if (at < 0) continue
        const j = floor(at)
        const [a, b] = center(route.cells[j])
        const [u, v] = center(route.cells[j + 1])
        ball(a + (u - a) * (at - j), b + (v - b) * (at - j) + 6 + sin(n * 3) * n, 2, 1, cream)
      }
    }

    if (view.role === role && ship.phase === 'sail') {
      glow(x, y, 30, captain ? '#ffdf4a97' : '#6cfff699')
      for (let i = 0; i < 10; i++) {
        const a = t + i * PI / 5
        ball(x + 21 * cos(a), y + 16 * sin(a), 2, 1, color)
      }
    }

    if (captain) boat(g, x, y + 10, t, view.facing, moving)
    else ray(g, x, y, t, moving)
    if (ship.phase === 'camp') {
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + t
        spark(x + 25 * sin(a), y + 20 * cos(a), 2, color)
      }
    }
  }

  function echo(g, ship, now) {
    const { sender, receiver, opens, closes } = fifthOcean.signal(ship)
    if (ship.calledAt == null || now > closes) return

    const { ball, glow } = portPaint(g)
    const [x, y] = center(ship.position[sender])
    const [u, v] = center(ship.position[receiver])
    const part = min(1, max(0, (now - ship.calledAt) / (opens - ship.calledAt)))
    for (let i = 0; i <= 30; i++) {
      const ratio = i / 30
      const a = x + (u - x) * ratio
      const b = y + (v - y) * ratio - 16 * sin(PI * ratio)
      ball(a, b, 2, 2, ratio > part ? '#fff8bd90' : gold)
    }

    const a = x + (u - x) * part
    const b = y + (v - y) * part - 16 * sin(PI * part)
    glow(a, b, 28, '#ffdd61d9')
    if (part === 1) {
      g.strokeStyle = mint
      g.lineWidth = 4
      g.beginPath()
      g.arc(a, b, 23, -PI / 2, 2 * PI * ((closes - now) / (closes - opens)) - PI / 2)
      g.stroke()
    } else disc(g, a, b, 6, 6, cream)
  }

  function flag(g, index, t, portrait) {
    const { box, line } = portPaint(g)
    const [x, y] = center(index)
    const offset = round(sin(t * 5) * 2)
    line(x, y, x, y - 16 + offset, ink, 3)
    line(x + 1, y, x + 1, y - 15 + offset, cream)
    disc(g, x + 1, y - 26 + offset, 12, 12, '#ff7584')
    if (portrait) g.drawImage(portrait, x - 8, y - 35 + offset, 18, 18)
    else box(x, y - 30 + offset, 3, 8, cream)
  }

  function draw(g, ship, board, view, t, ms, now) {
    g.imageSmoothingEnabled = false
    g.drawImage(view.backdrop, 0, 0)
    if (!board) return poster(g, t, ship?.status === 'won')
    sparkle(g, t, false)
    scaled(g, 230, 40, 1.2, ctx => whale(ctx, t, ship.relics.length, false))
    if (ship.phase === 'camp' && ship.relics.includes(ship.island)) {
      drawIslandFind(g, ship.island, 320, 29 + round(3 * sin(t * 3)), 44, t)
    }
    for (const [index, tile] of [...board.tiles].entries()) {
      if (tile === 'o' && ship.position.pearl) continue
      if (!'<>^vgsoGSxy'.includes(tile)) continue
      const [x, y] = center(index)
      feature(g, tile, x, y, t, barred(tile, board, ship.position))
    }

    if (ship.phase === 'sail') lanes(g, ship, view, t)
    actor(g, 'boat', ship, view, t, ms)
    actor(g, 'ray', ship, view, t, ms)
    if (ship.phase === 'signal') echo(g, ship, now)
    if (ship.mark && now < ship.mark.at + 12000) flag(g, ship.mark.cell, t, view.lookout)
  }

  function tidekeeper(g, x, y, t) {
    const lift = round(3 * sin(t * 1.5))
    scaled(g, x, y + lift, .85, ctx => whale(ctx, t, 3, true))
  }

  return { width, height, center, cell, backdrop, draw, avatar, tidekeeper }
})()
