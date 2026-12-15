function giLandscape(ctx, t, night, weather, wind = 0.3) {
  const W = 480,
    H = 380,
    { sin, cos, abs, floor, round, min, max, sqrt } = Math
  let g = ctx,
    seed = 1933
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    pick = (a) => a[floor(a.length * rnd())]
  const box = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(round(x), round(y), round(w), round(h))
  }
  const dot = (x, y, c) => box(x, y, 1, 1, c)
  function line(x1, y1, x2, y2, c, w = 1) {
    let n = max(1, round(max(abs(x2 - x1), abs(y2 - y1))))
    for (let j = 0; j <= n; j++) box(x1 + ((x2 - x1) * j) / n, y1 + ((y2 - y1) * j) / n, w, w, c)
  }
  function oval(x, y, w, h, c) {
    h = max(1, round(h))
    for (let i = -h; i <= h; i++) {
      let j = round(w * sqrt(1 - (i / (h + 0.35)) ** 2))
      box(x - j, y + i, j * 2 + 1, 1, c)
    }
  }
  function tri(a, b, c, col) {
    let [x, y] = a,
      [u, v] = b,
      [l, m] = c
    for (let Y = min(y, v, m); Y <= max(y, v, m); Y++) {
      let s = [],
        add = (i, j, k, h) => {
          if (j !== h && Y >= min(j, h) && Y <= max(j, h)) s.push(i + ((Y - j) / (h - j)) * (k - i))
        }
      add(x, y, u, v)
      add(u, v, l, m)
      add(l, m, x, y)
      if (s.length) box(min(...s), Y, round(max(...s)) - round(min(...s)) + 1, 1, col)
    }
  }
  function curve(points, x) {
    for (let i = 1; i < points.length; i++) {
      let [u, v] = points[i - 1],
        [l, m] = points[i]
      if (x <= l) return v + ((m - v) * (x - u)) / (l - u)
    }
    return points[points.length - 1][1]
  }
  let L = '#472b46',
    D = '#243952',
    A = '#316759',
    moss = '#408149',
    leaf = '#80ba42',
    sun = '#cee568',
    cream = '#fff4b8',
    wood = '#824232',
    rose = '#ff7090',
    gold = '#ffb641'
  const front = (x) =>
    round(
      curve(
        [
          [15, 184],
          [23, 198],
          [53, 216],
          [87, 235],
          [104, 236],
          [140, 257],
          [178, 273],
          [195, 283],
          [220, 292],
          [245, 294],
          [266, 289],
          [285, 281],
          [309, 269],
          [340, 250],
          [365, 244],
          [401, 226],
          [410, 214],
          [445, 202],
          [458, 194],
          [465, 180],
        ],
        x,
      ) +
        1.6 * sin(x * 0.13) +
        1.1 * sin(x * 0.33),
    )
  const back = (x) =>
    round(
      curve(
        [
          [15, 182],
          [44, 159],
          [77, 141],
          [113, 113],
          [159, 96],
          [190, 83],
          [217, 71],
          [251, 66],
          [288, 80],
          [324, 92],
          [349, 106],
          [395, 128],
          [434, 151],
          [465, 178],
        ],
        x,
      ) +
        2 * sin(x * 0.29),
    )
  const startFall = (x) => round(257 - (x - 331) * 0.48)
  function cliff() {
    let x = 16
    while (x < 465) {
      let w = min(465 - x, 6 + floor(rnd() * 19)),
        h = round((15 + 55 * (1 - abs(240 - x) / 226)) * (0.55 + rnd() * 0.52)),
        end = front(x) + h,
        cut = round(w * (0.4 + rnd() * 0.4))
      let p =
        x < 240
          ? ['#b07b64', '#875162', '#6e485e', '#503550', '#364062']
          : ['#80606e', '#664762', '#543956', '#403352', '#29375d']
      if (x > 225 && x < 253) h += 11
      for (let i = 0; i < w; i++) {
        let y = front(x + i),
          len = round(h - (i > cut ? (i - cut) * 1.12 : (cut - i) * 0.42) + sin(i * 0.56) * 2),
          off = i > cut ? 1 : 0
        box(x + i, y, 1, len + 2, D)
        for (let j = 0; j < len - 1; j++) {
          let band =
            j < len * 0.19 + 0.28 * i ? 0 : j < len * 0.38 + 0.5 * i ? 1 : j < len * 0.65 + 0.16 * i ? 2 : 3
          dot(x + i, y + j, p[min(4, band + off)])
        }
        if (i < 2) box(x + i, y + 8, 1, min(15, len - 9), p[0])
      }
      for (let k = 0; k < w * 0.35; k++) {
        let u = x + rnd() * w
        box(u, front(u) + h * (0.11 + rnd() * 0.4), 1 + rnd() * 3, 2, pick([p[0], p[1], p[2]]))
      }
      x += w
    }
    for (x = 15; x <= 465; x++) {
      let b = back(x),
        f = front(x),
        h = round(3 + 5 * (1 + sin(x * 0.26)) * 0.5 + 4 * rnd())
      box(x, b, 1, f - b + 1, '#91cc57')
      box(x, f - 5, 1, 8 + h, '#23525a')
      box(x, f - 4, 1, 4 + h, '#388354')
      box(x, f - 2, 1, 5, '#66ad4a')
      box(x, f - 3, 1, 2, '#cbe966')
    }
    for (let i = 0; i < 280; i++) {
      let a = 22 + rnd() * 430,
        b = back(a),
        y = b + rnd() * (front(a) - b - 11)
      if (front(a) - b > 22)
        oval(a, y, 3 + floor(rnd() * 8), 1 + rnd() * 2, pick(['#a3d851', '#7ebb55', '#99d453', '#b6db63']))
    }
    for (let i = 0; i < 1350; i++) {
      let u = 21 + 438 * rnd(),
        b = back(u),
        y = b + 4 + (front(u) - b - 7) * rnd()
      if (abs(u - 240) / 2 + abs(y - 184) > 82) {
        let col = pick(['#66ad46', '#b9e65f', '#6cb64e', '#d0ea68', '#84c356'])
        box(u, y, 3, 1, col)
        if (rnd() < 0.5) dot(u + 1, y - 1, col)
      }
    }
  }
  function bush(x, y, r, p) {
    oval(x, y, r + 1, 0.8 * r, p[0])
    oval(x - 1, y - 2, r, 0.75 * r, p[1])
    oval(x - 2, y - 0.33 * r, 0.9 * r, 0.65 * r, p[2])
    for (let i = 0; i < r * 2; i++) {
      let a = rnd() * 6.283,
        u = 0.4 + rnd() * 0.55,
        z = sin(a) * u,
        v = cos(a) * u,
        c = p[max(1, min(4, round(2.55 - 1.45 * z - 0.34 * v + rnd() * 0.64)))]
      box(x + r * v - 1, y + r * z * 0.71 - 0.18 * r, 2 + floor(rnd() * 3), 1 + floor(rnd() * 2), c)
    }
    for (let i = 0; i < r * 0.38; i++) box(x - r * 0.69 + rnd() * r, y - r * (0.6 + rnd() * 0.25), 2, 1, p[4])
  }
  let winter = ['#214f52', '#18675a', '#259364', '#50b865', '#9bda62'],
    spring = ['#205850', '#32834d', '#5cae45', '#86cc48', '#d0ed66'],
    cherry = ['#81435d', '#c9567a', '#eb7798', '#ffa1ac', '#ffe0cc']
  function tree(x, y, h, r, p) {
    oval(x, y, r + 4, 6, '#62a754')
    oval(x, y, r * 0.65, 4, '#4e9652')
    let trunk = '#643949'
    line(x - 6, y - 2, x - 3, y - h, trunk, 7)
    line(x - 7, y - 6, x - 5, y - h, '#9a5340', 4)
    line(x - 4, y - 7, x - 5, y - h, '#cb8047')
    line(x, y - 9, x + r * 0.49, y - h * 0.78, trunk, 4)
    line(x, y - 11, x + r * 0.49, y - h * 0.78, '#c57844', 1)
    line(x - 2, y - 19, x - r * 0.58, y - h * 0.85, trunk, 5)
    for (let z of [-1, 1]) line(x - 3, y - 5, x + z * 10, y, trunk, 2)
    for (let j = 0; j < 9; j++) {
      let a = (j + 1) * 0.64
      bush(x + sin(a) * r * 0.74, y - h + cos(a) * r * 0.58, r * (0.43 + rnd() * 0.21), p)
    }
    bush(x - 4, y - h - 5, 0.75 * r, p)
    bush(x - 6, y - h - r * 0.64, 0.58 * r, p)
    bush(x + r * 0.6, y - h - 6, 0.45 * r, p)
  }
  function fence(x, y, X, Y, count) {
    for (let a of [6, 12]) {
      line(x, y - a, X, Y - a, '#854638', 3)
      line(x, y - a, X, Y - a, '#ffe492')
    }
    for (let i = 0; i <= count; i++) {
      let u = x + ((X - x) * i) / count,
        v = y + ((Y - y) * i) / count
      box(u - 3, v - 17, 6, 18, '#834739')
      box(u - 2, v - 16, 4, 15, '#d4854d')
      box(u - 2, v - 15, 1, 13, '#f7b864')
      box(u - 3, v - 18, 6, 3, '#ffd986')
    }
  }
  function vine(x, y, n) {
    let a = x
    for (let j = 0; j < n; j++) {
      a += sin(j / 7 + x) * 0.45
      box(a, y + j, 2, 1, '#214452')
      if (j % 4 === 0) {
        let d = j % 8 ? 1 : -1,
          u = a + d * 3
        line(a, y + j, u, y + j - 1, '#265252')
        box(u - 1, y + j - 2, 3, 4, '#35805a')
        box(u - 1, y + j - 2, 2, 2, j < n / 2 ? '#90c449' : '#59a35c')
      }
    }
  }
  function flower(x, y, c) {
    line(x, y, x, y - 5, A)
    box(x - 2, y - 2, 2, 1, '#428040')
    box(x - 2, y - 5, 5, 2, c)
    box(x - 1, y - 6, 3, 4, c)
    box(x, y - 5, 2, 2, '#ffbe39')
  }
  function gardenBed(x, y, n) {
    for (let i = 0; i < n; i++) {
      let u = x + (i - n * 0.5) * 4,
        v = y + rnd() * 6
      oval(u, v, 4, 3, pick([A, '#67a538', '#51a347']))
      flower(u, v, pick([cream, '#fc7792', '#ffe879', '#fff7ea', '#dc92ec']))
    }
  }
  function wheel(x, y, r) {
    oval(x, y, r + 2, r + 2, wood)
    oval(x, y, r, r, '#f9b857')
    oval(x, y, r - 2, r - 2, '#6c4c42')
    box(x - r, y - 1, r * 2, 2, gold)
    box(x - 1, y - r, 2, r * 2, gold)
  }
  function cottage() {
    // A tiny orchard lodge, with a copper dormer and half-timbered plaster walls.
    oval(173, 111, 59, 9, '#61a345')
    box(131, 73, 73, 44, wood)
    box(135, 75, 65, 38, '#ffdf98')
    tri([202, 73], [243, 62], [243, 103], '#d08656')
    tri([202, 73], [202, 117], [243, 103], '#e6a266')
    for (let j = 0; j < 7; j++) line(202, 80 + j * 5, 242, 67 + j * 5, '#c2754a')
    line(201, 116, 243, 102, L, 3)
    line(202, 114, 243, 100, '#8d5949', 2)
    box(239, 69, 5, 33, wood)
    for (let x of [214, 231]) {
      box(x - 5, 80 - (x - 214) * 0.3, 10, 14, wood)
      box(x - 3, 81 - (x - 214) * 0.3, 6, 10, '#fff4a5')
      box(x, 80 - (x - 214) * 0.3, 1, 12, wood)
    }
    box(217, 22, 14, 30, L)
    box(218, 23, 11, 29, '#c36c52')
    for (let i = 0; i < 5; i++) box(218, 23 + i * 5, 11, 1, '#ed9c73')
    box(215, 20, 17, 6, L)
    box(216, 21, 15, 3, '#f48760')
    for (let j = 0; j < 43; j++) {
      let u = round(166 + j * 0.96),
        v = round(215 + j * 0.96)
      line(u, 33 + j, v, 22 + j, '#7a3040', 3)
      line(u, 32 + j, v, 21 + j, ['#ff8754', '#ff9652', '#f67c47', '#e3593d', '#bd4140', '#963541'][j % 6], 2)
      if (j % 6 === 2)
        for (let l = 0; l < 6; l++) box(u + 7 * l + (j % 4) * 0.9, 32 + j - 1.55 * l, 2, 2, '#f49562')
    }
    line(202, 77, 257, 64, L, 4)
    line(202, 75, 257, 62, gold, 2)
    tri([128, 78], [166, 34], [204, 78], '#ffd798')
    for (let j = 0; j < 3; j++) box(155 - j * 6, 53 + j * 7, 23 + j * 12, 2, '#e49e67')
    for (let x of [131, 151, 178, 198]) box(x, 77, 4, 39, '#985039')
    box(128, 74, 78, 6, wood)
    box(128, 74, 78, 2, '#e99661')
    for (let a of [-1, 1]) {
      line(165, 30, 165 + a * 45, 75, L, 6)
      line(165, 30, 165 + a * 45, 75, '#bc4236', 4)
      line(165, 30, 165 + a * 45, 75, '#ffae63', 2)
      line(166, 38, 166 + a * 34, 76, wood, 2)
    }
    wheel(167, 58, 9)
    for (let x of [136, 184]) {
      box(x, 85, 13, 17, wood)
      box(x + 2, 87, 9, 12, '#fff9b6')
      box(x + 6, 85, 2, 15, wood)
      box(x, 91, 13, 2, wood)
      box(x - 2, 101, 17, 5, '#a85a39')
      box(x - 2, 101, 17, 2, '#f27747')
      for (let j = 0; j < 3; j++) flower(x + j * 5, 103, j === 1 ? rose : cream)
    }
    oval(166, 94, 11, 11, wood)
    box(155, 94, 23, 22, wood)
    oval(166, 94, 8, 8, '#217669')
    box(158, 94, 17, 21, '#307c74')
    for (let j = 0; j < 3; j++) box(159 + 5 * j, 93, 2, 21, '#419c82')
    wheel(166, 93, 4)
    box(171, 104, 3, 3, gold)
    box(151, 115, 30, 4, '#914f37')
    box(151, 115, 30, 2, '#ffc482')
    for (let x of [138, 198]) bush(x, 114, 7, spring)
    gardenBed(138, 113, 5)
    gardenBed(196, 111, 4)
  }
  function water() {
    const edge = (y) =>
      curve(
        [
          [131, 396],
          [146, 418],
          [165, 430],
          [184, 428],
          [205, 410],
          [221, 384],
          [240, 359],
          [249, 351],
          [268, 347],
        ],
        y,
      )
    for (let y = 134; y < 260; y++) {
      let r = round(7 + min(12, (y - 134) / 7)),
        u = round(edge(y) + sin(y * 0.25) * 1.5)
      for (let x = u - r; x <= u + r; x++) {
        let d = abs(x - u)
        if (y > front(x) + 3) continue
        dot(
          x,
          y,
          d === r
            ? '#406d51'
            : d > r - 3
              ? '#ffd77a'
              : d > r - 5
                ? '#8fefd4'
                : d > r - 9
                  ? '#4edcd5'
                  : '#35c3ce',
        )
      }
      if (rnd() < 0.45) box(u - 5 + rnd() * 8, y, 4, 1, '#baf4d3')
    }
    for (let i = 0; i < 36; i++) {
      let x = 332 + i,
        y = startFall(x),
        col =
          i % 8 === 0 ? '#6be9e1' : i < 8 ? '#37b5c3' : i < 18 ? '#4cd7d1' : i > 27 ? '#a4f8d9' : '#75f1df'
      let h = round(96 + 12 * sin(i * 4.9))
      for (let j = 0; j < h; j += 3) {
        let f = j / h
        g.globalAlpha = 1 - f * f
        box(x + 8 * f * f, y + j, 2, 3, col)
      }
      g.globalAlpha = 1
      if (i % 2 === 0) oval(x, y, 2, 2, '#b7ffeb')
    }
  }
  function bridge() {
    for (let j = 0; j < 10; j++) {
      let x = 406 + j * 4,
        y = 166 + j * 2 - round(sin((3.14 * j) / 9) * 5)
      line(x, y, x - 9, y + 16, wood, 6)
      line(x, y, x - 9, y + 16, '#daa064', 4)
      line(x, y, x - 9, y + 16, '#ffe391')
    }
    for (let j = 0; j < 2; j++) {
      let x = 405 - j * 8,
        y = 167 + j * 16
      for (let i = 0; i < 3; i++) {
        let a = x + 18 * i,
          b = y + 9 * i - (i === 1 ? 5 : 0)
        box(a - 1, b - 10, 4, 15, wood)
        box(a - 1, b - 11, 4, 3, '#f8cd78')
      }
      line(x, y - 8, x + 18, y - 4, wood, 2)
      line(x + 18, y - 4, x + 36, y + 10, wood, 2)
    }
  }
  function gem(x, y) {
    for (let i = 0; i < 3; i++) {
      let u = x + i * 7,
        v = y - (i === 1 ? 5 : 0)
      tri([u - 5, v - 6], [u, v - 17], [u + 5, v - 6], '#e8fff2')
      tri([u - 5, v - 6], [u, v + 1], [u + 5, v - 6], '#3696ad')
      tri([u, v - 14], [u, v + 1], [u + 5, v - 6], '#3ee9d5')
      tri([u, v - 14], [u, v + 1], [u - 4, v - 6], '#c6f9ed')
    }
  }
  function staticLayer() {
    cliff()
    water()
    for (let i = 0; i < 49; i++) {
      let x = 22 + 432 * rnd()
      if (x > 326 && x < 376) continue
      vine(x, front(x) - 1, round(5 + 18 * rnd() + (i % 9 === 0 ? 22 : 0)))
    }
    tree(288, 109, 38, 28, winter)
    tree(261, 93, 30, 19, spring)
    fence(52, 161, 128, 123, 5)
    fence(278, 105, 401, 155, 8)
    tree(73, 147, 38, 27, winter)
    tree(106, 146, 46, 32, spring)
    tree(381, 145, 42, 23, winter)
    tree(334, 132, 47, 37, cherry)
    for (let i = 0; i < 16; i++) {
      let x = 293 + 91 * rnd(),
        y = 112 + 0.4 * (x - 290) + rnd() * 8
      box(x, y, 2, 1, '#ffb3b7')
    }
    cottage()
    tree(48, 177, 34, 20, spring)
    for (let [x, y, r] of [
      [60, 157, 10],
      [82, 154, 8],
      [112, 144, 7],
      [120, 130, 9],
      [306, 117, 10],
      [359, 131, 8],
      [389, 147, 8],
      [435, 161, 8],
      [449, 173, 8],
      [72, 220, 7],
      [90, 225, 8],
      [282, 265, 7],
      [311, 260, 7],
      [412, 208, 7],
      [396, 218, 7],
    ])
      bush(x, y, r, spring)
    for (let [x, y, n] of [
      [55, 168, 6],
      [96, 151, 6],
      [117, 139, 5],
      [318, 122, 5],
      [354, 141, 5],
      [385, 160, 7],
      [440, 174, 4],
      [60, 204, 5],
      [85, 219, 6],
      [142, 248, 6],
      [212, 281, 6],
      [267, 273, 6],
      [311, 252, 7],
      [389, 221, 4],
    ])
      gardenBed(x, y, n)
    fence(37, 197, 68, 213, 2)
    fence(108, 231, 146, 251, 3)
    fence(161, 256, 190, 272, 2)
    fence(268, 278, 299, 264, 2)
    gem(90, 224)
    gem(308, 262)
    bridge()
    if (night) {
      g.save()
      g.globalCompositeOperation = 'source-atop'
      box(0, 0, W, H, '#23245666')
      g.restore()
      for (let [x, y] of [
        [166, 57],
        [141, 92],
        [190, 92],
        [214, 87],
        [230, 82],
      ]) {
        oval(x, y, 16, 15, '#febf5040')
        oval(x, y, 10, 10, '#ffca594d')
        box(x - 2, y - 3, 5, 7, '#fffbc7')
      }
    }
  }
  // Cache only the painted island. Clouds, falls and petals continue to move.
  let cache = giLandscape.cache || (giLandscape.cache = {}),
    mode = night ? 'n' : 'd'
  if (!cache[mode]) {
    let tile =
      typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(W, H)
        : typeof document !== 'undefined' && document.createElement
          ? document.createElement('canvas')
          : null
    if (tile) {
      tile.width = W
      tile.height = H
      g = tile.getContext('2d')
      staticLayer()
      g = ctx
      cache[mode] = tile
    } else staticLayer()
  }
  if (cache[mode]) g.drawImage(cache[mode], 0, 0)
  seed = 184
  g.save()
  for (let j = 0; j < 48; j++) {
    let x = 332 + rnd() * 35,
      h = startFall(x),
      a = (rnd() + t * (0.54 + rnd() * 0.39)) % 1
    g.globalAlpha = 0.68 * (1 - a)
    box(x + a * a * 7, h + 90 * a, 1, 1 + floor(15 * rnd()), '#dbfffa')
  }
  for (let i = 0; i < 17; i++) {
    let a = (t * 0.5 + i * 0.314) % 1
    g.globalAlpha = 0.68 * (1 - a)
    oval(334 + rnd() * 31 + sin(i) * a * 6, 239 + rnd() * 12 - a * 12, 1 + a * 2, 1 + a, '#d9ffef')
  }
  for (let j = 0; j < 9; j++) {
    let a = (j * 0.23 + t * 0.33) % 1
    g.globalAlpha = (1 - a) * 0.72
    oval(223 + a * 17 + sin(a * 8) * 4, 19 - a * 23, 2 + a * 4, 2 + a * 3, '#fffde9')
  }
  for (let i = 0; i < 17; i++) {
    let u = (rnd() + t * (0.095 + rnd() * 0.05)) % 1,
      x = 296 + rnd() * 78 + sin(t + i) * 4 + u * (8 + 7 * wind),
      y = 64 + u * (56 + (x - 293) * 0.41)
    g.globalAlpha = min(1, 5 * u, 8 * (1 - u))
    box(x, y, 1 + round(abs(sin(t * 3 + i))), 1 + round(abs(cos(t * 2 + i))), i % 2 ? '#ffbbae' : '#ffe4d7')
  }
  for (let j = 0; j < 14; j++) {
    let x = 66 + 332 * rnd(),
      y = front(x) - 6 + sin(t * 1.5 + j) * 6
    g.globalAlpha = 0.56 + 0.4 * sin(t * 3 + j)
    oval(x + sin(t + j) * 3, y, 2, 2, '#fff97848')
    box(x + sin(t + j) * 3, y, 1, 1, '#fffda8')
  }
  g.restore()
}
