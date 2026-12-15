// Organic, stepped island silhouettes leave the 4 x 4 field grid unobstructed.
function farmRegion(ctx, t, night, weather, region) {
  if (!region) return giLandscape(ctx, t, night, weather)
  const { min, max, sqrt, sin, cos, abs, floor, round, PI } = Math
  const citrus = region === 1,
    ice = region === 2,
    luna = region === 3
  const W = 480,
    H = 380,
    cache = farmRegion.scenery || (farmRegion.scenery = {}),
    key = region + (night ? 'N' : 'D')
  let g = ctx,
    seed = 4972 + region * 815
  const rng = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const rand = (n) => floor(n * rng()),
    one = (a) => a[rand(a.length)]
  const b = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(round(x), round(y), round(w), round(h))
  }
  const p = (x, y, c) => b(x, y, 1, 1, c)
  function ln(x, y, u, v, c, w = 1) {
    const n = max(1, round(max(abs(u - x), abs(v - y))))
    for (let i = 0; i <= n; i++) b(x + ((u - x) * i) / n, y + ((v - y) * i) / n, w, w, c)
  }
  function ball(x, y, w, h, c) {
    h = round(h)
    for (let i = -h; i <= h; i++) {
      const r = round(w * sqrt(1 - (i * i) / (h + 0.27) ** 2))
      b(x - r, y + i, 2 * r + 1, 1, c)
    }
  }
  function poly(pts, c) {
    const ys = pts.map((a) => round(a[1]))
    for (let y = min(...ys), Y = max(...ys); y <= Y; y++) {
      let xs = []
      for (let i = 0; i < pts.length; i++) {
        let [x1, y1] = pts[i],
          [x2, y2] = pts[(i + 1) % pts.length]
        if (y1 === y) xs.push(x1)
        if (y1 !== y2 && y >= min(y1, y2) && y <= max(y1, y2))
          xs.push(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1))
      }
      if (xs.length) b(min(...xs), y, round(max(...xs)) - round(min(...xs)) + 1, 1, c)
    }
  }
  function shine(x, y, k, c) {
    b(x - k, y, 2 * k + 1, 1, c)
    b(x, y - k, 1, 2 * k + 1, c)
    if (k >= 3) {
      b(x - 1, y - 1, 3, 3, c)
      p(x, y, '#fffef4')
    }
  }
  const pale = '#fff3c1',
    milk = '#fffdf4',
    amber = '#ffbd39',
    rose = '#ff6782',
    pool = '#95fff7'
  const dark = citrus ? '#592938' : ice ? '#233954' : '#302354'
  const land = citrus
    ? ['#b36132', '#cf8034', '#eead3a', '#f7c44b', '#ffdb63', '#ffef93']
    : ice
      ? ['#537cbd', '#8bb9e3', '#bae1fa', '#dcf4ff', '#edfaff', '#ffffff']
      : ['#482c76', '#6f45a9', '#8b66cf', '#aa81e0', '#c09af2', '#f3c4ff']
  const rocks = citrus
    ? ['#452b53', '#6c3850', '#92444d', '#b45e3b', '#d67f46', '#efad60']
    : ice
      ? ['#293664', '#3d5393', '#4d7dbc', '#699cdc', '#8dbfee', '#b5eafd']
      : ['#231e50', '#312367', '#49307f', '#6242a7', '#8759c9', '#b178e2']
  const water = citrus
    ? ['#327aa2', '#4da9ba', '#6cdbd2', '#b7f0da', '#fffed9']
    : ice
      ? ['#427ccb', '#67acef', '#93dbff', '#dcf4ff', '#ffffff']
      : ['#504ec5', '#6f86fa', '#80e6ff', '#f9b5ff', '#fffaeb']
  const front = (x) => round(304 - abs(240 - x) * 0.53 + 2 * sin(x * 0.13) + 1.5 * sin(x * 0.41))
  const back = (x) => round(62 + abs(240 - x) * 0.53 + 2 * sin(x * 0.1))
  const far = (x, y) => abs(x - 240) * 0.5 + abs(y - 184) > 84
  const falls = (x) => round(304 - (x - 240) * 0.53 - 2)
  const wrap = (n) => ((n % 1) + 1) % 1
  function gem(x, y, h, hue = 0, lean = 0) {
    let w = round(h * 0.27) + 1,
      top = x + lean
    const cols =
      hue === 1
        ? ['#b685ff', '#653eba', '#9e58ec', '#ea9fff', '#fff4fc']
        : hue === 2
          ? ['#fa8a85', '#b5445a', '#f05f67', '#ffd276', '#ffffb9']
          : ['#87daff', '#2365b0', '#319bd9', '#78f3ff', '#f8ffff']
    const [edge, shadow, side, face, glint] = cols
    const q = h * 0.68
    poly(
      [
        [top, y - h - 2],
        [x + w + 1 + lean * 0.72, y - q],
        [x + w * 0.6, y],
        [x, y + 2],
        [x - w * 0.7, y],
        [x - w - 1 + lean * 0.72, y - q],
      ],
      dark,
    )
    poly(
      [
        [top, y - h],
        [x + w + lean * 0.72, y - q],
        [x + w * 0.52, y - 1],
        [x, y + 1],
        [x - w * 0.58, y - 1],
        [x - w + lean * 0.72, y - q],
      ],
      shadow,
    )
    poly(
      [
        [top, y - h],
        [x + lean * 0.72, y - q],
        [x, y],
        [x - w * 0.52, y - 1],
        [x - w + lean * 0.72, y - q],
      ],
      face,
    )
    poly(
      [
        [x - w + lean * 0.72, y - q],
        [x + lean * 0.72, y - q],
        [x, y],
      ],
      side,
    )
    poly(
      [
        [top, y - h],
        [x + w + lean * 0.72, y - q],
        [x + lean * 0.72, y - q],
      ],
      edge,
    )
    ln(top, y - h, x - w + lean * 0.72, y - q, glint)
    ln(x + lean * 0.72, y - q, x + lean * 0.48, y - h * 0.37, glint)
    if (h > 25) shine(x + w * 0.5 + lean * 0.72, y - h * 0.72, 2, glint)
  }
  function crystal(x, y, h, a = 0) {
    ball(x, y + 1, round(h * 0.55), 4, land[1])
    gem(x, y, h, a, 0)
    gem(x - h * 0.25, y + 2, h * 0.65, a === 1 ? 0 : a, -round(0.18 * h))
    gem(x + h * 0.21, y + 2, h * 0.54, a, round(0.16 * h))
  }
  function cliffs() {
    for (let x = 17; x < 463;) {
      let w = min(463 - x, 8 + rand(17)),
        height = round((0.64 + rng() * 0.36) * (71 - abs(x - 240) * 0.24)),
        knee = round(w * (0.33 + rng() * 0.46))
      for (let j = 0; j < w; j++) {
        let u = x + j,
          f = front(u),
          d = round(height - abs(knee - j) * (0.86 + 1.5 * (ice || luna)) + sin(j * 0.72) * 1.45)
        d = max(5, d)
        b(u, f, 1, d + 1, dark)
        for (let k = 0; k < d; k++) {
          let v = (k + 0.25 * j) / height
          let shade = v < 0.21 ? 5 : v < 0.4 ? 4 : v < 0.56 ? 3 : v < 0.78 ? 2 : 1
          if (j > knee) shade--
          if (j <= 1 && k < height * 0.62) shade++
          if (j === w - 1) shade--
          p(u, f + k, rocks[min(5, max(0, shade))])
        }
      }
      g.globalCompositeOperation = 'source-atop'
      for (let j = 0; j < 5; j++) {
        let u = x + rand(w),
          y = front(u) + rand(height * 0.65)
        b(u, y, 2 + rand(3), 1 + rand(2), rocks[2 + rand(3)])
      }
      g.globalCompositeOperation = 'source-over'
      x += w
    }
    for (let x = 17; x < 463; x++) {
      let f = front(x),
        a = back(x),
        d = round(5 + 3 * sin(x * 0.43) + 4 * rng() + 3 * cos(x * 0.14))
      if (ice) d += round(abs(10 * sin(x * 0.43)) ** 1.1 * (0.55 + 0.48 * cos(x * 0.081)))
      b(x, a, 1, f - a, land[3])
      b(x, f - 4, 1, d + 6, ice ? '#41659e' : luna ? '#382463' : '#7c3931')
      b(x, f - 4, 1, d + 4, land[1])
      b(x, f - 5, 1, d, land[2])
      b(x, f - 5, 1, 6, land[4])
      b(x, f - 4, 1, 2, land[5])
      if (ice && x % 5 < 2) b(x, f - 2, 1, d - 1, land[4])
    }
    for (let j = 0; j < 360; j++) {
      let x = 31 + rand(418),
        a = back(x),
        f = front(x),
        y = a + 5 + rand(f - a - 14)
      if (f - a > 32) ball(x, y, 3 + rand(8), 1 + rand(2), land[2 + rand(3)])
    }
    for (let j = 0; j < 1400; j++) {
      let x = 27 + rand(426),
        a = back(x),
        f = front(x),
        y = a + 3 + rand(f - a - 7)
      if (f - a < 22 || !far(x, y)) continue
      let c = land[1 + rand(5)]
      b(x, y, 1 + rand(4), 1, c)
      if (rng() < 0.35) p(x + 1, y - 1, c)
    }
  }
  function river() {
    for (let y = 127; y < 260; y++) {
      let x = round(419 - ((y - 153) / 11) ** 2 + sin(y * 0.13) * 4),
        r = round(min(17, 7 + (y - 127) * 0.24))
      for (let i = -r; i <= r; i++) {
        let X = x + i
        if (y < back(X) || y > front(X) || !far(X, y)) continue
        const d = r - abs(i)
        p(X, y, d < 1 ? rocks[3] : d < 3 ? land[5] : water[d < 5 ? 3 : d < 8 ? 2 : 1])
        if (d > 6 && rng() > 0.95) b(X - 1, y, 3 + rand(4), 1, water[2])
      }
    }
    for (let j = 0; j < 35; j++) {
      let x = j + 327,
        y = falls(x),
        h = round(104 + 10 * sin(j * 4.6)),
        n = rand(3)
      if (ice && j < 10) h = round(30 + 28 * abs(sin(j * 0.32)))
      for (let dy = 0; dy < h; dy += 3) {
        let u = dy / h,
          idx = ice ? 1 + n : citrus ? ((j + n) % 10 > 6 ? 3 : 1 + (n % 2)) : 1 + (((j >> 2) + (n % 2)) % 3)
        g.globalAlpha = ice && j < 10 ? 1 : 1 - u * u
        b(x + (ice ? 0 : 5 * u * u), y + dy, 2, 3, water[idx])
      }
      g.globalAlpha = 1
      ball(x, y, 2, 1 + rand(2), water[3 + rand(2)])
    }
    for (let j = 0; j < 10; j++) {
      let x = 410 + j * 4,
        y = 167 + j * 2 - round(sin((PI * j) / 9) * 5)
      ln(x, y, x - 9, y + 17, dark, 6)
      ln(x, y, x - 9, y + 17, luna ? '#9166c4' : '#d28342', 4)
      ln(x, y, x - 9, y + 17, ice ? milk : pale, 1)
    }
    for (let j = 0; j < 2; j++) {
      let x = 410 - j * 9,
        y = 166 + j * 17
      for (let i = 0; i < 3; i++) {
        let a = x + 18 * i,
          u = y + 9 * i - (i === 1 ? 5 : 0)
        b(a - 1, u - 10, 4, 15, dark)
        b(a - 1, u - 11, 4, 3, ice ? milk : amber)
      }
      ln(x, y - 8, x + 18, y - 4, dark, 2)
      ln(x + 18, y - 4, x + 36, y + 10, dark, 2)
      ln(x, y - 8, x + 18, y - 4, pale)
      ln(x + 18, y - 4, x + 36, y + 10, pale)
    }
  }
  function bush(x, y, r, colors) {
    const C = colors
    ball(x, y, r + 1, r * 0.77, C[0])
    ball(x - 1, y - 1, r, r * 0.75, C[1])
    ball(x - 2, y - r * 0.3, r * 0.85, r * 0.65, C[2])
    for (let j = 0; j < r * 2.5; j++) {
      let a = rng() * PI * 2,
        d = 0.45 + rng() * 0.48
      let X = cos(a) * r * d,
        Y = sin(a) * r * d
      const color = C[min(4, max(1, round(2.4 - sin(a) * 1.35 - cos(a) * 0.4 + rng() * 0.48)))]
      b(x + X - 1, y + Y * 0.72 - 0.15 * r, 2 + rand(3), 1 + rand(2), color)
    }
    for (let j = 0; j < r * 0.5; j++) b(x - r * 0.66 + rng() * r, y - r * (0.56 + rng() * 0.35), 2, 1, C[4])
  }
  const orchard = ['#5f3e2e', '#91652d', '#b49531', '#d1b547', '#fbef72']
  const maple = ['#772e39', '#bc4731', '#ee7026', '#ffac31', '#ffe86a']
  const spruce = ['#264875', '#285680', '#3a85ab', '#8dc7e8', '#f4ffff']
  const lilac = ['#39205b', '#663697', '#9f59dc', '#d28ef3', '#ffe0ff']
  const mint = ['#2f315e', '#26557e', '#248dab', '#3bddda', '#bdfff5']
  function orange(x, y, r = 4) {
    ball(x, y, r + 1, r + 1, '#8b4021')
    ball(x, y, r, r, '#e96015')
    ball(x - 1, y - 1, r - 1, r - 1, '#ffb62a')
    b(x - r + 1, y - 2, 2, 2, pale)
    b(x, y - r - 1, r, 2, '#377333')
    b(x + 2, y - r - 2, r - 1, 1, '#94d54a')
  }
  function tree(x, y, h, r, C, fruit = false) {
    ball(x, y, r + 3, 5, land[1])
    ball(x, y, r * 0.64, 4, land[0])
    ln(x - 3, y - 7, x - 5, y - h, dark, 7)
    ln(x - 3, y - 5, x - 5, y - h, rocks[3], 3)
    for (let a of [-1, 1]) {
      ln(x - 3, y - 18, x - 2 + a * r * 0.6, y - h, dark, 4)
      ln(x - 3, y - 3, x - 2 + a * 10, y - 1, dark, 2)
      ln(x - 2, y - 17, x - 1 + a * r * 0.6, y - h, rocks[4], 2)
    }
    for (let j = 0; j < 9; j++)
      bush(x + sin(j * 0.72) * r * 0.71, y - h + cos(j * 0.72) * r * 0.44, r * (0.39 + rng() * 0.26), C)
    bush(x - 4, y - h - 5, 0.72 * r, C)
    bush(x - 4, y - h - r * 0.52, 0.55 * r, C)
    bush(x + r * 0.48, y - h - 5, 0.5 * r, C)
    if (fruit)
      for (let j = 0; j < 9; j++) {
        let a = j * 0.7,
          d = (j % 3 === 1 ? 0.45 : 0.87) * r
        orange(x + d * cos(a), y - h + d * 0.8 * sin(a) - 3, 3 + (j % 2))
      }
  }
  function pine(x, y, h) {
    ball(x, y, h * 0.3, 6, land[1])
    b(x - 4, y - h, 8, h, dark)
    b(x - 3, y - 7, 3, 7, '#79698f')
    for (let j = 0; j < 4; j++) {
      let a = round(h * (0.88 - 0.19 * j)),
        w = round(h * (0.31 - 0.052 * j)),
        k = round(h * (0.37 - 0.018 * j))
      for (let u = -w; u <= w; u++) {
        let f = abs(u) / w,
          V = y - h + a - 4,
          top = round(V - k * (1 - f ** 0.75)),
          bot = round(V - f * f * 4 + 2 * cos(u * 0.64) + rng() * 2)
        b(x + u, top, 1, bot - top + 3, '#174567')
        b(x + u, top, 1, bot - top + 1, u < 0 ? '#318392' : '#295e86')
        let rim = round(bot - 5 + 2 * sin(u * 0.8))
        b(x + u, top - 2, 1, rim - top + 2, '#96c8ea')
        b(x + u, top - 2, 1, (rim - top) * 0.68 + 1, u > w * 0.4 ? '#b2e0f6' : '#f8ffff')
        if (u % 4 === 0) p(x + u, bot - 2, '#73b6c9')
      }
    }
    poly(
      [
        [x, y - h - 6],
        [x - h * 0.1, y - h * 0.76],
        [x + h * 0.1, y - h * 0.76],
      ],
      '#e8fdff',
    )
    ln(x - 1, y - h - 4, x - h * 0.075, y - h * 0.81, milk, 2)
  }
  function fence(x, y, u, v, n) {
    let post = ice ? '#5c6d97' : luna ? '#53417f' : '#9a452a'
    for (let i of [6, 12]) {
      ln(x, y - i, u, v - i, post, 3)
      ln(x, y - i, u, v - i, ice ? milk : luna ? '#93c0fc' : pale)
    }
    for (let j = 0; j <= n; j++) {
      const a = x + ((u - x) * j) / n,
        z = y + ((v - y) * j) / n
      b(a - 2, z - 16, 5, 18, dark)
      b(a - 1, z - 15, 3, 14, post)
      b(a - 1, z - 13, 1, 12, ice ? '#acc8ec' : amber)
      b(a - 3, z - 16, 7, 3, ice ? milk : luna ? '#8af9ff' : '#ffd578')
    }
  }
  function windowLight(x, y, w, h) {
    b(x - w - 2, y - h - 2, w * 2 + 5, h * 2 + 5, dark)
    b(x - w, y - h, w * 2 + 1, h * 2 + 1, luna ? pool : amber)
    b(x - w + 1, y - h + 1, w * 2 - 2, h * 2 - 3, luna ? '#e3ffff' : pale)
    b(x - 1, y - h, 2, h * 2 + 1, dark)
    b(x - w, y, w * 2 + 1, 2, dark)
    b(x - w - 3, y + h + 2, w * 2 + 7, 2, ice ? milk : luna ? '#be84fc' : '#f28444')
  }
  function doorway(x, y, w) {
    ball(x, y - 21, w, w, dark)
    b(x - w, y - 21, w * 2 + 1, 22, dark)
    ball(x, y - 21, w - 3, w - 3, luna ? '#47649c' : ice ? '#c65038' : '#368763')
    b(x - w + 3, y - 21, w * 2 - 5, 20, luna ? '#392580' : ice ? '#ab383c' : '#247065')
    for (let i = -1; i <= 1; i++) b(x + i * 4, y - 19, 1, 16, dark)
    ball(x, y - 21, 5, 5, dark)
    ball(x, y - 21, 4, 4, amber)
    b(x - 2, y - 23, 4, 4, milk)
    b(x + 4, y - 10, 3, 3, amber)
    b(x - w - 4, y, 2 * w + 9, 4, dark)
    b(x - w - 4, y, 2 * w + 9, 2, ice ? milk : pale)
  }
  function citrusBar() {
    ball(174, 111, 66, 8, land[1])
    b(125, 62, 95, 50, dark)
    b(128, 65, 89, 44, '#ffdb8b')
    for (let y = 67; y < 106; y += 5) b(129, y, 86, 1, '#eda660')
    for (let x of [129, 151, 180, 214]) b(x, 65, 3, 46, '#b6512d')
    // Scalloped orange-tile roof.
    for (let j = 0; j < 29; j++) {
      let x = round(144 - j * 0.79),
        w = (172 - x) * 2
      b(x - 2, 34 + j, w + 5, 2, dark)
      b(x, 34 + j, w, 1, ['#fea540', '#f98027', '#ee6532', '#d5472f', '#ba382e'][j % 5])
      if (j % 5 === 0) for (let u = x; u < 344 - x; u += 8) p(u, 34 + j, '#ffe476')
    }
    b(143, 31, 57, 5, dark)
    b(144, 31, 55, 3, '#ffae37')
    b(116, 61, 111, 6, dark)
    b(118, 62, 107, 3, '#faa438')
    ball(170, 40, 19, 19, dark)
    ball(170, 40, 17, 17, amber)
    ball(170, 40, 15, 15, '#fff2af')
    orange(170, 41, 11)
    b(172, 24, 9, 4, '#4a9e3a')
    b(177, 22, 6, 2, '#9bd14b')
    windowLight(140, 89, 6, 8)
    doorway(167, 111, 11)
    b(184, 77, 29, 23, dark)
    b(186, 79, 25, 15, '#497963')
    for (let j = 0; j < 4; j++) {
      let x = 186 + 6 * j
      b(x, 86, 5, 9, dark)
      b(x + 1, 87, 3, 6, j % 2 ? rose : amber)
      b(x + 1, 84, 3, 2, pale)
      p(x + 1, 88, milk)
    }
    b(182, 94, 33, 5, dark)
    b(183, 94, 31, 2, pale)
    for (let i = 0; i < 12; i++) {
      let x = 119 + 9 * i,
        c = i % 2 ? '#398c6a' : '#fff1ac'
      ball(x + 4, 76, 5, 5, dark)
      ball(x + 4, 75, 4, 4, c)
      b(x, 67, 9, 9, c)
      b(x, 68, 7, 2, i % 2 ? '#63bf6a' : milk)
    }
    for (let x of [96, 119, 192]) {
      b(x - 2, 103, 24, 12, dark)
      b(x, 104, 20, 9, '#b75e2f')
      for (let j = 0; j < 3; j++) b(x, 104 + j * 3, 20, 1, '#f9bd57')
      for (let j = 0; j < 4; j++) orange(x + 3 + j * 5, 102 - (j % 2) * 3, 3)
    }
  }
  function snowCabin() {
    ball(173, 111, 65, 8, land[1])
    b(133, 63, 99, 49, dark)
    b(136, 66, 93, 43, '#ad5939')
    for (let y = 68; y < 110; y += 6) {
      b(136, y, 93, 2, '#793d41')
      b(136, y + 2, 93, 1, '#e79753')
    }
    b(206, 23, 14, 36, dark)
    b(208, 24, 10, 34, '#a86257')
    for (let i = 0; i < 6; i++) b(208, 24 + 5 * i, 10, 2, '#774566')
    b(203, 21, 20, 5, dark)
    ball(213, 20, 11, 3, milk)
    poly(
      [
        [174, 28],
        [215, 39],
        [243, 76],
        [177, 73],
      ],
      dark,
    )
    poly(
      [
        [174, 30],
        [214, 41],
        [240, 72],
        [185, 67],
      ],
      '#91cde9',
    )
    poly(
      [
        [174, 30],
        [214, 41],
        [235, 63],
        [194, 60],
      ],
      milk,
    )
    for (let j = 0; j < 7; j++) ball(196 + 6 * j, 65 + rand(4), 6, 4, '#d8f9ff')
    poly(
      [
        [165, 20],
        [125, 70],
        [205, 70],
      ],
      dark,
    )
    poly(
      [
        [165, 25],
        [132, 68],
        [198, 68],
      ],
      '#b55e33',
    )
    for (let j = 1; j < 8; j++) b(165 - 4 * j, 29 + 5 * j, 8 * j, 2, '#d5925a')
    b(132, 69, 72, 4, dark)
    for (let k of [-1, 1]) {
      ln(162, 23, 162 + k * 44, 71, dark, 7)
      ln(163, 22, 163 + k * 44, 70, '#477392', 5)
      ln(164, 20, 164 + k * 44, 68, '#9ee3fc', 4)
      ln(164, 17, 164 + k * 44, 65, milk, 5)
      for (let j = 0; j < 10; j++) ball(165 + k * (4 * j + 4), 22 + 4 * j + rand(3), 5, 3, milk)
    }
    ball(165, 53, 10, 10, dark)
    ball(165, 53, 8, 8, amber)
    ball(163, 52, 5, 5, pale)
    b(164, 45, 2, 17, dark)
    b(157, 52, 17, 2, dark)
    for (let x of [144, 188, 217]) windowLight(x, 90, x === 217 ? 6 : 5, 7)
    doorway(166, 111, 11)
    for (let j = 0; j < 13; j++) ball(129 + j * 9, 110 + rand(3), 6, 2 + rand(2), milk)
    for (let j = 0; j < 8; j++) b(119 + j * 12, 74, 2, 2 + rand(5), '#e8fcff')
  }
  function observatory() {
    ball(170, 109, 65, 9, land[0])
    b(125, 68, 92, 45, dark)
    b(128, 71, 86, 39, '#8560b2')
    b(128, 73, 56, 36, '#ae86da')
    for (let y = 74; y < 109; y += 5) {
      b(129, y, 84, 1, '#684781')
      for (let j = 0; j < 6; j++) b(130 + j * 13 + rand(6), y - 3, 1, 3, '#78549f')
    }
    for (let i = 0; i < 4; i++) {
      let x = 128 + i * 28
      b(x - 3, 72, 5, 37, dark)
      b(x - 2, 72, 2, 35, '#e29650')
    }
    for (let i = 0; i < 43; i++) {
      let w = round(44 * sqrt(1 - ((i - 42) / 42) ** 2))
      b(169 - w - 2, 24 + i, 2 * w + 5, 1, dark)
      b(169 - w, 24 + i, 2 * w, 1, '#4f3998')
      b(169 - w + 2, 24 + i, w * 1.5, 1, '#325cb0')
      b(169 - w + 3, 24 + i, w * 0.89, 1, '#398cbc')
      for (let f of [-0.67, -0.07, 0.65]) {
        let x = round(169 + w * f)
        b(x, 24 + i, 3, 1, '#503061')
        b(x, 24 + i, 1, 1, amber)
      }
    }
    b(117, 64, 105, 8, dark)
    b(119, 65, 101, 4, '#e69549')
    b(120, 65, 100, 2, '#fff39d')
    for (let j = 0; j < 10; j++) b(123 + j * 10, 69, 3, 2, '#85eff5')
    for (let x of [141, 196]) windowLight(x, 91, 7, 8)
    doorway(168, 110, 11)
    // Brass telescope.
    for (let [x, y, u, v, w, col] of [
      [181, 48, 229, 15, 15, dark],
      [183, 49, 229, 18, 10, '#d9743d'],
      [184, 48, 229, 17, 8, '#ffbd4b'],
      [184, 47, 229, 16, 3, pale],
    ])
      ln(x, y, u, v, col, w)
    ln(210, 27, 218, 39, dark, 4)
    ln(211, 26, 219, 38, pale, 2)
    ln(224, 14, 234, 29, dark, 7)
    ln(226, 14, 236, 29, '#ffca56', 4)
    ln(229, 14, 239, 29, '#7de5ff', 3)
    ball(169, 18, 9, 9, '#58356d')
    ball(169, 18, 8, 8, amber)
    ball(171, 16, 6, 6, '#7353b9')
    shine(173, 15, 3, pale)
  }
  function snowman(x, y) {
    ball(x, y, 14, 4, land[1])
    ball(x, y - 9, 10, 11, '#5592b3')
    ball(x, y - 10, 9, 10, '#cfecfc')
    ball(x - 2, y - 12, 7, 7, milk)
    ball(x, y - 23, 8, 8, '#70adcf')
    ball(x, y - 24, 7, 7, milk)
    b(x - 8, y - 18, 17, 4, '#c73447')
    b(x + 4, y - 16, 4, 8, '#e85139')
    b(x - 6, y - 18, 14, 1, '#ffad56')
    b(x - 9, y - 31, 19, 3, dark)
    b(x - 5, y - 38, 11, 8, dark)
    b(x - 5, y - 34, 11, 2, rose)
    for (let u of [-4, 3]) b(x + u, y - 26, 2, 2, dark)
    b(x - 5, y - 23, 6, 2, '#f68d22')
    for (let u of [-12, -8]) b(x - 1, y + u, 2, 2, dark)
  }
  function flower(x, y) {
    if (luna) {
      let h = rand(6) + 5
      b(x, y - h, 2, h, '#422970')
      b(x, y - h, 1, h, pool)
      ball(x, y - h, 4, 2, '#633491')
      ball(x, y - h - 1, 4, 2, one([rose, pool, '#d084ff']))
      b(x - 2, y - h - 2, 2, 1, milk)
    } else {
      ln(x, y, x, y - 6, ice ? '#578cb7' : '#658637')
      ball(x, y - 6, 3, 2, one([milk, pale, ice ? '#8ec7ff' : rose]))
      b(x - 1, y - 7, 2, 2, '#ef9139')
    }
  }
  function staticLayer() {
    cliffs()
    river()
    fence(42, 177, 139, 129, 7)
    fence(276, 100, 397, 158, 8)
    if (citrus) {
      for (let [x, y, h, r, col] of [
        [272, 99, 32, 26, maple],
        [296, 103, 37, 29, orchard],
        [65, 165, 41, 23, maple],
        [100, 148, 42, 33, orchard],
        [376, 145, 45, 25, maple],
        [342, 139, 45, 34, orchard],
        [47, 184, 33, 20, orchard],
      ])
        tree(x, y, h, r, col, col === orchard)
      citrusBar()
    } else if (ice) {
      for (let [x, y, h] of [
        [252, 89, 70],
        [284, 105, 87],
        [323, 115, 73],
        [77, 166, 101],
        [49, 176, 62],
        [111, 142, 64],
        [370, 136, 96],
        [401, 147, 53],
      ])
        pine(x, y, h)
      g.save()
      g.translate(-7, -7)
      snowCabin()
      g.restore()
      snowman(334, 139)
      snowman(70, 214)
    } else {
      tree(307, 109, 42, 28, mint)
      tree(375, 144, 41, 31, lilac)
      tree(66, 169, 47, 27, mint)
      tree(100, 141, 40, 29, lilac)
      crystal(271, 99, 68, 1)
      crystal(337, 140, 61, 0)
      crystal(41, 183, 39, 1)
      observatory()
    }
    for (let [x, y, n] of [
      [54, 193, 6],
      [100, 156, 5],
      [293, 112, 5],
      [359, 143, 4],
      [402, 170, 2],
      [436, 185, 4],
      [408, 209, 5],
      [82, 224, 5],
      [137, 248, 8],
      [205, 273, 7],
      [278, 275, 6],
      [307, 253, 4],
      [396, 224, 4],
    ]) {
      for (let j = 0; j < n; j++) {
        let u = x + (j - n * 0.5) * 4,
          v = y + rand(6)
        if (far(u, v - 5)) {
          bush(u, v, 4 + rand(3), ice ? spruce : luna ? mint : orchard)
          flower(u, v + 1)
        }
      }
    }
    fence(41, 198, 68, 214, 2)
    fence(108, 232, 144, 249, 3)
    fence(166, 259, 194, 274, 2)
    fence(263, 282, 303, 263, 3)
    crystal(93, 227, 19, citrus ? 2 : luna ? 1 : 0)
    crystal(312, 263, 17, luna ? 1 : 0)
    for (let i = 0; i < 77; i++) {
      let x = 21 + rand(432)
      if (x > 321 && x < 373) continue
      let y = front(x),
        l = 4 + rand(17) + (i % 7 === 0 ? 16 : 0)
      if (!ice) {
        for (let k = 0; k < l; k++) {
          let u = x + sin(k * 0.26 + i) * 1.6
          b(u, y + k, 2, 1, luna ? '#50339a' : '#80402d')
          if (k % 4 === 0) {
            let a = k % 8 ? 1 : -1
            b(u + a * 2 - 1, y + k, 3, 4, luna ? '#396ca1' : '#9a5e27')
            b(u + a * 2 - 1, y + k, 2, 2, luna ? pool : amber)
          }
        }
      } else {
        let w = 1 + rand(3)
        for (let j = 0; j < l; j++) {
          let r = round((1 - j / l) * w)
          b(x - r, y + j, 2 * r + 1, 1, '#9dd8fa')
          b(x - r, y + j, r, 1, '#eaffff')
        }
      }
    }
    if (night) {
      g.save()
      g.globalCompositeOperation = 'source-atop'
      b(0, 0, 480, 380, luna ? '#15175456' : ice ? '#16194c60' : '#28124b6c')
      g.restore()
    }
    if (luna || night)
      for (let [x, y] of citrus
        ? [
            [140, 88],
            [167, 89],
            [170, 42],
          ]
        : ice
          ? [
              [137, 83],
              [181, 83],
              [210, 83],
              [158, 46],
              [159, 83],
            ]
          : [
              [141, 90],
              [196, 90],
              [168, 89],
              [170, 17],
            ]) {
        ball(x, y, 14, 13, luna ? '#7bd5ff30' : '#ffad613f')
        ball(x, y, 9, 8, luna ? '#b6c8ff46' : '#ffca5c55')
        b(x - 2, y - 2, 5, 5, luna ? '#bdffff' : '#fff9b6')
      }
  }
  if (!cache[key]) {
    let tile =
      typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : document.createElement('canvas')
    tile.width = W
    tile.height = H
    g = tile.getContext('2d')
    staticLayer()
    g = ctx
    cache[key] = tile
  }
  g.save()
  g.imageSmoothingEnabled = false
  g.drawImage(cache[key], 0, 0)
  seed = 15837
  for (let i = 0; i < 43; i++) {
    let x = 328 + rand(34),
      y = falls(x),
      q = wrap(rng() + t * (ice ? 0.34 : luna ? 0.49 : 0.64) + sin(i) * 0.11)
    if (ice && x < 338) continue
    g.globalAlpha = (1 - q) * 0.89
    b(x + (ice ? 0 : 5 * q * q), y + q * 93, 1, 2 + rand(11), water[4])
  }
  g.globalAlpha = 1
  if (ice)
    for (let j = 0; j < 8; j++) {
      let q = wrap(j * 0.356 + t * 0.35)
      g.globalAlpha = (1 - q) * 0.67
      ball(206 + q * 21 + sin(8 * q) * 4, 13 - q * 27, 2 + q * 4, 2 + q * 3, milk)
    }
  g.globalAlpha = 1
  for (let i = 0; i < (ice ? 95 : 45); i++) {
    let q = wrap(rng() + t * (0.08 + 0.1 * rng())),
      x = 35 + rand(401) + sin(t + i) * 6
    let y = luna ? front(x) - q * 153 : 39 + q * 208
    if (!far(x, y)) continue
    g.globalAlpha = min(1, q * 8, (1 - q) * 6)
    if (ice) {
      if (i % 8 === 0) shine(x, y, 2, milk)
      else b(x, y, 2, 2, milk)
    } else if (citrus) {
      b(x, y, 2 + round(sin(t * 5 + i)), 2, '#cc4c28')
      b(x + 2, y - 1, 3, 2, i % 2 ? '#ffd547' : '#ff8433')
    } else {
      let size = round(1.6 + sin(t * 3 + i) * 1.6)
      ball(x, y, size + 2, size + 2, '#fff7c32a')
      shine(x, y, size, i % 3 ? pool : pale)
    }
  }
  g.globalAlpha = 1
  if (luna) {
    for (let i = 0; i < 3; i++) {
      let x = 178 + 117 * cos(t * 0.48 + 2 * i),
        y = 65 + 38 * sin(t * 0.48 + 2 * i)
      for (let j = 1; j < 11; j++)
        b(
          x + j * sin(t * 0.48 + 2 * i) * 1.9,
          y - j * cos(t * 0.48 + 2 * i) * 0.64,
          j > 6 ? 1 : 2,
          1,
          '#fffda39a',
        )
      ball(x, y, 7, 7, '#ffda652c')
      shine(x, y, 3, pale)
    }
  } else if (citrus) {
    for (let i = 0; i < 3; i++) {
      let a = (t * 1.2 + i / 3) % 1
      g.globalAlpha = 1 - a
      shine(158 + i * 11 + 4 * sin(t + i), 39 - a * 19, 2, pale)
    }
  }
  g.restore()
}
