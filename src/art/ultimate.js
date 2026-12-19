// The observatory glass, brass ribs and plants sit behind the moving orrery.
function ultimateObservatory() {
  const plate = document.createElement('canvas')
  plate.width = 192
  plate.height = 104
  const g = plate.getContext('2d')
  const sky = g.createLinearGradient(0, 0, 0, 84)
  sky.addColorStop(0, '#171238')
  sky.addColorStop(.54, '#34326b')
  sky.addColorStop(.82, '#8661ae')
  sky.addColorStop(1, '#ee8eab')
  rect(g, 0, 0, 192, 104, sky)
  for (let i = 0; i < 120; i++) {
    rect(g, i * 73 % 192, (i * 91 + i * i * 5) % 71, 1, 1, i % 4 ? '#958ddd' : '#f8e7e7')
  }
  for (let i = 0; i < 27; i++) {
    const x = i * 8, y = 69 + 4 * sin(i * .68) + 3 * sin(i * 2.6)
    oval(g, x, y, 11, 5, '#c693ce')
    oval(g, x, y + 2, 11, 6, '#9273c1')
    oval(g, x, y + 10, 13, 7, '#554c93')
  }
  rect(g, 0, 79, 192, 25, '#201b42')
  for (let h = 0; h < 3; h++) rect(g, 0, 83 + h * 8, 192, 1, '#453263')

  // Mirrored high windows with a hanging star in each arch.
  for (const d of [-1, 1]) {
    g.save()
    g.translate(96, 0)
    g.scale(d, 1)
    for (const [x, w] of [[48, 35], [75, 23]]) {
      for (let i = 0; i <= 31; i++) {
        const u = x + w * Math.sqrt(1 - (i / 33) ** 2)
        rect(g, u - 1, 28 - i, 5, 1, '#241936')
        rect(g, u - 1, 28 - i, 1, 1, '#b27657')
        rect(g, u + 2, 28 - i, 1, 1, '#755075')
      }
      rect(g, x + w - 1, 28, 5, 54, '#291c40')
      rect(g, x + w - 1, 28, 1, 52, '#b57c59')
    }
    rect(g, 62, 0, 1, 81, '#76619766')
    rect(g, 79, 26, 12, 4, '#372143')
    rect(g, 80, 26, 10, 2, '#d99359')
    rect(g, 0, 78, 96, 2, '#96625b')
    const hang = d === 1 ? 24 : 17
    rect(g, 67, 0, 1, hang, '#cc8a58')
    for (let j = 4; j < hang; j += 5) rect(g, 66, j, 3, 1, '#e8b46e')
    for (let j = -6; j <= 6; j++) {
      const w = round((6 - abs(j)) * .62)
      rect(g, 67 - w, hang + 6 + j, w * 2 + 1, 1, '#f0a853')
      if (w > 0) rect(g, 67 - w + 1, hang + 6 + j, w, 1, '#ffed98')
    }
    shine(g, 67, hang + 6, 2, '#fff7ce')

    // Staggered leaves, with a vein on the lit edge.
    for (let i = 0; i < 26; i++) {
      const x = 51 + i * 31 % 51
      const y = i < 14 ? 94 : 109
      const h = 10 + i * 7 % 15 + (x - 50) * .42
      const bend = sin(i * 14 + d) * 16
      for (let j = 0; j < h; j++) {
        const f = j / h
        const u = x + bend * f * f, w = round(5 * sin(PI * f))
        rect(g, u - w - 1, y - j, 2 * w + 3, 1, '#161937')
        rect(g, u - w, y - j, 2 * w + 1, 1, i % 2 ? '#23445a' : '#28315c')
        rect(g, u - w, y - j, w, 1, i % 2 ? '#347f80' : '#524a89')
        if (f > .62) rect(g, u - w, y - j, 1, 1, i % 2 ? '#76c3a6' : '#8c82be')
      }
    }
    for (let j = 0; j < 7; j++) {
      const x = 53 + 6 * j, y = 89 - 10 * sin(j * 3.7 + d * 2) - j * 1.2
      shine(g, x, y, 3, '#231633')
      oval(g, x, y, 2, 2, '#793361')
      shine(g, x, y - 1, 2, j % 2 ? '#dc709d' : '#a8a2ff')
      rect(g, x, y - 1, 1, 2, '#ffe49b')
    }
    g.restore()
  }
  return plate
}

