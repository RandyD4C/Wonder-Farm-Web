// The same sprites are used on the island and on the action buttons.
const fifthArt = (() => {
  const { round, sin, cos } = Math
  const ink = '#45243c'
  const butter = '#fff6bf'
  const honey = '#ffc049'
  const snow = '#fffdf0'
  const fruit = {
    melon: [0, 0], berry: [1, 0], pumpkin: [2, 0], starfruit: [5, 0],
    snowPear: [0, 2], iceLotus: [5, 2],
    lanternFruit: [2, 3], moonPeach: [4, 3], galaxyLily: [5, 3],
  }
  const shops = {
    pumpkinBakery: ['pumpkin', 'wheat', '#f95744', '#ac333e'],
    berryBakery: ['berry', 'wheat', '#ff8472', '#c13053'],
    pumpkinCreamery: ['pumpkin', 'milk', '#58dcce', '#167b88'],
    berryCreamery: ['berry', 'milk', '#69e6ef', '#267ab8'],
    spa: ['snowPear', 'iceLotus', '#62d7d4', '#236188'],
    cafe: ['moonPeach', 'lanternFruit', '#ffba44', '#a63a5d'],
    observatory: ['galaxyLily', 'starfruit', '#8786f5', '#493788'],
  }
  const cache = new Map()

  function sprite(key, width, height, paint) {
    if (!cache.has(key)) {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const g = canvas.getContext('2d')
      g.imageSmoothingEnabled = false
      paint(g)
      cache.set(key, canvas)
    }

    return cache.get(key)
  }

  function ingredient(g, id) {
    const { box, line, ball } = portPaint(g)
    if (id === 'wheat') {
      line(6, 30, 27, 4, '#85462b', 3)
      line(6, 29, 27, 3, honey, 2)
      for (let i = 0; i < 4; i++) {
        const x = 12 + i * 4
        const y = 24 - i * 5
        for (const side of [-1, 1]) {
          const u = x + side * 4
          const v = y + side * 4
          ball(u, v, side < 0 ? 3 : 5, side < 0 ? 5 : 3, '#9d5422')
          ball(u, v - 1, side < 0 ? 2 : 4, side < 0 ? 4 : 2, honey)
          box(u - 1, v - 2, 2, 2, butter)
        }
      }
    } else {
      box(11, 4, 14, 10, ink)
      ball(18, 16, 10, 7, ink)
      box(8, 16, 21, 16, ink)
      box(13, 6, 10, 11, '#92dbe0')
      ball(18, 16, 8, 5, '#92dbe0')
      box(10, 16, 17, 14, '#bddbea')
      box(10, 16, 13, 13, snow)
      box(10, 3, 16, 6, ink)
      box(12, 4, 12, 3, '#f66245')
      box(14, 10, 3, 4, '#eeffff')
      ball(18, 22, 5, 4, '#4880a4')
      ball(18, 22, 2, 2, butter)
    }
  }

  function crop(g, id, x, y, size) {
    if (id === 'wheat' || id === 'milk') {
      const item = sprite(id, 36, 36, ctx => ingredient(ctx, id))
      g.drawImage(item, round(x - size / 2), round(y - size / 2), size, size)
    } else if (fruit[id]) {
      const [n, region] = fruit[id]
      gfIcon(g, x, y, n, 0, 0, size / 36, region)
    }
  }

  function house(g, id, night) {
    const { box, ball, line, spark, glow } = portPaint(g)
    const [roof, sign, bright, trim] = shops[id]
    const wall = id === 'observatory' ? '#bcd4ff' : id === 'spa' ? '#d8fff6' : '#ffefbb'
    if (sign === 'wheat') {
      box(23, -76, 12, 37, ink)
      box(25, -74, 8, 34, '#b64735')
      for (let i = 0; i < 6; i++) box(25 + i % 2 * 3, -72 + 4 * i, 5, 3, '#ed8150')
      box(21, -78, 16, 6, ink)
      box(22, -77, 14, 3, '#ff9853')
      box(23, -77, 8, 1, butter)
    }

    if (id === 'observatory') {
      line(5, -52, 30, -74, ink, 10)
      line(6, -52, 30, -73, '#c17742', 8)
      line(4, -50, 30, -73, honey, 4)
      line(26, -76, 39, -63, ink, 4)
      line(28, -76, 40, -64, honey, 2)
      spark(39, -76, 3, butter)
    }

    crop(g, roof, 1, -43, id === 'observatory' ? 94 : 102)

    // Timber shopfront with cross windows, a round door and a striped canopy.
    box(-35, -29, 71, 30, ink)
    box(-33, -27, 67, 26, '#dc8a4a')
    box(-32, -26, 65, 21, wall)
    for (const x of [-31, -13, 11, 29]) box(x, -26, 3, 26, '#85412b')
    for (const x of [-21, 21]) {
      box(x - 7, -22, 15, 16, ink)
      box(x - 6, -21, 13, 13, night ? '#ffbb41' : '#5298ae')
      box(x - 6, -18, 13, 10, night ? butter : '#adf1e7')
      box(x - 5, -18, 2, 3, snow)
      box(x, -22, 1, 14, ink)
      box(x - 7, -15, 15, 1, ink)
      box(x - 8, -8, 17, 3, ink)
      box(x - 7, -7, 15, 2, bright)
      if (night) glow(x, -14, 19, '#ffdc55a0')
    }

    ball(0, -14, 9, 9, ink)
    box(-9, -14, 19, 14, ink)
    ball(0, -14, 7, 7, trim)
    box(-7, -14, 15, 14, trim)
    for (let x = -5; x <= 4; x += 4) box(x, -13, 1, 12, '#4c25384d')
    ball(0, -14, 4, 4, ink)
    ball(0, -14, 3, 3, night ? butter : '#ffcf73')
    box(4, -7, 2, 2, honey)
    box(-33, -37, 67, 3, ink)
    for (let y = 0; y < 8; y++) {
      const span = 30 + y
      box(-span - 1, -35 + y, span * 2 + 3, 1, ink)
      for (let i = 0; i < 9; i++) {
        const x = round((i / 9 * 2 - 1) * span)
        const end = round(((i + 1) / 9 * 2 - 1) * span)
        box(x, -35 + y, end - x, 1, i % 2 ? butter : bright)
      }
    }

    for (let i = -4; i <= 4; i++) {
      const x = 8 * i
      ball(x, -27, 4, 4, ink)
      ball(x, -28, 4, 3, i % 2 ? '#ffda94' : trim)
      box(x - 3, -30, 7, 2, i % 2 ? butter : bright)
    }

    for (let j = 0; j < 2; j++) {
      const w = 35 + 2 * j
      box(-w, j * 3 - 1, w * 2 + 1, 4, ink)
      box(1 - w, j * 3 - 1, w * 2 - 1, 2, j ? '#be7747' : '#ffbf76')
    }

    ball(0, -40, 11, 11, ink)
    ball(0, -40, 10, 10, honey)
    ball(0, -40, 9, 9, butter)
    crop(g, sign, 0, -40, 19)

    for (const side of [-1, 1]) {
      const x = side * 35
      if (sign === 'milk') {
        crop(g, 'milk', x, -6, 21)
      } else if (id === 'cafe') {
        line(x, -26, x, -20, ink, 2)
        crop(g, sign, x, -15, 16)
        glow(x, -15, 11, '#ffb6347a')
      } else if (id === 'spa') {
        ball(x, 0, 12, 5, ink)
        ball(x, -1, 11, 4, '#91a6bc')
        ball(x, -2, 9, 3, '#4de3ed')
        crop(g, sign, x, -6, 21)
      } else if (id === 'observatory') {
        ball(x, -6, 5, 5, ink)
        ball(x, -6, 4, 4, trim)
        spark(x, -6, 3, butter)
      } else {
        box(x - 5, -5, 11, 7, ink)
        box(x - 4, -4, 9, 5, '#dd763f')
        crop(g, roof, x, -8, 15)
      }
    }
  }

  function houseSprite(id, night = false) {
    return sprite(id + night, 100, 100, g => {
      g.translate(50, 92)
      house(g, id, night)
    })
  }

  function lot(g, x, y, site, night, t) {
    const { box, ball, line, spark } = portPaint(g)
    if (site?.building) {
      const side = y > 220
      const w = side ? 92 : 100
      ball(x, y, side ? 41 : 45, 7, '#19383666')
      g.drawImage(houseSprite(site.building, night), x - w / 2, y - round(w * 0.92), w, w)
      if (site.building.endsWith('Bakery') || site.building === 'spa') {
        const steam = site.building === 'spa'
        for (let i = 0; i < 5; i++) {
          const f = (t * 0.48 + i * 0.2) % 1
          const u = x + w * (steam ? (i % 2 ? 0.34 : -0.34) : 0.29)
          const v = y - w * (steam ? 0.11 : 0.79)
          g.globalAlpha = (1 - f) * 0.67
          ball(u + 7 * f, v - 26 * f, 2 + f * 3, 2 + f * 2, '#fffbe0')
        }

        g.globalAlpha = 1
      } else if (site.building === 'observatory') {
        const phase = sin(t * 3)
        spark(x - 26, y - 43, 2 + round(phase), butter)
        spark(x + 21, y - 50, 2 - round(phase), butter)
      }

      return
    }

    ball(x, y, 29, 6, '#214a3360')
    if (site?.crop) {
      box(x - 19, y - 9, 39, 12, ink)
      box(x - 17, y - 8, 35, 10, '#ba6039')
      for (let i = -2; i <= 2; i++) box(x + 7 * i - 3, y - 8, 5, 8, '#ffb459')
      box(x - 21, y - 10, 43, 4, ink)
      box(x - 20, y - 9, 41, 2, '#ffbd68')
      crop(g, site.crop, x, y - 26, 47)
    } else {
      box(x - 3, y - 18, 7, 20, ink)
      box(x - 1, y - 18, 3, 19, '#d28245')
      box(x - 15, y - 27, 31, 20, ink)
      box(x - 14, y - 26, 29, 17, '#c67a3a')
      box(x - 13, y - 25, 27, 14, '#ffce71')
      box(x - 12, y - 25, 25, 1, butter)
      for (const side of [-1, 1]) {
        box(x + side * 11, y - 18, 1, 2, '#ad6134')
        line(x, y - 23, x + side * 6, y - 18, ink, 2)
      }

      box(x - 4, y - 18, 10, 6, ink)
      box(x, y - 15, 2, 3, butter)
    }
  }

  function plot(g, x, y, seed, t, now) {
    const { box, ball, spark } = portPaint(g)
    const ready = seed && now >= seed.readyAt
    const wet = seed?.watered
    ball(x + 1, y + 4, 19, 10, '#32563b66')
    ball(x, y + 1, 19, 11, '#75432f')
    ball(x, y - 1, 18, 10, '#ffc772')
    ball(x, y - 1, 16, 9, wet ? '#703c3a' : '#ac5f37')
    for (let i = 0; i < 3; i++) {
      const w = i === 1 ? 14 : 11
      box(x - w, y - 6 + 5 * i, 2 * w, 2, wet ? '#4d2a36' : '#85432d')
      box(x - w + 2, y - 7 + 5 * i, w, 1, wet ? '#9e604b' : '#f09858')
    }

    if (!seed) return
    const progress = Math.min(1, Math.max(0, (now - seed.sownAt) / Math.max(1, seed.readyAt - seed.sownAt)))
    const rise = round(4 + 8 * progress)
    const sway = round(sin(2.3 * t + x) * 1.1)
    box(x - 1, y - rise, 3, rise, '#256641')
    for (const side of [-1, 1]) {
      const leaf = x + side * (3 + progress * 5)
      ball(leaf, y - rise / 2, 4 + 3 * progress, 3, '#226144')
      ball(leaf - 1, y - rise / 2 - 1, 3 + 2 * progress, 2, '#7acc41')
      box(leaf - 2, y - rise / 2 - 2, 3, 1, '#d4ed67')
    }

    crop(g, seed.crop, x + sway, y - rise - 3, ready ? 33 : round(11 + progress * 12))
    if (ready) {
      spark(x + 13, y - 20, 2 + round(sin(4 * t + x)), butter)
      spark(x - 10, y - 12, 1, snow)
    } else if (wet) {
      ball(x + 10, y + 3, 3, 2, '#2084a0')
      box(x + 9, y + 1, 3, 3, '#6bf1ff')
      box(x + 10, y, 1, 2, snow)
    }
  }

  function villager(g, id, x, y, t, moved) {
    const { box, ball, line, spark } = portPaint(g)
    const blink = t % 4.6 > 4.4
    g.save()
    g.translate(round(x), round(y))
    ball(0, 0, 14, 4, '#2f324066')
    g.translate(0, round(sin(t * 3)))

    if (id === 'chestnut') {
      // Spines and an acorn cap.
      for (let i = 0; i <= 10; i++) {
        const a = i * 0.41 - 0.48
        const u = round(cos(a) * 15)
        const v = round(-sin(a) * 14 - 12)
        line(u, v, u * 0.55, -10, ink, 3)
        line(u, v, u * 0.55, -10, '#de8335', 1)
      }

      ball(0, -12, 15, 12, ink)
      ball(0, -13, 14, 10, '#8d4232')
      ball(0, -11, 11, 9, '#ffd588')
      for (const side of [-1, 1]) {
        ball(side * 8, -18, 3, 3, ink)
        ball(side * 8, -18, 2, 2, '#ffb577')
        ball(side * 4, -11, 6, 6, '#fff1ca')
        box(side * 5 - 1, -13, 2, blink ? 1 : 4, ink)
        box(side * 7 - 1, -9, 3, 2, '#ff9876')
        ball(side * 6, -2, 3, 2, ink)
        box(side * 6 - 2, -3, 4, 2, '#ffb35d')
      }

      ball(0, -8, 2, 1, ink)
      ball(0, -22, 6, 3, ink)
      ball(0, -23, 5, 2, '#d27732')
      line(-1, -25, 3, -29, ink, 2)
      ball(5, -27, 3, 2, '#215241')
      box(4, -28, 3, 1, '#abe146')
    } else if (id === 'pip') {
      line(5, -4, 17, -9, ink, 4)
      line(6, -4, 17, -8, '#c5703f', 2)
      ball(0, -8, 10, 9, ink)
      ball(0, -8, 9, 8, '#b45b34')
      ball(0, -7, 6, 7, '#ffe2ab')
      for (const side of [-1, 1]) {
        ball(side * 5, -1, 4, 2, ink)
        box(side * 5 - 2, -2, 5, 2, '#eca65c')
        ball(side * 10, -24, 4, 4, ink)
        ball(side * 10, -24, 3, 3, '#d47b40')
      }

      box(-9, -13, 19, 5, ink)
      box(-8, -12, 17, 3, '#37cbd7')
      line(7, -11, 13, -6, '#1a789d', 3)
      ball(0, -19, 13, 10, ink)
      ball(0, -19, 12, 9, '#ce713c')
      ball(-1, -22, 9, 6, '#eb954c')
      for (const side of [-1, 1]) {
        ball(side * 4, -16, 6, 5, '#ffde99')
        box(side * 5 - 1, -21, 2, blink ? 1 : 4, ink)
        box(side * 7 - 1, -17, 3, 2, '#ff9876')
        line(side * 7, -14, side * 14, -16, ink)
        line(side * 7, -13, side * 13, -12, ink)
        ball(side * 3, -15, 4, 3, '#fff5d5')
      }

      ball(0, -16, 2, 2, ink)
      box(-1, -17, 2, 1, '#ffba89')
      ball(0, -6, 6, 3, '#28798e')
      box(-6, -6, 11, 2, '#8ce5e2')
      box(-4, -7, 2, 2, ink)
      line(6, -6, 9, -8, '#265588', 2)
      line(6, -6, 9, -4, '#265588', 2)
    } else if (id === 'luna') {
      ball(0, -11, 12, 11, ink)
      ball(0, -11, 11, 10, '#8471b0')
      ball(0, -10, 7, 9, '#fff0c6')
      for (const side of [-1, 1]) {
        ball(side * 5, -1, 3, 2, ink)
        box(side * 5 - 2, -2, 4, 2, honey)
        ball(side * 11, -9, 3, 6, ink)
        ball(side * 11, -9, 2, 4, '#665499')
        line(11 * side - 2, -29, 9 * side - 2, -20, ink, 4)
      }

      ball(0, -20, 14, 10, ink)
      ball(0, -20, 13, 9, '#705689')
      for (const side of [-1, 1]) {
        const u = 6 * side
        ball(u, -19, 6, 7, '#ffdfa9')
        ball(u, -19, 5, 6, snow)
        ball(u, -19, 4, blink ? 1 : 5, ink)
        if (!blink) {
          box(u - 2, -22, 3, 3, snow)
          box(u, -17, 3, 2, '#79d7df')
        }
      }

      ball(0, -13, 2, 2, ink)
      box(-1, -14, 3, 2, honey)
      box(0, -12, 1, 2, '#f77a33')
      spark(0, -26, 2, honey)
      box(-7, -9, 15, 3, '#453479')
      spark(0, -7, 2, honey)
    }

    if (moved) {
      ball(-11, -4, 4, 4, ink)
      ball(-11, -4, 3, 3, '#dc594d')
      spark(-11, -4, 2, butter)
    }

    g.restore()
  }

  function blossom(g, x, y, r, shade, petal) {
    const { ball, box } = portPaint(g)
    for (let i = 0; i < 6; i++) {
      const u = x + cos(i * Math.PI / 3) * r
      const v = y + sin(i * Math.PI / 3) * r
      const size = round(r * 0.63)
      ball(u, v, size + 1, size + 1, shade)
      ball(u, v - 1, size, size, petal)
      box(u - size / 2, v - size, 2, 2, snow)
    }

    ball(x, y, r * 0.55 + 1, r * 0.55 + 1, ink)
    ball(x, y - 1, r * 0.55, r * 0.55, honey)
    box(x - 2, y - 3, 3, 2, snow)
  }

  function frostbloom(g) {
    const { ball, line, box } = portPaint(g)
    ball(16, 24, 15, 4, '#13294755')
    ball(16, 22, 14, 5, '#224560')
    for (let x = 4; x <= 28; x += 4) {
      const y = x % 8 === 0 ? 20 : 22
      ball(x, y, 4, 3, '#174852')
      ball(x, y - 1, 3, 2, '#45c79c')
      box(x - 1, y - 2, 3, 1, '#adffa5')
    }

    for (const side of [-1, 1]) {
      line(16, 23, 16 + side * 9, 14, '#163c53', 3)
      line(16, 21, 16 + side * 9, 13, '#8cfbce')
    }

    blossom(g, 7, 15, 3, '#3054a7', '#56dbfd')
    blossom(g, 25, 15, 3, '#ab3677', '#ff88b2')
    blossom(g, 16, 10, 5, '#623d89', '#83efff')
    blossom(g, 16, 10, 3, '#b63b86', '#ff9bc9')
  }

  function cowHedge(g) {
    const { ball, box, line } = portPaint(g)
    const leaf = '#71ca50'
    const pine = '#174748'
    ball(18, 29, 16, 3, '#22364055')
    ball(18, 25, 15, 5, pine)
    ball(18, 24, 14, 4, '#24844b')
    for (const side of [-1, 1]) {
      const ear = 18 + side * 13
      ball(ear, 10, 5, 4, pine)
      ball(ear, 10, 4, 3, '#3da950')
      line(ear, 9, ear + 2 * side, 9, '#b9f17d', 2)
      line(18 + side * 6, 9, 18 + side * 9, 3, ink, 6)
      line(18 + side * 6, 9, 18 + side * 9, 3, honey, 4)
      box(17 + side * 9, 2, 2, 3, butter)
    }

    ball(18, 15, 13, 11, pine)
    ball(18, 15, 12, 10, '#269755')
    ball(18, 13, 11, 8, leaf)
    for (const x of [13, 18, 23]) {
      ball(x, x === 18 ? 6 : 8, 4, 4, pine)
      ball(x, x === 18 ? 7 : 9, 4, 4, leaf)
      box(x - 2, x === 18 ? 4 : 6, 3, 2, '#ccff83')
    }

    ball(18, 20, 8, 5, pine)
    ball(18, 20, 7, 4, '#d6f781')
    for (const side of [-1, 1]) {
      const eye = 17 + side * 6
      box(eye, 12, 3, 4, pine)
      box(eye, 12, 1, 1, snow)
      box(17 + side * 3, 19, 2, 2, pine)
      blossom(g, 18 + side * 11, 24, 2, '#ad385a', '#ff8f97')
    }
  }

  function fishKite(g, x, y, t) {
    const { ball, line, box } = portPaint(g)
    ball(x, y, 12, 3, '#17344255')
    ball(x - 6, y - 1, 5, 3, ink)
    ball(x - 6, y - 2, 4, 2, honey)
    line(x - 6, y - 2, x - 6, y - 35, ink, 4)
    line(x - 6, y - 2, x - 6, y - 35, '#ef9b51', 2)
    ball(x - 6, y - 36, 3, 3, ink)
    ball(x - 6, y - 36, 2, 2, honey)
    for (const [base, color, length] of [[-27, '#fa6655', 15], [-14, '#21b9bb', 12]]) {
      const wave = i => y + base + round(i * 0.15 * sin(t * 4 + base - i * 0.16))
      const tip = x + length
      line(x - 6, y + base, x, y + base, ink, 2)
      for (const side of [-1, 1]) {
        line(tip - 4, wave(length - 4), tip, wave(length) + 3 * side, ink, 5)
        line(tip - 4, wave(length - 4), tip, wave(length) + 3 * side, color, 3)
      }

      for (let i = length - 4; i >= -1; i--) {
        const h = i < 6 ? 5 : 4
        box(x + i, wave(i) - h, 1, 2 * h + 1, ink)
        box(x + i, wave(i) - h + 1, 1, 2 * h - 1, i % 5 ? color : butter)
      }

      ball(x + 3, wave(3) - 1, 2, 2, snow)
      box(x + 2, wave(3) - 2, 2, 2, ink)
    }
  }

  function decor(g, id, x, y, t, night) {
    if (id === 'cowHedge') {
      g.drawImage(sprite(id, 37, 33, cowHedge), x - 18, y - 29)
      return
    }

    if (id === 'fishKite') return fishKite(g, x, y, t)

    if (id === 'frostbloom') {
      const { glow, spark } = portPaint(g)
      if (night) glow(x, y - 9, 23, '#84f2ff9d')
      g.drawImage(sprite('frostbloom', 33, 29, frostbloom), x - 16, y - 24)
      const side = sin(t * 3 + x) > 0 ? 1 : -1
      spark(x + side * 11, y - 18, 2, snow)
      return
    }

    const kind = id === 'flowers' ? 'roses' : id
    drawGardenItem(g, kind, x, y, t, night)
  }

  function guitar(g) {
    const { box, ball, line } = portPaint(g)
    line(-4, 1, 9, -8, ink, 5)
    line(-4, 2, 9, -7, '#b15832', 3)
    for (const [x, y, radius] of [[-5, 4, 7], [0, 1, 5]]) {
      ball(x, y, radius, radius - 1, ink)
      ball(x, y, radius - 1, radius - 2, '#ed812c')
      ball(x, y - 1, radius - 2, radius - 3, honey)
    }

    ball(-2, 3, 3, 3, '#943e3c')
    ball(-2, 3, 2, 2, ink)
    line(-7, 6, 11, -6, butter)
    line(-9, 4, -6, 8, ink)
    box(7, -9, 5, 5, ink)
    box(8, -8, 3, 3, honey)
    box(9, -10, 2, 1, ink)
  }

  function emote(g, index) {
    const { box, line, ball, spark } = portPaint(g)
    if (index === 0) {
      // A waving paw with a heart-shaped pad.
      for (const [x, y] of [[-7, -2], [-3, -6], [2, -7], [6, -4], [0, 3]]) {
        const r = y > 0 ? 7 : 3
        ball(x, y, r, r, ink)
        ball(x, y, r - 1, r - 1, honey)
        ball(x, y - 1, r - 2, r - 2, butter)
      }

      for (const side of [-1, 1]) ball(2 * side, 3, 2, 2, '#fc8271')
      ball(0, 5, 2, 1, '#fc8271')
      line(9, 0, 9, 5, '#be5937')
      box(8, 6, 1, 2, '#be5937')
    } else if (index === 1) {
      for (const side of [-1, 1]) {
        ball(4 * side, -3, 5, 5, ink)
        ball(4 * side, -3, 4, 4, '#fa4968')
      }

      for (let i = 0; i < 10; i++) {
        box(i - 9, i - 1, 19 - 2 * i, 1, ink)
        if (i < 8) box(i - 8, i - 1, 17 - 2 * i, 1, i < 4 ? '#fa4968' : '#c72856')
      }

      box(-6, -5, 3, 2, snow)
      box(-7, -3, 2, 1, snow)
    } else if (index === 3) {
      // A firework burst, also used on the festival button.
      for (let i = 0; i < 10; i++) {
        const x = 9 * cos(i * Math.PI / 5)
        const y = 9 * sin(i * Math.PI / 5)
        line(x * 0.42 - 1, y * 0.42 - 1, x - 1, y - 1, ink, 3)
        line(x * 0.42, y * 0.42, x, y, ['#ff7d55', honey, '#7ee8ef'][i % 3], 1)
      }

      ball(0, 0, 4, 4, ink)
      ball(0, 0, 3, 3, honey)
      spark(0, 0, 2, snow)
    } else if (index === 5) {
      // Crescent and a sleeping eye.
      for (let y = -9; y <= 9; y++) {
        for (let x = -9; x <= 9; x++) {
          const outside = x * x + y * y
          const inside = (x - 4) ** 2 + (y + 4) ** 2
          if (outside > 86 || inside < 54) continue
          const rim = outside > 61 || inside < 77
          box(x, y, 1, 1, rim ? ink : y > 4 ? honey : butter)
        }
      }

      box(-6, 1, 3, 1, ink)
      spark(5, -4, 3, '#f9963c')
    } else {
      ball(0, 0, 9, 9, ink)
      ball(0, 0, 8, 8, honey)
      ball(-1, -1, 7, 7, '#ffe36a')
      for (const side of [-1, 1]) {
        const x = side * 4
        if (index === 2) {
          line(x - 2, -1, x, -3, ink)
          line(x, -3, x + 2, -1, ink)
        } else {
          ball(x, -2, 1, 2, ink)
        }

        box(side * 6 - 1, 1, 3, 2, '#ff8d72')
      }

      const w = index === 2 ? 4 : 2
      ball(0, 3, w, 3, ink)
      box(-w, 0, 2 * w + 1, 1, ink)
      box(1 - w, 4, 2 * w - 1, 2, '#ec5a5b')
      if (index === 2) box(-3, 1, 7, 1, butter)
    }
  }

  function actionIcon(g, id, t) {
    if (id === 'fish' || id === 'ocean') {
      drawOceanIcon(g, id === 'ocean' ? 'boat' : 'rod', 32, 32, 64)
    } else if (id === 'fishing') {
      drawOceanFish(g, 19, 32, 32, 64, t)
    } else if (id === 'herd') {
      ranchAnimal(g, 32, 53, 1, t + 0.7, 'ready')
    } else if (id === 'ufo') {
      const ship = sprite('ufo', 84, 54, ctx => drawUfo(ctx, 42, 27))
      g.drawImage(ship, 0, 11, 64, 42)
    } else if (id === 'sky') {
      const balloon = sprite('sky', 80, 104, ctx => portAir(ctx, 1))
      g.drawImage(balloon, 8, 0, 48, 64)
    } else if (id === 'kitchen') {
      g.translate(31, 45)
      g.scale(1.65, 1.65)
      heistCast.baker(g, 0, 0)
    } else if (id === 'heist') {
      g.scale(2, 2)
      heistCast.chicken(g, 16, 18)
    } else if (id === 'bake') {
      g.scale(1.75, 1.75)
      tIcon(g, 'loaf')
    } else if (id === 'guitar') {
      const instrument = sprite('guitar', 26, 26, ctx => {
        ctx.translate(13, 13)
        guitar(ctx)
      })
      g.drawImage(instrument, 0, 0, 64, 64)
    } else if (id === 'sleep' || id === 'festival' || id.startsWith('emote')) {
      const index = id === 'sleep' ? 5 : id === 'festival' ? 3 : Number(id.slice(5))
      const face = sprite('emote' + index, 24, 24, ctx => {
        ctx.translate(12, 12)
        emote(ctx, index)
      })
      g.drawImage(face, 0, 0, 64, 64)
    } else if (id === 'photo') {
      const { box, ball, spark } = portPaint(g)
      box(8, 12, 13, 7, ink)
      box(10, 14, 9, 4, '#ed5645')
      box(23, 8, 23, 12, ink)
      box(25, 11, 19, 8, butter)
      box(3, 17, 58, 36, ink)
      box(6, 20, 52, 30, '#b94b43')
      box(6, 21, 52, 10, '#ffdf96')
      ball(32, 35, 15, 15, ink)
      ball(32, 35, 13, 13, '#f2c17c')
      ball(32, 35, 11, 11, '#224b72')
      ball(30, 33, 7, 7, '#349bc2')
      box(24, 28, 6, 6, snow)
      spark(49, 21, 6, snow)
    } else if (id === 'erase') {
      const { box, line } = portPaint(g)
      box(10, 27, 44, 28, ink)
      box(13, 30, 38, 22, '#c17948')
      for (let x = 16; x < 50; x += 8) box(x, 30, 4, 20, '#ffbd60')
      box(6, 23, 52, 10, ink)
      box(9, 25, 46, 5, honey)
      box(28, 5, 8, 33, ink)
      for (const side of [-1, 1]) line(32 + side * 10 - 3, 20, 29, 31, ink, 6)
      box(30, 7, 4, 25, butter)
      for (const side of [-1, 1]) line(32 + side * 10 - 1, 22, 31, 33, butter, 2)
    }
  }

  function icon(g, id, t = 0) {
    g.save()
    g.imageSmoothingEnabled = false
    g.clearRect(0, 0, 64, 64)
    if (shops[id]) {
      g.drawImage(houseSprite(id), 0, 0, 64, 64)
    } else if (fruit[id] || id === 'milk' || id === 'wheat') {
      crop(g, id, 32, 32, 62)
    } else if (fifthGeometry.villagers[id]) {
      g.translate(30, 57)
      g.scale(1.65, 1.65)
      villager(g, id, 0, 0, t, false)
    } else if (fifthCatalog.decor.includes(id)) {
      const base = {
        cherry: 57, lamp: 55, bench: 42, fence: 42, flowers: 41,
        path: 32, frostbloom: 47, cowHedge: 53, fishKite: 55,
      }
      const scale = { cherry: 1.1, lamp: 1.3, fishKite: 1.3 }[id] ?? 1.6
      g.translate(32, base[id] ?? 32)
      g.scale(scale, scale)
      decor(g, id, 0, 0, t, false)
    } else actionIcon(g, id, t)

    g.restore()
  }

  function firework(g, x, y, t, radius) {
    const { box, spark, glow, line } = portPaint(g)
    const progress = (t * 0.62 + x * 0.134) % 1
    const span = radius * (1 - (1 - progress) ** 3)
    const color = ['#ff7885', '#ffe15e', '#81fafa'][x % 3]
    g.save()
    g.globalAlpha = 1 - progress ** 4
    glow(x, y, span + 3, color + '5c')
    for (let i = 0; i < 18; i++) {
      const angle = i * Math.PI / 9
      const r = i % 2 ? span : span * 0.67
      const u = x + r * sin(angle)
      const v = y + r * cos(angle) + 10 * progress * progress
      const tail = r * (0.5 + 0.45 * progress)
      line(x + tail * sin(angle), y + tail * cos(angle), u, v, color)
      if (i % 3) box(u, v, 2, 2, butter)
      else spark(u, v, 2, '#fffeeb')
    }

    g.restore()
  }

  return { lot, plot, decor, icon, villager, emote, guitar, sprite, crop, firework, blossom }
})()
