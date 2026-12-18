const heistProps = (() => {
  const ink = '#392437', slate = '#485077', steel = '#8295b4', light = '#cfe9f1'
  const gold = '#ffbf33', honey = '#bd6125', cream = '#fff59f', mint = '#4cfcac'

  // Each object has at most two appearances. Cache the pixels, including any glow.
  function sprite(paint) {
    const tiles = []
    return (g, x, y, active = false) => {
      const state = active ? 1 : 0
      if (!tiles[state]) {
        const tile = document.createElement('canvas')
        tile.width = tile.height = 48
        const ctx = tile.getContext('2d')
        ctx.translate(24, 24)
        paint(portPaint(ctx), active)
        tiles[state] = tile
      }
      g.drawImage(tiles[state], Math.round(x) - 24, Math.round(y) - 24)
    }
  }

  function lock({ ball, box }, y, active) {
    ball(0, y, 7, 7, ink)
    ball(0, y, 6, 6, active ? '#077164' : honey)
    ball(0, y - 1, 6, 5, active ? mint : gold)
    box(-3, y - 6, 7, 1, cream)
    box(-5, y - 4, 3, 1, cream)
    ball(0, y - 2, 2, 2, ink)
    box(-1, y - 1, 3, 4, ink)
    box(-2, y + 2, 5, 1, ink)
  }

  const gate = sprite((p, open) => {
    const { box, glow } = p
    if (open) glow(0, -12, 18, '#65ffcba8')
    else box(-16, -16, 32, 32, '#3d1d4180')
    const tip = open ? -11 : 12
    for (const x of [-13, -7, 0, 7, 13]) {
      if (!open) {
        box(x - 2, -12, 5, 25, ink)
        box(x - 1, -12, 3, 25, slate)
        box(x - 1, -12, 1, 25, steel)
        box(x - 1, -8, 1, 5, light)
      }
      box(x - 2, tip, 5, 2, ink)
      box(x - 1, tip + 2, 3, 1, ink)
      box(x, tip + 3, 1, 1, ink)
      box(x - 1, tip, 3, 1, steel)
    }
    for (const y of open ? [-16] : [-16, -2]) {
      box(-16, y, 32, 6, ink)
      box(-16, y + 1, 32, 4, slate)
      box(-16, y + 1, 32, 1, open ? mint : steel)
      for (const x of [-14, -8, -1, 6, 12]) {
        box(x, y + 2, 3, 3, ink)
        box(x, y + 2, 2, 2, open ? mint : gold)
        box(x, y + 2, 1, 1, cream)
      }
    }
    if (!open) lock(p, 1, false)
  })

  const plate = sprite((p, active) => {
    const { ball, box, glow } = p
    const y = active ? 0 : -2, edge = active ? mint : gold
    if (active) glow(0, 0, 21, '#59ffbc')
    ball(0, 2, 14, 9, ink)
    ball(0, 1, 13, 9, slate)
    ball(0, y, 14, 10, ink)
    ball(0, y, 13, 9, edge)
    ball(0, y, 11, 8, active ? '#177867' : '#773a32')
    for (const x of [-10, 9]) box(x, y - 1, 2, 3, edge)
    lock(p, y, active)
  })

  const exit = sprite(({ box, glow, spark }, ready) => {
    if (ready) glow(0, 0, 24, '#56ffab')
    const rim = ready ? mint : steel
    box(-15, -13, 30, 26, ink)
    box(-14, -12, 28, 23, ready ? '#154c4c' : '#743837')
    for (let x = -13; x < 14; x += 7) {
      box(x, -10, 5, 19, ready ? '#26705b' : '#bd6937')
      box(x, -10, 1, 19, ready ? '#289780' : '#ea9348')
    }
    for (const y of [-12, 7]) {
      box(-14, y, 28, 4, slate)
      box(-14, y, 28, 2, rim)
      for (const x of [-12, 10]) box(x, y + 1, 2, 2, light)
    }
    for (const x of [-15, 13]) box(x, -12, 2, 23, rim)
    for (const [d, color] of [[1, ink], [0, ready ? mint : cream]]) {
      box(-2 - d, -8 - d, 5 + 2 * d, 9, color)
      for (let i = 0; i < 8; i++) {
        const w = 7 - i + d
        box(-w, i - 1 - d, 2 * w + 1, 1 + d * 2, color)
      }
    }
    box(-2, -8, 5, 2, '#fffbdd')
    box(-7, -1, 15, 1, '#fffbdd')
    if (ready) {
      spark(-13, -10, 4, cream)
      spark(14, 9, 3, cream)
    }
  })

  const milk = sprite(({ ball, box, line, spark }, spilled) => {
    if (spilled) {
      const pools = [[0, 3, 18, 11], [13, -3, 8, 6], [12, 8, 7, 4], [-11, 7, 10, 5]]
      for (const [d, color] of [[1, '#516283'], [0, '#9bdcf7'], [-2, '#fffcf1']]) {
        for (const [x, y, w, h] of pools) ball(x, y + d, w + d, h + d, color)
      }
      ball(5, 10, 3, 1, '#a9e5ff')
      ball(9, -12, 2, 1, light)
      ball(-8, -5, 12, 8, ink)
      box(-18, -11, 16, 12, steel)
      box(-18, -8, 16, 3, light)
      box(-18, -2, 16, 3, slate)
      ball(-2, -5, 5, 8, ink)
      ball(-2, -5, 4, 7, light)
      ball(-2, -5, 3, 6, slate)
      ball(1, -1, 5, 3, '#fffcf1')
      spark(14, -4, 3, '#ffffff')
      return
    }
    ball(0, 10, 10, 3, '#54293d88')
    for (const d of [-1, 1]) line(7 * d - 1, -7, -1, -13, ink, 3)
    box(-4, -14, 8, 3, honey)
    box(-3, -14, 6, 1, gold)
    for (let i = 0; i < 15; i++) {
      const w = 10 - Math.floor(i / 6)
      box(-w, i - 5, w * 2 + 1, 1, ink)
      box(1 - w, i - 5, w * 2 - 1, 1, slate)
      box(2 - w, i - 5, w * 2 - 6, 1, steel)
      box(3 - w, i - 5, 3, 1, light)
    }
    ball(0, -5, 11, 5, ink)
    ball(0, -5, 10, 4, light)
    ball(0, -5, 9, 3, slate)
    ball(0, -4, 8, 2, '#fffdf3')
    ball(0, 6, 2, 2, '#fffdf3')
    box(-1, 3, 3, 2, '#fffdf3')
    box(0, 2, 1, 1, '#fffdf3')
    box(-8, 9, 17, 2, ink)
    box(-7, 9, 15, 1, steel)
    spark(-8, -8, 2, '#ffffff')
  })

  const hide = sprite(({ ball, line, box }) => {
    ball(0, 10, 15, 4, '#54293d88')
    for (const [y, w] of [[7, 15], [1, 13], [-5, 9]]) {
      ball(0, y, w, 7, '#74332a')
      ball(0, y, w - 1, 6, honey)
      for (let x = 2 - w; x <= w - 2; x += 4) {
        const skew = Math.sign(x) * 3
        const bottom = y + 2 - (x % 3)
        line(x - skew - 1, y - 4, x - 1, bottom, gold, 3)
        line(x - skew, y - 4, x, bottom - 1, cream)
      }
    }
    line(-3, -8, -6, -12, gold, 2)
    line(1, -8, 3, -14, cream, 2)
    box(-2, -6, 7, 2, '#b55026')
    box(-3, -5, 8, 1, '#ef7831')
    box(-4, 3, 9, 4, honey)
    ball(0, 6, 5, 4, '#874029')
    ball(0, 7, 4, 3, ink)
  })

  const stand = sprite(({ ball, box }) => {
    ball(0, 8, 12, 4, '#54293d88')
    ball(0, 7, 9, 4, ink)
    ball(0, 7, 8, 3, gold)
    ball(0, 6, 7, 2, '#fff8d9')
    box(-4, -2, 9, 10, ink)
    box(-3, -2, 7, 10, '#79bac1')
    box(-2, -2, 3, 10, '#fff8d9')
    ball(0, -2, 15, 6, ink)
    ball(0, -2, 14, 5, gold)
    ball(0, -4, 15, 6, ink)
    ball(0, -4, 14, 5, '#fff8d9')
    ball(0, -4, 11, 3, '#a4e0de')
  })

  return { gate, plate, exit, milk, hide, stand }
})()
