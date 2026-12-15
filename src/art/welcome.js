// The sunrise island. The opaque landscape is tiled once, with the weather and mill above it.
function welcomeArt(ctx, t = 0) {
  const { sin, cos, PI, sqrt, min, max, round, floor, abs } = Math,
    W = 420,
    H = 294
  let g = ctx,
    seed = 3512
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const rand = (a, b) => floor(a + (1 + b - a) * rnd()),
    one = (a) => a[floor(rnd() * a.length)]
  const ink = '#473044',
    bark = '#783742',
    wood = '#a95836',
    honey = '#ffbd51',
    cream = '#fff4bf',
    white = '#fffef1'
  const b = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(round(x), round(y), round(w), round(h))
  }
  const dot = (x, y, c) => b(x, y, 1, 1, c)
  function l(x, y, X, Y, c, w = 1) {
    let n = max(1, round(max(abs(X - x), abs(Y - y))))
    for (let i = 0; i <= n; i++) b(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, w, w, c)
  }
  function o(x, y, rx, ry, c) {
    ry = max(1, round(ry))
    for (let i = -ry; i <= ry; i++) {
      let a = round(rx * sqrt(1 - (i / (ry + 0.25)) ** 2))
      b(x - a, y + i, a * 2 + 1, 1, c)
    }
  }
  function poly(P, c) {
    let ys = P.map((p) => p[1])
    for (let y = round(min(...ys)); y <= round(max(...ys)); y++) {
      let xs = []
      for (let i = 0; i < P.length; i++) {
        let [a, u] = P[i],
          [z, v] = P[(i + 1) % P.length]
        if (u !== v && y >= min(u, v) && y <= max(u, v)) xs.push(round(a + ((z - a) * (y - u)) / (v - u)))
      }
      if (xs.length) b(min(...xs), y, max(...xs) - min(...xs) + 1, 1, c)
    }
  }
  function spark(x, y, r, c) {
    b(x - r, y, 2 * r + 1, 1, c)
    b(x, y - r, 1, 2 * r + 1, c)
  }
  const forest = ['#204656', '#216057', '#18835d', '#32aa5a', '#63c857', '#a8de55', '#ecf48a']
  const hedge = ['#24544c', '#317748', '#4b9842', '#76b941', '#a2d645', '#cdef62', '#f6ff8a']
  const cherry = ['#793a58', '#a64169', '#d24c6e', '#f27188', '#ff96a2', '#ffc4bf', '#ffeedb']
  const back = (x) => round(102 + 62 * (1 - sqrt(max(0, 1 - ((x - 210) / 205) ** 2))) + sin(x * 0.105) * 3)
  const edge = (x) =>
    round(
      161 +
        57 * sqrt(max(0, 1 - ((x - 210) / 205) ** 2)) +
        sin(x * 0.058) * 3 +
        sin(x * 0.18) * 1.2 +
        sin(x * 0.46) * 0.7,
    )
  function grass(x, y, shaded = false) {
    const a = shaded ? '#22834f' : '#65a439',
      d = shaded ? '#79c85b' : '#ddf96c'
    b(x - 2, y, 5, 1, a)
    b(x - 2, y - 1, 2, 1, d)
    b(x, y - 2, 1, 3, a)
    b(x + 2, y - 2, 2, 1, d)
  }
  function foliage(x, y, r, p) {
    // Overlapping crowns, lit from the top left.
    o(x, y, r, 0.77 * r, p[0])
    o(x - 1, y - 1, r - 1, 0.77 * r, p[1])
    o(x - 1, y - 0.16 * r, r * 0.96, r * 0.66, p[2])
    o(x - 0.12 * r, y - r * 0.33, r * 0.83, r * 0.56, p[3])
    o(x - 0.19 * r, y - 0.55 * r, r * 0.69, r * 0.4, p[4])
    for (let j = 0; j < r * 1.35; j++) {
      let a = (2 * PI * j) / (1.35 * r),
        u = sin(a),
        v = cos(a),
        q = round(r * (0.12 + rnd() * 0.16))
      let k = min(5, max(0, round(2.4 - u * 0.76 - v * 1.85 + rnd() * 0.6)))
      o(x + u * r * 0.83, y + v * r * 0.69 - r * 0.07, q, q * 0.68, p[max(0, k - 1)])
      o(x + u * r * 0.83 - 1, y + v * r * 0.69 - r * 0.07 - 1, q, q * 0.6, p[k])
    }
    for (let j = 0; j < r * r * 0.29; j++) {
      const a = 6.28 * rnd(),
        f = sqrt(rnd()),
        u = cos(a) * f,
        v = sin(a) * f
      const X = x + u * r * 0.92,
        Y = y - 0.08 * r + v * r * 0.71
      const k = max(1, min(6, round(3.05 - u * 0.81 - v * 2.03 + rnd() * 2.1 - 0.83)))
      b(X - 2, Y, rand(2, 5), 1, p[k])
      b(X, Y - 1, rand(1, 3), 2, p[k])
      if (rnd() < 0.24) dot(X - 3, Y + 2, p[k])
    }
    if (p === cherry)
      for (let j = 0; j < r * 0.4; j++) {
        let X = x - r * 0.73 + rnd() * r * 1.1,
          Y = y - r * 0.73 + rnd() * r * 0.58
        spark(X, Y, 1, cream)
        dot(X, Y, '#ff9b83')
      }
  }
  function trunk(x, y, r, p) {
    if (x < 350) {
      o(x + 5, y, r * 1.2, 9, '#5eaa47')
      o(x, y, r * 0.7, 5, '#36864e')
    } else {
      o(x - 4, y + 2, r * 0.54, 4, '#5eaa47')
      o(x - 3, y + 1, r * 0.39, 3, '#36864e')
    }
    g.save()
    g.translate(x, y)
    g.scale(r / 43, r / 43)
    const branch = [
      [
        [-3, -2],
        [-8, -18],
        [-2, -38],
        [-4, -60],
      ],
      [
        [0, -18],
        [-14, -31],
        [-27, -36],
        [-35, -51],
      ],
      [
        [0, -22],
        [18, -34],
        [22, -48],
        [35, -57],
      ],
      [
        [14, -32],
        [28, -36],
        [39, -48],
      ],
    ]
    for (let k = 0; k < 2; k++)
      for (let p of branch) {
        for (let j = 1; j < p.length; j++) {
          const w = (p === branch[0] ? 18 : 12) - j * 2 - k * 4
          l(p[j - 1][0] - w / 2, p[j - 1][1] - w / 2, p[j][0] - w / 2, p[j][1] - w / 2, k ? wood : ink, w)
        }
      }
    poly(
      [
        [-16, -1],
        [-7, -23],
        [3, -5],
        [16, 0],
        [1, 1],
      ],
      ink,
    )
    l(-9, -6, -20, -1, ink, 3)
    l(-8, -9, -13, -3, wood, 3)
    l(-10, -20, -5, -34, '#ff9c52', 2)
    l(-8, -6, -11, -19, '#ef8842', 2)
    l(-4, -13, -3, -21, bark, 2)
    l(-7, -23, -14, -30, '#f9a25f')
    g.restore()
    for (let [dx, dy, z] of [
      [-25, -69, 23],
      [15, -71, 28],
      [36, -55, 19],
      [-37, -50, 19],
      [-18, -48, 18],
      [16, -49, 16],
      [-4, -58, 25],
      [-8, -84, 23],
      [18, -78, 19],
      [-21, -70, 19],
      [1, -68, 20],
    ]) {
      foliage(x + (dx * r) / 43, y + (dy * r) / 43, (z * r) / 43, p)
    }
  }
  function petals(x, y, c) {
    b(x - 2, y, 5, 2, c)
    b(x - 1, y - 1, 3, 4, c)
    b(x, y, 2, 2, '#ffb132')
    dot(x, y, cream)
  }
  function bloom(x, y, r, n) {
    for (let i = 0; i < n; i++) {
      let j = x + rand(-r, r),
        k = y + rand(-3, 2)
      o(j, k, rand(2, 4), 2, one(['#367744', '#65a63f', '#398841']))
      b(j, k - 4, 1, 5, '#458734')
      b(j - 2, k - 2, 2, 1, '#94d241')
      petals(j, k - rand(3, 7), one([white, white, '#fff593', '#ff7798', '#ffcd4c']))
    }
  }
  function stone(x, y, w, h) {
    o(x + 1, y + 1, w, h, '#523c53')
    o(x, y, w, h, '#797086')
    o(x - 1, y - 1, w * 0.86, h * 0.7, '#b39d9a')
    b(x - w * 0.5, y - h, w * 0.75, 2, '#fff0c7')
  }
  function trail(x, y, X, Y, N) {
    for (let j = 0; j <= N; j++) {
      let u = x + ((X - x) * j) / N,
        v = y + ((Y - y) * j) / N
      b(u - 3, v - 17, 8, 18, bark)
      b(u - 2, v - 15, 6, 15, '#e3a369')
    }
    for (let k of [5, 12]) {
      l(x, y - k, X, Y - k, '#925146', 4)
      l(x, y - k, X, Y - k, '#fcd599', 3)
      l(x, y - k, X, Y - k, white)
    }
    for (let j = 0; j <= N; j++) {
      let u = round(x + ((X - x) * j) / N),
        v = round(y + ((Y - y) * j) / N)
      b(u - 3, v - 17, 7, 18, '#9b5940')
      b(u - 2, v - 17, 5, 16, '#eab078')
      b(u - 2, v - 16, 3, 15, cream)
      b(u - 3, v - 18, 7, 3, '#fffbe1')
      b(u - 2, v - 19, 5, 1, white)
      b(u + 3, v - 17, 1, 2, '#b16c52')
      b(u - 1, v - 11, 1, 1, '#bb6e47')
      grass(u, v)
    }
  }
  function wall() {
    for (let x = 5; x <= 414;) {
      let w = min(rand(6, 22), 415 - x),
        u = x + w * 0.52
      let depth = round((12 + 47 * (1 - abs(u - 210) / 209)) * (0.77 + 0.27 * rnd())),
        slash = rand(1, 4)
      let rock =
        x < 204
          ? ['#bd7653', '#985552', '#794459', '#53425d', '#3c375b', '#312c50']
          : ['#966260', '#6c505c', '#5f415d', '#423954', '#323253', '#292d47']
      for (let j = 0; j < w; j++) {
        let y = edge(x + j),
          h = round(depth - abs(j - w * 0.57) * 0.74 + sin(j * 0.63) * 1.4)
        b(x + j, y, 1, h + 2, '#2e2b49')
        for (let k = 4; k >= 0; k--) {
          let cutoff = round(0.31 * h + k * 0.17 * h + sin((j + slash) * 0.18 + k) * 3.1 - j * 0.23)
          b(x + j, y, 1, min(h, max(0, cutoff)), rock[min(5, k + (j > w * 0.61 ? 1 : 0))])
        }
        if (j < 2) b(x + j, y + 5, 1, max(1, h * 0.51), rock[1])
      }
      for (let n = 0; n < w * 0.7; n++) {
        let d = x + rand(0, w - 1),
          h = round(depth * 0.42 * rnd()) + 3
        b(d, edge(d) + h, rand(1, 3), rand(1, 3), rock[rand(0, 3)])
      }
      x += w
    }
    for (let x = 5; x <= 415; x++) {
      let y = back(x),
        z = edge(x),
        f = round(4 + sin(x * 0.34) * 2 + rnd() * 3)
      b(x, y - 2, 1, z - y + 5, '#35664e')
      b(x, y, 1, z - y + f + 4, '#235657')
      b(x, y, 1, z - y + f + 2, '#347f56')
      b(x, y, 1, z - y + round(0.59 * f), '#59a94d')
      b(x, y, 1, z - y + 1, '#a5d947')
      b(x, y, 1, z - y - 2, '#91cc46')
    }
    for (let i = 0; i < 650; i++) {
      let x = rand(14, 406),
        y = rand(back(x) + 5, edge(x) - 6),
        col = one(y < 140 ? ['#70b74a', '#74bd45', '#87ca43'] : ['#9cd647', '#b6e24a', '#b4df51', '#a1d74b'])
      o(x, y, rand(3, 10), rand(1, 3), col)
    }
    for (let j = 0; j < 1300; j++) {
      let x = rand(10, 410),
        y = rand(back(x) + 2, edge(x) - 2),
        k = one(['#7cb73f', '#c8ef5f', '#bfe960', '#9eda4d'])
      b(x, y, rand(1, 4), 1, k)
      if (j % 10 === 0) grass(x, y)
    }
    for (let x = 7; x <= 412; x += rand(4, 9)) {
      if (x >= 311 && x < 367) continue
      let y = edge(x),
        X = x,
        N = rand(7, 22) + (rnd() < 0.18 ? 12 : 0)
      for (let j = 0; j < N; j++) {
        X += 0.4 * sin(0.37 * j + x)
        b(X, y + j, 2, 1, '#244b4f')
        if (j % 3 === 0) {
          let a = j % 2 ? 1 : -1
          b(X + a * 2, y + j - 1, 3, 3, '#1d6149')
          b(X + a * 2, y + j - 1, 2, 2, j < 9 ? '#9bd13d' : '#41a35c')
          if (rnd() < 0.16) dot(X + a * 2, y + j, '#ffff80')
        }
      }
    }
  }
  function road() {
    const bend = (y) => 180 + sin((y - 143) * 0.088) * 14 + sin((y - 155) * 0.04) * 10
    for (let y = 133; y < 212; y++) {
      let x = bend(y),
        r = 11 + (y - 133) * 0.116 + sin(y * 0.23) * 1.6
      b(x - r - 2, y, 2 * r + 4, 1, '#b4c744')
      b(x - r, y, 2 * r, 1, '#edb75c')
      b(x - r + 2, y, 2 * r - 4, 1, '#ffdb7b')
      if (rnd() < 0.65)
        b(x + (rnd() - 0.5) * 1.7 * r, y, rand(1, 5), 1, one(['#ffe89e', '#f6bc61', '#efac51']))
    }
    for (let j = 0; j < 5; j++) {
      let y = 149 + j * 12,
        x = bend(y) + (-1) ** j * 4
      o(x, y, 7, 3, '#df9859')
      o(x, y - 1, 7, 3, '#ffe499')
      b(x - 4, y - 3, 7, 1, '#fff3bd')
    }
  }
  function win(x, y, w, h) {
    b(x - 2, y - 1, w + 4, h + 4, ink)
    b(x - 1, y, w + 2, h + 1, wood)
    b(x, y + 1, w, h - 1, '#faaa40')
    b(x + 1, y + 2, w - 2, h - 5, '#ffe578')
    b(x + 1, y + 2, w - 3, h * 0.33, '#fffac6')
    b(x + w / 2 - 1, y, 2, h, bark)
    b(x, y + h * 0.5, w, 2, bark)
    b(x - 3, y + h + 1, w + 6, 3, bark)
    b(x - 2, y + h, w + 4, 2, cream)
  }
  function house() {
    const tile = ['#ff9160', '#f36145', '#e74839', '#ca3939', '#af333f', '#912c3f']
    o(192, 142, 77, 12, '#519241')
    o(176, 145, 51, 9, '#438746')
    // Stone foundation, sunny facade and shaded right gable.
    poly(
      [
        [218, 87],
        [262, 73],
        [262, 132],
        [218, 147],
      ],
      ink,
    )
    poly(
      [
        [220, 90],
        [260, 78],
        [260, 130],
        [220, 144],
      ],
      '#cc804d',
    )
    for (let i = 0; i < 7; i++) l(220, 100 + i * 6, 260, 85 + i * 6, '#9b533a', 2)
    b(132, 87, 90, 61, ink)
    b(134, 88, 85, 56, '#ffe4a6')
    b(134, 138, 85, 7, '#b56d51')
    for (let i = 0; i < 7; i++) {
      b(134, 93 + i * 6, 85, 1, '#ffc87f')
      b(134, 94 + i * 6, 85, 1, cream)
    }
    for (let i = 0; i < 8; i++) b(135 + i * 10, 140, 9, 3, '#d49a72')
    for (let i of [133, 157, 191, 215, 258]) {
      b(i, 86, 5, i === 258 ? 46 : 59, bark)
      b(i + 1, 88, 2, i === 258 ? 43 : 55, '#bd6434')
    }
    win(230, 102, 16, 19)
    b(253, 94, 2, 35, bark)
    // Aged brick chimney
    b(210, 23, 17, 33, ink)
    b(212, 23, 13, 33, '#cb654b')
    for (let j = 0; j < 5; j++) {
      b(212, 27 + j * 5, 13, 1, '#783538')
      b(214 + (j % 2) * 6, 28 + j * 5, 1, 4, bark)
      b(213 + (j % 2) * 5, 28 + j * 5, 5, 2, '#ff995b')
    }
    b(207, 20, 23, 7, ink)
    b(209, 21, 19, 4, '#ba4c39')
    b(209, 21, 19, 2, '#ffbd71')
    // Tiled roof with overlapping rows.
    for (let j = 0; j < 53; j++) {
      let x = 174 + j * 0.91 + (j > 43 ? (j - 43) * 0.31 : 0),
        y = 44 + j
      l(x, y, 224 + (x - 174), y - 10, bark, 4)
      l(x, y, 224 + (x - 174), y - 10, tile[j % 6], 2)
      if (j % 6 === 2)
        for (let i = 0; i < 5; i++) {
          let dx = 2 + i * 10 + (j % 4)
          b(x + dx, y - dx * 0.2, 3, 1, '#ff8452')
          b(x + dx + 4, y - dx * 0.2 - 1, 1, 3, '#a02f39')
        }
    }
    l(221, 98, 277, 87, ink, 4)
    l(220, 96, 277, 85, '#bc4933', 3)
    l(221, 96, 277, 85, '#ffbd6b', 1)
    l(171, 39, 222, 29, ink, 6)
    l(172, 39, 222, 29, '#fb6043', 4)
    l(172, 39, 222, 29, '#ffb15a', 2)
    // Dormer
    b(224, 66, 20, 12, ink)
    b(226, 65, 16, 11, '#f5b962')
    poly(
      [
        [222, 66],
        [233, 54],
        [247, 66],
      ],
      '#ffe8a0',
    )
    win(229, 65, 10, 10)
    for (let z of [-1, 1]) {
      l(232, 51, 233 + z * 13, 65, ink, 4)
      l(232, 51, 233 + z * 13, 65, '#4c8986', 3)
      l(232, 51, 233 + z * 13, 65, '#a0e0b8')
    }
    poly(
      [
        [130, 93],
        [176, 41],
        [221, 93],
      ],
      '#ffd68b',
    )
    for (let j = 0; j < 7; j++) b(171 - j * 5, 52 + j * 6, 10 + 10 * j, 2, '#f6b66d')
    b(174, 48, 5, 45, wood)
    b(128, 91, 95, 8, bark)
    b(132, 92, 89, 3, '#ba6234')
    b(131, 92, 90, 1, '#ffbd64')
    for (let z of [-1, 1]) {
      l(174, 39, 174 + z * 53, 93, ink, 8)
      l(174, 39, 174 + z * 53, 93, '#da4134', 6)
      l(174, 39, 174 + z * 53, 93, '#ff8843', 3)
      l(174, 39, 174 + z * 53, 93, '#ffd374', 1)
      l(174, 49, 174 + z * 43, 94, bark, 4)
      l(176, 51, 175 + z * 43, 94, cream)
      l(175 + z * 18, 79, 175 + z * 18, 92, wood, 3)
      l(177 + z * 26, 95, 176 + z * 37, 106, bark, 3)
    }
    for (let [r, c] of [
      [15, ink],
      [14, '#e17835'],
      [12, '#fff2ad'],
      [11, bark],
      [9, '#ffca44'],
      [7, '#fff88d'],
    ])
      o(176, 74, r, r, c)
    b(175, 64, 3, 21, bark)
    b(166, 73, 21, 3, bark)
    b(169, 69, 4, 2, white)
    // A sea-green door and a brass latch
    for (let [r, y, c] of [
      [15, 117, ink],
      [13, 117, '#c66b36'],
      [12, 118, cream],
      [10, 118, '#254050'],
      [8, 118, '#1b806f'],
    ]) {
      o(176, y, r, r, c)
      b(176 - r, y, 2 * r + 1, 145 - y, c)
    }
    for (let i = 0; i < 4; i++) b(169 + i * 4, 118, 2, 26, '#35aa87')
    o(176, 119, 5, 5, ink)
    o(176, 119, 4, 4, honey)
    o(175, 118, 2, 2, cream)
    b(179, 129, 4, 5, ink)
    b(180, 129, 3, 3, honey)
    dot(180, 129, white)
    b(159, 144, 34, 5, bark)
    b(159, 144, 34, 2, '#ffe29c')
    b(155, 148, 42, 5, wood)
    b(155, 148, 42, 2, cream)
    for (let x of [141, 198]) {
      win(x, 108, 12, 17)
      b(x - 2, 128, 16, 7, bark)
      b(x, 129, 12, 4, '#c96231')
      for (let j = 0; j < 4; j++) {
        let X = x - 2 + j * 5,
          Y = 126 + rand(-1, 2)
        o(X, Y + 1, 4, 2, '#418848')
        petals(X, Y - 1, j % 2 ? white : '#ff6183')
      }
    }
    for (let i of [132, 219, 253]) {
      foliage(i, 140 - (i === 253 ? 9 : 0), 10, hedge)
      bloom(i, 146 - (i === 253 ? 9 : 0), 10, 5)
    }
  }
  function mill() {
    const x = 328
    o(x, 137, 39, 6, '#58914a')
    for (let y = 55; y <= 138; y++) {
      let w = 14 + floor((y - 55) / 6)
      b(x - w - 2, y, w * 2 + 5, 1, ink)
      b(x - w, y, w * 2 + 1, 1, '#be6843')
      b(x - w, y, w * 1.67, 1, '#ffd877')
      b(x - w + 2, y, w * 1.26, 1, '#fff4c1')
    }
    for (let j = 0; j < 32; j++) b(x + rand(-16, 13), rand(67, 132), rand(2, 5), 2, '#f8c074')
    for (let j = 0; j < 4; j++) {
      let w = 13 + j * 3
      b(x - w - 3, 66 + j * 22, w * 2 + 7, 5, bark)
      b(x - w - 2, 66 + j * 22, w * 2 + 4, 2, '#db7d3a')
    }
    for (let j = 0; j < 41; j++) {
      let w = round(j * 0.57 + (j > 33 ? (j - 33) * 0.38 : 0)),
        y = j + 21
      b(x - w - 1, y, w * 2 + 3, 1, ink)
      if (w < 1) continue
      b(x - w + 1, y, w * 2 - 1, 1, j % 6 === 5 ? '#194954' : '#267380')
      b(x - w + 1, y, w, 1, ['#69d9bd', '#57cbb5', '#45b9af', '#42aca3', '#349697', '#236977'][j % 6])
      if (j % 6 === 1) b(x - w + 2, y, 2, 1, '#bcffe1')
    }
    b(x - 1, 14, 3, 11, bark)
    o(x, 17, 3, 3, honey)
    dot(x - 1, 16, white)
    win(x - 6, 73, 12, 13)
    o(x, 121, 9, 9, bark)
    b(x - 9, 121, 19, 17, bark)
    o(x, 121, 7, 7, '#ab5839')
    b(x - 7, 121, 15, 16, '#ab5839')
    b(x, 117, 2, 20, bark)
    b(x + 3, 126, 2, 2, cream)
    b(x - 30, 100, 61, 6, ink)
    b(x - 30, 101, 61, 2, honey)
    for (let j = 0; j < 8; j++) b(x - 29 + j * 8, 90, 3, 11, bark)
    b(x - 30, 90, 61, 3, bark)
    b(x - 30, 90, 61, 1, '#ffe485')
    foliage(x - 22, 131, 8, hedge)
    bloom(x - 24, 135, 10, 8)
  }
  function blades() {
    for (let j = 0; j < 4; j++) {
      let theta = t * 0.74 + (j * PI) / 2 + 0.26,
        c = cos(theta),
        s = sin(theta)
      const at = (u, v) => [round(328 + c * u - s * v), round(61 + s * u + c * v)]
      const sail = (a, d, h, k, col) => poly([at(a, -2), at(d, -2), at(d, h), at(a, k)], col)
      sail(12, 51, 12, 7, ink)
      sail(13, 50, 10, 6, '#e5ab65')
      sail(14, 49, 8, 5, cream)
      sail(45, 49, 9, 8, '#ef5f3b')
      for (let n = 17; n < 45; n += 9) l(...at(n, 0), ...at(n, 4 + 0.12 * n), '#cf8252', 1)
      l(...at(0, -3), ...at(52, -3), ink, 4)
      l(...at(2, -2), ...at(51, -2), '#d37736', 2)
      l(...at(8, -2), ...at(51, -2), '#ffcf78')
    }
    for (let [r, c] of [
      [8, ink],
      [7, '#c65435'],
      [6, honey],
      [4, '#934239'],
      [2, '#ffe69c'],
    ])
      o(328, 61, r, r, c)
    b(324, 56, 3, 1, white)
  }
  function creek() {
    for (let y = 129; y < 211; y++) {
      let x = 345 + 18 * sin((y - 125) * 0.07),
        w = 10 + (y - 129) * 0.16
      for (let u = round(x - w); u <= x + w; u++) {
        if (y > edge(u) + 3) continue
        let d = w - abs(u - x)
        dot(u, y, d < 2 ? '#538648' : d < 4 ? '#f6c566' : d < 6 ? '#a0ffda' : d < 9 ? '#55e6dc' : '#2bbbd0')
      }
      if (rnd() < 0.4) b(x + rand(-6, 4), y, rand(2, 4), 1, '#97fbff')
    }
    for (let k = 0; k < 17; k++) {
      let x = 305 + k * 4,
        y = 158 + round(abs(k - 8) * 0.8)
      l(x, y, x + 6, y + 14, bark, 5)
      l(x, y, x + 6, y + 12, '#dd8240', 4)
      l(x, y, x + 6, y + 12, '#ffcf6e', 2)
    }
    for (let k = 0; k < 5; k++) {
      let x = 310 + 16 * k,
        y = 173 + abs(k - 2) * 3
      b(x, y - 11, 5, 14, bark)
      b(x + 1, y - 10, 3, 11, '#ae553a')
      b(x, y - 11, 5, 2, honey)
    }
    for (let s of [-1, 1]) {
      l(343, 165, 343 + s * 32, 171, bark, 3)
      l(343, 165, 343 + s * 32, 171, '#ffad53')
    }
  }
  function falls() {
    for (let i = 0; i < 37; i++) {
      let x = 311 + i,
        y = edge(x) - 1,
        d = round(75 + 6 * sin(i * 0.66) - 6 * cos(i * 0.37))
      let p = ['#168ab9', '#14b5d9', '#3ae1f0', '#83f9ef', '#dcfff6'],
        k = i < 5 ? 1 + (i % 3) : i > 30 ? 3 : 1 + round(1 + sin(i * 0.55))
      for (let j = 0; j < d; j += 4) {
        let f = j / d
        g.globalAlpha = min(1, (1 - f) * 1.5)
        b(x + f * f * 4, y + j, 2, 4, p[k])
      }
      g.globalAlpha = 1
      o(x, y, 1.3, 2, p[3 + (i % 2)])
    }
    for (let i = 0; i < 52; i++) {
      let x = rand(311, 346),
        y = edge(x) - 3,
        f = (t * (rnd() * 0.6 + 0.59) + rnd()) % 1
      g.globalAlpha = 0.8 * (1 - f)
      b(x + f * f * 4, y + f * 76, 1, 1 + 10 * rnd(), white)
    }
    for (let i = 0; i < 19; i++) {
      let x = rand(312, 345),
        f = (t * 0.82 + rnd()) % 1
      g.globalAlpha = 0.85 * (1 - f)
      o(x + 6 * sin(i * 4) * f, edge(x) - 1 - f * 9, 1 + f * 2, 1 + f * 2, '#d8ffff')
    }
    g.globalAlpha = 1
  }
  function crops() {
    for (let j = 0; j < 3; j++) {
      let x = 73 + 25 * j
      poly(
        [
          [x, 154],
          [x + 22, 154],
          [x + 46, 190],
          [x + 19, 190],
        ],
        '#733e31',
      )
      poly(
        [
          [x + 3, 156],
          [x + 20, 156],
          [x + 41, 187],
          [x + 22, 187],
        ],
        '#b15b37',
      )
      for (let i = 0; i < 3; i++) {
        let u = x + 10 + i * 7,
          v = 162 + i * 12
        o(u, v, 10, 4, '#743339')
        for (let k = -1; k < 2; k++) {
          let z = u + 6 * k
          if (!j) {
            l(z, v, z - 2, v - 10, '#9e6b2d', 2)
            l(z - 3, v - 13, z, v - 3, '#ffc52b', 3)
            b(z - 2, v - 15, 2, 7, '#fff284')
            b(z + 2, v - 9, 2, 3, '#fff15a')
          } else {
            o(z, v - 4, 5, 4, '#206541')
            o(z - 1, v - 6, 4, 3, '#60a939')
            b(z - 2, v - 9, 4, 2, '#bce050')
          }
        }
        if (j === 1)
          for (let q of [-1, 1]) {
            o(u + 5 * q, v - 3, 4, 4, '#a63032')
            o(u + 5 * q, v - 4, 3, 3, '#ff4532')
            b(u + 5 * q - 2, v - 5, 2, 1, '#fffa9c')
          }
        if (j === 2) {
          o(u, v - 4, 10, 7, '#963b34')
          o(u, v - 5, 9, 6, '#f1691a')
          for (let q of [-1, 0, 1]) o(u + 5 * q, v - 6, 2, 5, '#ffab24')
          b(u - 4, v - 10, 3, 2, '#ffde54')
          b(u, v - 13, 2, 4, '#47652f')
        }
      }
    }
  }
  function land() {
    wall()
    road()
    creek()
    for (let [x, y, r, p] of [
      [110, 128, 32, forest],
      [265, 120, 34, forest],
      [377, 138, 28, forest],
      [292, 116, 24, hedge],
      [41, 148, 25, forest],
    ])
      trunk(x, y, r, p)
    trail(279, 130, 309, 138, 3)
    trail(378, 155, 399, 164, 2)
    trunk(74, 151, 45, cherry)
    house()
    mill()
    for (let x of [25, 38, 50, 95, 108, 119, 273, 282, 365, 380, 392]) {
      foliage(x, x < 150 ? 146 : x < 310 ? 132 : 149, rand(8, 14), one([forest, hedge]))
    }
    trail(24, 162, 68, 180, 3)
    crops()
    for (let [x, y, n] of [
      [44, 167, 12],
      [61, 158, 6],
      [101, 151, 8],
      [156, 163, 5],
      [290, 139, 4],
      [299, 165, 4],
      [276, 148, 4],
      [385, 159, 8],
    ])
      bloom(x, y, 8, n)
    for (let [x, y, z] of [
      [27, 168, 8],
      [53, 181, 9],
      [64, 185, 8],
      [160, 194, 6],
      [300, 192, 6],
      [363, 180, 6],
      [397, 168, 8],
    ])
      foliage(x, y, z, hedge)
    for (let [x, y, w, h] of [
      [309, 192, 6, 4],
      [355, 190, 8, 6],
      [360, 185, 6, 4],
      [170, 195, 5, 3],
      [38, 177, 7, 4],
    ])
      stone(x, y, w, h)
    trail(100, 205, 153, 211, 4)
    trail(182, 212, 222, 210, 3)
    for (let x of [18, 32, 46, 68, 81, 98, 115, 143, 169, 190, 223, 242, 261, 285, 303, 362, 380, 397]) {
      let y = edge(x) - 5
      if (x < 233 || x > 295) foliage(x, y, rand(5, 8), one([hedge, forest]))
      bloom(x, y + 3, 8, x > 235 && x < 295 ? 4 : 7)
    }
  }
  ctx.save()
  ctx.imageSmoothingEnabled = false
  if (!welcomeArt.base) {
    let cv =
      typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : document.createElement('canvas')
    cv.width = W
    cv.height = H
    g = cv.getContext('2d')
    land()
    g = ctx
    welcomeArt.base = cv
  }
  g.drawImage(welcomeArt.base, 0, 0)
  seed = 6422
  falls()
  blades()
  for (let j = 0; j < 6; j++) {
    let q = (t * 0.41 + j / 6) % 1,
      x = 219 + q * 22 + sin(q * 7) * 3,
      y = 19 - q * 20
    g.globalAlpha = 0.85 * (1 - q)
    o(x, y, 3 + q * 3, 3 + q * 2, '#fff8d9')
    o(x + 4, y + 1, 2 + q * 3, 2 + q * 2, white)
  }
  for (let i = 0; i < 36; i++) {
    let q = (rnd() + t * (0.09 + 0.093 * rnd())) % 1,
      x = rand(27, 116) + q * 29 + 6 * sin(i + q * 8),
      y = rand(52, 109) + q * 76
    g.globalAlpha = min(1, 6 * q, 6 * (1 - q))
    b(x, y, 3, 2, i % 2 ? '#ff82aa' : '#ffc6ce')
    b(x + 1, y - 1, 2, 1, '#fff4e7')
  }
  for (let j = 0; j < 20; j++) {
    let x = rand(26, 380),
      y = edge(x) - rand(0, 12),
      q = (j * 0.51 + t * 0.55) % 1
    g.globalAlpha = sin(q * PI) ** 4
    spark(x + sin(q * 6 + j) * 4, y - 9 * q, round(q * 3), white)
  }
  ctx.restore()
}
