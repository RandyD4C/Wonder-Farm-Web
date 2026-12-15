// Cloud bazaar. Transparent 194 × 84 canvas. The caller clears the previous frame.
function marketArt(ctx, t = 0, mode = 'shop') {
  const { sin, cos, round, floor, sqrt } = Math
  const K = '#352340',
    B = '#713842',
    D = '#ad4939',
    S = '#e27636',
    O = '#ffa326',
    Y = '#ffd24c',
    L = '#fff39a',
    W = '#fffef1',
    V = '#ffe7ad',
    P = '#ff7882',
    F = '#ffbcab',
    R = '#e7374c',
    A = '#a32b4b'
  const T = '#14506a',
    J = '#127981',
    G = '#22b9ad',
    M = '#75ebcb',
    U = '#80c4f2',
    I = '#d0fbff'
  const gold = mode === 'topup',
    box = mode === 'owned'
  const r = (x, y, w, h, c) => {
    ctx.fillStyle = c
    ctx.fillRect(round(x), round(y), w, h)
  }
  const d = (x, y, c) => r(x, y, 1, 1, c)
  const q = (x, y, w, h, c) => r(x - w, y, 2 * w + 1, h, c)
  function e(x, y, w, h, c) {
    for (let j = -h; j <= h; j++) q(x, y + j, round(w * sqrt(1 - (j * j) / (h + 0.34) ** 2)), 1, c)
  }
  function line(x, y, a, b, c) {
    const n = Math.max(1, Math.abs(a - x), Math.abs(b - y))
    for (let i = 0; i <= n; i++) d(x + ((a - x) * i) / n, y + ((b - y) * i) / n, c)
  }
  function shine(x, y, size, j) {
    let a = cos(t * 4 + j),
      h = round((size * (a + 1)) / 2)
    if (h < 1) return
    q(x, y, Math.max(1, h - 1), 1, Y)
    r(x, y - h, 1, h * 2 + 1, Y)
    if (h >= 3) {
      q(x, y - 1, 1, 3, L)
      q(x, y, h - 2, 1, W)
      r(x, y - h + 1, 1, 2 * h - 1, W)
    } else d(x, y, W)
  }
  function cloud(x, y, k) {
    ctx.save()
    ctx.globalAlpha *= 0.5
    for (let n = 0; n < 2; n++) {
      let z = y + n * 2,
        col = n ? I : '#82d6ea'
      r(x - k, z, 2 * k + 1, 3, col)
      r(x - k + 2, z + 3, 2 * k - 3, 1, col)
      r(x - k + 3, z - 2, k + 2, 2, col)
      q(x + 2, z - 5, 4, 5, col)
      q(x + 2, z - 6, 2, 1, col)
      r(x + 6, z - 2, k - 8, 2, col)
    }
    ctx.restore()
  }
  function coin(x, y, k) {
    let w = round(1 + Math.abs(cos(t * 2.1 + k)) * 4)
    e(x, y, w, 6, K)
    e(x, y, w - 1, 5, D)
    q(x, y - 1, w - 1, 5, O)
    if (w > 1) {
      e(x, y - 1, w - 1, 4, Y)
      q(x, y - 5, w - 2, 1, L)
      e(x, y - 1, w - 2, 3, S)
      e(x, y, w - 2, 2, O)
      r(x, y - 3, 1, 5, L)
      r(x - w + 1, y - 3, 1, 3, W)
    }
  }
  function jewel(x, y, w) {
    // Eight-cut blue crystal.
    const height = round(0.89 * w),
      cap = round(w * 0.48)
    for (let j = -cap; j <= height; j++) {
      let a = j < 0 ? w + j : round((w * (height - j)) / height),
        b = round(a * (j < 0 ? 0.48 - (0.42 * j) / cap : 0.43))
      q(x, y + j, a, 1, K)
      if (j === -cap || a < 1) continue
      q(x, y + j, a - 1, 1, j < 0 ? '#2b85eb' : '#4748ae')
      r(x - a + 1, y + j, a, 1, j < 0 ? '#61e8ff' : '#287eed')
      if (b) q(x, y + j, b - 1, 1, j < 0 ? I : j > height * 0.58 ? '#2b85eb' : '#21d4fc')
      if (j === 0) q(x, y + j, a - 1, 1, '#7cf7ff')
      if (j > 0 && j < height * 0.8) d(x - b, y + j, I)
    }
    r(x - round(w * 0.5), y - 2, 3, 1, W)
    d(x - round(w * 0.5) + 1, y - 3, W)
  }
  function pennants(x, y, dir, n) {
    let at = (i) => y - round(i * 0.25) + round(sin(i * 0.078 + t * 2) * 1.2 + sin(i * 0.068) * 3)
    for (let i = 0; i <= n; i++) d(x + dir * i, at(i), L)
    for (let u = 6; u < n - 3; u += 10) {
      let k = floor(u / 10),
        c = [R, Y, G, P][k],
        p = [P, L, M, V][k]
      let h = at(u) + 1,
        tilt = round(sin(t * 3 + u) * 1.7)
      for (let j = 0; j < 7; j++) {
        let m = 3 - floor(j * 0.5),
          a = x + dir * u + round((j * tilt) / 6)
        q(a, h + j, m, 1, c)
        d(a - dir * m, h + j, p)
      }
    }
  }
  ctx.save()
  ctx.imageSmoothingEnabled = false
  cloud(40 + round(cos(t * 0.78) * 4), 58, 14)
  cloud(170 + round(sin(t * 0.68) * 5), 59, 17)
  cloud(47 + round(sin(t * 0.63) * 3), 26, 11)
  pennants(68, 13, -1, 43)
  pennants(155, 13, 1, 37)
  coin(30, 38 + round(sin(t * 2.8) * 2.8), 0.2)
  coin(186, 27 + round(cos(t * 2.35) * 2.4), 1.3)
  for (let z of [
    [24, 26, 3, 3],
    [30, 50, 2, 5],
    [54, 20, 4, 0],
    [54, 36, 2, 3],
    [43, 66, 3, 1],
    [57, 74, 4, 5],
    [77, 4, 2, 4],
    [163, 12, 2, 4],
    [190, 43, 4, 3],
    [173, 26, 3, 1],
    [169, 71, 4, 1],
    [182, 63, 2, 5],
  ])
    shine(...z)
  ctx.translate(111, round(1.45 * sin(t * 2.55)))
  // Three overlapping pinions on each side of the stall.
  for (let dir of [-1, 1]) {
    ctx.save()
    ctx.scale(dir, 1)
    let flap = round(sin(t * 5.1) * 4)
    for (let j = 2; j >= 0; j--) {
      let reach = 29 - j * 6,
        lift = 20 - j * 9 + flap
      for (let i = 0; i <= reach; i++) {
        let x = 40 + i,
          f = i / reach,
          y = round(56 + j * 5 - f ** 1.65 * lift)
        let h = round(2 + (1 - f) * 6 + sin(f * Math.PI) * 2)
        r(x, y - 1, 1, h + 2, T)
        if (i === reach) continue
        r(x, y, 1, h, U)
        r(x, y, 1, h - 2, j ? I : W)
        if (j && h >= 4) r(x, y, 1, h - 4, W)
      }
    }
    ctx.restore()
  }
  // Warm wood posts, turquoise niche, hanging lamps.
  q(0, 16, 44, 49, K)
  q(0, 19, 43, 46, B)
  q(0, 23, 37, 40, T)
  q(0, 32, 36, 31, '#1e6c7f')
  q(0, 43, 36, 18, J)
  q(0, 54, 36, 9, G)
  for (let dir of [-1, 1]) {
    ctx.save()
    ctx.scale(dir, 1)
    r(39, 23, 4, 40, S)
    r(39, 23, 2, 40, O)
    r(38, 26, 6, 5, B)
    r(38, 27, 6, 2, Y)
    d(39, 27, W)
    r(32, 23, 1, 7, K)
    q(32, 29, 2, 2, B)
    q(32, 31, 3, 7, A)
    q(32, 32, 4, 5, B)
    q(32, 32, 3, 5, R)
    q(32, 31, 2, 7, P)
    r(30, 32, 2, 4, V)
    d(31, 32, W)
    q(32, 38, 2, 1, K)
    r(32, 39, 1, 2, Y)
    q(32 + round(sin(t * 3) * 0.65), 41, 1, 2, O)
    ctx.restore()
  }
  // Broad striped canopy, scalloped hems and brass finials.
  for (let i = 0; i < 11; i++) {
    let w = 40 + i
    q(0, 6 + i, w, 1, K)
    if (!i) continue
    for (let j = 0; j < 9; j++) {
      let x = round((j * (2 * w - 1)) / 9),
        z = round(((j + 1) * (2 * w - 1)) / 9)
      r(
        1 - w + x,
        6 + i,
        z - x,
        1,
        j % 2 ? (i < 4 ? W : i < 9 ? '#fff0c6' : V) : i < 4 ? '#ff8780' : i < 9 ? '#ff535c' : R,
      )
      if (i > 3 && j % 2 === 0) r(2 - w + x, 6 + i, 1, 1, '#ff8984')
    }
  }
  q(0, 17, 50, 1, K)
  for (let j = 0; j < 9; j++) {
    let x = -44 + j * 11,
      a = j % 2
    q(x, 18, 5, 5, K)
    q(x, 23, 4, 1, K)
    q(x, 24, 3, 1, K)
    q(x, 18, 4, 5, a ? '#eea458' : A)
    q(x, 23, 3, 1, a ? '#eea458' : A)
    q(x, 18, 4, 3, a ? V : R)
    q(x, 21, 3, 1, a ? V : R)
    q(x, 18, 4, 1, a ? W : '#ff7973')
    r(x - 3, 19, 2, 2, a ? W : F)
  }
  for (let x of [-41, 41]) {
    e(x, 6, 3, 3, K)
    e(x, 6, 2, 2, O)
    q(x, 5, 1, 2, Y)
    d(x - 1, 5, W)
  }
  // Cat keeper.
  const bob = round(1.1 * sin(t * 3.5)),
    blink = t % 3.6 > 3.44
  q(0, 50, 14, 15, K)
  q(0, 50, 13, 15, O)
  q(0, 51, 10, 15, W)
  q(0, 55, 13, 6, T)
  q(0, 57, 12, 3, G)
  q(0, 58, 9, 2, M)
  ctx.save()
  ctx.translate(0, bob)
  for (let dir of [-1, 1]) {
    ctx.save()
    ctx.scale(dir, 1)
    for (let i = 0; i < 15; i++) {
      let l = 16 - i,
        h = 18 + floor(i / 6)
      r(l, 22 + i, h - l + 1, 1, K)
      if (!i) continue
      r(l + 1, 22 + i, h - l - 1, 1, i === 1 ? L : O)
      if (i >= 4) {
        r(l + 3, 22 + i, h - l - 4, 1, D)
        r(l + 4, 22 + i, h - l - 5, 1, P)
      }
    }
    ctx.restore()
  }
  let half = [
    7, 11, 14, 16, 17, 18, 19, 19, 20, 20, 21, 21, 21, 22, 22, 22, 22, 22, 22, 21, 21, 20, 19, 18, 16, 14, 11,
    8,
  ]
  for (let i = 0; i < half.length; i++) {
    let w = half[i],
      y = 29 + i
    q(0, y, w, 1, K)
    if (!i || i === 27) continue
    q(0, y, w - 1, 1, i < 3 ? '#ffc95a' : i < 16 ? O : i < 24 ? W : i < 26 ? V : '#f2ad69')
    if (i >= 7 && i < 16) q(0, y, [1, 2, 2, 3, 4, 5, 7, 9, 16][i - 7], 1, W)
  }
  for (let dir of [-1, 1]) {
    ctx.save()
    ctx.scale(dir, 1)
    r(4, 30, 3, 4, S)
    r(5, 34, 1, 1, D)
    r(17, 37, 3, 2, S)
    r(19, 41, 2, 2, S)
    r(8, 35, 4, 1, '#ffe799')
    r(9, 34, 2, 1, '#ffe799')
    if (blink) {
      q(10, 42, 3, 2, K)
      r(6, 43, 1, 2, K)
      r(14, 43, 1, 2, K)
    } else {
      q(10, 38, 2, 9, K)
      q(10, 39, 3, 7, K)
      r(8, 43, 5, 2, '#79434a')
      r(9, 45, 3, 1, '#b56247')
      r(dir === 1 ? 8 : 10, 39, 3, 3, W)
      d(dir === 1 ? 12 : 8, 43, I)
    }
    q(15, 47, 3, 2, '#ffb2a0')
    q(15, 46, 2, 1, F)
    r(15, 47, 2, 1, P)
    line(19, 46, 25, 44, B)
    line(19, 49, 25, 50, B)
    d(1, 47, K)
    r(2, 48, 2, 1, K)
    d(4, 47, K)
    ctx.restore()
  }
  q(0, 30, 1, 5, S)
  d(0, 35, D)
  q(0, 44, 2, 1, B)
  q(0, 45, 1, 1, B)
  d(0, 44, P)
  d(0, 46, K)
  q(0, 49, 2, 2, K)
  q(0, 51, 1, 1, K)
  q(0, 50, 1, 1, P)
  d(0, 49, R)
  e(0, 59, 3, 3, B)
  e(0, 59, 2, 2, Y)
  r(-1, 58, 2, 1, W)
  d(0, 60, D)
  ctx.restore()
  // A waving paw with little pink pads.
  let wave = sin(t * 5.5),
    p = -23 + round(wave * 2),
    a = 53 + round(2 * sin(t * 3.5))
  e(-19, 59, 7, 6, K)
  e(-19, 59, 6, 5, O)
  e(p, a, 6, 7, K)
  e(p, a, 5, 6, V)
  e(p, a - 1, 5, 5, W)
  for (let j = -1; j <= 1; j++) r(p + j * 3 - 1, a - 4 + Math.abs(j), 2, 2, P)
  q(p, a + 1, 2, 2, P)
  q(p, a, 1, 1, P)
  // Teal counter, gold piping and an enamel brooch.
  q(0, 62, 47, 6, K)
  q(0, 63, 46, 4, D)
  q(0, 63, 46, 2, Y)
  q(0, 63, 45, 1, L)
  q(0, 68, 43, 6, K)
  q(0, 74, 40, 2, K)
  q(0, 76, 36, 1, K)
  q(0, 68, 42, 5, B)
  q(0, 69, 41, 3, S)
  q(0, 73, 39, 2, D)
  q(0, 68, 35, 7, T)
  q(0, 69, 33, 5, J)
  q(0, 69, 32, 2, G)
  for (let x of [-39, -30, -22, 22, 30, 39]) {
    q(x, 71, 1, 1, Y)
    r(x, 70, 1, 3, Y)
    d(x, 71, W)
  }
  for (let j = 0; j < 13; j++) {
    let w = 16 - floor(j * 1.15)
    q(0, 66 + j, w, 1, j < 11 ? K : B)
    q(0, 66 + j, w - 1, 1, j < 11 ? Y : O)
    if (j < 11) q(0, 66 + j, w - 3, 1, j < 2 ? T : J)
  }
  jewel(0, 69, 7)
  // Gems and stacks of shining coins.
  for (let [x, h] of [
    [-38, 3],
    [-31, 2],
    [37, 4],
    [31, 2],
    [42, 1],
  ]) {
    for (let j = 0; j < h; j++) {
      let y = 62 - j * 3
      q(x, y - 2, 5, 3, B)
      q(x, y - 3, 4, 1, B)
      q(x, y - 2, 4, 2, O)
      q(x, y - 2, 3, 1, Y)
      r(x - 3, y - 2, 2, 2, L)
      d(x - 2, y - 2, W)
      d(x + 3, y - 1, S)
    }
  }
  let h = round(sin(t * 3.2) * 1.5)
  if (box) {
    r(22, 46, 18, 17, K)
    r(23, 48, 16, 14, A)
    r(24, 50, 14, 11, R)
    r(24, 50, 2, 11, P)
    r(21, 46, 20, 5, B)
    r(22, 47, 18, 3, P)
    r(29, 47, 4, 15, Y)
    r(29, 47, 1, 14, L)
    for (let x of [27, 35]) {
      e(x, 44, 4, 2, B)
      e(x, 44, 3, 1, Y)
      d(x, 44, R)
    }
    q(31, 45, 2, 3, Y)
  } else jewel(gold ? 32 : 30, 50 + h, gold ? 13 : 10)
  if (gold) jewel(-35, 45 - h, 8)
  e(12, 62, 6, 4, K)
  e(12, 62, 5, 3, V)
  e(12, 61, 5, 2, W)
  for (let x of [10, 14]) r(x, 63, 1, 2, '#d68160')
  shine(23, 45 + h, 4, 1.3)
  shine(-40, 52, 3, 5)
  shine(4, 68, 2, 0.4)
  shine(-25, 10, 2, 2.8)
  ctx.restore()
}
