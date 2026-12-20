// The shared table changes as each contribution arrives. The guests and the
// seasonal effects animate over one cached backdrop, even while the recap is open.
const fifthFestivalArt = (() => {
  const { sin, cos, round, floor, abs } = Math
  const { blossom } = fifthArt
  const ink = '#40213f'
  const gold = '#ffc448'
  const milk = '#fffada'
  const coral = '#f45654'
  const colors = {
    spring: ['#6ebdeb', '#ffebbf', '#86cabb', '#58a78c', '#89c84e', '#c4dd64'],
    summer: ['#363271', '#ff8f9a', '#53478f', '#3f4778', '#f4b16c', '#ffda91'],
    autumn: ['#db6979', '#ffea9d', '#da7756', '#9c4950', '#d4853e', '#f1b747'],
    winter: ['#242254', '#7989d4', '#635ba5', '#304474', '#8abeda', '#dbedff'],
  }
  let background

  function tree(g, x, season) {
    const { line, ball, box } = portPaint(g)
    g.save()
    g.translate(x, 102)
    if (x > 240) g.scale(-1, 1)

    // Overhanging branches frame the picnic. Palms and snow-capped pines
    // keep the horizon visible for the two evening festivals.
    if (season === 'summer') {
      for (let i = 0; i < 64; i++) {
        const u = round(i * i / 145)
        box(u, -i, 10, 1, ink)
        box(u + 2, -i, 7, 1, i % 7 ? '#a94e47' : '#e6824a')
        box(u + 2, -i, 2, 1, '#ffb656')
      }

      for (let i = -3; i <= 3; i++) {
        const angle = i * 0.54
        for (let j = 0; j < 47; j++) {
          const u = 31 + j * sin(angle)
          const v = -62 + 0.017 * j * j - j * (0.38 + cos(angle))
          const span = 1 + round(5 * sin(j * Math.PI / 47))
          box(u - span, v - 2, span * 2 + 1, 6, '#25274b')
          box(u - span, v - 2, span * 2, 4, i % 2 ? '#1c7869' : '#2e9676')
          if (j % 6 < 4) box(u - span, v - 2, span + 1, 1, '#76c77f')
        }
      }

      for (const u of [27, 36]) {
        ball(u, -60, 5, 6, ink)
        ball(u, -61, 4, 5, '#ac4739')
        box(u - 2, -64, 3, 2, gold)
      }
    } else if (season === 'winter') {
      box(-5, -35, 11, 35, ink)
      for (let i = 0; i < 3; i++) {
        const r = 39 - i * 6
        const v = -6 - 23 * i
        for (let j = 0; j <= r; j++) {
          const w = r - j
          box(-w, v - j, 2 * w + 1, 3, '#203658')
          if (j > 3) box(1 - w, v - j, 2 * w, 2, j < 11 ? '#216770' : '#368c87')
        }

        for (let u = -r + 3; u < r; u += 3) {
          const h = v - 10 - (r - abs(u)) * 0.35
          ball(u, h, 5, 4, '#83c5d9')
          ball(u, h - 2, 4, 3, '#fffdee')
        }
      }
    } else {
      const shades = season === 'spring'
        ? ['#8c3a58', '#d45579', '#f8869b', '#ffb6bd', '#fff1da']
        : ['#793443', '#ba3f32', '#ed642c', '#ff9928', '#ffdc66']
      line(-7, -7, -3, -68, ink, 14)
      line(-5, -7, -1, -68, '#a55439', 9)
      line(-4, -6, 2, -64, '#e28a46', 3)
      for (const side of [-1, 1]) {
        line(0, -25, side * 30, -56, ink, 7)
        line(0, -27, side * 30, -57, '#c27642', 4)
        line(0, -10, side * 16, -2, ink, 4)
      }

      for (const [u, v, r] of [[-22, -58, 28], [17, -64, 25], [42, -55, 20], [55, -73, 26],
        [-26, -88, 31], [8, -94, 35], [31, -83, 27], [76, -88, 23]]) {
        ball(u, v, r + 2, r * 0.8, shades[0])
        ball(u, v - 3, r + 1, r * 0.8, shades[1])
        ball(u - 1, v - 7, r - 1, r * 0.74, shades[2])
        for (let i = 0; i < r * 2; i++) {
          const dx = sin(i * 37) * r * 0.88
          const dy = cos(i * 19) * r * 0.51
          box(u + dx, v + dy - 8, 2 + i % 3, 2, shades[dy > 0 ? 3 : 4])
        }
      }
    }

    g.restore()
  }

  function lights(g, season, count, finished) {
    const { box, ball, glow } = portPaint(g)
    const night = season === 'winter' || season === 'summer'
    const lit = finished || count >= (season === 'winter' ? 2 : 3)
    for (let x = 0; x < 480; x++) {
      const y = round(4 + 23 * abs(sin(x * Math.PI / 240)))
      box(x, y, 1, 2, ink)
      if (x % 24 !== 12) continue
      const color = [coral, gold, '#44d8c7', '#91baff'][floor(x / 24) % 4]
      if (night) {
        box(x - 1, y, 3, 6, ink)
        ball(x, y + 8, 4, 5, ink)
        ball(x, y + 8, 3, 4, lit ? color : '#8e789e')
        if (lit) {
          box(x - 1, y + 5, 2, 5, milk)
          glow(x, y + 8, 15, '#ffe87a99')
        }
      } else {
        for (let j = 0; j < 9; j++) {
          const w = floor((9 - j) / 2)
          box(x - w - 1, y + j + 2, 2 * w + 3, 1, ink)
          box(x - w, y + j + 1, 2 * w + 1, 1, color)
        }
      }
    }
  }

  function landscape(g, season) {
    const { box, ball, glow } = portPaint(g)
    const [top, horizon, far, near, ground, lawn] = colors[season]
    const sky = g.createLinearGradient(0, 0, 0, 98)
    sky.addColorStop(0, top)
    sky.addColorStop(1, horizon)
    box(0, 0, 480, 105, sky)
    const night = season === 'summer' || season === 'winter'
    if (night) {
      for (let i = 0; i < 74; i++) box(i * 73 % 480, i * 41 % 71, 1, 1, milk)
    }

    glow(342, 45, 38, '#ffdf896e')
    ball(342, 45, 13, 13, '#fff4c1')
    if (night) {
      ball(337, 43, 2, 2, '#f5d690')
      ball(346, 50, 3, 2, '#f5d690')
    }

    for (let x = 0; x < 480; x++) {
      const y = round(62 + sin(x * 0.04) * 6 + cos(x * 0.08) * 4)
      const h = round(73 + sin(x * 0.058) * 4 + cos(x * 0.16) * 2)
      box(x, y, 1, 99 - y, far)
      box(x, h, 1, 99 - h, near)
    }

    if (season === 'summer') {
      box(0, 76, 480, 36, '#38609b')
      box(0, 85, 480, 26, '#2c93b5')
      box(0, 92, 480, 17, '#46cbbf')
      for (let i = 0; i < 80; i++) {
        box(i * 103 % 473, 78 + i * 17 % 20, 3 + i % 9, 1, i % 2 ? '#aff7ce' : '#72c8df')
      }
    } else {
      for (let x = 0; x < 480; x += 6) {
        const v = 88 + 4 * sin(x)
        ball(x, v, 7, 3 + 5 * abs(cos(x)), ground)
        ball(x - 2, v - 3, 5, 3, lawn)
      }
    }

    for (let x = 0; x < 480; x++) {
      const y = round(98 + 3 * sin(x * 0.074) + 2 * cos(x * 0.14))
      box(x, y - 3, 1, 4, season === 'summer' ? milk : lawn)
      box(x, y, 1, 170 - y, ground)
      box(x, y + 6, 1, 170 - y, lawn)
    }

    for (let i = 0; i < 450; i++) {
      const x = (i * 337 + floor(i / 7)) % 480
      const y = 104 + i * 47 % 66
      box(x, y, 1 + i % 4, 1, i % 3 === 0 ? '#fffbc590' : ground)
    }

    for (const x of [32, 448]) {
      ball(x, 102, 37, 6, '#55385740')
      tree(g, x, season)
    }
  }

  function picnic(g, season, count) {
    const { box, ball, line } = portPaint(g)
    const cloth = season === 'summer' ? ['#dcfff5', '#6bd9ce', '#4597bd'] : [milk, '#ffa478', '#e2524b']
    ball(240, 134, 103, 18, '#502e494f')
    for (let y = 0; y < 44; y++) {
      const w = 73 + floor(y * 0.54)
      box(239 - w, 106 + y, 2 * w + 3, 2, ink)
      for (let x = -w; x < w; x += 9) {
        const shade = floor(y / 7) % 2 + floor((x + w) / 9) % 2
        box(240 + x, 106 + y, Math.min(9, w - x), 1, cloth[shade])
      }
    }

    for (const x of [168, 312]) {
      ball(x, 133, 12, 5, ink)
      ball(x, 132, 11, 4, milk)
      if (count < 3) continue
      ball(x, 129, 8, 4, '#ba532c')
      ball(x, 128, 8, 4, gold)
      for (const u of [-3, 0, 3]) line(x + u - 1, 126, x + u + 1, 129, milk)
    }
  }

  function spring(g, count) {
    const { box, ball, line, glow } = portPaint(g)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const x = 240 + side * (157 + 8 * i)
        const y = 157 + round(4 * sin(i * 3.2))
        ball(x, y, 9, 6, '#298250')
        ball(x, y - 4, 8, 6, '#62b94d')
        if (i % 2) blossom(g, x, y - 7, 3, '#a74361', i % 3 ? '#ff83a4' : milk)
      }
    }

    for (let i = 0; i < 3; i++) {
      const x = [198, 282, 240][i]
      const y = i === 2 ? 129 : 117
      const top = i === 2 ? 66 : 82
      ball(x, y, 17, 4, '#4c303c66')
      if (count > i) {
        line(x - 1, y - 11, x - 1, top, '#174944', 4)
        line(x, y - 13, x, top, '#82c240')
        for (const side of [-1, 1]) {
          const v = y - 21 + side * 3
          ball(x + side * 6, v, 7, 4, '#245841')
          ball(x + side * 6, v - 1, 6, 3, '#87d73b')
        }

        if (i === 2) {
          glow(x, top, 36, '#fff58dac')
          blossom(g, x, top, 16, '#613778', '#83efff')
          blossom(g, x, top, 9, '#9f4182', '#ff93c1')
        } else {
          blossom(g, x, top, 8, i ? '#31598c' : '#a83956', i ? '#65ddf4' : '#ff6f97')
        }
      }

      box(x - 10, y - 12, 21, 13, ink)
      box(x - 8, y - 11, 17, 10, i === 2 ? '#269caa' : '#d06437')
      box(x - 12, y - 14, 25, 6, ink)
      box(x - 11, y - 13, 23, 3, '#f6a34c')
      box(x - 5, y - 7, 3, 5, '#ffdd7d')
    }
  }

  function summer(g, count) {
    const { box, ball, line } = portPaint(g)
    for (const x of [57, 423]) {
      box(x - 1, 125, 3, 20, '#a15836')
      box(x - 5, 112, 11, 22, ink)
      box(x - 4, 113, 9, 19, '#e84b48')
      for (let i = 0; i < 8; i++) {
        box(x - i, 106 + i, 2 * i + 1, 1, ink)
        if (i > 1) box(x - i + 2, 106 + i, 2 * i - 3, 1, gold)
      }

      for (let i = 0; i < 3; i++) line(x - 3, 118 + i * 5, x + 3, 114 + i * 5, milk, 2)
    }

    ball(240, 120, 51, 12, ink)
    ball(240, 118, 49, 11, '#c16635')
    ball(240, 116, 47, 9, '#ffba64')
    if (count >= 1) fifthArt.crop(g, 'melon', 240, 79, 90)
    if (count >= 2) {
      for (const x of [207, 247, 277]) {
        for (let i = 0; i < 24; i++) {
          const w = round(0.61 * i)
          box(x - w, 106 + i, 2 * w + 1, 1, ink)
          const c = i < 18 ? '#fa514e' : i < 20 ? '#f8eeae' : '#44ad58'
          if (i > 1 && i < 23) box(x - w + 1, 106 + i, 2 * w - 1, 1, c)
        }

        for (const u of [-4, 0, 4]) box(x + u, u ? 119 : 115, 1, 3, ink)
      }
    }

    if (count < 3) return
    for (const x of [181, 299]) {
      box(x - 6, 102, 13, 19, ink)
      box(x - 5, 104, 11, 15, '#65e1df')
      box(x - 4, 107, 9, 11, '#ff9657')
      box(x - 3, 109, 2, 5, milk)
      line(x, 108, x + 5, 92, ink, 2)
      ball(x - 5, 102, 4, 4, '#a33b41')
      ball(x - 5, 101, 3, 3, gold)
      for (let i = 0; i < 6; i++) box(x + 5 - i * 2, 91 + i, 4 * i + 1, 1, i % 2 ? coral : milk)
    }
  }

  function autumn(g, count) {
    const { box, ball } = portPaint(g)
    for (const x of [20, 57, 419, 456]) {
      fifthArt.crop(g, 'wheat', x - 4, 99, 33)
      fifthArt.crop(g, 'pumpkin', x, 117, 43)
    }

    for (const x of [170, 300]) {
      box(x, 127, 10, 21, ink)
      box(x + 2, 129, 6, 17, '#b36439')
    }

    box(151, 113, 179, 23, ink)
    box(153, 115, 175, 18, '#be5b36')
    box(153, 116, 175, 13, '#ffa64d')
    box(154, 116, 172, 2, milk)
    ball(240, 116, 47, 9, ink)
    ball(240, 114, 46, 8, milk)
    if (count >= 1) {
      const size = [0, 57, 88, 115][count]
      fifthArt.crop(g, 'pumpkin', 240, 113 - size * 0.37, size)
    }

    if (count >= 2) {
      for (const x of [180, 300]) fifthArt.crop(g, 'wheat', x, 96, 46)
    }

    if (count < 3) return
    for (const x of [177, 303]) {
      g.save()
      g.translate(x, 116)
      g.scale(1.5, 1.5)
      heistCast.pie(g, 0, 0)
      g.restore()
    }

    for (const x of [204, 273]) {
      ball(x, 123, 8, 4, ink)
      ball(x, 122, 7, 4, gold)
      fifthArt.crop(g, 'berry', x, 116, 14)
    }
  }

  function winter(g, count, finished) {
    const { box, ball, line, glow } = portPaint(g)
    ball(240, 141, 69, 10, '#619dca')
    if (count === 0) {
      for (const x of [207, 238, 265]) {
        ball(x, 132, 16, 13, '#4595be')
        ball(x, 130, 15, 12, '#c1e5f5')
        ball(x - 2, 128, 12, 10, '#fffefe')
      }
      return
    }

    for (const side of [-1, 1]) {
      if (count >= 2) {
        line(240 + side * 18, 111, 240 + side * 45, 83, ink, 4)
        line(240 + side * 36, 92, 240 + side * 52, 89, ink, 3)
      }
    }

    ball(240, 116, 33, 30, '#344977')
    ball(240, 115, 31, 29, '#99cfe1')
    ball(236, 112, 26, 25, '#fffdf7')
    for (const y of [108, 119, 130]) ball(240, y, 3, 3, ink)
    if (count < 2) return

    ball(240, 73, 26, 24, '#344977')
    ball(240, 73, 25, 23, '#b7dfef')
    ball(237, 70, 22, 20, '#fffdf7')
    for (const side of [-1, 1]) {
      ball(240 + side * 10, 70, 3, 4, ink)
      box(239 + side * 10, 68, 2, 2, milk)
      ball(240 + side * 16, 79, 4, 2, '#ff9b8d')
    }

    for (let i = -2; i <= 2; i++) ball(240 + i * 5, 86 - i * i, 1, 1, ink)
    if (count < 3) return

    box(223, 31, 35, 21, ink)
    box(225, 33, 31, 16, '#495186')
    box(225, 42, 31, 7, coral)
    box(217, 48, 47, 7, ink)
    box(219, 49, 43, 3, '#7379b1')
    for (let i = -3; i <= 3; i++) box(239, 76 + i, 16 - 4 * abs(i), 1, '#fc792a')
    box(218, 92, 44, 11, ink)
    box(220, 94, 40, 7, '#dc304a')
    box(224, 97, 10, 22, '#c62040')
    for (let i = 0; i < 3; i++) box(224, 99 + 7 * i, 10, 3, gold)
    for (const x of [179, 287]) {
      if (finished) glow(x + 8, 123, 25, '#fff07da1')
      box(x, 118, 25, 24, ink)
      box(x + 2, 119, 21, 21, x < 240 ? '#e43658' : '#25a89b')
      box(x - 2, 117, 29, 7, ink)
      box(x, 118, 25, 4, coral)
      box(x + 10, 117, 5, 23, gold)
      for (const side of [-1, 1]) {
        ball(x + 12 + side * 5, 114, 6, 4, ink)
        ball(x + 12 + side * 5, 114, 5, 3, gold)
      }
    }
  }

  function scenery(g, season, count, finished) {
    landscape(g, season)
    lights(g, season, count, finished)
    if (season === 'summer' || season === 'spring') picnic(g, season, count)
    const prepare = { spring, summer, autumn, winter }
    prepare[season](g, count, finished)
  }

  function draw(g, state, t = 0) {
    const { season, count, members, finished } = state
    const key = season + count + finished
    if (background?.key !== key) {
      const canvas = document.createElement('canvas')
      canvas.width = 480
      canvas.height = 170
      scenery(canvas.getContext('2d'), season, count, finished)
      background = { key, canvas }
    }

    if (motionPreference.matches) t = 0
    g.save()
    g.imageSmoothingEnabled = false
    g.drawImage(background.canvas, 0, 0)
    const { box, spark } = portPaint(g)
    if (season === 'summer') {
      for (let i = 0; i < 18; i++) {
        const x = (i * 49 + t * 5) % 480
        box(x, 79 + i * 11 % 14, 6 + sin(t + i) * 5, 1, '#ffedd4bc')
      }

      if (finished) {
        for (const [x, y] of [[129, 54], [236, 31], [372, 50]]) {
          fifthArt.firework(g, x, y, t, 32)
        }
      }
    } else {
      const flakes = { spring: '#ffbbcc', autumn: '#fa6b30', winter: '#fffefa' }
      for (let i = 0; i < 42; i++) {
        const x = (i * 67 + t * 8 + 12 * sin(t + i)) % 480
        const y = (i * 127 + t * (11 + i % 7)) % 170
        box(x, y, season === 'winter' ? 2 : 3, 2, flakes[season])
        if (i % 3 === 0) box(x + 1, y - 1, 2, 1, milk)
      }
    }

    const seats = [[134, 119], [346, 119], [90, 142], [390, 142]]
    members.forEach((member, i) => {
      const [x, y] = seats[i]
      const hop = finished ? round(5 * abs(sin(t * 3 + i))) : 0
      const wave = i === count % members.length && !finished
      fifthScene.avatar(g, { member, x, y: y - hop, emote: wave ? 0 : null }, t, true)
      if (!finished) return

      g.save()
      g.translate(x, y - 60 - hop)
      fifthArt.emote(g, 1)
      g.restore()
    })

    if (finished) {
      for (let i = 0; i < 16; i++) {
        const x = 240 + 78 * cos(i * 4)
        const y = 90 + 53 * sin(i * 4)
        spark(x, y, round(1 + 1.3 * sin(3 * t + i)), milk)
      }
    }

    g.restore()
  }

  return { draw }
})()
