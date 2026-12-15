function koiFlag(ctx, t, r) {
  const colors = [
    ['#fb5948', '#be383f'],
    ['#ffb637', '#db6326'],
    ['#58deef', '#3974cc'],
    ['#ec94fc', '#8650ca'],
  ][r]
  const ink = '#453046',
    cream = '#fff4bc'
  const box = (x, y, w, h, color) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  ctx.save()
  ctx.translate(130, 61)
  box(-2, 1, 4, 67, ink)
  box(-1, 1, 2, 66, '#f5b661')
  box(-4, -2, 8, 5, ink)
  box(-2, -4, 4, 9, ink)
  box(-2, -2, 4, 5, '#ffc730')
  box(-1, -2, 2, 2, cream)
  for (let j = 0; j < 7; j++) {
    box(-1 - j, 9 - j * 0.6, 1, 2, ink)
    box(-1 - j, 9 + j * 0.75, 1, 2, ink)
  }
  for (let i = 0; i < 30; i++) {
    const y = 10 + Math.round(Math.sin(t * 4 - i * 0.22) * i * 0.13)
    const rad = i < 5 ? 5 : i < 12 ? 6 : i < 24 ? Math.round(6 - (i - 12) * 0.28) : 3 + i - 24
    const x = -7 - i,
      edge = i === 0 || i === 29
    box(x, y - rad, 1, 2 * rad + 1, ink)
    if (!edge) {
      box(x, y - rad + 1, 1, rad * 2 - 1, i < 3 ? cream : colors[0])
      box(x, y + 1, 1, rad - 1, i < 3 ? cream : colors[1])
      if (i > 9 && i < 22) {
        let a = (i - 10) % 5
        box(x, y - 3 + (a === 2 ? 2 : a === 1 || a === 3 ? 1 : 0), 1, 2, cream)
      }
    }
    if (i > 25) box(x, y - i + 26, 1, (i - 26) * 2 + 1, '#fff3be')
  }
  box(-15, 6, 5, 5, ink)
  box(-14, 7, 3, 3, 'white')
  box(-13, 8, 2, 2, ink)
  for (let j = 0; j < 3; j++) {
    const a = t * 2.3 + j * 2.1,
      u = -32 + 10 * j,
      v = -2 + 4 * Math.sin(a)
    if (Math.sin(a) > 0) {
      box(u - 2, v, 5, 1, cream)
      box(u, v - 2, 1, 5, '#fff7cc')
    }
  }
  ctx.restore()
}
