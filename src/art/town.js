/* Static art is rasterized once per daylight mode. Coordinates are relative to
   the centre of the northernmost tile, matching the town camera. */
function townGround(ctx, t, night, wet = 0) {
  const { abs, sin, cos, sqrt, round, floor, min, max } = Math
  const W = 1024,
    H = 672,
    X = 512,
    Y = 48
  let g = ctx,
    seed = 843713
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = (a) => a[floor(rand() * a.length)]
  const box = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(round(x), round(y), round(w), round(h))
  }
  const dot = (x, y, c) => box(x, y, 1, 1, c)
  function blob(x, y, rx, ry, color) {
    ry = max(1, round(ry))
    for (let q = -ry; q <= ry; q++) {
      let dx = round(rx * sqrt(1 - (q / (ry + 0.3)) ** 2))
      box(x - dx, y + q, 2 * dx + 1, 1, color)
    }
  }
  const rim = (x) =>
    round(460 - abs(x) * 0.5 + 7 + sin(x * 0.094) * 1.8 + cos(x * 0.31) * 1.3 + sin(x * 0.52))
  const crest = (x) =>
    round(-20 + abs(x) * 0.5 - 7 + sin(x * 0.12) * 1.2 + sin(x * 0.32) * 1.1 + sin(x * 0.57))
  const col1 = ['#b97752', '#a35b4e', '#864856', '#694357', '#523552', '#383957', '#2c3252']
  const col2 = ['#8d5960', '#735167', '#65465c', '#543c5d', '#453355', '#33355a', '#252947']
  function crags() {
    let x = -492
    while (x < 493) {
      const w = min(493 - x, 9 + floor(23 * rand())),
        base = 22 + 104 * (1 - abs(x + w / 2) / 510)
      let h = round(base * (0.59 + rand() * 0.42)),
        palette = x < 0 ? col1 : col2
      const ridge = floor(w * (0.24 + 0.5 * rand()))
      const k = rand() > 0.66 ? 1 : 0
      for (let i = 0; i < w; i++) {
        let u = x + i,
          y = rim(u),
          len = max(11, round(h - abs(i - ridge) * (0.45 + rand() * 0.12) + sin(i * 0.71) * 1.5))
        let shade = i > ridge ? k + 1 : k
        box(u, y, 1, len + 2, '#233353')
        const breaks = [0, 0.18, 0.34, 0.63, 0.82, 1]
        for (let q = 0; q < 5; q++) {
          let a = round(len * breaks[q] + (q === 0 ? 0 : i * 0.23)),
            b = round(len * breaks[q + 1] + (q === 4 ? 0 : i * 0.23))
          if (a < b) box(u, y + a, 1, b - a, palette[min(6, q + shade)])
        }
        if (i === 0 || i === ridge - 1) box(u, y + 11, 1, min(24, len - 10), palette[k])
        if (i % 7 === 3 && len > 32) box(u, y + 13, 2, round(0.32 * len), palette[shade + 1])
        if (rand() < 0.3) box(u, y + len - 5, 1, 5, palette[6])
      }
      for (let i = 0; i < w * 0.6; i++) {
        let u = x + round(rand() * (w - 2)),
          v = rim(u) + h * (0.12 + rand() * 0.53)
        box(u, v, 1 + rand() * 2, 2 + rand() * 2, pick([palette[1], palette[2], palette[3]]))
      }
      x += w
    }
    for (let i = -492; i <= 492; i++) {
      let y = rim(i),
        a = crest(i),
        n = round((sin(i * 0.13) + 1) * 3 + rand() * 3 + 3)
      box(i, a, 1, y - a + 1, '#8dcc58')
      box(i, a, 1, 3, '#cfeb71')
      box(i, a + 3, 1, 2, '#aece50')
      box(i, y - 1, 1, n + 2, '#204c4d')
      box(i, y, 1, n, '#237052')
      box(i, y - 1, 1, max(2, n - 2), '#449047')
      box(i, y - 1, 1, 3, '#66b745')
      box(i, y - 2, 1, 2, '#c4e65f')
    }
    for (let j = 0; j < 152; j++) {
      let x = round(rand() * 965 - 482),
        n = round(6 + rand() * 18 + (j % 11 === 0 ? 32 : 0)),
        y = rim(x)
      if (abs(x + 140) < 18 || abs(x - 178) < 18) continue
      for (let i = 0; i < n; i++) {
        let u = x + round(sin(i * 0.2 + j) * 1.8)
        box(u, y + i, 2, 1, '#244550')
        if (i % 4 === 3) {
          let d = i % 8 === 3 ? 1 : -1
          box(u + d * 2, y + i - 1, 3, 4, '#236454')
          box(u + d * 2, y + i - 1, 2, 2, i < n / 2 ? '#7bbc4a' : '#3fa565')
          if (j % 7 === 3 && i === n - 2) dot(u + d * 2, y + i + 2, '#ffaac1')
        }
      }
    }
  }
  function grass() {
    let colors = ['#9bd054', '#95cd56', '#9bcf54', '#94cc58', '#9ad058', '#96cf58']
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        let x = (i - j) * 40,
          y = (i + j) * 20
        for (let a = -20; a < 20; a++) {
          let extent = (20 - abs(a)) * 2
          box(x - extent, y + a, extent * 2 + 1, 1, a >= 0 ? '#81be50' : '#abda62')
          if (extent > 2) box(x - extent + 2, y + a, extent * 2 - 3, 1, colors[(i * 5 + j * 3) % 6])
        }
      }
    for (let i = 0; i < 2800; i++) {
      let a = rand() * 12 - 0.5,
        b = rand() * 12 - 0.5,
        x = (a - b) * 40,
        y = (a + b) * 20
      let sz = 2 + rand() * (min(a + 0.5, b + 0.5, 11.5 - a, 11.5 - b) < 0.3 ? 4 : 7)
      blob(x, y, sz, max(1, sz * 0.32), pick(['#a6d95482', '#80c2537a', '#99d15a9c', '#b7da5955']))
    }
    for (let i = 0; i < 2930; i++) {
      let a = rand() * 12 - 0.5,
        b = rand() * 12 - 0.5,
        x = (a - b) * 40,
        y = (a + b) * 20
      let col = pick(['#6dae4a', '#6eb249', '#bfe966', '#c9e969', '#b2d94a'])
      box(x, y, 1 + rand() * 2, 1, col)
      if (i % 3 === 1) dot(x + 2, y - 1, col)
      if (i % 11 === 3) {
        box(x - 1, y - 2, 1, 2, col)
        box(x + 1, y - 3, 1, 2, col)
      }
    }
  }
  function bloom(x, y, col) {
    box(x, y - 3, 1, 4, '#4f8e42')
    box(x - 2, y - 1, 3, 1, '#4b9c46')
    dot(x + 1, y - 2, '#378d44')
    box(x - 2, y - 4, 5, 2, col)
    box(x - 1, y - 5, 3, 4, col)
    dot(x, y - 4, '#ffb52e')
  }
  function cushion(x, y, r, shade) {
    let v = shade
      ? ['#245f57', '#338554', '#60b84b', '#9cdb5a']
      : ['#31754b', '#60a744', '#9bc636', '#d9ec67']
    blob(x, y, r + 1, r * 0.55, v[0])
    blob(x, y - 1, r, r * 0.56, v[1])
    blob(x - 1, y - r * 0.31, r * 0.85, r * 0.46, v[2])
    for (let i = 0; i < r; i++)
      box(x - r * 0.6 + rand() * r, y - r * 0.6 + rand() * r * 0.45, 1 + rand() * 2, 1, v[3])
  }
  function flowers() {
    let colors = ['#ff8b97', '#ff758d', '#fff6c6', '#ffe047', '#fff7dd', '#f2b9fc']
    for (let i = 0; i < 130; i++) {
      let a = rand() * 12 - 0.5,
        b = rand() * 12 - 0.5,
        x = round((a - b) * 40),
        y = round((a + b) * 20)
      if (abs(a - 8) < 0.5) continue
      if (i % 3 === 0) bloom(x, y, pick(colors))
      else {
        box(x, y, 2, 2, pick(colors))
        dot(x + 5, y + 1, '#ffe777')
      }
    }
    for (let side = 0; side < 2; side++) {
      let x = -483
      while (x < 484) {
        let y = side ? rim(x) - 2 : crest(x) + 3
        if (abs(0.5 * x + y - 320) > 18 && (!side || abs(x - 178) > 16)) {
          if (rand() < 0.32) cushion(x, y, 3 + rand() * 4, rand() < 0.5)
          if (rand() < 0.27) bloom(x + 3, y + 1, pick(colors))
          if (rand() < 0.3) box(x + 1, y, 2, 1, '#fff19a')
        }
        x += 3 + floor(rand() * 6)
      }
    }
  }
  const rc = (x) => 320 - 0.5 * x + sin(x * 0.037) * 1.4 + sin(x * 0.103) * 0.75
  function river() {
    let colors = ['#247aa1', '#249fbd', '#34c4ce', '#57dcd2', '#8af0db', '#f8d477', '#d7a94a', '#699440']
    for (let x = -162; x <= 344; x++) {
      let center = rc(x),
        r = 15 + sin(x * 0.083) * 0.85 + sin(x * 0.3) * 0.38
      for (let a = -19; a <= 19; a++) {
        let y = round(center) + a
        if (y > rim(x) + 1 || y < crest(x) || abs(x * 0.5 + y - 320) >= 19.9 || abs(a) > r + 2) continue
        let d = r - abs(a),
          idx = d < -1 ? 7 : d < 0 ? 6 : d < 2 ? 5 : d < 4 ? 4 : d < 6 ? 3 : d < 9 ? 2 : d < 12 ? 1 : 0
        dot(x, y, colors[idx])
      }
      if (x % 4 === 0 && x > -137 && x < 317) {
        let v = center + rand() * 13 - 6
        box(x, v, 2 + rand() * 3, 1, pick(['#31b2c4', '#67e6db', '#8beee4', '#2aaecd']))
      }
    }
    for (let side of [-1, 1])
      for (let i = 0; i < 70; i++) {
        let x = round(-125 + rand() * 435),
          y = rc(x) + side * (14 + rand() * 2)
        if (i % 4 === 0) {
          blob(x, y, 3, 2, '#708071')
          blob(x - 1, y - 1, 2, 1, '#c5c29d')
        } else {
          for (let j = -2; j <= 2; j += 2)
            box(x + j, y - 1 - rand() * 3, 1, 4, pick(['#508c3f', '#74a93c', '#a1d449']))
          if (i % 5 === 0) box(x, y - 5, 2, 3, '#ac6542')
        }
      }
    for (let i = 0; i < 17; i++) {
      let x = round(-128 + rand() * 429),
        y = rc(x) + (rand() > 0.5 ? 1 : -1) * 8
      blob(x, y, 3, 2, '#258275')
      blob(x, y - 1, 3, 1, '#95ca58')
      dot(x + 2, y - 1, '#68d9d2')
      if (i % 3 === 0) {
        box(x - 2, y - 3, 4, 2, '#ff959a')
        box(x - 1, y - 4, 2, 2, '#fff4d6')
      }
    }
  }
  function fallTop(x, a) {
    return a < 0 ? round(467 + x * 0.5 - 2) : round(467 - x * 0.5)
  }
  function fall(a, r, h) {
    const colors = ['#1994b9', '#35bccc', '#5bdce0', '#86eae1', '#b3f4e4']
    for (let i = -r; i <= r; i++) {
      let x = a + i,
        y = fallTop(x, a),
        len = round(h * (0.82 + rand() * 0.2)),
        col = colors[round(min(4, max(0, 1.9 + i * 0.095 + sin(i * 1.63) * 1.05)))]
      for (let k = 0; k < len; k += 3) {
        let v = k / len
        g.globalAlpha = 1 - v ** 2
        box(x + v * v * (a > 0 ? 6 : -6), y + k, 1, 3, col)
      }
      g.globalAlpha = 1
      if (a < 0) box(x, y - 2, 1, 5, '#75e9dc')
      blob(x, y, 1, rand() < 0.35 ? 2 : 1, '#b5fff1')
      if (i % 2 === 0) box(x, y - 1, 1, 2, '#fffbe2')
    }
  }
  function staticLayer() {
    crags()
    grass()
    flowers()
    river()
    // The spring sits against the upper lip of the floating island.
    for (let [sx, sy, r] of [
      [327, 152, 7],
      [337, 159, 6],
      [341, 165, 4],
      [319, 150, 5],
    ]) {
      blob(sx, sy, r, r * 0.77, '#4e655c')
      blob(sx - 1, sy - 1, r - 1, r * 0.65, '#7a8872')
      blob(sx - 2, sy - 3, r * 0.72, r * 0.4, '#b0b593')
      box(sx - 3, sy - 5, 3, 2, '#ddd8af')
    }
    for (let k = 0; k < 11; k++) {
      let x = 319 + k * 1.3,
        y = 159 + k * 0.45
      blob(x, y, 2, 1, k % 3 === 0 ? '#c6fff1' : '#78ecd9')
    }
    cushion(312, 148, 6, 1)
    cushion(343, 166, 6, 0)
    // Small reflecting pool atop the second cascade.
    for (let y = -4; y <= 4; y++)
      for (let i = -13; i <= 13; i++) {
        let x = 178 + i,
          q = round(466 - x * 0.5) + y
        if (y + 4 < abs(i) * 0.25 || y > 0) continue
        dot(x, q, y < -2 ? '#eac367' : y < -1 ? '#83e9d2' : '#38b9ce')
      }
    fall(-140, 12, 149)
    fall(178, 9, 114)
    if (night) {
      g.save()
      g.globalCompositeOperation = 'source-atop'
      box(-X, -Y, W, H, '#27215763')
      g.restore()
    }
  }
  let cache = townGround.cache || (townGround.cache = {}),
    key = night ? 'moon' : 'sun'
  ctx.save()
  ctx.imageSmoothingEnabled = false
  if (!cache[key]) {
    let img =
      typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(W, H)
        : typeof document !== 'undefined'
          ? document.createElement('canvas')
          : null
    if (img) {
      img.width = W
      img.height = H
      g = img.getContext('2d')
      g.translate(X, Y)
      staticLayer()
      g = ctx
      cache[key] = img
    } else staticLayer()
  }
  if (cache[key]) ctx.drawImage(cache[key], -X, -Y)
  seed = 5639
  let wave = wet === 1 || wet === 2 ? 1.5 : 1
  for (let j = 0; j < 68; j++) {
    let x = 312 - ((j * 137.43 + t * wave * ((j % 3) + 9)) % 440),
      y = rc(x) + sin(t * 1.4 + j * 7.3) * 7
    let glow = max(0, sin(t * 2.3 + j * 1.2))
    box(x, y, 2 + glow * 4, 1, night ? '#6cb9da' : '#8ef1e5')
    if (glow > 0.95) {
      box(x + 2, y - 1, 1, 3, '#fff9cc')
      box(x + 1, y, 3, 1, '#fafff4')
    }
  }
  for (let [a, r, h] of [
    [-140, 12, 149],
    [178, 9, 114],
  ]) {
    for (let i = 0; i < 46; i++) {
      let x = a + (rand() * 2 - 1) * r,
        q = (rand() + t * (0.47 + rand() * 0.35)) % 1,
        y = fallTop(x, a)
      g.globalAlpha = (night ? 0.53 : 0.85) * (1 - q)
      box(x + q * q * (a > 0 ? 6 : -6), y + h * q, 1, 3 + rand() * 12, '#e2fffc')
    }
    for (let i = 0; i < 18; i++) {
      let x = a + (rand() * 2 - 1) * r,
        q = (rand() + t * 0.87) % 1
      g.globalAlpha = 0.84 * (1 - q)
      box(x + sin(t + i) * q * 4, fallTop(x, a) - q * 7, 1 + q, 1 + q, '#d0fff6')
    }
  }
  if (night)
    for (let i = 0; i < 45; i++) {
      let x = round(rand() * 915 - 457),
        y = (i % 2 ? rim(x) : crest(x)) - 8 + 4 * sin(i * 6 + t)
      g.globalAlpha = 0.58 + 0.39 * sin(i + t * 3)
      box(x + sin(t + i) * 4, y, 2, 2, '#ffeda5')
    }
  ctx.restore()
}