function paintUltimate(canvas, t, r, n, k, id, found) {
  const g = canvas.getContext('2d')
  g.save()
  g.imageSmoothingEnabled = false
  g.drawImage(paintUltimate.backdrop ??= ultimateObservatory(), 0, 0)
  const tint = ['#ff944d', '#52fadd', '#ffd750', '#76dcff', '#d095ff', '#ff89cd'][id]
  const gold = found ? '#ffdd79' : '#aa94d0'
  const glow = g.createRadialGradient(96, 43, 11, 96, 43, 57)
  glow.addColorStop(0, tint + 'b5')
  glow.addColorStop(.58, tint + '3e')
  glow.addColorStop(1, tint + '00')
  rect(g, 36, 0, 120, 104, glow)
  for (let i = 0; i < 18; i++) {
    const x = i * 31 % 152 + 20, y = i * 41 % 68 + 4
    shine(g, x, y, round(1 + sin(t * 3 + i)), i % 3 ? '#ffe9ac' : '#cbc4ff')
  }
  // A tilted orbit trails behind the specimen. A gilded dial appears on discovery.
  for (let j = 0; j < 192; j++) {
    const a = j * PI / 96, x = 57 * cos(a)
    rect(g, 96 + x, 44 + 19 * sin(a) - .31 * x, 1, 1, gold + '9c')
    if (found) {
      const y = sin(a)
      rect(g, 96 + 47 * cos(a), 43 + 39 * y, 1, 1, '#f7b552b5')
      if (j % 4 === 0) rect(g, 96 + 50 * cos(a), 43 + 42 * y, 1, 1, '#ffe48d')
      if (j % 24 === 0) shine(g, 96 + 47 * cos(a), 43 + 39 * y, 2, '#ffeda4')
    }
  }
  for (let j = 0; j < 3; j++) {
    const a = t * .6 + j * PI * 2 / 3, x = 57 * cos(a), y = 44 + 19 * sin(a) - .31 * x
    shine(g, 96 + x, y, 3, gold)
    oval(g, 96 + x, y, 1, 1, '#fffee0')
  }

  // Gilded enamel stand with a lit glass top and faceted inlay.
  for (const [y, w, h, color] of [
    [99, 55, 7, '#140f2c'], [97, 49, 6, '#8d4b47'], [96, 48, 6, '#f1a656'],
    [94, 44, 6, '#41244a'], [89, 42, 7, '#683858'], [88, 45, 7, '#c8733e'],
    [86, 45, 7, '#ffe393'], [86, 41, 6, '#723b55'], [85, 38, 5, tint],
    [85, 32, 4, '#fff9cb'],
  ]) oval(g, 96, y, w, h, color)
  const bob = sin(t * 2.1)
  oval(g, 96, 85, round(22 + 3 * bob), 3, '#62285066')
  for (let i = -2; i <= 2; i++) {
    const x = 96 + 17 * i, y = 96 - i * i
    const radius = i ? 3 : 6
    for (let j = -radius; j <= radius; j++) {
      const w = radius - abs(j)
      rect(g, x - w, y + j, 2 * w + 1, 1, j < 0 ? '#ffe88d' : '#dd8842')
      if (w > 1) rect(g, x - w + 2, y + j, 2 * w - 3, 1, j < 0 ? tint : '#733762')
    }
    if (!i) shine(g, x, y - 1, 2, '#fffbdc')
  }
  if (found) {
    for (let j = 0; j < 10; j++) {
      const phase = mod(t * .32 + j * .37, 1)
      const x = 96 + (j % 2 ? -1 : 1) * (36 + 21 * phase + 4 * sin(t * 2 + j))
      shine(g, x, 84 - 56 * phase, round(2 * sin(phase * PI)), '#ffdc6e')
    }
  }
  gfIcon(g, 96, 43 + round(2 * bob), n, k, t, k === 1 ? 1.8 : 1.56, r, id)
  g.restore()
}
