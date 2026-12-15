function diamondArt(ctx, t = 0, tier = 0) {
  const K = '#34243f',
    D = '#66344a',
    T = '#ac5138',
    O = '#f18b32',
    Y = '#ffcf42',
    L = '#fff18b',
    W = '#fffef5'
  const B = '#252863',
    I = '#4037a8',
    Q = '#2661e7',
    V = '#189dff',
    A = '#23daff',
    F = '#91fcff',
    H = '#e2fffe'
  const { round, sin, cos, min, max } = Math
  let g = ctx
  function p(x, y, w, h, c) {
    g.fillStyle = c
    g.fillRect(round(x), round(y), round(w), round(h))
  }
  function oval(x, y, w, h, c) {
    for (let j = -h; j <= h; j++) {
      let dx = round(w * Math.sqrt(1 - (j / (h + 0.14)) ** 2))
      p(x - dx, y + j, dx * 2 + 1, 1, c)
    }
  }
  function poly(c, ...pts) {
    let a = 100,
      b = -100
    for (let i = 1; i < pts.length; i += 2) {
      a = min(a, pts[i])
      b = max(b, pts[i])
    }
    g.fillStyle = c
    for (let y = Math.ceil(a); y <= b; y++) {
      let lo = 100,
        hi = -100
      for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
        let y1 = pts[i + 1],
          y2 = pts[j + 1]
        if (y < min(y1, y2) || y > max(y1, y2)) continue
        if (y1 === y2) {
          lo = min(lo, pts[i], pts[j])
          hi = max(hi, pts[i], pts[j])
          continue
        }
        let x = pts[i] + ((pts[j] - pts[i]) * (y - y1)) / (y2 - y1)
        lo = min(lo, x)
        hi = max(hi, x)
      }
      if (lo <= hi) g.fillRect(round(lo), y, round(hi) - round(lo) + 1, 1)
    }
  }
  function gem(x, y, r, a = 0) {
    const dx = (cos(a) * r) / 32,
      dy = (sin(a) * r) / 32
    function facet(c, ...v) {
      for (let i = 0; i < v.length; i += 2) {
        let u = v[i],
          w = v[i + 1]
        v[i] = round(x + dx * u - dy * w)
        v[i + 1] = round(y + dy * u + dx * w)
      }
      poly(c, ...v)
    }
    if (r < 25) {
      let corners = [
        [-18, -19],
        [18, -19],
        [30, -5],
        [0, 23],
        [-30, -5],
      ]
      let shape = corners.map(([u, w]) => [round(x + dx * u - dy * w), round(y + dy * u + dx * w)])
      for (let i = 0; i < 5; i++) {
        let [x0, y0] = shape[i],
          [x1, y1] = shape[(i + 1) % 5],
          n = max(1, Math.abs(x1 - x0), Math.abs(y1 - y0))
        for (let j = 0; j <= n; j++) p(x0 + ((x1 - x0) * j) / n - 1, y0 + ((y1 - y0) * j) / n - 1, 3, 3, B)
      }
    }
    facet(B, -19, -21, 19, -21, 33, -5, 1, 26, -1, 26, -33, -5)
    facet(Q, -18, -19, 18, -19, 30, -5, 0, 23, -30, -5)
    facet(I, 30, -5, 0, 23, 15, -5)
    facet(V, -30, -5, -14, -5, 0, 23)
    facet(A, -30, -5, -22, -5, -3, 18)
    facet(A, -15, -5, 14, -5, 0, 21)
    facet(V, -7, 10, 14, -5, 0, 21)
    facet(Q, 13, -3, 3, 10, 0, 21)
    facet(F, -15, -5, -6, -5, -1, 4, -8, 9)
    facet(H, -15, -5, -12, -5, -6, 9)
    facet(F, 4, -5, 7, -5, -2, 4, -4, 2)
    facet(V, 20, 0, 24, -5, 29, -5, 1, 20)
    facet(F, -30, -5, -18, -19, -14, -5)
    facet(A, -14, -5, -18, -19, 0, -19)
    facet(F, -14, -5, 0, -19, 14, -5)
    facet(H, -14, -5, 0, -19, -5, -5)
    facet(V, 0, -19, 18, -19, 14, -5)
    facet(A, 18, -19, 30, -5, 14, -5)
    facet(F, 18, -19, 24, -12, 16, -12)
    facet(H, -18, -19, 18, -19, 14, -17, -20, -17)
    facet(H, -30, -5, -25, -7, 13, -6, 21, -5)
    if (r > 13) {
      facet(W, -25, -9, -17, -17, -12, -17, -19, -9)
      facet(W, 9, 0, 10, -2, 12, -2, 11, 0)
    }
  }
  function pile() {
    gem(32, 26, 15, -0.37)
    gem(64, 28, 17, 0.34)
    gem(47, 22, 21, -0.1)
    gem(24, 35, 17, -0.4)
    gem(66, 40, 19, 0.49)
    gem(44, 36, 21, 0.13)
    gem(21, 49, 11, 0.4)
    gem(80, 51, 9, -0.2)
  }
  function purse() {
    const plum = '#863d42',
      sand = '#f7b85e',
      pale = '#ffe197'
    oval(46, 51, 30, 6, K)
    poly(K, 22, 19, 66, 19, 75, 36, 76, 48, 65, 56, 25, 56, 15, 48, 15, 36)
    poly(plum, 24, 19, 65, 19, 73, 36, 74, 47, 64, 55, 26, 55, 17, 47, 17, 36)
    poly(T, 24, 20, 65, 20, 71, 36, 69, 47, 58, 54, 26, 54, 17, 45, 17, 36)
    poly('#dd8243', 26, 21, 61, 21, 66, 34, 63, 46, 55, 53, 29, 53, 18, 44, 18, 36)
    oval(41, 40, 21, 12, sand)
    poly(sand, 31, 21, 54, 21, 60, 36, 19, 39)
    oval(38, 41, 16, 10, pale)
    poly(sand, 23, 33, 39, 25, 47, 31, 30, 42)
    for (let [u, v] of [
      [19, 43],
      [27, 47],
      [53, 45],
      [62, 39],
      [51, 50],
      [64, 33],
      [22, 38],
    ]) {
      p(u, v, 2, 1, '#bf653e')
      p(u + 2, v + 1, 2, 1, pale)
    }
    oval(45, 21, 28, 8, K)
    oval(45, 21, 26, 6, D)
    gem(32, 17, 13, -0.35)
    gem(60, 17, 14, 0.28)
    gem(46, 14, 17, 0.08)
    for (let x = 18; x <= 72; x++) {
      let u = (x - 45) / 27,
        j = round(23 - 5 * u * u)
      p(x, j, 1, 8, K)
      p(x, j + 1, 1, 5, x < 55 ? sand : T)
      if (x < 52) p(x, j + 1, 1, 1, pale)
      p(x, j + 4, 1, 1, plum)
      p(x, j + 5, 1, 2, x < 60 ? Y : O)
      if (x % 7 === 0) p(x, j + 2, 1, 2, T)
    }
    for (let [x, y] of [
      [39, 41],
      [62, 26],
    ]) {
      let r = x === 39 ? 10 : 5
      oval(x, y, r, r - 1, D)
      oval(x, y, r - 1, r - 2, O)
      oval(x, y - 1, r - 2, r - 3, Y)
      p(x - 3, y - r + 2, 5, 1, L)
    }
    gem(39, 40, 7)
    poly(D, 65, 26, 70, 28, 71, 36, 64, 36)
    p(67, 29, 2, 6, O)
    p(65, 34, 3, 2, Y)
    gem(70, 48, 14, 0.25)
    gem(82, 53, 8, -0.21)
    gem(14, 51, 9, -0.34)
  }
  function chest(royal) {
    const mid = royal ? '#774dd4' : '#ce4543',
      dark = royal ? '#412465' : '#832840',
      lit = royal ? '#aa85ff' : '#fa8549'
    const a = royal ? 12 : 15,
      b = 92 - a
    if (royal)
      for (let s of [-1, 1]) {
        let x = 46 + 41 * s
        poly(B, x - 3 * s, 39, x - 5 * s, 29, x + 4 * s, 22, x + 3 * s, 32)
        poly(H, x - 4 * s, 31, x + 3 * s, 25, x + 2 * s, 31, x - 3 * s, 37)
        poly(B, x - 3 * s, 42, x - 5 * s, 34, x + 5 * s, 30, x + 3 * s, 37)
        poly(F, x - 3 * s, 40, x - 4 * s, 35, x + 3 * s, 32, x + 2 * s, 36)
        poly(W, x - 3 * s, 37, x - 4 * s, 35, x + 3 * s, 32)
      }
    function board(x, y, w, h, edge, fill, r = 2) {
      p(x + r, y, w - 2 * r, h, edge)
      p(x, y + r, w, h - 2 * r, edge)
      p(x + 1, y + 1, w - 2, h - 2, edge)
      p(x + 2, y + 2, w - 4, h - 4, fill)
    }
    board(a + 1, 8, b - a - 1, 30, K, T, 4)
    p(a + 4, 10, b - a - 7, 3, Y)
    p(a + 5, 10, b - a - 11, 1, L)
    board(a + 5, 13, b - a - 9, 24, D, dark)
    p(a + 9, 17, b - a - 17, 16, royal ? '#281d56' : '#4a2439')
    for (let x of [a + 4, b - 10]) {
      p(x, 8, 7, 22, K)
      p(x + 1, 9, 5, 21, O)
      p(x + 1, 10, 4, 20, Y)
      p(x + 1, 10, 2, 10, L)
    }
    p(a, 25, b - a + 1, 12, K)
    p(a + 2, 27, b - a - 3, 9, O)
    gem(27, 25, 12, -0.32)
    gem(62, 24, 13, 0.18)
    gem(46, 19, royal ? 18 : 16, 0.02)
    gem(a + 7, 30, 10, -0.28)
    gem(34, 31, 13, 0.38)
    gem(57, 30, 11, -0.4)
    gem(b - 7, 30, 10, 0.48)
    for (let x of [a + 3, b - 11]) {
      p(x, 52, 9, 6, K)
      p(x + 2, 53, 5, 4, T)
    }
    board(a, 34, b - a + 1, 22, K, dark)
    for (let j of [36, 43, 50]) {
      p(a + 2, j, b - a - 3, 4, mid)
      p(a + 2, j, b - a - 3, 1, lit)
      for (let x of [a + 13, b - 19]) p(x, j + 2, 5, 1, dark)
    }
    for (let x of [a, b - 8]) {
      p(x, 33, 9, 22, K)
      p(x + 1, 34, 7, 20, T)
      p(x + 2, 35, 5, 18, O)
      p(x + 2, 37, 3, 15, Y)
      p(x + 1, 37, 1, 14, L)
      p(x + 2, 44, 5, 2, T)
      p(x + 2, 44, 4, 1, L)
    }
    board(a - 1, 32, b - a + 3, 7, K, O)
    p(a + 1, 34, b - a - 1, 2, Y)
    p(a + 2, 33, b - a - 4, 1, L)
    for (let x of [a + 4, b - 5])
      for (let y of [34, 49]) {
        p(x - 1, y, 3, 3, T)
        p(x - 1, y, 2, 2, L)
        p(x - 1, y, 1, 1, W)
      }
    if (royal) {
      for (let s of [-1, 1]) {
        const x = 46 + 25 * s
        poly(T, x, 39, x, 51, 46 + 9 * s, 47, 46 + 7 * s, 39)
        poly(Y, x, 39, x, 43, 46 + 10 * s, 46, 46 + 7 * s, 39)
        poly(L, x, 39, 46 + 12 * s, 41, 46 + 11 * s, 43)
        gem(x - 2 * s, 42, 5)
      }
      poly(K, 46, 29, 59, 39, 46, 54, 33, 39)
      poly(O, 46, 31, 57, 39, 46, 52, 35, 39)
      poly(Y, 46, 31, 56, 39, 46, 49, 35, 39)
      poly(L, 46, 31, 46, 39, 35, 39)
      poly(D, 46, 33, 54, 39, 46, 49, 38, 39)
      poly('#d52053', 46, 35, 52, 39, 46, 47, 40, 39)
      poly('#ff6179', 46, 35, 52, 39, 40, 39)
      p(44, 37, 3, 2, W)
      p(45, 36, 2, 1, W)
    } else {
      board(38, 31, 17, 17, K, O, 3)
      p(40, 33, 13, 11, Y)
      p(40, 33, 13, 2, L)
      oval(46, 38, 3, 3, K)
      p(44, 40, 5, 4, D)
      p(45, 39, 3, 4, K)
    }
    gem(a - 2, 50, 10, -0.35)
    gem(b, 50, 11, 0.34)
    gem(b + 7, 54, 7, 0.06)
    if (royal) {
      for (let [x, y] of [
        [34, 5],
        [46, 2],
        [58, 5],
      ]) {
        oval(x, y, 2, 2, K)
        oval(x, y, 1, 1, L)
        p(x, y - 1, 1, 1, W)
      }
      poly(K, 33, 6, 40, 9, 46, 3, 52, 9, 59, 6, 56, 15, 36, 15)
      poly(O, 34, 7, 40, 11, 46, 4, 52, 11, 58, 7, 55, 14, 37, 14)
      poly(Y, 39, 12, 46, 4, 53, 12)
      poly(L, 39, 12, 46, 4, 45, 12)
      p(37, 13, 19, 2, T)
      p(37, 12, 19, 1, L)
      p(44, 9, 5, 4, D)
      p(45, 9, 3, 3, '#ff405e')
      p(45, 9, 1, 2, W)
      p(39, 11, 2, 1, W)
      p(52, 11, 2, 1, W)
    }
  }
  function paint() {
    if (tier === 0) {
      gem(47, 28, 37)
      return
    }
    oval(47, 55, 37, 5, '#8f4a5f24')
    oval(46, 55, 30, 3, '#82465430')
    if (tier === 1) pile()
    else if (tier === 2) purse()
    else chest(tier === 4)
  }
  ctx.save()
  ctx.imageSmoothingEnabled = false
  const cache = diamondArt.sprites || (diamondArt.sprites = [])
  if (!cache[tier]) {
    const layer =
      ctx.canvas.ownerDocument?.createElement('canvas') ||
      (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(94, 62) : null)
    if (layer) {
      layer.width = 94
      layer.height = 62
      g = layer.getContext('2d')
      paint()
      cache[tier] = layer
      g = ctx
    }
  }
  if (!tier) ctx.translate(0, round(1.25 * sin(t * 2.4)))
  if (cache[tier]) ctx.drawImage(cache[tier], 0, 0)
  else paint()
  function shine(x, y, phase, outer = '#ef9e29') {
    let r = round(4.6 * max(0, sin(t * 3.3 + phase)))
    if (r === 0) return
    p(x - r + 1, y, 2 * r - 1, 1, outer)
    p(x, y - r, 1, 2 * r + 1, outer)
    if (r >= 3) p(x - 1, y - 1, 3, 3, outer)
    if (r === 5) {
      p(x - 2, y - 1, 5, 3, outer)
      p(x - 1, y - 2, 3, 5, outer)
    }
    if (r > 1) {
      p(x - r + 2, y, 2 * r - 3, 1, W)
      p(x, y - r + 1, 1, 2 * r - 1, W)
    }
    if (r === 5) p(x - 1, y - 1, 3, 3, W)
  }
  const coords = [
    [
      [22, 16],
      [76, 24],
      [43, 46],
    ],
    [
      [34, 16],
      [57, 32],
      [19, 46],
    ],
    [
      [32, 14],
      [68, 42],
      [43, 37],
    ],
    [
      [32, 19],
      [58, 30],
      [65, 36],
    ],
    [
      [41, 18],
      [67, 25],
      [45, 39],
    ],
  ][tier]
  coords.forEach(([x, y], i) => shine(x, y, 1.2 + i * 2.1, i === 2 ? L : F))
  if (tier) {
    shine(8, 14, 1.42)
    shine(84, 10, 3.08)
    shine(88, 22, 0.2)
    shine(8, 39, 4.7)
  }
  ctx.restore()
}
