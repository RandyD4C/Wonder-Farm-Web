function ranchLandscape(ctx, t, night, w) {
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
          [53, 225],
          [87, 247],
          [104, 255],
          [140, 274],
          [178, 282],
          [195, 286],
          [220, 296],
          [245, 294],
          [266, 290],
          [285, 283],
          [309, 277],
          [340, 267],
          [365, 254],
          [401, 236],
          [410, 225],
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
          [44, 145],
          [77, 121],
          [113, 106],
          [159, 91],
          [190, 78],
          [217, 71],
          [251, 66],
          [288, 74],
          [324, 86],
          [349, 101],
          [395, 125],
          [434, 147],
          [465, 178],
        ],
        x,
      ) +
        2 * sin(x * 0.29),
    )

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
      if (abs(u - 240) / 2 + abs(y - 184) > 82 || rnd() < 0.62) {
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
  const ink = '#53273b',
    red = '#dc4c37',
    rust = '#913042',
    brick = '#bc3b34',
    milk = '#fff4c9',
    linen = '#f3c989'
  function timber(x, y, len, w = 5) {
    box(x, y, w, len, ink)
    box(x + 1, y, w - 2, len - 1, linen)
    box(x + 1, y, 1, len - 2, milk)
  }
  function stripe(x, y, w, h) {
    box(x, y, w, h, ink)
    box(x, y + 1, w, h - 2, linen)
    box(x, y + 1, w, 1, milk)
  }
  function win(x, y, w, h) {
    box(x - 1, y - 1, w + 2, h + 2, ink)
    box(x, y, w, h, milk)
    box(x + 2, y + 2, w - 4, h - 4, '#563347')
    box(x + 3, y + 4, w - 6, h - 6, '#68a5a8')
    for (let i = 0; i < w - 8; i++) box(x + 4 + i, y + h - 4 - (i * (h - 10)) / (w - 8), 2, 2, '#afd4b6')
    box(x + (w - 2) / 2, y, 2, h, linen)
    box(x, y + h / 2, w, 2, linen)
    stripe(x - 2, y + h - 1, w + 4, 4)
  }
  function hay(x, y, r = 1) {
    g.save()
    g.translate(x, y)
    g.scale(r, r)
    oval(0, 1, 17, 5, '#619745')
    box(-14, -16, 30, 17, '#a45a32')
    box(-13, -15, 28, 14, '#d68738')
    box(-13, -14, 22, 12, '#efae39')
    box(-12, -17, 26, 4, '#f5ba43')
    box(-13, -16, 21, 3, '#ffe565')
    for (let i = 0; i < 31; i++)
      box(-13 + rnd() * 22, -14 + rnd() * 13, 1 + rnd() * 2, 1, pick(['#ffe265', '#fec247', '#d88433']))
    for (let i of [-9, 3]) {
      box(i, -16, 3, 16, '#98502c')
      box(i + 1, -15, 1, 13, '#c16835')
      box(i + 1, -17, 3, 2, '#9d5530')
    }
    g.restore()
  }
  function barn() {
    oval(272, 105, 83, 13, '#64a649')
    // Painted siding with its shaded eastern wall.
    for (let i = 0; i < 50; i++) {
      let top = round(71 - i * 0.36)
      box(291 + i, top, 1, 42, ink)
      box(291 + i, top, 1, 40, i % 6 === 0 ? '#83293c' : i % 6 < 3 ? '#b03938' : '#a3353c')
    }
    line(291, 108, 341, 90, ink, 3)
    line(291, 107, 341, 89, linen, 2)
    timber(337, 51, 42, 5)
    win(303, 76, 11, 13)
    win(321, 70, 11, 13)
    for (let i = 0; i < 94; i++) {
      let d = abs(i - 47),
        top = round(25 + min(27, d) * 0.63 + max(0, d - 27) * 1.58)
      box(199 + i, top, 1, 114 - top, ink)
      box(199 + i, top + 1, 1, 109 - top, i % 6 === 0 ? brick : i % 6 === 1 ? '#fb6948' : red)
    }
    stripe(199, 108, 94, 6)
    timber(198, 68, 46, 6)
    timber(287, 66, 48, 6)
    // Two gambrel roof pitches, hand laid charcoal and slate shingles.
    for (let i = 0; i < 55; i++) {
      let u = round(245 + min(i, 17) * 1.68 + max(0, i - 17) * 0.64),
        dx = 46,
        dy = 16
      line(u, 26 + i, u + dx, 26 + i - dy, ink, 3)
      line(u, 24 + i, u + dx, 24 + i - dy, ['#395777', '#62728f', '#4d6689', '#46577d', '#324165'][i % 5], 2)
      if (i % 5 === 2) for (let j = 0; j < 4; j++) box(u + 3 + j * 10, 24 + i - 1 - j * 3.4, 3, 1, '#8495ae')
    }
    line(293, 80, 341, 63, ink, 4)
    line(293, 79, 341, 62, linen, 2)
    line(246, 25, 291, 10, ink, 3)
    line(246, 24, 291, 9, '#98a6b6', 2)
    for (let a of [-1, 1]) {
      for (let [j, col] of [
        [6, ink],
        [4, linen],
        [2, milk],
      ]) {
        line(244, 23, 244 + a * 29, 40, col, j)
        line(244 + a * 29, 40, 244 + a * 52, 79, col, j)
      }
      line(246, 32, 246 + a * 25, 47, brick, 2)
      line(246 + a * 25, 47, 246 + a * 40, 72, brick, 2)
    }
    stripe(200, 71, 91, 5)
    stripe(217, 66, 57, 5)
    // Open hayloft.
    box(232, 41, 27, 26, ink)
    box(233, 42, 25, 24, linen)
    box(235, 44, 21, 22, '#552a36')
    box(237, 46, 17, 16, '#321c32')
    for (let i = 0; i < 35; i++)
      line(237 + rnd() * 16, 65, 237 + rnd() * 17, 57 + rnd() * 7, pick(['#d08532', '#fcc442', '#ffe465']))
    box(231, 65, 29, 2, milk)
    // Copper bell hanging from the ridge of the hayloft.
    box(245, 44, 2, 5, wood)
    box(242, 48, 8, 6, wood)
    box(243, 48, 5, 5, '#fb8e2b')
    box(243, 49, 2, 3, '#fff7ab')
    box(241, 52, 10, 2, wood)
    box(241, 52, 9, 1, gold)
    box(245, 54, 2, 2, gold)
    for (let x of [208, 270]) win(x, 81, 12, 14)
    box(224, 76, 43, 38, ink)
    for (let a of [226, 246]) {
      box(a, 77, 19, 35, linen)
      box(a + 2, 79, 15, 31, brick)
      for (let j = 0; j < 4; j++) box(a + 3 + j * 4, 80, 2, 29, red)
      line(a + 1, 79, a + 16, 108, milk, 2)
      line(a + 16, 79, a + 1, 108, milk, 2)
      box(a === 226 ? 241 : 248, 94, 2, 4, ink)
    }
    stripe(221, 74, 49, 5)
    box(240, 72, 11, 4, ink)
    box(242, 73, 7, 3, gold)
    line(215, 116, 277, 116, '#a87248', 2)
    for (let x of [206, 277]) {
      bush(x, 111, 7, spring)
      gardenBed(x, 110, 4)
    }
  }
  function coop() {
    oval(138, 122, 44, 9, '#65a247')
    for (let x of [111, 123, 162, 177]) {
      box(x, 102, 6, 22, wood)
      box(x + 1, 104, 2, 19, '#e79c48')
    }
    box(109, 85, 60, 30, ink)
    for (let i = 0; i < 6; i++) {
      box(110, 86 + i * 4, 56, 4, i % 2 ? '#e69c49' : '#f3b350')
      box(110, 86 + i * 4, 56, 1, '#ffd779')
    }
    for (let i = 0; i < 22; i++) box(168 + i, 86 - i * 0.35, 1, 28, i % 4 ? '#bb6935' : wood)
    stripe(107, 108, 62, 6)
    timber(108, 84, 28)
    timber(164, 84, 28)
    for (let i = -28; i <= 28; i++) box(138 + i, 63 + abs(i) * 0.76, 1, 23 - abs(i) * 0.76, '#fcc969')
    for (let i = 0; i < 27; i++) {
      let x = 136 + i * 1.29
      line(x, 63 + i, x + 22, 55 + i, ['#ad4536', '#ed6634', '#ff9750', '#da4930', '#a73937'][i % 5], 3)
    }
    for (let j of [-1, 1]) {
      line(136, 61, 136 + j * 34, 86, ink, 5)
      line(136, 61, 136 + j * 34, 86, red, 3)
      line(136, 61, 136 + j * 34, 86, '#ffb65f')
    }
    oval(138, 78, 6, 6, wood)
    oval(138, 78, 4, 4, ink)
    box(134, 77, 9, 2, milk)
    box(137, 74, 2, 9, milk)
    win(116, 91, 12, 11)
    box(137, 89, 19, 23, wood)
    box(139, 91, 15, 21, '#512639')
    box(140, 94, 13, 16, '#302437')
    box(139, 109, 15, 2, '#b57b42')
    for (let i = 0; i < 22; i++) {
      let x = 136 + i * 0.52
      box(x, 111 + i, 19, 1, wood)
      box(x + 1, 111 + i, 16, 1, ['#f8c16d', '#ed9951', '#c97a40', '#aa6038'][i % 4])
    }
    box(145, 133, 21, 2, '#874338')
  }
  function trough() {
    let x = 201,
      y = 207
    oval(222, 217, 25, 5, '#5c994f')
    box(x, y, 41, 11, wood)
    box(x + 1, y + 2, 38, 7, '#bf7139')
    for (let i = 0; i < 8; i++) {
      box(x + 2 + i * 5, y + 1, 1, 8, '#955138')
      box(x + 3 + i * 5, y + 1, 2, 7, '#dd8941')
    }
    line(x, y + 5, x + 39, y + 5, '#7b4842', 2)
    for (let i = 0; i < 9; i++) {
      let u = x + i * 0.65,
        v = y - i
      box(u, v, 41, 1, wood)
      if (i > 0 && i < 8) box(u + 1, v, 39, 1, '#fdce75')
      if (i > 1 && i < 7) box(u + 3, v, 35, 1, i < 4 ? '#48d4cf' : i === 6 ? '#297e98' : '#339fb9')
    }
    box(x + 12, y - 3, 6, 1, '#b6ffff')
  }
  function pasture() {
    cliff()
    for (let i = 0; i < 54; i++) {
      let x = 26 + 426 * rnd()
      vine(x, front(x) - 2, round(7 + 16 * rnd() + (i % 13 === 0 ? 21 : 0)))
    }
    // A worn lane leads from the barn to the gate.
    for (let y = 110; y < 292; y++) {
      let u = round(231 + 13 * cos((y - 110) / 38) + 4 * sin(y * 0.075)),
        v = round(10 + 4 * sin(y * 0.081))
      box(u - v + rnd() * 4, y, 2 * v + 2, 1, '#ccce66')
      box(u - v / 2, y, v + 3, 1, '#e3cd77')
      if (rnd() < 0.6)
        box(u - v + rnd() * 2 * v, y, 2 + rnd() * 3, 1, pick(['#f7e391', '#c3b663', '#c9ac5d', '#acbb55']))
    }
    tree(186, 98, 41, 24, winter)
    tree(108, 118, 43, 25, spring)
    tree(371, 123, 48, 30, spring)
    tree(408, 145, 40, 24, winter)
    fence(37, 159, 126, 113, 6)
    fence(324, 105, 439, 164, 7)
    tree(58, 155, 35, 25, winter)
    barn()
    coop()
    hay(74, 132, 0.86)
    hay(96, 132, 0.81)
    hay(85, 119, 0.72)
    for (let k = 0; k < 16; k++) {
      let x = 317 + rnd() * 21,
        y = 110 + rnd() * 4
      line(x, y, x - 4, y - 16, '#a88932')
      for (let j = 0; j < 4; j++) {
        box(x - 5 + j * 0.4, y - 16 + j * 2, 2, 1, '#ffd523')
        box(x - 3 + j * 0.4, y - 15 + j * 2, 2, 1, '#fff9a9')
      }
    }
    hay(342, 118, 0.97)
    hay(368, 121, 0.81)
    hay(356, 104, 0.83)
    for (let [x, y, r] of [
      [29, 181, 8],
      [49, 171, 11],
      [70, 143, 7],
      [123, 130, 6],
      [178, 120, 6],
      [395, 147, 7],
      [411, 154, 9],
      [430, 170, 11],
      [443, 177, 7],
      [424, 204, 7],
      [364, 236, 9],
      [311, 265, 8],
      [180, 266, 8],
      [87, 227, 7],
      [60, 205, 8],
    ])
      bush(x, y, r, spring)
    for (let [x, y, n] of [
      [43, 183, 5],
      [60, 144, 5],
      [117, 132, 5],
      [182, 126, 3],
      [310, 115, 5],
      [396, 153, 6],
      [428, 182, 6],
      [416, 199, 5],
      [364, 240, 6],
      [318, 261, 5],
      [267, 279, 4],
      [159, 260, 6],
      [83, 226, 6],
      [62, 213, 6],
    ])
      gardenBed(x, y, n)
    fence(201, 135, 218, 166, 2)
    fence(212, 226, 203, 276, 3)
    trough()
    fence(27, 192, 77, 226, 3)
    fence(160, 264, 209, 280, 3)
    fence(247, 280, 285, 268, 2)
    fence(319, 257, 397, 222, 5)
    hay(76, 213, 0.68)
    hay(185, 243, 0.83)
    for (let [x, y] of [
      [218, 167],
      [204, 279],
      [247, 279],
      [401, 220],
      [35, 195],
    ]) {
      box(x - 4, y - 24, 8, 10, ink)
      box(x - 2, y - 22, 4, 6, '#ffe084')
      box(x - 4, y - 25, 8, 2, wood)
      if (night) {
        oval(x, y - 19, 10, 10, '#ffb74944')
        box(x - 2, y - 22, 4, 6, '#fffdb5')
      }
    }
    if (night) {
      g.save()
      g.globalCompositeOperation = 'source-atop'
      box(0, 0, W, H, '#23245669')
      g.restore()
      for (let [x, y] of [
        [214, 87],
        [276, 87],
        [309, 82],
        [327, 76],
        [122, 96],
        [138, 78],
        [218, 148],
        [204, 260],
        [247, 260],
        [401, 201],
        [35, 176],
      ]) {
        oval(x, y, 14, 13, '#ffae413b')
        oval(x, y, 9, 9, '#ffb4485a')
        box(x - 2, y - 3, 5, 6, '#fff2a1')
      }
    }
  }
  let cache = ranchLandscape.cache || (ranchLandscape.cache = {}),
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
      pasture()
      g = ctx
      cache[mode] = tile
    } else pasture()
  }
  if (cache[mode]) ctx.drawImage(cache[mode], 0, 0)
  g.save()
  // Wind indicator, water glints, grass tufts, lanterns and drifting fireflies.
  line(247, 22, 247, 6, ink, 2)
  for (let i = 0; i < 20; i++) {
    let y = round(7 + 1.5 * sin(t * 4 - i * 0.31)),
      h = i > 14 ? round(8 - (i - 14) * 1.3) : 8
    box(249 + i, y, 1, h, '#912f45')
    box(249 + i, y, 1, h - 1, i % 8 < 3 ? milk : red)
  }
  box(246, 4, 4, 4, gold)
  let spin = sin(t * 3)
  box(223 + spin * 6, 203, 5, 1, '#ffeebf')
  box(233 - spin * 4, 204, 3, 1, '#b2fcff')
  seed = 1321
  for (let i = 0; i < 82; i++) {
    let x = 50 + rnd() * 380,
      y = 128 + rnd() * 126
    if (y > front(x) - 19 || y < back(x) + 19 || abs(x - 222) < 29) continue
    let v = sin(t * 2.3 + x * 0.06 + y * 0.04)
    line(x, y, x + v * 1.5, y - 2, night ? '#345c56' : '#6ba73d')
    dot(x + v * 1.5, y - 3, night ? '#638469' : '#d2ef71')
  }
  for (let i = 0; i < 26; i++) {
    let a = t * (0.43 + rnd() * 0.4) + i * 0.52,
      x = 70 + 340 * rnd() + 8 * cos(a),
      y = 81 + 152 * rnd() + sin(a * 2) * 4
    g.globalAlpha = (night ? 0.69 : 0.4) + 0.3 * sin(t * 3 + i)
    if (night) oval(x, y, 3, 3, '#ffde422e')
    box(x, y, i % 3 === 0 ? 2 : 1, 1, night ? '#ffec86' : '#fff8bd')
  }
  g.restore()
}
