// Paint the ground once. Sky, stream, campfire and the airship move independently.
const fifthLand = (() => {
  const { width, height, back, front, lots, pond, camp, fire } = fifthGeometry
  const { sin, cos, round, abs, floor, max, min } = Math
  const ink = '#45263f'
  const gold = '#ffc14c'
  const butter = '#fff5ba'
  const grass = {
    spring: ['#99d45a', '#83bf4a', '#b8e868', '#72b350', '#d2ef7a'],
    summer: ['#82cc5a', '#61b750', '#aadd57', '#51a858', '#d8e667'],
    autumn: ['#e7be58', '#d99f4a', '#f2d768', '#c8914d', '#ffdc78'],
    winter: ['#e0f1fb', '#c4e6f4', '#f5fdff', '#9dcddd', '#ffffff'],
  }
  const leaves = {
    spring: ['#793751', '#c64f76', '#e97995', '#ffa7b3', '#ffe1c8'],
    summer: ['#17594d', '#288545', '#56a73b', '#8bce43', '#d8ee65'],
    autumn: ['#7b3343', '#ba3d32', '#e56431', '#f79a28', '#ffd96b'],
    winter: ['#385370', '#537f98', '#92cbdb', '#ceeffb', '#ffffff'],
  }
  const evergreen = ['#204e50', '#146550', '#279056', '#64b755', '#a2db5a']
  let cachedLand

  function sky(g, t, night, weather, dusk, view) {
    const w = view?.width || width
    const h = view?.height || height
    g.save()
    g.translate(view?.left || 0, view?.top || 0)
    const { box, ball, glow, spark } = portPaint(g)
    const rain = weather === 1 || weather === 2
    let colors = ['#598ed6', '#83d4f1', '#ffe4bc', '#ffb4a8']
    if (night) colors = ['#242358', '#555296', '#ad7fbe', '#fca99d']
    else if (rain) colors = ['#6782ad', '#97c6d9', '#e5e2cc', '#a1cddc']
    else if (dusk) colors = ['#765297', '#dd8096', '#ffc593', '#fff0af']
    const gradient = g.createLinearGradient(0, 0, 0, h)
    colors.forEach((color, i) => gradient.addColorStop(i / 3, color))
    box(0, 0, w, h, gradient)
    g.save()
    g.translate(round(w * 0.85), round(h * 0.155))
    glow(0, 0, 66, '#fff4a45e')
    ball(0, 0, 18, 18, '#fff7bb')
    if (night) {
      ball(-8, -4, 3, 4, '#ffdf98')
      ball(4, 8, 4, 3, '#ffdf98')
      ball(9, -7, 2, 2, '#ffdf98')
    }
    g.restore()
    if (night) {
      if (weather === 4) {
        for (let x = 0; x < w; x += 4) {
          const y = 37 + 7 * sin(x * 0.065 + t * 0.5) + 14 * cos(x * 0.02)
          const band = g.createLinearGradient(0, y - 46, 0, y + 5)
          band.addColorStop(0, '#c284ff00')
          band.addColorStop(0.9, '#62ede078')
          band.addColorStop(1, '#62ede000')
          box(x, y - 46, 4, 51, band)
        }
      }

      if (weather === 5) {
        for (let i = 0; i < 3; i++) {
          const x = (i * 195 + t * 75) % (w + 90) - 45
          const y = (i * 137 + t * 28) % (h * .4)
          for (let j = 0; j < 18; j++) box(x - j, y - 0.4 * j, 1, 1, '#ffede1')
          spark(x, y, 1, butter)
        }
      }

      for (let i = 0; i < w * h / 3000; i++) {
        const x = (i * 73 + 23) % w
        const y = (i * 47 + i * i * 3) % (h * .56)
        g.globalAlpha = 0.72 + sin(t * 2.1 + i) * 0.25
        if (i % 7 === 0) spark(x, y, 2, butter)
        else box(x, y, 1, 1, butter)
      }
    }

    g.globalAlpha = 0.7
    const cloud = fifthArt.sprite('cloud' + night, 138, 40, ctx => {
      const { ball } = portPaint(ctx)
      const c = night ? '#9788c7' : '#fffcec'
      ball(69, 32, 66, 6, night ? '#7565a1' : '#f6ded0')
      ball(69, 29, 68, 6, c)
      ball(47, 24, 23, 11, c)
      ball(72, 20, 19, 19, c)
      ball(91, 23, 14, 12, c)
    })
    for (let i = 0; i < w * h / 12000; i++) {
      const x = (i * 163 + t * (2 + i % 3)) % (w + 200) - 100
      const y = 39 + (i * 59) % Math.max(1, h - 39)
      const k = i % 3 === 0 ? 0.65 : 1
      g.drawImage(cloud, round(x - 69 * k), round(y - 30 * k), round(138 * k), round(40 * k))
    }

    g.globalAlpha = 1
    for (let i = 0; i < 5; i++) {
      const x = (t * 11 + i * 11 + 55) % (w + 80) - 40
      const y = round(h * .15 + sin(t + i) * 2 + abs(i - 2) * 4)
      const c = night ? '#dbadc6' : '#415f89'
      box(x, y, 3, 1, c)
      box(x - 2, y + sin(6 * t + i), 2, 1, c)
      box(x + 3, y + sin(6 * t + i), 2, 1, c)
    }
    g.restore()
  }

  function breeze(g, t, state, night, weather) {
    const { box, glow, spark } = portPaint(g)
    const { season, celebrating, photo } = state
    const snow = season === 'winter' || weather === 3
    const rain = !snow && (weather === 1 || weather === 2)
    if (snow || rain) {
      const w = state.view?.width || width
      const h = state.view?.height || height
      for (let i = 0; i < w * h / 2800; i++) {
        const speed = rain ? 110 : 9 + i % 8
        const x = (i * 163 + sin(t * 0.7 + i) * 6 + t * 7) % w + (state.view?.left || 0)
        const y = (t * speed + i * 37) % h + (state.view?.top || 0)
        box(x, y, rain ? 1 : 2, rain ? 5 : 2, rain ? '#e7ffff88' : '#fffef8cb')
      }
    } else if (season === 'spring' || season === 'autumn') {
      const c = season === 'spring' ? '#ffb4c0' : '#e26b2f'
      for (let i = 0; i < 20; i++) {
        const f = (t * 0.12 + i * 0.37) % 1
        const x = 72 + i * 167 % 464 + 8 * sin(t + i) + 16 * f
        const y = 64 + i * 89 % 130 + 94 * f
        box(x, y, 2 + sin(i + t), 2, c)
        box(x + 1, y, 1, 1, butter)
      }
    }

    if (night || season === 'summer') {
      for (let i = 0; i < 18; i++) {
        const x = 92 + i * 107 % 448
        const y = front[x] - 18 + sin(t + i) * 7
        if (sin(i + t * 2) < 0) continue
        glow(x, y, 7, '#fff77a86')
        box(x - 1, y, 2, 2, butter)
      }
    }

    if (celebrating || photo) {
      for (const [x, y] of [[92, 39], [493, 32], [593, 99]]) fifthArt.firework(g, x, y, t, 30)
      for (let i = 0; i < 44; i++) {
        const x = 137 + i * 173 % 370 + 8 * sin(t * 2 + i)
        const y = 68 + (t * 21 + i * 83) % 156
        if (i % 5 === 0) spark(x, y, 2, butter)
        else box(x, y, 2, 3, [gold, '#ff695b', '#5bebe3'][i % 3])
      }
    }
  }

  function distantMill(g, t, night) {
    const { box, ball, line } = portPaint(g)
    g.save()
    g.translate(36, 106 + round(sin(t * 0.67) * 3))
    g.globalAlpha = 0.73
    for (let i = 0; i < 22; i++) {
      const w = round(24 - i + sin(i * 1.3) * 1.5)
      box(-w, i, w * 2, 1, night ? '#4b4975' : '#7a9fb6')
      box(-w, i, w, 1, night ? '#6e6796' : '#a4bdc3')
    }

    ball(0, 0, 24, 5, night ? '#777196' : '#83bf95')
    for (const x of [-16, -10, 12]) ball(x, -5, 4, 7, night ? '#584b87' : '#6ca589')
    box(-5, -20, 11, 20, night ? '#9583b3' : '#ffe8ae')
    box(-7, -21, 15, 4, night ? '#705795' : '#ce7561')
    box(-2, -6, 4, 6, night ? gold : '#896d73')
    for (let i = 0; i < 4; i++) {
      const a = t * 0.55 + i * Math.PI / 2
      line(0, -19, cos(a) * 13, -19 + sin(a) * 13, '#8d7173')
      line(cos(a) * 6, -19 + sin(a) * 6, cos(a) * 13, -19 + sin(a) * 13, butter, 2)
    }

    g.restore()
  }

  function ground(g, season, night) {
    const { box, line, ball, spark } = portPaint(g)
    const turf = grass[season]
    let seed = 90443
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }

    // The rock columns extend below the lip at different depths. Facets always
    // face the light from the upper left, even on the shaded side of the isle.
    for (let x = 43; x < front.length;) {
      const w = min(front.length - x, floor(8 + random() * 17))
      const depth = (20 + 54 * (1 - abs(x - 320) / 280)) * (0.55 + 0.5 * random())
      const ridge = floor(w * (0.3 + random() * 0.43))
      const stone = x < 320
        ? ['#b97756', '#955358', '#78465e', '#523553', '#3b3556']
        : ['#a56256', '#764762', '#593958', '#443350', '#313358']
      for (let i = 0; i < w; i++) {
        const y = front[x + i]
        const h = round(depth - abs(i - ridge) * 0.85 + sin(i * 0.46))
        const dark = i > ridge ? 1 : 0
        box(x + i, y, 1, h + 2, '#272f4c')
        box(x + i, y, 1, h, stone[3 + dark])
        box(x + i, y, 1, h * 0.71 + i * 0.15, stone[2 + dark])
        box(x + i, y, 1, h * 0.42 + i * 0.35, stone[1 + dark])
        box(x + i, y, 1, h * 0.23 + i * 0.21, stone[dark])
      }

      for (let k = 0; k < w * 0.3; k++) {
        const u = x + floor(random() * w)
        box(u, front[u] + depth * (0.12 + random() * 0.42), 1 + random() * 3, 2, stone[k % 3])
      }

      x += w
    }

    for (let x = 43; x < front.length; x++) {
      const b = back[x]
      const f = front[x]
      const moss = round(4 + 3 * sin(x * 0.18) + random() * 5)
      box(x, b - 1, 1, f - b + 2, '#335943')
      box(x, b + 1, 1, f - b, turf[0])
      box(x, f - 4, 1, 9 + moss, '#1c4d4e')
      box(x, f - 3, 1, 5 + moss, season === 'winter' ? '#478893' : '#39804b')
      box(x, f - 4, 1, 7, turf[3])
      box(x, f - 3, 1, 2, turf[4])
    }

    for (let i = 0; i < 1700; i++) {
      const x = 52 + floor(random() * 536)
      const y = round(back[x] + 6 + random() * (front[x] - back[x] - 13))
      if (i < 290) {
        ball(x, y, 3 + 7 * random(), 1 + 2 * random(), turf[1 + i % 2])
      } else {
        box(x, y, 2 + 2 * random(), 1, turf[1 + i % 4])
        if (i % 3 === 0) box(x + 1, y - 1, 1, 1, turf[1 + i % 4])
      }
    }

    // Curtains of ivy and glints of ore below the meadow.
    for (let i = 0; i < 100; i++) {
      let x = 56 + floor(random() * 526)
      const y = front[x]
      const h = 7 + random() * 19 + (i % 7 === 0 ? 17 : 0)
      for (let j = 0; j < h; j++) {
        x += sin(i + j / 6) * 0.42
        box(x, y + j, 2, 1, '#19444b')
        if (j % 4 !== 0) continue
        const u = x + (j % 8 ? 3 : -3)
        line(x, y + j, u, y + j - 1, '#215149')
        box(u - 1, y + j - 2, 3, 4, '#29755b')
        box(u - 1, y + j - 2, 2, 2, j < h / 2 ? '#94cb49' : '#59a55a')
      }
    }

    for (const x of [174, 288, 362, 510]) {
      const y = front[x] + 15
      for (let i = -6; i <= 6; i++) {
        const w = 1 + round((6 - abs(i)) * 0.55)
        box(x - w, y + i, 2 * w + 1, 1, ink)
        box(x - w + 1, y + i, w, 1, '#46e4de')
        box(x + 1, y + i, w - 1, 1, '#3182b2')
      }

      spark(x - 2, y - 3, 2, '#e2fff9')
    }

    // Short flagstone walks. Gaps between stones leave room for custom paving.
    function trail(x, y, u, v) {
      const count = round(Math.hypot(x - u, y - v) / 11)
      for (let i = 0; i < count; i++) {
        const f = i / count
        const a = x + (u - x) * f + random() * 3
        const b = y + (v - y) * f + random() * 3
        const w = 4 + random() * 4
        ball(a, b + 1, w, 3, '#795a395d')
        ball(a, b, w, 3, i % 3 ? '#f4cb78' : '#ede3a4')
        box(a - w / 2, b - 2, w, 1, '#fff3bd')
      }
    }

    for (const { x, y } of lots.slice(0, 5)) trail(x, y + 7, x * 0.76 + 77, 171)
    trail(181, 171, 456, 171)
    trail(320, 169, 320, 208)
    trail(101, 250, 172, 210)
    trail(538, 247, 466, 216)
    trail(321, 223, 320, 261)

    function crown(x, y, r, palette) {
      ball(x, y, r + 1, 0.78 * r, palette[0])
      ball(x - 1, y - 2, r, 0.74 * r, palette[1])
      ball(x - 2, y - 0.32 * r, r * 0.87, 0.64 * r, palette[2])
      for (let i = 0; i < r * 2; i++) {
        const a = random() * 6.28
        const u = 0.35 + random() * 0.62
        const dx = cos(a) * u
        const dy = sin(a) * u
        const shade = min(4, max(1, round(2.65 - 1.45 * dy - 0.4 * dx + random() * 0.48)))
        box(x + r * dx - 1, y + r * dy * 0.71 - 0.2 * r, 2 + random() * 3, 1 + random(), palette[shade])
      }

      for (let i = 0; i < r * 0.39; i++) {
        box(x - r * 0.69 + random() * r, y - r * (0.58 + random() * 0.26), 2, 1, palette[4])
      }
    }

    function tree(x, y, h, r, palette) {
      ball(x, y, r, 5, '#20594a66')
      line(x - 5, y - 2, x - 2, y - h, '#643949', 7)
      line(x - 5, y - 5, x - 3, y - h, '#a15840', 4)
      for (const side of [-1, 1]) {
        line(x, y - 9, x + side * r * 0.52, y - h * 0.8, '#643949', 4)
        line(x, y - 11, x + side * r * 0.52, y - h * 0.8, '#c97843')
        line(x - 2, y - 6, x + side * 9, y, '#643949', 2)
      }

      for (let i = 0; i < 9; i++) {
        const a = (i + 1) * 0.68
        crown(x + sin(a) * r * 0.78, y - h + cos(a) * r * 0.55, r * (0.46 + random() * 0.19), palette)
      }

      crown(x - 4, y - h - 4, r * 0.75, palette)
      crown(x - 6, y - h - r * 0.63, r * 0.54, palette)
      crown(x + 0.57 * r, y - h - 6, r * 0.46, palette)
    }

    for (let x = 66; x < 580; x += 12) crown(x, back[x] + 6, 9 + random() * 13, evergreen)
    const trees = [
      [64, 182, 34, 22], [91, 153, 38, 24], [153, 122, 34, 21],
      [177, 113, 43, 28], [252, 96, 36, 23], [278, 92, 32, 22],
      [370, 97, 31, 18], [395, 98, 43, 24], [475, 121, 44, 26],
      [555, 154, 42, 27], [576, 182, 33, 21],
    ]
    trees.forEach(([x, y, h, r], i) => {
      const seasonal = season === 'winter' || season === 'autumn' ? i % 3 !== 0 : i % 3 === 1
      tree(x, y, h, r, seasonal ? leaves[season] : evergreen)
    })

    // Beds and short fence sections hug the rim, away from the plots.
    for (const [x, y, turn] of [[126, 292, 0], [157, 306, 0], [190, 318, 0], [405, 329, 1], [510, 299, 1]]) {
      drawGardenItem(g, 'fence', x, y, 0, false, turn)
    }

    for (let x = 57; x < 591; x += 6 + floor(random() * 7)) {
      if ((x < 115 && x > 69) || (x > 426 && x < 491)) continue
      const y = front[x] - 5 - random() * 2
      if (random() < 0.38) crown(x, y, 5 + random() * 5, evergreen)
      const c = [butter, '#ff7b8d', '#ffefde', '#ffc253', '#cc83e7'][floor(random() * 5)]
      line(x, y, x, y - 5, '#24634b')
      box(x - 2, y - 2, 2, 1, '#3b8a44')
      box(x - 2, y - 5, 5, 2, c)
      box(x - 1, y - 6, 3, 4, c)
      box(x, y - 5, 2, 2, '#f5ad31')
    }

    for (const { x, y } of lots) {
      for (const side of [-1, 1]) {
        crown(x + side * 31, y - 7, 11, evergreen)
        crown(x + side * 22, y - 4, 7, evergreen)
        for (let i = 0; i < 4; i++) {
          const u = x + side * (19 + i * 5)
          const v = y - 1 - random() * 7
          ball(u, v, 2, 2, i % 2 ? '#ff8f93' : butter)
          box(u - 1, v - 1, 2, 2, gold)
        }
      }
    }

    water(g)
    pier(g)
    if (night) {
      g.globalCompositeOperation = 'source-atop'
      box(0, 0, width, height, '#22215e65')
      g.globalCompositeOperation = 'source-over'
    }
  }

  function water(g) {
    const { box, ball, line } = portPaint(g)
    const { x, y } = pond
    ball(x, y + 1, 58, 31, '#205255')
    ball(x, y - 1, 57, 30, '#7eaf67')
    ball(x, y, 54, 29, '#277c9b')
    ball(x, y + 3, 53, 26, '#36cbde')
    ball(x - 3, y - 1, 47, 21, '#29a8ca')
    ball(x - 4, y - 5, 36, 15, '#218fbd')
    for (let dx = -18; dx <= 18; dx++) {
      const u = x + dx
      const lip = front[u]
      const blend = g.createLinearGradient(0, lip, 0, lip + 90)
      blend.addColorStop(0, '#50e2ef')
      blend.addColorStop(0.48, '#6deaf3bb')
      blend.addColorStop(1, '#b8fffa00')
      box(u, y + 18, 1, lip - y - 17, abs(dx) > 13 ? '#60ece5' : '#36cbde')
      box(u, lip, 1, 93, blend)
      if (dx % 5 === 0 || abs(dx) >= 17) box(u, lip - 2, 2, 24 + 12 * cos(dx), '#e5fffc7d')
      box(u, lip - 1, 1, 3, '#cafff5')
    }

    for (let i = 0; i < 44; i++) {
      const a = i * Math.PI / 22
      const u = x + 55 * cos(a)
      const v = y + 29 * sin(a)
      if (v > y && abs(u - x) < 23) continue
      const r = round(4 + sin(i * 12.1))
      ball(u, v, r + 1, 4, '#29516a')
      ball(u, v - 1, r, 3, i % 3 ? '#749ca0' : '#aea1b1')
      box(u - 2, v - 3, r, 2, '#e2e6cf')
    }

    for (const [u, v] of [[426, 268], [490, 281], [497, 272]]) {
      ball(u, v, 7, 3, '#157668')
      ball(u, v - 1, 6, 2, '#89da5b')
      line(u, v - 1, u + 4, v + 1, '#237999')
      if (u === 497) continue
      ball(u, v - 4, 4, 2, '#f27191')
      ball(u, v - 6, 2, 3, '#fff1e3')
      box(u - 1, v - 5, 3, 2, gold)
    }

    for (const u of [409, 415, 505, 509]) {
      const v = u < x ? 264 : 291
      line(u, v, u - 3, v - 13, '#316848', 2)
      box(u - 4, v - 18, 3, 7, '#6d3940')
      box(u - 3, v - 18, 2, 4, '#ce7c3f')
    }
  }

  function stream(g, t) {
    const { box, ball, line } = portPaint(g)
    const { x, y } = pond
    for (let i = 0; i < 4; i++) {
      const a = t * 0.62 + i * 1.65
      const u = x + cos(a) * (18 + 4 * i)
      const v = y + sin(a) * 14
      const dir = sin(a) > 0 ? 1 : -1
      const c = i % 2 ? '#ff804a' : '#fff4d1'
      ball(u, v, 4, 2, c)
      box(u - dir, v - 1, 2, 3, i % 2 ? butter : '#ee493f')
      line(u + dir * 4, v, u + dir * 7, v - 2, c)
      line(u + dir * 4, v, u + dir * 7, v + 2, c)
    }

    for (let i = 0; i < 18; i++) {
      const u = x + 40 * cos(i * 3.8) + sin(t * 1.4 + i) * 2
      const v = y + 17 * sin(i * 3.4)
      box(u, v, 4 + 3 * sin(t * 2 + i), 1, '#f0fffbb0')
    }

    for (let i = 0; i < 48; i++) {
      const u = x - 17 + i * 23 % 35
      const phase = (t * (0.65 + i % 4 * 0.1) + i * 0.37) % 1
      g.globalAlpha = 0.8 * (1 - phase)
      box(u, front[u] - 5 + phase * 78, 1 + i % 2, 3 + i % 15, '#ecfffa')
    }

    for (let i = 0; i < 15; i++) {
      const u = x - 17 + i * 11 % 35
      const phase = (i * 0.35 + t * 0.77) % 1
      g.globalAlpha = (1 - phase) * 0.72
      ball(u + sin(i) * phase * 5, front[u] - phase * 12, 1 + phase * 2, 1 + phase, '#d9ffef')
    }

    g.globalAlpha = 1
  }

  function pier(g) {
    const { line, box, ball } = portPaint(g)
    for (let j = 0; j <= 10; j++) {
      const x = 111 - j * 7
      const y = 247 + j * 3
      line(x, y + 4, x + 20, y + 17, ink, 9)
      line(x, y + 2, x + 20, y + 14, '#8a4636', 9)
      line(x, y, x + 20, y + 13, ink, 9)
      line(x, y + 1, x + 20, y + 14, j % 2 ? '#e78a45' : '#f3a356', 7)
      line(x, y + 2, x + 20, y + 15, '#ffcd73', 2)
      box(x + 3, y + 5, 2, 2, '#9f593a')
    }

    for (const [x, y] of [[45, 281], [66, 295], [99, 281]]) {
      box(x - 4, y - 13, 9, 26, ink)
      box(x - 3, y - 12, 6, 23, '#a35832')
      box(x - 2, y - 12, 2, 21, '#f1a452')
      ball(x, y - 13, 5, 3, ink)
      ball(x, y - 13, 4, 2, '#ffc269')
      box(x - 4, y - 7, 9, 3, butter)
    }
  }

  function ferry(g, t, night) {
    const { box, line, ball, glow } = portPaint(g)
    g.clearRect(0, 0, 80, 55)
    g.save()
    g.translate(0, round(2 * sin(t * 2)))

    // A twin-propeller cloud ferry, moored just under the pier.
    for (let i = 0; i < 3; i++) {
      const p = (t * .5 + i / 3) % 1
      g.globalAlpha = .85 * (1 - p)
      ball(46 + 22 * p, 13 - 11 * p, 3 + 6 * p, 2 + 2 * p, '#fffdec')
    }
    g.globalAlpha = 1

    box(40, 11, 10, 14, ink)
    box(42, 13, 6, 10, '#db4534')
    box(42, 15, 6, 3, butter)
    box(38, 10, 14, 4, ink)
    line(24, 9, 24, 23, ink, 2)
    for (let i = 0; i < 13; i++) {
      const y = 6 + sin(i * .5 - t * 4)
      box(25 + i, y, 1, 9 - floor(i / 2), ink)
      box(25 + i, y + 1, 1, 7 - floor(i / 2), '#ec5140')
    }

    box(18, 19, 43, 17, ink)
    box(20, 21, 39, 14, '#ffebaf')
    box(15, 18, 49, 6, ink)
    box(17, 19, 45, 3, '#ed6a39')
    box(19, 19, 41, 1, gold)
    for (let x = 22; x < 55; x += 9) {
      box(x, 25, 7, 9, ink)
      box(x + 1, 26, 5, 7, night ? gold : '#4c8bac')
      box(x + 2, 26, 4, 3, night ? butter : '#a4f1f2')
    }

    for (let y = 0; y < 14; y++) {
      const edge = 5 + floor(y * .95)
      box(edge, 33 + y, 80 - 2 * edge, 1, ink)
      if (y > 0 && y < 12) {
        const c = y < 3 ? butter : y < 5 ? '#e66b39' : y < 9 ? '#19938a' : '#235b70'
        box(edge + 2, 33 + y, 76 - 2 * edge, 1, c)
      }
    }

    for (const x of [20, 59]) {
      const blade = round(12 * cos(t * 10))
      box(x - 3, 45, 7, 6, ink)
      box(x - 2, 46, 5, 3, gold)
      line(x - blade, 50, x + blade, 50, ink, 3)
      line(x - blade, 49, x + blade, 49, '#ffcb5a')
    }
    ball(40, 37, 8, 8, ink)
    ball(40, 37, 7, 7, '#ef5036')
    box(38, 30, 5, 14, '#fffdf0')
    box(33, 35, 15, 4, '#fffdf0')
    ball(40, 37, 4, 4, ink)
    ball(40, 37, 3, 3, '#178a86')
    if (night) glow(40, 25, 27, '#ffcf5066')
    g.restore()
  }

  function stringLights(g, t, night, celebrating, photo) {
    const { line, box, ball, glow } = portPaint(g)
    const colors = ['#ff7663', '#ffca37', '#60e9da']
    const { x } = camp
    const y = photo ? camp.y - 35 : camp.y
    for (const side of [-1, 1]) {
      const u = x + side * 57
      box(u - 2, y - 60, 5, camp.y - y + 62, ink)
      box(u - 1, y - 58, 2, camp.y - y + 58, '#d57c37')
      ball(u, y - 60, 4, 4, ink)
      ball(u, y - 61, 3, 3, gold)
      for (let i = 0; i < 3; i++) box(u - 3, y - 56 + i * 3, 7, 1, butter)
    }

    for (let i = -57; i <= 57; i++) {
      const u = x + i
      const v = round(y - 56 + 14 * cos(i * Math.PI / 114))
      box(u, v, 1, 2, ink)
      if (i % 12 !== 0) continue
      line(u, v, u, v + 4, ink)
      ball(u, v + 6, 4, 5, ink)
      ball(u, v + 6, 3, 4, colors[(i / 12 + 6) % 3])
      box(u - 1, v + 3, 2, 4, butter)
      if (night || celebrating) glow(u, v + 6, 16 + 2 * sin(t * 3 + i), '#ffe465ab')
    }
  }

  function table(g, celebrating) {
    const { box, ball, line } = portPaint(g)
    g.save()
    g.translate(camp.x, camp.y)
    ball(0, 3, 52, 8, '#20433680')
    for (const x of [-39, 33]) {
      box(x, -7, 6, 14, ink)
      box(x + 2, -7, 3, 12, '#b86438')
    }

    box(-46, -20, 93, 19, ink)
    box(-44, -18, 89, 15, '#bc5e42')
    for (let i = 0; i < 18; i++) {
      for (let j = 0; j < 3; j++) {
        const col = ['#ffebbb', '#ef9c77', '#dc5a51'][i % 2 + j % 2]
        box(-45 + i * 5, -19 + 4 * j, 5, 4, col)
      }
    }

    for (const x of [-30, 0, 30]) {
      ball(x, -13, 10, 4, ink)
      ball(x, -14, 9, 3, '#fffade')
      ball(x, -14, 7, 2, '#fdd28e')
      if (celebrating && x !== 0) {
        ball(x, -17, 8, 4, '#843532')
        ball(x, -18, 7, 4, gold)
        ball(x, -18, 6, 3, '#e56143')
        for (const i of [-3, 0, 3]) line(x + i - 1, -20, x + i + 1, -16, butter)
      }
    }

    box(-6, -24, 13, 10, ink)
    box(-5, -23, 11, 7, '#e79251')
    box(-5, -21, 11, 3, '#fcfbe8')
    ball(0, -24, 6, 2, '#fff1d1')
    ball(0, -27, 3, 3, ink)
    ball(0, -27, 2, 2, '#f64752')
    g.restore()
  }

  function hearth(g, t, night) {
    const { x, y } = fire
    const { box, ball, line, glow } = portPaint(g)
    if (night) glow(x, y, 53, '#ffb93263')
    ball(x, y, 21, 9, '#65403791')
    for (let i = 0; i < 12; i++) {
      const u = x + 17 * cos(i * Math.PI / 6)
      const v = y + 7 * sin(i * Math.PI / 6)
      ball(u, v, 4, 3, ink)
      ball(u, v - 1, 3, 2, '#b59989')
      box(u - 1, v - 3, 3, 1, butter)
    }

    for (const side of [-1, 1]) {
      line(x - 10, y + 3 * side - 3, x + 6, y - 3 * side - 3, ink, 5)
      line(x - 9, y + 3 * side - 2, x + 7, y - 3 * side - 2, '#9f4b31', 3)
    }

    for (let i = 0; i < 5; i++) {
      const u = x - 6 + i * 3
      const h = round(4 + 4 * sin(t * 7 + i) + 4 * (2 - abs(i - 2)))
      line(u, y - 5, u + sin(t * 4 + i) * 2, y - h - 7, '#e4452a', 4)
      line(u, y - 5, u, y - h - 4, '#ffad1e', 3)
      box(u, y - h / 2 - 5, 3, h / 2 + 3, butter)
    }

    glow(x, y - 7, 19 + 2 * sin(t * 5), '#ffeb6378')
    for (let i = 0; i < 6; i++) {
      const a = (t * 0.64 + i * 0.17) % 1
      box(x + 6 * sin(t + i), y - 14 - a * 19, 1, 2, i % 2 ? gold : butter)
    }
  }

  function draw(g, t, season, night, weather, dusk, view) {
    sky(g, t, night, weather, dusk, view)
    distantMill(g, t, night)
    if (!cachedLand || cachedLand.season !== season || cachedLand.night !== night) {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      ground(canvas.getContext('2d'), season, night)
      cachedLand = { canvas, season, night }
    }

    g.drawImage(cachedLand.canvas, 0, 0)
    stream(g, t)
    const frame = floor(t * 8) % 32
    const balloon = fifthArt.sprite('air' + night + frame, 80, 104, ctx => portAir(ctx, frame / 8, night))
    const { line } = portPaint(g)
    line(35, 252, 43, 269, ink)
    line(43, 252, 65, 282, ink)
    g.drawImage(balloon, -3, 158)
  }

  return { draw, stringLights, table, hearth, breeze, ferry }
})()
