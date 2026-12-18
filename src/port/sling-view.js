const slingView = (() => {
  const sky = document.createElement('canvas')
  sky.width = 480
  sky.height = 320
  let backdrop = -1

  function wind(g, w, t) {
    const { box, line } = portPaint(g)
    const h = w.bottom - w.top
    const air = g.createLinearGradient(0, w.top, 0, w.bottom)
    air.addColorStop(0, '#01e4bd00')
    air.addColorStop(.25, '#10c7bd66')
    air.addColorStop(.78, '#10c7bd88')
    air.addColorStop(1, '#a0fdda00')
    box(w.x - w.width / 2, w.top, w.width, h, air)
    for (let i = 0; i < 6; i++) {
      const x = w.x + (i - 2.5) * (w.width - 6) / 5
      const y = w.bottom - (i * 37 + t * 49) % (h - 24)
      box(x, y - 20, 1, 16, '#edffffa1')
    }
    for (let i = 0; i < 4; i++) {
      const y = w.bottom - 14 - ((i * h / 4 + t * 28) % h)
      g.globalAlpha = Math.max(0, Math.min(1, (y - w.top) / 22, (w.bottom - y) / 22))
      for (const d of [-1, 1]) {
        line(w.x - 2, y + 2, w.x + 8 * d - 2, y + 8, '#16879c', 4)
        line(w.x - 2, y, w.x + 8 * d - 2, y + 6, '#f2fff0', 4)
      }
    }
    g.globalAlpha = 1
  }

  function power(canvas, id) {
    const g = canvas.getContext('2d')
    const { line, box, ball } = portPaint(g)
    const ink = '#482640'
    if (id === 'wide') {
      g.scale(.55, .72)
      slingArt.basket(g, 32, 14, 60)
    } else if (id === 'double') {
      gfIcon(g, 11, 18, 0, 0, 0, .68)
      gfIcon(g, 23, 18, 2, 0, 0, .8)
    } else if (id === 'magnet') {
      for (const [w, color] of [[14, ink], [12, '#e73843']]) {
        ball(17, 17, w, w, color)
        box(17 - w, 6, w * 2 + 1, 12, color)
      }
      box(12, 4, 11, 14, ink)
      ball(17, 17, 5, 6, ink)
      g.clearRect(14, 0, 7, 21)
      for (const x of [5, 23]) box(x, 8, 7, 6, '#c4faff')
      box(6, 16, 2, 6, '#ffae6a')
    } else {
      for (let i = 0; i < 7; i++) {
        ball(24 - i * 2, 10 + i * 2, 6, 6, ink)
      }
      for (let i = 0; i < 7; i++) {
        ball(24 - i * 2, 10 + i * 2, 4, 4, i % 3 ? '#fffefa' : '#b8effe')
      }
      line(4, 29, 23, 10, '#397590', 2)
    }
  }

  function draw(g, run, trace, guide, effects, time) {
    if (backdrop !== run.course) {
      drawSlingSky(sky.getContext('2d'), run.course)
      backdrop = run.course
    }
    g.imageSmoothingEnabled = false
    g.drawImage(sky, 0, 0)
    const { ball, box, spark } = portPaint(g)
    const t = reduce ? 0 : time
    const board = run.board, f = run.phase === 'fly' ? run.flight : null
    const { mushroom } = board
    wind(g, board.wind, t)
    slingArt.dock(g, 52, 214)
    slingArt.mushroom(g, mushroom.x, mushroom.y)
    const ready = f && f.cargo.length && f.drops && !f.down
    let target
    for (const b of board.baskets) {
      if (ready && Math.abs(b.x - f.x) <= b.width / 2 && f.y <= b.y) {
        target = b
        ball(b.x, b.y, b.width / 2 + 5, 12, '#fff58e')
        spark(b.x - b.width / 2, b.y - 8, 5, '#fffde3')
        spark(b.x + b.width / 2, b.y - 8, 5, '#fffde3')
      }
      slingArt.basket(g, b.x, b.y, b.width)
    }
    if (ready) {
      for (let y = f.y + 18; y < (target?.y ?? 320) - 4; y += 9) {
        box(f.x - 1, y, 3, 5, target ? '#f3871e' : '#275f8c9a')
        box(f.x, y, 1, 4, '#fffdd2')
      }
    }
    for (const { x, y } of trace) box(x - 1, y - 1, 3, 3, '#21548265')
    for (const { x, y } of guide) {
      ball(x, y, 3, 3, '#265576')
      ball(x, y, 2, 2, '#fffab2')
    }
    for (const { x, y, kind } of f ? f.fruit : board.fruit) {
      const cy = y + Math.round(2 * Math.sin(t * 2.4 + x))
      ball(x, cy, 16, 16, '#3f7ba45c')
      ball(x, cy - 1, 16, 16, '#fffcebb5')
      ball(x, cy - 1, 14, 14, '#acffff8c')
      gfIcon(g, x, cy - 1, kind, 0, 0, .94)
      spark(x - 10, cy - 11, 2, '#ffffff')
    }
    if (f) {
      for (const item of f.falling) gfIcon(g, item.x, item.y, item.fruit.kind, 0, 0, .83)
      f.cargo.forEach((item, i) => {
        gfIcon(g, f.x - i * 14, f.y + 16, item.kind, 0, 0, .63)
      })
    }
    g.save()
    g.translate(Math.round(f?.x ?? 52), Math.round(f?.y ?? 196 + 1.5 * Math.sin(t * 3)))
    if (f && !f.down && !reduce) g.rotate(Math.atan2(f.vy, f.vx) * .38)
    slingArt.glider(g, 0, 0)
    g.restore()
    for (const fx of effects) {
      const age = (time - fx.start) / .48
      if (age >= 1) continue
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI * 2 / 7
        const r = 10 + 21 * age
        spark(fx.x + Math.cos(angle) * r, fx.y + Math.sin(angle) * r - age * 9,
          Math.round(4 * (1 - age)), i % 2 ? '#fffedb' : '#ffce2a')
      }
    }
  }

  return { draw, power }
})()
