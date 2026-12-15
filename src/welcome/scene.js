const brush = (g, x, y, w, h, color) => {
  g.fillStyle = color
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}
function iconDraw(cv, id, t = 0) {
  const g = cv.getContext('2d')
  g.imageSmoothingEnabled = false
  g.clearRect(0, 0, cv.width, cv.height)
  const b = (x, y, w, h, v) => brush(g, x, y, w, h, v),
    line = '#432936',
    red = '#ef5847',
    white = '#fff9dc',
    gold = '#ffc041'
  if (id === 'gems') {
    market.drawGem(g, t, cv.width === 94 ? 1 : 0)
    return
  }
  if (id === 'mascot') {
    farmMascot(g, t)
    return
  }
  if (id === 'crest') {
    const p = (x, y, w, h, v) => b(x, y, w, h, v)
    for (let i = 0; i < 4; i++) {
      let x = 30 - i
      p(x, 18 + i * 2, 4, 6, '#3f3432')
      p(x + 1, 18 + i * 2, 2, 6, '#699d31')
    }
    for (let [x, y, f] of [
      [31, 22, 1],
      [28, 24, -1],
    ]) {
      g.save()
      g.translate(x, y)
      g.scale(f, 1)
      for (let j = 0; j < 23; j++) {
        let mid = -j * (f === 1 ? 0.78 : 0.51),
          h = Math.max(2, Math.round(8.5 * Math.sin(((j + 3) * Math.PI) / 26)))
        b(j, mid - h, 1, h * 2 + 1, line)
        if (j === 22) continue
        b(j, mid - h + 2, 1, Math.max(1, h * 2 - 3), '#318052')
        b(j, mid - h + 2, 1, Math.max(1, h * 1.22 - 2), '#89c537')
        if (j > 3 && j < 19) b(j, mid - h + 2, 1, 2, '#d7f367')
        if (j > 1 && j < 16) b(j, mid, 1, 1, '#376835')
      }
      g.restore()
    }
    return
  }
  if (id === 'daily') {
    b(3, 6, 26, 22, line)
    b(5, 4, 22, 26, line)
    b(4, 6, 24, 21, '#c07334')
    b(5, 6, 22, 20, white)
    b(5, 6, 22, 7, red)
    b(5, 6, 22, 2, '#ff9970')
    b(5, 12, 22, 2, '#ba3c39')
    for (let x of [8, 20]) {
      b(x, 2, 5, 8, line)
      b(x + 1, 3, 3, 6, gold)
      b(x + 1, 3, 1, 4, white)
    }
    for (let x of [7, 13, 19]) for (let y of [16, 21]) b(x, y, 4, 3, '#f4c387')
    for (let j = 0; j < 3; j++) {
      for (let k = 0; k < 5; k++) b(13 + k, 19 + k + j, 4, 4, j === 2 ? '#46c876' : '#235641')
      for (let k = 0; k < 10; k++) b(17 + k, 23 - k + j, 4, 4, j === 2 ? '#46c876' : '#235641')
    }
    return
  }
  if (id === 'quests') {
    b(3, 5, 24, 23, line)
    b(5, 3, 19, 27, line)
    b(5, 5, 20, 22, '#9c5330')
    b(7, 6, 16, 20, '#ffbd59')
    b(9, 7, 13, 17, '#fff5b7')
    b(12, 2, 8, 7, line)
    b(13, 3, 6, 5, '#64988c')
    b(15, 3, 3, 2, white)
    for (let y = 10; y < 22; y += 4) {
      b(10, y, 2, 2, '#e3572e')
      b(14, y, 6, 2, '#bc7c39')
    }
    for (let j = 0; j < 12; j++) {
      b(25 - j, 12 + j, 6, 5, line)
      b(26 - j, 12 + j, 4, 3, gold)
      b(27 - j, 13 + j, 2, 2, '#e97922')
    }
    b(26, 11, 5, 4, line)
    b(27, 11, 3, 3, red)
    b(14, 25, 3, 2, line)
    return
  }
  if (id === 'wood' || id === 'brick' || id === 'engine' || id === 'wheat') {
    tIcon(g, id)
    return
  }
  if (id === 'egg' || id === 'hay' || id === 'milk') {
    ranchIcon(g, 16, 16, id)
    return
  }
  if (/^fruit/.test(id)) {
    gfIcon(g, 23, 23, Number(id.slice(5)), 0, t, 1.2)
    return
  }
  ghIcon(g, id)
}
function portalCloud(g, x, y, k, shade, opacity = 1) {
  g.save()
  g.globalAlpha *= opacity
  g.translate(round(x), round(y))
  g.scale(k, k)
  for (let [a, b, w, h] of [
    [-47, 4, 18, 7],
    [-31, -2, 14, 15],
    [-17, 3, 20, 11],
    [3, -9, 23, 21],
    [25, -3, 15, 13],
    [41, 2, 23, 8],
  ]) {
    oval(g, a, b, w, h, shade ? '#a0e2f7' : '#b4eaf5')
    oval(g, a, b - 4, w - 1, h - 2, shade ? '#daf8ff' : '#f2fffa')
    oval(g, a - 2, b - h / 2 - 3, w - 5, Math.max(2, round(h * 0.55)), '#fffef0')
  }
  brush(g, -71, 8, 141, 2, '#d9fbff')
  brush(g, -62, 12, 105, 1, '#d9fbff')
  brush(g, 54, 13, 20, 1, '#fffde7')
  g.restore()
}
function skyRock(g, x, y, k, t) {
  g.save()
  g.translate(round(x), round(y))
  g.scale(k, k)
  for (let i = 0; i < 52; i++) {
    let h = 1 + Math.floor((1 - Math.abs(i - 26) / 26) * (12 + 9 * cos(i * 0.32) ** 2) + Math.sin(i * 5) * 3)
    brush(g, i - 26, 0, 1, h, i % 5 < 3 ? '#437e95' : '#528e9d')
  }
  oval(g, 0, 0, 27, 6, '#569f8c')
  oval(g, -1, -2, 26, 5, '#93ce7d')
  for (let i = 0; i < 6; i++) {
    let a = i * 6 - 21,
      n = 6 + round(4 * cos(i * 5))
    brush(g, a, -10, 2, 9, '#5d8476')
    oval(g, a, -n - 4, 7, n, '#37978c')
    oval(g, a - 1, -n - 7, 6, n - 3, '#62b985')
    oval(g, a - 3, -n * 2 - 3, 3, 2, '#a6dc69')
  }
  for (let j = 0; j < 6; j++) {
    let z = 26 + 8 * sin(j * 2)
    brush(g, 7 + j, 2, 1, z, j % 2 ? '#93eef7' : '#56cddd')
    brush(g, 7 + j, mod(t * 22 + 9 * j, z), 1, 6, '#dbffff')
  }
  g.restore()
}
function ornament(g, x, y, flip, t) {
  g.save()
  g.translate(x, y)
  g.scale(flip, 1)
  let b = (x, y, w, h, v) => brush(g, x, y, w, h, v)
  for (let layer = 0; layer < 3; layer++)
    for (let j = 0; j < 16; j++) {
      const u = 7 * j + 5 * sin(j * 23 + layer),
        v = -55 + u * 0.6 + layer * 19 + 6 * cos(j * 13)
      if (v > 12) continue
      const f = round(Math.sin(t * 0.65 + j) * 1.35)
      oval(g, u, v, 14, 14, ['#29847a', '#256759', '#204e4d'][layer])
      oval(g, u, v - 6, 12, 9, ['#89c63c', '#54ad4a', '#248155'][layer])
      for (let a = 0; a < 5; a++) {
        const hx = u + f + cos(a * 2 + j) * 9,
          hy = v - 10 + sin(a * 3 + 0.2 * j) * 7
        oval(g, hx, hy, 5, 4, ['#addc4b', '#7ecd4d', '#3d9f54'][layer])
        b(hx - 2, hy - 3, 3, 2, ['#e8fa7a', '#bae865', '#7ec951'][layer])
      }
      if ((j + layer) % 3 === 0) {
        for (let a = 0; a < 5; a++)
          oval(
            g,
            u + f + 4 * cos(1.26 * a),
            v - 14 + 4 * sin(1.26 * a),
            3,
            3,
            layer % 2 ? '#ff998e' : '#fff7c9',
          )
        oval(g, u + f, v - 14, 2, 2, '#ffa727')
      }
    }
  g.restore()
}
function littleBalloon(g, x, y, t) {
  g.save()
  g.translate(round(x), round(y))
  const b = (x, y, w, h, v) => brush(g, x, y, w, h, v)
  for (let j = -16; j <= 13; j++) {
    let w = round(14 * Math.sqrt(1 - ((j + 2) / 15) ** 2) * Math.min(1, (22 - j) / 18) + 1)
    b(-w, j, 2 * w + 1, 1, '#935446')
    b(-w + 1, j, Math.max(1, w * 2 - 1), 1, j < 8 ? '#ff7758' : '#de5241')
    for (let i of [-1, 1]) b(i * w * 0.56 - w * 0.17, j, w * 0.36, 1, j < 6 ? '#ffea8d' : '#ec9733')
  }
  b(-4, 12, 9, 2, '#895345')
  b(-4, 14, 1, 6, '#70483a')
  b(4, 14, 1, 6, '#70483a')
  b(-4, 19, 9, 6, '#945138')
  b(-3, 20, 7, 3, '#ffb057')
  b(-1, 20, 1, 3, '#ffea99')
  b(-8, -12, 5, 2, '#fff8cd')
  b(-10, -9, 3, 2, '#ffddba')
  g.restore()
}
function entryScene(t) {
  const w = window.innerWidth,
    h = window.innerHeight,
    ratio = w / h,
    portrait = ratio < 0.97
  const canvas = $('entrySky'),
    g = canvas.getContext('2d')
  const h0 = portrait ? 425 : Math.max(340, Math.min(446, round(h / 2.05))),
    w0 = round(h0 * ratio)
  if (canvas.width !== w0 || canvas.height !== h0) {
    canvas.width = w0
    canvas.height = h0
  }
  let sky = g.createLinearGradient(0, 0, 0, h0)
  for (let [p, v] of [
    [0, '#46abe5'],
    [0.37, '#7dddf7'],
    [0.64, '#c2f3ed'],
    [0.8, '#fff0be'],
    [1, '#ffa18d'],
  ])
    sky.addColorStop(p, v)
  g.fillStyle = sky
  g.fillRect(0, 0, w0, h0)
  const sunX = round(w0 * 0.78),
    sunY = round(h0 * (portrait ? 0.2 : 0.241))
  for (let r of [94, 78, 62, 45, 36]) oval(g, sunX, sunY, r, r, r === 36 ? '#fff7bc' : '#fffea326')
  for (let j = 0; j < 8; j++)
    portalCloud(
      g,
      mod(j * 179 + t * ((j % 3) + 1) * 1.5, w0 + 152) - 76,
      h0 * (0.13 + (j % 4) * 0.102),
      0.48 + (j % 3) * 0.23,
      true,
      0.49,
    )
  g.globalAlpha = 0.69
  for (let i = 0; i < (portrait ? 3 : 5); i++)
    skyRock(
      g,
      (0.04 + i * 0.232) * w0,
      h0 * (0.52 + 0.08 * sin(i * 8)) + 4 * sin(t * 0.6 + i),
      i % 2 ? 0.61 : 0.94,
      t,
    )
  g.globalAlpha = 1
  littleBalloon(
    g,
    portrait ? w0 * 0.105 : w0 * 0.449,
    round(h0 * (portrait ? (ratio > 0.65 ? 0.224 : 0.28) : 0.116)) + 4 * Math.sin(t * 0.78),
    t,
  )
  for (let j = 0; j < 7; j++) {
    let x = mod(w0 * (0.14 + 0.095 * j) + t * 9, w0 + 30) - 15,
      y = h0 * (0.06 + 0.16 * abs(sin(j * 7.7))) + 4 * cos(t * 0.67 + j)
    let k = round(sin(t * 4 + j) * 1.1)
    for (let a of [-1, 1])
      for (let i = 0; i < 5; i++) brush(g, x + a * i, y - Math.min(i, 2) + k * i * 0.29, 1, 1, '#33779e')
  }
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i <= Math.ceil((w0 + 180) / 112); i++) {
      let x = mod(i * 112 + t * (2.3 + j) + j * 83, w0 + 180) - 90
      portalCloud(g, x, h0 * (0.71 + j * 0.159) + 15 * cos(i * 5.3 + j), 1.46 + j * 0.66, j !== 1, 0.88)
    }
  }
  for (let i = 0; i < 40; i++) {
    const x = mod(93.73 * i + 12 * sin(t * 0.6 + i) + t * (4 + (i % 3)), w0),
      y = mod(59 * i + t * (4 + (i % 8)), h0)
    if (i % 3 === 0) {
      brush(g, x, y, 4, 2, '#ff9caa')
      brush(g, x + 2, y - 1, 3, 2, '#ffd4c3')
    } else shine(g, x, y, round(1.2 + 1.2 * sin(t * 2 + i)), i % 2 ? '#fff7bb' : '#fff')
  }
  ornament(g, 0, h0, 1, t)
  ornament(g, w0, h0, -1, t + 3)
  const scene = $('entryIsland'),
    d = scene.getContext('2d')
  d.clearRect(0, 0, 420, 294)
  d.imageSmoothingEnabled = false
  if (typeof welcomeArt === 'function') welcomeArt(d, t)
  if (typeof farmMascot === 'function') {
    d.save()
    d.translate(210, 105)
    farmMascot(d, t)
    d.restore()
  }
  scene.style.translate = '0 ' + Math.round((reduce ? 2 : 6) * Math.sin(t * 0.95)) + 'px'
}
