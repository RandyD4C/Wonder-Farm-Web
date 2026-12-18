const slingArt = (() => {
  const ink = '#412338', bark = '#864031', gold = '#ffba35', pale = '#fff3a3'
  const red = '#f74743', wine = '#a32940', cream = '#fff8d8', white = '#fffefa'

  // Blit the finished sprite so rotating the glider never opens seams between pixels.
  function sprite(w, h, anchorX, anchorY, paint) {
    const cache = new Map()
    return (g, x, y, width = w) => {
      width = Math.round(width)
      let tile = cache.get(width)
      if (!tile) {
        tile = document.createElement('canvas')
        tile.width = w
        tile.height = h
        paint(portPaint(tile.getContext('2d')), width)
        cache.set(width, tile)
      }
      g.drawImage(tile, Math.round(x) - anchorX, Math.round(y) - anchorY)
    }
  }

  const glider = sprite(56, 38, 28, 19, ({ box, ball, line }) => {
    // Far wing, tail fin and the two loose ends of the scarf.
    line(32, 22, 43, 15, ink, 5)
    box(41, 15, 10, 5, ink)
    line(35, 22, 43, 16, red, 3)
    box(43, 16, 7, 3, red)
    box(43, 16, 4, 1, cream)
    line(3, 16, 8, 22, ink, 6)
    line(5, 17, 13, 22, ink, 5)
    line(5, 17, 9, 22, red, 4)
    line(7, 18, 12, 22, red, 3)
    box(6, 19, 5, 2, cream)
    for (const [n, color] of [[5, ink], [3, red]]) {
      const d = n === 5 ? 0 : 1
      line(4 + d, 6 + d, 11 + d, 10 + d, color, n)
      line(11 + d, 10 + d, 22 + d, 9 + d, color, n)
      line(1 + d, 10 + d, 10 + d, 13 + d, color, n)
      line(10 + d, 13 + d, 24 + d, 18 + d, color, n)
    }
    line(6, 8, 12, 11, '#ffa067')
    line(9, 14, 19, 17, wine)

    // Rabbit Express pilot.
    for (const [x, y, end] of [[14, 2, 22], [25, 0, 27]]) {
      line(x, y, end, 9, ink, 6)
      line(x + 1, y + 1, end + 1, 10, white, 4)
      line(x + 2, y + 2, end + 2, 10, '#ff9695', 2)
    }
    ball(29, 14, 11, 8, ink)
    ball(29, 14, 10, 7, '#ffcaa3')
    ball(30, 13, 9, 6, white)
    box(23, 8, 4, 2, white)
    for (const x of [27, 35]) box(x, 12, 2, 3, ink)
    box(23, 15, 4, 2, '#ff9796')
    box(37, 15, 2, 2, '#ff9796')
    box(31, 15, 2, 1, '#a43b43')
    box(30, 16, 1, 1, ink)
    box(34, 16, 1, 1, ink)
    box(31, 17, 3, 1, ink)
    box(21, 20, 15, 4, ink)
    box(22, 21, 13, 2, red)

    // Wooden fuselage and brass nose.
    ball(34, 26, 19, 5, ink)
    ball(34, 26, 17, 4, bark)
    box(8, 22, 36, 5, ink)
    box(9, 23, 37, 3, '#e78b36')
    box(11, 23, 34, 1, '#ffea8b')
    box(36, 27, 10, 1, '#d56c28')
    ball(49, 25, 5, 4, ink)
    ball(49, 25, 4, 3, '#df6a23')
    ball(49, 24, 3, 2, gold)
    box(47, 23, 3, 1, pale)
    for (const x of [26, 36]) {
      ball(x, 22, 3, 2, ink)
      ball(x, 22, 2, 1, white)
    }
    // Foreshortened striped wing.
    for (let i = 0; i < 10; i++) box(19 - Math.round(1.7 * i), 25 + i, 21, 4, ink)
    for (let i = 0; i < 10; i++) {
      const left = 20 - Math.round(1.7 * i)
      box(left, 26 + i, 18, 1, i < 5 ? red : '#ff6651')
      box(left + 6, 26 + i, 6, 1, cream)
      box(left + 17, 26 + i, 2, 1, wine)
    }
    box(5, 36, 18, 1, wine)
    box(11, 36, 6, 1, gold)
  })

  const basket = sprite(100, 36, 50, 7, ({ box, ball, spark }, width) => {
    const cx = 50, r = Math.floor(width / 2)
    for (let i = 0; i < 24; i++) {
      const w = r - 2 - Math.floor(i / 4) - (i > 20 ? i - 20 : 0)
      box(cx - w, i + 11, w * 2, 1, ink)
      if (i > 21) continue
      box(cx + 2 - w, i + 11, w * 2 - 4, 1, bark)
      const band = i % 4
      for (let j = -w + 2; j < w - 2; j++) {
        const seam = (j + 80 + (i % 8 < 4 ? 4 : 0)) % 8
        if (band === 3 || seam === 0) continue
        const shade = j > w - 11 || i >= 18
        const color = shade ? '#c36629' : seam === 1 ? '#da7626' : band ? '#ef9230' : '#ffd261'
        box(cx + j, 11 + i, 1, 1, color)
      }
    }
    // Dark opening with a bright rim and a gingham cloth folded over the edge.
    ball(cx, 7, r - 1, 7, ink)
    ball(cx, 7, r - 3, 6, gold)
    ball(cx, 7, r - 4, 5, bark)
    ball(cx, 7, r - 6, 4, ink)
    box(cx - r, 7, width, 9, ink)
    box(cx + 1 - r, 8, width - 2, 1, gold)
    box(cx + 3 - r, 8, width - 8, 1, pale)
    for (let i = 0; i < width - 4; i++) {
      const x = cx + 2 - r + i, light = Math.floor(i / 5) % 2
      box(x, 9, 1, 3, light ? white : red)
      box(x, 12, 1, 3, light ? '#da3440' : '#ffe5a6')
    }
    for (const d of [-1, 1]) {
      const x = cx + d * (r - 14)
      box(x - 2, 16, 5, 16, bark)
      box(x - 1, 16, 3, 15, '#e98932')
      box(x - 1, 17, 1, 13, gold)
    }
    box(cx - 7, 16, 15, 11, ink)
    ball(cx, 21, 8, 8, ink)
    ball(cx, 21, 7, 7, gold)
    ball(cx, 21, 6, 6, '#126265')
    ball(cx, 20, 5, 5, '#229787')
    box(cx - 1, 20, 3, 3, gold)
    spark(cx, 21, 4, pale)
  })

  function island({ box, line }, x, y, r) {
    const h = r + 7
    for (let i = 0; i <= h; i++) {
      const w = Math.ceil(r * (1 - (i / h) ** 1.55)) - (i % 11 > 7 ? 2 : 0)
      box(x - w, y + i, w * 2 + 1, 2, ink)
      if (w < 2) continue
      box(x - w + 2, y + i, w * 2 - 3, 1, '#793d39')
      const d = Math.floor(i / 7) % 2 ? 2 : 0
      box(x - w + 2, y + i, w - d, 1, '#b95d36')
      box(x - w + 2, y + i, Math.floor(w / 2) + d, 1, '#df843c')
    }
    for (let j = -r + 4; j < r - 3; j += 7) {
      const drop = 2 + (Math.abs(j * 3) % 5)
      box(x + j, y + drop + 3, 3, 3, '#84402e')
      box(x + j - 1, y + drop + 3, 3, 1, '#ffaf57')
      line(x + j, y + 1, x + j + 1, y + drop, '#26553d', 4)
      line(x + j, y + 1, x + j + 1, y + drop, '#65b63a', 2)
    }
    box(x - r, y - 1, 2 * r + 1, 6, '#26553d')
    box(x - r + 1, y, 2 * r - 1, 4, '#7ecc36')
    box(x - r + 2, y, 2 * r - 3, 2, '#c3ed45')
    for (let i = -r + 2; i < r - 2; i += 5)
      box(x + i, y + (i % 2 ? 3 : 1), 3, 1, i % 2 ? '#44983b' : pale)
  }

  const mushroom = sprite(44, 54, 22, 0, (p) => {
    const { box, ball } = p
    island(p, 22, 25, 15)
    ball(22, 25, 9, 2, '#49893d')
    ball(22, 19, 7, 7, ink)
    ball(22, 19, 6, 6, '#e99f5b')
    ball(21, 21, 4, 4, cream)
    box(19, 20, 2, 4, white)
    ball(22, 13, 21, 5, ink)
    ball(22, 13, 19, 4, '#ffa347')
    box(11, 15, 22, 1, pale)
    for (let i = 0; i < 14; i++) {
      const w = Math.round(Math.sqrt(1 - ((13 - i) / 13.5) ** 2) * 21)
      box(22 - w, i, w * 2 + 1, 2, ink)
      if (!i) continue
      box(24 - w, i, w * 2 - 3, 1, wine)
      if (i < 11) box(24 - w, i, w * 2 - 7, 1, i < 4 ? '#ff7858' : red)
    }
    ball(20, 5, 5, 3, cream)
    ball(19, 4, 3, 2, white)
    ball(9, 9, 3, 2, cream)
    ball(33, 9, 3, 2, '#ffcc91')
    box(31, 7, 4, 2, cream)
    box(12, 4, 3, 1, pale)
  })

  const dock = sprite(78, 74, 62, 18, (p) => {
    const { box, line, ball } = p
    island(p, 39, 18, 38)
    for (const [x, y] of [[15, 33], [26, 39], [39, 33], [46, 45], [30, 51], [57, 34], [39, 56]]) {
      box(x, y, 7, 5, '#723738')
      box(x + 1, y - 1, 5, 5, '#a74c2e')
      box(x + 1, y - 1, 4, 1, '#e98939')
    }
    // A little post-and-rail fence on the shore.
    box(0, 9, 29, 6, ink)
    box(0, 10, 29, 4, '#dc8943')
    box(0, 10, 29, 1, '#ffd27c')
    for (const x of [10, 25]) {
      box(x, 5, 7, 13, ink)
      box(x + 1, 6, 5, 11, '#cc7138')
      box(x + 1, 6, 3, 11, '#ffc358')
      box(x + 1, 6, 5, 2, cream)
      box(x + 2, 10, 2, 2, bark)
    }
    for (const [x, y, color] of [[14, 14, white], [21, 11, '#ff7159'], [36, 15, pale], [72, 15, white]]) {
      line(x, y, x - 1, 19, '#287441', 2)
      box(x - 3, y + 2, 3, 2, '#68b533')
      ball(x, y, 3, 2, '#754527')
      box(x - 2, y - 1, 5, 3, color)
      box(x - 1, y - 2, 3, 5, color)
      box(x - 1, y, 2, 2, gold)
    }
    for (const [x, y, n] of [[27, 24, 6], [61, 24, 4], [67, 22, 2]]) {
      line(x, y, x, y + n * 4, '#204b42', 2)
      for (let i = 0; i < n; i++) {
        const u = x + (i % 2 ? 2 : -2)
        ball(u, y + i * 4, 3, 3, '#275737')
        ball(u, y + i * 4, 2, 2, '#63ae35')
        box(u - 1, y + i * 4 - 1, 2, 1, '#bde33e')
      }
    }
  })

  return { glider, basket, mushroom, dock }
})()
