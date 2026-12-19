/* Orchard sprites. Coordinates refer to the pixel grid of the world, not the CSS viewport. */
const gfSprites = new Map()
function gfBuild(n, k) {
  const shades = [
    '143b48 14544b 177349 20974f 58be4d 90dc4c c9f76c f3ff9c',
    '5c2543 922348 c52b4d e73547 fc5350 ff7960 ff9c70 ffcc81',
    '643036 a73c29 d2511f ec741d ff9223 ffaf2b ffd047 ffeba1',
    '412556 532777 6b369b 8249c8 a16aec c88dff ecbaff fce6ff',
    '80384e b64260 db526b f77480 ff9690 ffb68c ffd99d ffeeac',
    '64285b 932a78 c53e91 e755ac fb76bf ff9bc2 ffbab8 ffe3ce',
    '1d3969 286299 2586cb 22afda 33d8ec 85f4f4 c2fffa efffff',
    '7b3f22 a95912 cd7416 f2a21e ffd42b fff56b ffffa5 ffffe0',
    '24204d 34216f 482a95 6537b0 7351c6 6479ee 70bdff b7eaff',
  ].map((s) => s.split(' ').map((c) => '#' + c))
  const leaf = ['#173d3e', '#1e6245', '#2b8848', '#54ae45', '#8dd345', '#cef477', '#f1ffb3']
  const a = Array.from({ length: 36 }, () => Array(36).fill(''))
  const set = (x, y, col) => {
    x = Math.round(x)
    y = Math.round(y)
    if (a[y] && x >= 0 && x < 36) a[y][x] = col
  }
  const dot = (x, y, w, h, c) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c)
  }
  const art = (x, y, rows, pal = leaf) =>
    rows.forEach((r, j) =>
      [...r].forEach((q, i) => {
        if (q !== '.') set(i + x, j + y, pal[q])
      }),
    )
  const block = (x, y, hh, hw, fn) => {
    for (let j = -hh; j <= hh; j++)
      for (let i = -hw; i <= hw; i++) {
        let col = fn(i, j)
        if (col !== undefined) set(x + i, y + j, col)
      }
  }
  const shine = (x, y) => {
    dot(x, y, 3, 2, '#fffddc')
    dot(x - 1, y + 2, 2, 1, '#fff9cf')
    set(x + 4, y - 1, '#fff6c6')
  }
  const tone = (x, y, j) => Math.min(7, Math.max(1, Math.floor(j)))
  const ball = (x, y, w, h, off = 0) =>
    block(x, y, h, w, (i, j) => {
      let u = i / w,
        v = j / h,
        z = u * u + v * v
      if (z > 1.05) return
      let s = 4.5 - 2.35 * v - 1.5 * u - z * 1.1 + off
      if (v > 0.6 && z > 0.74 && z < 0.94) s += 1
      if (z > 0.88 && u + v > 0.4) s -= 1
      return tone(i, j, s)
    })
  if (n === 0) {
    ball(17, 20, 15, 12)
    for (let j = -11; j <= 11; j++) {
      let w = 15 * Math.sqrt(1 - (j / 12) ** 2)
      for (let v of [-0.87, -0.45, 0.06, 0.57, 0.91]) {
        let x = Math.round(17 + v * w + Math.sin(j * 1.2 + v * 5) * 0.48)
        for (let i = x; i <= x + (v === 0.06 ? 2 : 1); i++) {
          let b = a[j + 20][i]
          if (typeof b === 'number') a[j + 20][i] = Math.max(1, b - 2)
        }
      }
    }
    art(13, 2, [
      '.0000.....',
      '053330....',
      '04.0210...',
      '.00.0210..',
      '....02210.',
      '....022200',
      '...0122220',
      '....00000.',
    ])
    art(19, 2, [
      '......00000',
      '...00045540',
      '..04554430.',
      '.04544330..',
      '04443300...',
      '033100.....',
      '000........',
    ])
    shine(9, 13)
  }
  if (n === 1) {
    let widths = [7, 10, 12, 13, 13, 14, 14, 14, 14, 14, 13, 13, 12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 2]
    widths.forEach((w, j) => {
      for (let i = -w; i <= w; i++) {
        let u = i / w,
          v = j / 22
        let sh = 5.6 - v * 2.8 - u * 1.3 - u * u * 1.65
        if (u > 0.32) sh -= 0.6
        if (v > 0.4 && u < -0.72) sh += 1.2
        if (j > 18) sh -= 0.8
        set(17 + i, 10 + j, tone(i, j, sh))
      }
    })
    for (let [x, y] of [
      [8, 16],
      [14, 15],
      [21, 16],
      [27, 16],
      [6, 20],
      [12, 20],
      [18, 20],
      [24, 20],
      [28, 21],
      [10, 24],
      [16, 25],
      [22, 24],
      [15, 29],
      [20, 28],
    ]) {
      dot(x, y, 2, 3, 2)
      dot(x, y, 1, 2, 7)
      set(x + 1, y, 6)
    }
    art(5, 3, [
      '..0000.....00......000..',
      '..043300..0320..000430..',
      '...044430.05210045530...',
      '....0454410421444430....',
      '.....04433222134300.....',
      '....002222112222200.....',
      '..0045543322333444000...',
      '.044443314441113334430..',
      '04330001454312000033330.',
      '000...024330.220..000000',
      '.....024330..0110.......',
      '.....02330....000.......',
      '.....0000...............',
    ])
    dot(9, 13, 3, 1, '#fff5ce')
    dot(7, 14, 2, 2, '#fff5ce')
  }
  if (n === 2) {
    for (let side of [-1, 1]) {
      ball(17 + side * 9, 20, 7, 10, -0.65)
      ball(17 + side * 6, 20, 7, 11, -0.2)
    }
    ball(17, 21, 7, 11, 0.25)
    for (let [x, y, w, h] of [
      [6, 20, 2, 7],
      [11, 21, 5, 9],
      [18, 21, 6, 9],
      [27, 21, 2, 7],
    ]) {
      for (let j = -h; j <= h; j++) {
        let xx = x + Math.round(w * Math.sqrt(1 - (j * j) / (h * h))),
          yy = y + j
        if (a[yy][xx]) set(xx, yy, Math.max(1, a[yy][xx] - 2))
      }
    }
    art(11, 2, [
      '.......0000..',
      '......054320.',
      '.....054310..',
      '....054210...',
      '....053210...',
      '...05432210..',
      '..0543322210.',
      '.03433322210.',
      '0233311111110',
      '0011000000000',
    ])
    shine(7, 14)
    shine(13, 15)
  }
  if (n === 3) {
    art(16, 2, [
      '..0000.........',
      '..04320..00000.',
      '..0321000455430',
      '...021045544430',
      '...02104444330.',
      '...0213333300..',
      '...02131100....',
      '..0011100......',
    ])
    for (let [x, y] of [
      [17, 28],
      [11, 23],
      [23, 23],
      [17, 20],
      [7, 16],
      [28, 16],
      [22, 12],
      [13, 13],
      [18, 17],
    ]) {
      ball(x, y, 5, 5, -0.35)
      for (let i = 0; i < 9; i++) set(x - 4 + i, y + Math.round(Math.sqrt(25 - (i - 4) ** 2)), 1)
      dot(x - 2, y - 3, 2, 2, '#fff5ec')
      dot(x - 3, y - 2, 1, 2, 6)
    }
    art(2, 3, [
      '...000000000....',
      '..04555554430...',
      '..014555444430..',
      '000115544433430.',
      '045554444333230.',
      '0144433333222100',
      '.01443322111000.',
      '..0113201110....',
      '...01210.00.....',
      '....000.........',
    ])
  }
  if (n === 4) {
    ball(17, 21, 14, 11)
    ball(23, 19, 9, 10, -0.5)
    ball(13, 20, 10, 11, 0.48)
    for (let j = 0; j < 8; j++) {
      let x = 18 + Math.round(Math.sin(j * 0.36) * 4)
      set(x, 10 + j, 3)
      set(x + 1, 10 + j, 4)
    }
    for (let j = 0; j < 6; j++) dot(15 + Math.floor(j / 2), 30 + j, 6 - j, 1, Math.max(1, 4 - j))
    for (let x = 8; x <= 26; x++) for (let j = 23; j < 29; j++) if ((x + j) % 4 === 0 && a[j][x]) set(x, j, 3)
    art(5, 2, [
      '.0000.............000000.',
      '.045400..........04554430',
      '..045440..0000..04544430.',
      '...045440.0321045443330..',
      '....044430032104433300...',
      '.....033331320333300.....',
      '......000022210000.......',
      '..........0000...........',
    ])
    shine(8, 13)
  }
  if (n === 5) {
    for (let [x, y] of [
      [10, 25],
      [25, 25],
      [9, 15],
      [26, 15],
      [18, 10],
    ])
      ball(x, y, 7, 7)
    ball(17, 18, 10, 10, 0.5)
    art(
      6,
      7,
      [
        '...........00............',
        '..........0660...........',
        '.........067760..........',
        '.........067760..........',
        '........06777760.........',
        '........06777760.........',
        '.0000000677777760000000..',
        '.0666666777777776666660..',
        '..06777777777777777760...',
        '...067777777777777760....',
        '....0677777777777760.....',
        '.....06777777777760......',
        '......067777777760.......',
        '......067777777760.......',
        '.....06777777777760......',
        '.....06777766777760......',
        '....0677766006677760.....',
        '....0676600..0066760.....',
        '....06600......00660.....',
        '....000..........000.....',
      ],
      ['#bb4a65', '', '', '', '', '', '#ffb72d', '#fff490'],
    )
    shine(12, 16)
    for (let x of [4, 27]) dot(x, 13, 3, 2, '#ffebfe')
  }
  const shift = k === 2 ? 6 : k === 4 ? 7 : k === 5 ? 8 : n
  const outline = shades[shift][0]
  let out = a.map((row, y) =>
    row.map((s, x) => {
      if (!s) return [a[y - 1]?.[x], a[y + 1]?.[x], row[x - 1], row[x + 1]].some(Boolean) ? outline : ''
      if (typeof s !== 'number') return s
      if (k === 2) s = Math.min(7, s + ((x + y * 2) % 13 < 6 ? 1 : 0))
      if (k === 3) {
        let band = Math.floor((y + x * 0.27 - 6) / 4.8)
        return shades[[1, 2, 0, 6, 3, 5, 1][Math.max(0, Math.min(6, band))]][Math.min(7, s + 1)]
      }
      if (k === 5 && y > 10 && x > 5 && x < 29 && (x * 69 + y * 47 + x * y) % 41 === 2) return '#fff6bc'
      return shades[shift][s]
    }),
  )
  if (k === 5) {
    const put = (x, y) => {
      if (out[y]?.[x]) {
        out[y][x] = '#fffdb6'
        for (let [i, j] of [
          [0, -1],
          [0, 1],
          [-1, 0],
          [1, 0],
        ])
          if (out[y + j]?.[x + i]) out[y + j][x + i] = '#bdfcf7'
      }
    }
    put(20, 17)
    put(13, 24)
    put(25, 22)
  }
  let rows = []
  out.forEach((row, y) => {
    let x = 0
    while (x < 36) {
      let r = x + 1
      while (row[r] === row[x]) r++
      if (row[x]) rows.push([x, y, r - x, row[x]])
      x = r
    }
  })
  let buffer =
    typeof OffscreenCanvas === 'function'
      ? new OffscreenCanvas(36, 36)
      : globalThis.document?.createElement?.('canvas')
  if (buffer) {
    buffer.width = buffer.height = 36
    let c = buffer.getContext('2d')
    for (let [x, y, w, col] of rows) {
      c.fillStyle = col
      c.fillRect(x, y, w, 1)
    }
  }
  return { buffer, rows }
}
// Orchard atlas. Base sprites and quality palettes are rasterized once per variety.
function localFruit(ctx, x, y, n, k, region, t = 0, scale = 1) {
  let atlas = localFruit.cache
  if (!atlas) {
    const palette = {
      green: '143c3c 19604a 278747 50ae40 89d338 bce953 e5fa8d f9ffce',
      frost: '244266 24628b 378b9a 42aba3 6cd5ca 9fe9e5 cff8ff f5ffff',
      vine: '392856 483778 4756a1 378bbb 3ac5d0 6ce8e9 c3fff4 eaffff',
      stem: '4f2a36 763632 995131 b36a33 db9743 f0bb5d f7d578 fff0ad',
      orange: '672938 9f3921 c44a1f ef6923 ff8f21 ffad20 ffd24b ffec98',
      yellow: '5f2c30 924023 b95921 dd7f21 f69d1c ffbf22 ffe456 ffffac',
      mango: '6d2734 b52e3a f35229 fc7925 ffb727 ffdb2f ddea4a ebff8a',
      red: '512043 7e183d b41d42 da2445 f13847 ff5a53 ff8d7c ffbdae',
      rose: '632041 9f2045 d53150 ef4862 ff6677 ff8f84 ffb7a4 ffdfbf',
      fuchsia: '5d1a51 93205b c92067 ed2b76 ff4582 ff6799 ff9dad ffd4c0',
      pear: '43455b 72716b 959967 bbd573 dbec8d fcf6ae fffacf fffff3',
      white: '514968 846383 ae90ab d0bad0 e9d6d9 f8eadf fff6e4 fffff8',
      milk: '60405a 86445d ad6a71 df9796 ffb9ab fedbbd fff2d9 ffffef',
      deep: '212052 2c216b 3b348f 4355c0 666eef 80a1ff 90dfff d2ffff',
      sky: '2c316b 415097 4471c8 4a99ed 6ec8ff 8ee9ff c0faff f3fffe',
      orchid: '40236c 692477 8f318a a643b4 c35fe4 e587fd fbb8ff ffe1ff',
      violet: '30205a 412675 552f9d 7b40ca 9c61ec b690ff e9bfff fff2ff',
      ocean: '172454 20296d 1c4895 185db2 2081c5 27b7d5 66eced a8fff6',
      teal: '182855 1e3e7a 125898 148591 16b9b6 3ed8c5 82f2ca ceffda',
      ice: '19396c 26629b 167fc8 289ed9 2ccedc 6bedf5 b7fffd efffff',
      gold: '6b3321 9d4a15 cc7013 f5951c ffbb14 ffe22e fff68a ffffd9',
      night: '231849 321960 3c227e 5522a8 6741bf 6a6ce6 66b7f7 bef6ff',
    }
    for (const id in palette) palette[id] = palette[id].split(' ').map((hex) => '#' + hex)
    atlas = localFruit.cache = { palette, raw: new Map(), sprites: new Map() }
  }
  if (region < 1 || region > 3 || n < 0 || n > 5) return
  const { palette, raw, sprites } = atlas
  const id = region * 10 + n,
    kind = k >= 1 && k <= 5 ? k : 0,
    key = id * 10 + kind
  const { round, floor, ceil, max, min, sin, cos, sqrt, abs, PI } = Math
  if (!raw.has(id)) {
    const a = Array(1296).fill(null),
      cream = '#fffce5',
      dark = '#472039'
    const colors = {}
    for (const key in palette) colors[key] = palette[key].map((c, v) => ({ c, v, p: key }))
    const pixel = (x, y, p, v = 0) => {
      x = round(x)
      y = round(y)
      if (x < 1 || x > 34 || y < 1 || y > 34) return
      a[x + 36 * y] = p[0] === '#' ? { c: p } : colors[p][max(0, min(7, round(v)))]
    }
    const rect = (x, y, w, h, c, v) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pixel(x + i, y + j, c, v)
    }
    const shine = (x, y) => {
      rect(x, y, 3, 2, cream)
      rect(x - 1, y + 1, 1, 2, cream)
      pixel(x + 4, y - 1, cream)
    }
    function stroke(x, y, u, v, col, size = 1) {
      const count = max(1, round(max(abs(u - x), abs(v - y))))
      for (let i = 0; i <= count; i++)
        rect(x + ((u - x) * i) / count, y + ((v - y) * i) / count, size, size, col)
    }
    // Shaded rows permit non-elliptical fruit with irregular rims and contour lighting.
    function form(y1, y2, shape, p, shade = 0, detail) {
      for (let yy = y1; yy <= y2; yy++) {
        let [cx, r] = shape(yy - y1),
          L = round(cx - r),
          R = round(cx + r),
          v = ((yy - y1) / (y2 - y1)) * 2 - 1
        for (let xx = L; xx <= R; xx++) {
          const u = (xx - cx) / (r + 0.65),
            edge = max(abs(u), abs(v))
          let light = 4.85 - 1.6 * u - 1.65 * v - 1.32 * (u * u + v * v) + shade
          if (v > 0.55 && edge > 0.7 && edge < 0.93) light += 1.3
          if (u < -0.82 && v > -0.45 && v < 0.55) light += 1
          if (xx === L || xx === R || yy === y1 || yy === y2) light = xx === R || yy === y2 ? 0 : 1.5
          pixel(xx, yy, p, detail ? detail(xx, yy, light, u, v) : light)
        }
      }
    }
    function oval(x, y, w, h, p, shade = 0, detail) {
      form(y - h, y + h, (j) => [x, w * sqrt(max(0, 1 - ((j - h) / (h + 0.2)) ** 2))], p, shade, detail)
    }
    function leaf(x, y, u, v, w, p = 'green', bend = 0) {
      const len = Math.hypot(u - x, v - y),
        nx = (y - v) / len,
        ny = (u - x) / len
      const orient = nx + ny > 0 ? 1 : -1
      for (let j = 0; j <= len * 2 + 1; j++) {
        let t = min(1, j / (len * 2)),
          h = sin(PI * t),
          cx = x + (u - x) * t + nx * bend * h,
          cy = y + (v - y) * t + ny * bend * h
        let radius = w * h ** 0.7
        for (let a = -ceil(radius * 2); a <= ceil(radius * 2); a++) {
          let z = a * 0.5 * orient
          let q = abs(z) > radius - 0.65 ? 0 : z > 0 ? 2 + 2 * t : 4 + 2 * t
          if (abs(z) < 0.6 && radius > 2) q = 3
          pixel(cx + nx * z, cy + ny * z, p, q)
        }
      }
    }
    const top = (x, y, p = 'green') => {
      stroke(x, y, x + 1, y - 5, '#5e3436', 3)
      stroke(x + 1, y, x + 2, y - 4, '#d39140')
      leaf(x + 2, y - 2, x + 14, y - 8, 3, p, -0.9)
    }
    function sparkle(x, y, r = 2, color = '#ffdf50') {
      for (let i = -r; i <= r; i++)
        for (let j = -r; j <= r; j++) {
          if ((abs(i) + 0.75) * (abs(j) + 0.75) < r * 0.8 + 1) pixel(x + i, y + j, color)
        }
      rect(x, y, 1, 1, '#fffde8')
    }
    function star(x, y, r = 4) {
      const pts = []
      for (let i = 0; i < 10; i++) {
        let angle = (i * PI) / 5,
          R = i % 2 ? 0.51 * r : r
        pts.push([x + sin(angle) * R, y - cos(angle) * R])
      }
      for (let i = 0; i < 10; i++) stroke(...pts[i], ...pts[(i + 1) % 10], '#934930')
      for (let v = y - r; v <= y + r; v++)
        for (let u = x - r; u <= x + r; u++) {
          let inside = false
          for (let i = 0; i < 10; i++) {
            let [a, b] = pts[i],
              [c, d] = pts[(i + 1) % 10]
            if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) inside = !inside
          }
          if (inside) pixel(u, v, '#' + (v > y ? 'ffac31' : v === y ? 'ffdd44' : 'ffef84'))
        }
      pixel(x, y - 1, cream)
    }
    function moon(x, y, r) {
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++) {
          if (i * i + j * j > r * r + 0.5 || (i - r * 0.49) ** 2 + (j + r * 0.34) ** 2 < r * r * 0.81)
            continue
          pixel(x + i, y + j, j > r * 0.42 ? '#ffb338' : j > 0 ? '#ffe264' : '#fff5c5')
        }
    }
    function peach(p) {
      form(
        9,
        33,
        (j) => [
          17.5,
          [6, 9, 11, 12, 13, 14, 14, 15, 15, 15, 15, 15, 15, 14, 14, 13, 13, 12, 11, 10, 9, 7, 5, 3, 1][j],
        ],
        p,
        0.5,
        (x, y, l, u, v) => l + (x > 17 + 4 * sin((y - 9) * 0.15) ? -1 : 0) + (v > 0.46 ? -0.5 : 0),
      )
      for (let j = 0; j < 16; j++) {
        let u = 17 + 4 * sin(j * 0.185)
        pixel(u, 10 + j, p, 3)
        pixel(u + 1, 10 + j, p, 5)
      }
      leaf(17, 10, 3, 3, 3, p === 'milk' ? 'frost' : 'vine', 0.6)
      leaf(18, 10, 31, 2, 4, p === 'milk' ? 'frost' : 'vine', -0.4)
      shine(9, 14)
    }
    switch (id) {
      case 10: {
        // Mandarin and a cut segment
        oval(15, 20, 13, 13, 'orange', 0.05, (x, y, l) => l - Number((x * 7 + y * 13 + x * y) % 17 === 0))
        top(14, 9)
        leaf(15, 9, 6, 4, 2.4)
        shine(8, 14)
        oval(25, 25, 9, 8, 'yellow')
        oval(25, 25, 8, 7, 'pear', 2)
        for (let i = -7; i <= 7; i++)
          for (let j = -6; j <= 6; j++) {
            if (i * i + j * j * 1.35 > 45 || abs(i) < 1 || abs(j) < 1 || abs(abs(i) - abs(j)) < 1) continue
            pixel(25 + i, 25 + j, 'orange', 4.2 - 0.15 * j + ((i + j) % 2))
          }
        break
      }
      case 11: {
        stroke(20, 4, 8, 21, '#392f30', 3)
        stroke(21, 5, 9, 20, '#84ac38')
        stroke(20, 4, 24, 22, '#392f30', 3)
        stroke(21, 4, 25, 22, '#bbce38')
        leaf(21, 5, 5, 4, 3.6, 'green', -3.4)
        leaf(22, 6, 32, 10, 2.6)
        oval(10, 22, 9, 9, 'red', 0.12)
        oval(24, 24, 9, 9, 'red')
        for (let x of [10, 24]) {
          let y = x === 10 ? 15 : 17
          rect(x - 2, y, 5, 1, '#811b41')
          shine(x - 5, y + 2)
        }
        break
      }
      case 12: {
        for (let [u, v, w] of [
          [8, 2, 2],
          [24, 2, 2],
          [17, 1, 3],
          [4, 7, 2.5],
          [31, 6, 2.5],
          [12, 4, 2.7],
          [23, 6, 2.8],
          [16, 6, 2.5],
        ]) {
          leaf(17, 16, u, v, w)
        }
        form(
          11,
          33,
          (j) => [
            17.5,
            [4, 6, 8, 9, 9, 10, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 9, 8, 6, 3][j],
          ],
          'yellow',
          0.2,
          (x, y, l) => {
            if (l === 0) return 0
            if ((x + y) % 7 === 0 || (x - y + 35) % 7 === 0) return l - 2.4
            if ((x + y) % 7 === 1 || (x - y + 35) % 7 === 6) return l + 1
            return l
          },
        )
        shine(11, 15)
        break
      }
      case 13: {
        leaf(17, 12, 8, 2, 2.4)
        leaf(17, 12, 31, 4, 4, 'green', -0.6)
        stroke(17, 4, 13, 16, '#5c3030', 2)
        stroke(17, 9, 25, 14, '#845530', 2)
        const rough = (x, y, l) =>
          l + (l > 1 ? ((x + (y % 4) * 2) % 5 === 1 ? -2 : (x + (y % 4) * 2) % 5 === 2 ? 1 : 0) : 0)
        oval(22, 19, 11, 10, 'rose', 0, rough)
        oval(10, 22, 9, 10, 'rose', -0.1, rough)
        oval(24, 26, 9, 8, 'fuchsia', -0.6, rough)
        oval(24, 24, 8, 8, 'white', 0.3)
        for (let j = 0; j < 7; j++) rect(17 + 2 * j, 27 + round(sin(j * 2.2)), 3, 3, 'rose', 4 - j * 0.51)
        shine(5, 17)
        shine(20, 20)
        break
      }
      case 14: {
        form(
          8,
          33,
          (j) => [
            14.5 + (j / 25) ** 1.7 * 13,
            [4, 7, 9, 10, 11, 11, 12, 12, 12, 12, 13, 13, 13, 13, 13, 13, 12, 12, 11, 10, 9, 8, 7, 6, 4, 2][
              j
            ],
          ],
          'mango',
          -0.4,
          (x, y, l, u, v) => l + 0.55 - 0.7 * u - 0.4 * v,
        )
        top(12, 10)
        leaf(14, 9, 33, 15, 3.3, 'green', -2.6)
        shine(8, 13)
        break
      }
      case 15: {
        for (let [u, v] of [
          [3, 7],
          [10, 2],
          [21, 2],
          [29, 4],
          [34, 13],
          [2, 19],
          [33, 24],
        ]) {
          leaf(18, 21, u, v, 4, 'fuchsia', 1)
          leaf((18 + u * 2) / 3, (21 + v * 2) / 3, u, v, 1.7)
        }
        oval(18, 20, 13, 13, 'fuchsia')
        for (let [x, y, d] of [
          [12, 18, -1],
          [20, 15, 1],
          [24, 24, 1],
          [10, 27, -1],
          [17, 30, 1],
        ]) {
          leaf(x, y, x + d * 5, y - 7, 2.5, 'fuchsia', 1)
          leaf(x + d * 2, y - 3, x + d * 5, y - 7, 1.5, 'green')
        }
        shine(13, 12)
        break
      }
      case 20: {
        form(
          7,
          33,
          (j) => [
            18 + cos(j * 0.17),
            [2, 4, 5, 5, 6, 6, 6, 7, 7, 8, 9, 10, 11, 12, 13, 13, 14, 14, 14, 14, 14, 13, 13, 11, 10, 7, 4][
              j
            ],
          ],
          'pear',
          0.4,
          (x, y, l) => l - (y > 16 && (x * 7 + y * 11 + x * y) % 21 === 2 ? 2 : 0),
        )
        stroke(18, 9, 15, 3, '#613f30', 3)
        leaf(19, 8, 32, 2, 3, 'frost')
        shine(10, 18)
        break
      }
      case 21: {
        leaf(21, 15, 2, 5, 4, 'frost')
        leaf(21, 14, 30, 2, 4, 'frost')
        for (let [x, y] of [
          [12, 15],
          [24, 19],
          [13, 25],
        ]) {
          oval(x, y, 10, 9, 'deep', 0.12)
          oval(x + 1, y - 3, 4, 3, 'sky', -0.8)
          for (let j = 0; j < 5; j++)
            stroke(x, y - 3, x + sin(j * 1.257) * 3, y - 3 + cos(j * 1.257) * 3, '#25184c', 2)
          rect(x - 6, y - 4, 2, 3, '#b9ffff')
          pixel(x - 4, y - 5, cream)
        }
        break
      }
      case 22: {
        for (let d of [-1, 1]) {
          oval(17.5 + d * 10, 20, 6, 10, 'white')
          oval(17.5 + d * 6, 20, 6, 11, 'white', 0.15)
        }
        oval(17.5, 21, 5, 11, 'white', 0.5)
        leaf(17, 11, 31, 6, 3.7, 'frost')
        stroke(15, 9, 17, 2, '#28556b', 4)
        stroke(16, 10, 18, 2, '#88dec5', 2)
        for (let j = 0; j < 24; j++)
          pixel(11 + cos(j * 0.23) * (4 - j * 0.13), 7 + sin(j * 0.23) * (4 - j * 0.13), '#226676')
        shine(9, 14)
        shine(15, 15)
        break
      }
      case 23: {
        top(16, 10, 'frost')
        for (let [x, y] of [
          [17, 28],
          [11, 23],
          [23, 23],
          [17, 20],
          [7, 16],
          [28, 16],
          [22, 12],
          [13, 13],
          [18, 17],
        ]) {
          oval(x, y, 5, 5, 'sky', -0.25)
          rect(x - 2, y - 3, 3, 2, cream)
        }
        leaf(17, 10, 4, 3, 4, 'frost')
        leaf(17, 10, 2, 10, 3, 'frost')
        sparkle(24, 20, 3, '#d0ffff')
        break
      }
      case 24: {
        peach('milk')
        for (let u = 4; u < 31; u++)
          for (let v = 19; v < 30; v++) {
            if (a[u + v * 36]?.p === 'milk' && (u * 5 + v * 3) % 8 === 0) pixel(u, v, 'milk', 3)
          }
        break
      }
      case 25: {
        for (let d of [-1, 1]) leaf(18, 30, 18 + d * 16, 26, 4, 'frost')
        for (let i of [-2, 2, -1, 1, 0]) leaf(18, 28, 18 + i * 7, 4 + i * i * 2, 5, 'sky')
        leaf(18, 26, 18, 3, 5, 'ice')
        for (let i of [-2, 2, -1, 1, 0]) leaf(18, 30, 18 + i * 8, 13 + i * i * 1.6, 4, 'ice', -0.8 * i)
        sparkle(18, 17, 4, cream)
        sparkle(5, 11, 2, '#68f1ff')
        sparkle(31, 10, 2, '#a6ffff')
        break
      }
      case 30: {
        oval(
          17,
          20,
          15,
          13,
          'teal',
          0,
          (x, y, l, u) => l - (Math.abs(cos(u * 7 + sin(y * 0.44) * 0.55)) > 0.8 ? 2 : 0),
        )
        top(15, 8, 'vine')
        leaf(17, 8, 6, 3, 2.7, 'vine')
        star(15, 19, 7)
        star(25, 24, 4)
        sparkle(26, 15, 2)
        shine(7, 13)
        break
      }
      case 31: {
        form(
          8,
          33,
          (j) => [
            17.5,
            [6, 9, 11, 12, 13, 14, 14, 14, 14, 14, 14, 13, 13, 12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1][j],
          ],
          'violet',
          -0.5,
        )
        for (let i of [-2, 2, -1, 1, 0]) leaf(18, 11, 18 + i * 7, 3 + abs(i) * 3, 2.6, 'vine', -i)
        moon(17, 19, 8)
        sparkle(23, 17, 3)
        sparkle(14, 29, 1)
        shine(7, 14)
        break
      }
      case 32: {
        leaf(18, 10, 29, 2, 3, 'vine')
        stroke(18, 5, 19, 9, dark, 2)
        oval(18, 20, 13, 11, 'orange', -0.6)
        for (let d of [-1, 1]) leaf(18, 9, 18 + 11 * d, 31, 5, 'red', -3 * d)
        oval(18, 21, 8, 10, 'yellow', 0.55)
        for (let i of [-2, 2, -1, 1, 0]) leaf(18, 8, 18 + i * 7, 15 - abs(i), 2.4, 'vine')
        sparkle(16, 19, 3, cream)
        for (let i = -3; i <= 3; i += 3) rect(18 + i, 31, 2, 3, '#ff7f30')
        break
      }
      case 33: {
        for (let j = 0; j < 25; j++) rect(16 + 3 * sin(j * 0.24), j + 3, 2, 2, '#9e552e')
        leaf(18, 9, 4, 2, 3, 'vine')
        leaf(18, 9, 32, 3, 3, 'vine')
        for (let [x, y] of [
          [10, 15],
          [26, 14],
          [18, 20],
          [8, 26],
          [27, 25],
          [17, 30],
        ]) {
          stroke(x, y - 4, 17, y - 7, '#8c588b', 2)
          oval(x, y - 1, 6, 5, 'violet', -0.5)
          star(x, y, 5)
        }
        break
      }
      case 34: {
        peach('violet')
        for (let i = 0; i < 34; i++) {
          let y = round(24 - i * 0.43 + 3 * Math.sin((i / 34) * PI))
          pixel(i, y, '#693b99')
          pixel(i, y + 1, '#ffb9ed')
          pixel(i, y + 2, '#ffdd72')
        }
        moon(14, 16, 5)
        sparkle(24, 24, 2)
        sparkle(29, 12, 2, cream)
        break
      }
      case 35: {
        for (let layer of [0, 1])
          for (let j = 0; j < 8; j++) {
            let r = 16 - layer * 4,
              angle = (j * PI) / 4 + layer * 0.39
            leaf(
              18,
              18,
              18 + sin(angle) * r,
              18 - cos(angle) * r,
              layer ? 3.9 : 5,
              layer ? (j % 2 ? 'orchid' : 'sky') : 'violet',
              2,
            )
          }
        oval(18, 18, 8, 8, 'deep', -0.6)
        star(18, 18, 6)
        sparkle(5, 6, 2, cream)
        sparkle(31, 27, 2, '#96f5ff')
        sparkle(30, 4, 2, '#ffde7c')
        break
      }
    }
    raw.set(id, a)
  }
  if (!sprites.has(key)) {
    const a = raw.get(id)
    const out = a.map((px, index) => {
      let x = index % 36,
        y = floor(index / 36)
      let shade = ['', '', 'ice', '', 'gold', 'night'][kind]
      if (!px)
        return a[index - 36] || a[index + 36] || a[index - 1] || a[index + 1]
          ? palette[shade || 'red'][0]
          : ''
      if (!px.p || !px.v || ['green', 'frost', 'stem', 'vine'].includes(px.p)) return px.c
      let v = px.v
      if (kind === 1) return palette[px.p][min(7, v + (v >= 4 ? 1 : 0))]
      if (kind === 2) v += (x + 2 * y) % 13 < 6 ? 1 : -1
      if (kind === 3) {
        shade = ['rose', 'orange', 'yellow', 'green', 'ice', 'deep', 'orchid'][
          min(6, max(0, floor((y + x * 0.33 - 5) / 5)))
        ]
        v += 1
      }
      if (kind === 4) v += Number((x + y) % 12 < 5)
      if (kind === 5) {
        if ((x * 69 + y * 47 + x * y) % 41 === 2) return '#ffefa1'
        if (abs(24 - y - x * 0.35) < 2) v += 1
      }
      return shade ? palette[shade][max(1, min(7, v))] : px.c
    })
    const put = (x, y, col) => {
      if (x >= 0 && x < 36 && y >= 0 && y < 36) out[x + 36 * y] = col
    }
    if (kind === 1) {
      for (let dy = 0; dy < 7; dy++)
        for (let u = -4; u <= 4; u++)
          if (abs(u) + dy < 8) {
            put(28 + u, (25 + dy + (4 - abs(u)) * 0.3) | 0, '#6d311b')
          }
      for (let j of [0, 3])
        for (let i = -3; i <= 3; i++) {
          let y = 26 + j + floor(abs(i) * 0.67)
          put(28 + i, y, '#fff59e')
          put(28 + i, y + 1, '#ffa32d')
        }
    }
    if (kind >= 2) {
      for (let [x, y] of [
        [6, 12],
        [26, 22],
        ...(kind === 5
          ? [
              [12, 25],
              [21, 13],
            ]
          : []),
      ]) {
        for (let i = -2; i <= 2; i++) {
          put(x + i, y, kind >= 4 ? '#ffeb93' : '#baf8ff')
          put(x, y + i, kind >= 4 ? '#fff1c5' : '#fffadd')
        }
        put(x, y, '#fff')
      }
    }
    let buffer =
      typeof OffscreenCanvas === 'function'
        ? new OffscreenCanvas(36, 36)
        : globalThis.document?.createElement('canvas')
    const rows = []
    if (buffer) buffer.width = buffer.height = 36
    const g = buffer?.getContext('2d')
    for (let j = 0; j < 36; j++) {
      for (let i = 0; i < 36;) {
        const color = out[i + j * 36]
        let u = i + 1
        while (u < 36 && out[u + j * 36] === color) u++
        if (color) {
          if (g) {
            g.fillStyle = color
            g.fillRect(i, j, u - i, 1)
          } else rows.push([i, j, u - i, color])
        }
        i = u
      }
    }
    sprites.set(key, { buffer: g ? buffer : null, rows })
  }
  const { buffer, rows } = sprites.get(key)
  const len = round(36 * scale),
    l = round(x - len / 2),
    top = round(y - len / 2)
  ctx.save()
  ctx.imageSmoothingEnabled = false
  if (buffer) ctx.drawImage(buffer, l, top, len, len)
  else {
    ctx.translate(l, top)
    ctx.scale(scale, scale)
    for (const [u, v, w, col] of rows) {
      ctx.fillStyle = col
      ctx.fillRect(u, v, w, 1)
    }
  }
  if (kind >= 2) {
    const r = round(2 * sin(t * 4 + id))
    if (r >= 1) {
      ctx.fillStyle = '#ffffe5'
      let i = round(l + 8 * scale),
        j = round(top + 11 * scale)
      ctx.fillRect(i - r, j, r * 2 + 1, 1)
      ctx.fillRect(i, j - r, 1, 2 * r + 1)
    }
  }
  ctx.restore()
}

function gfIcon(ctx, x, y, n, k = 0, t = 0, scale = 1, region = 0, mutation) {
  if (mutation != null) cropMutationArt.layer(ctx, x, y, t, scale, mutation, false)
  gfFruit(ctx, x, y, n, k, t, scale, region)
  if (mutation != null) cropMutationArt.layer(ctx, x, y, t, scale, mutation, true)
}
function gfFruit(ctx, x, y, n, k, t, scale, region) {
  if (region) return localFruit(ctx, x, y, n, k, region, t, scale)
  let key = n * 10 + Math.max(0, k)
  if (!gfSprites.has(key)) gfSprites.set(key, gfBuild(n, k))
  let { buffer, rows } = gfSprites.get(key),
    w = Math.round(36 * scale),
    l = Math.round(x - w / 2),
    top = Math.round(y - w / 2)
  ctx.save()
  ctx.imageSmoothingEnabled = false
  if (buffer) ctx.drawImage(buffer, l, top, w, w)
  else {
    ctx.translate(l, top)
    ctx.scale(w / 36, w / 36)
    for (let [a, b, r, c] of rows) {
      ctx.fillStyle = c
      ctx.fillRect(a, b, r, 1)
    }
  }
  ctx.restore()
}
// Wind and growth select discrete leaf shapes. Keep placement and sway live.
const cropLeaves = new Map()
function cropLeaf(w, d, r) {
  const key = w + '/' + d + '/' + r
  let tile = cropLeaves.get(key)
  if (tile) return tile

  tile = document.createElement('canvas')
  tile.width = w * 2
  tile.height = (w + abs(r)) * 2
  const g = tile.getContext('2d')
  g.translate(w, tile.height / 2)
  const px = (x, y, width, height, color) => rect(g, x, y, width, height, color)
  for (let i = 0; i < w; i++) {
    let q = i / (w - 1),
      h = round(w * 0.26 * Math.sin(Math.PI * q))
    let ly = round(-q * r - Math.sin(Math.PI * q) * (w * 0.13)),
      lx = i * d
    px(lx, ly - h - 1, 1, h * 2 + 3, '#164437')
    if (i === 0 || i === w - 1) continue
    px(lx, ly - h, 1, h * 2 + 1, '#39823b')
    px(lx, ly - h, 1, h, q < 0.38 ? '#5fae3e' : '#9bd649')
    if (h > 2) px(lx, ly, 1, 1, '#205c36')
    if (i > w * 0.5 && i < w * 0.77) px(lx, ly - h, 1, 1, '#daee69')
  }
  cropLeaves.set(key, tile)
  return tile
}

function gfCrop(ctx, x, y, p, t = 0, selected = false) {
  if (!p) return
  const { sin, cos, round, abs } = Math,
    ripe = p.kind >= 0,
    k = p.kind,
    g = Math.min(1, p.g || 0),
    n = p.n
  const phase = t * 2.1 + x * 0.061 + y * 0.12 + n,
    wind = round(sin(phase)),
    wet = !!p.wet,
    mods = p.mods || []
  let scale = ripe
    ? (k === 1 ? 1.58 : 1) *
      Math.max(0.94, Math.min(1.13, 1 + (Math.sqrt((p.w || 1) / (k === 1 ? 4 : 1)) - 1) * 0.48))
    : 0.22 + g * 0.59
  if (ripe && selected) scale += 0.035
  ctx.save()
  ctx.translate(round(x), round(y))
  ctx.imageSmoothingEnabled = false
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c
    ctx.fillRect(round(x), round(y), w, h)
  }
  const spark = (x, y, r, color) => {
    if (!r) return
    px(x - r, y, r * 2 + 1, 1, color)
    px(x, y - r, 1, r * 2 + 1, color)
    px(x, y, 1, 1, '#ffffee')
  }
  let rw = round(g * 10 + 6 + (k === 1 ? 6 : 0))
  px(-rw, 2, rw * 2, 3, '#3d1d3944')
  px(-rw + 4, 5, rw * 2 - 8, 2, '#3d1d392a')
  px(-rw + 5, 1, rw * 2 - 10, 3, '#32172c66')
  const leaf = (x, y, w, d, r) => {
    const tile = cropLeaf(w, d, r)
    ctx.drawImage(tile, x - w, y - tile.height / 2)
  }
  const PI_local = Math.PI
  if (g < 0.29) {
    let sy = round(-4 - g * 26)
    px(-1, sy, 3, -sy + 3, '#214c32')
    px(0, sy, 1, -sy + 2, '#9dcc50')
    leaf(0, sy, round(6 + g * 20), -1, 2 + wind)
    leaf(0, sy + 1, round(8 + g * 20), 1, 6 - wind)
    if (g > 0.15) leaf(0, 0, 7, -1, 2 - wind)
  } else {
    for (let d of [-1, 1]) {
      let w = round(g * 9 + 9),
        x = (k === 1 ? 9 : 4) * d
      leaf(x, 2, w, d, round(8 + wind * d))
      leaf(x, 4, w - 1, d, -1 + wind)
      if (!ripe) leaf(0, -8, w - 1, d, 7 - wind * d)
    }
    if (g < 0.48) {
      px(-2, -14, 4, 17, '#245639')
      px(-1, -14, 2, 16, '#8bbf46')
      for (let i = 0; i < 5; i++) {
        let a = i * 1.257 + 0.3 + wind * 0.11
        px(wind + cos(a) * 4 - 2, -17 + sin(a) * 4, 5, 5, '#b8586b')
        px(wind + cos(a) * 4 - 2, -18 + sin(a) * 4, 5, 5, '#fff6cd')
      }
      px(wind - 2, -18, 5, 5, '#f78b33')
      px(wind - 1, -18, 3, 3, '#ffdf45')
    } else {
      let cy = 3 - round(15 * scale) + round(sin(phase * 1.45) * (selected ? 1.4 : 0.55))
      let cx = ripe ? (k === 1 ? 0 : wind) : wind
      if (ripe && k >= 2) {
        let halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, 28)
        halo.addColorStop(0, ['', '', '#a2fdff', '#ffa6eb', '#ffef76', '#b3afff'][k] + 'aa')
        halo.addColorStop(1, '#fffbc300')
        px(cx - 28, cy - 28, 56, 56, halo)
      }
      gfIcon(ctx, cx, cy, n, k, t, scale, p.region, p.mutation)
      if (ripe) {
        let color = ['#fff3ae', '#fff5b8', '#9ff8ff', '#ffdbed', '#fff694', '#a4e9ff'][k]
        let count = k === 0 ? 2 : k === 1 ? 3 : 5
        for (let i = 0; i < count; i++) {
          let a = i * 2.4 + phase * 0.13,
            rr = (16 + (i % 3) * 2) * scale
          let r = round(Math.max(0, sin(phase * 1.95 + i * 2)) * (k === 0 ? 2 : 3))
          spark(cx + cos(a) * rr, cy + sin(a) * rr, r, color)
        }
        if (selected || k >= 2) spark(cx - 7 * scale, cy - 5 * scale, round(2 + sin(phase * 3)), color)
      }
    }
  }
  if (!ripe && wet) {
    for (let i = 0; i < 2; i++) {
      let q = (t * 0.52 + i * 0.51 + x) % 1,
        dx = i ? -12 : 11,
        dy = -1 - q * 8
      if (q < 0.68) {
        px(dx, dy, 2, 3, '#66daff')
        px(dx, dy, 1, 1, '#c0ffff')
      }
    }
  }
  if (!ripe && p.infusion != null) {
    cropMutationArt.bud(ctx, 11 + round(g * 5), -10 - round(g * 10), t, p.infusion)
  }
  if (mods.length) {
    mods.forEach((m, i) => {
      let angle = t * 1.3 + (i * Math.PI * 2) / mods.length
      let u = cos(angle) * (ripe ? 20 * scale : 13),
        v = -10 + sin(angle) * 7
      spark(u, v, 2, ['', '', '#fce840', '#88ffff', '#f8bfff', '#ffc297'][m] || '#fff')
    })
  }
  ctx.restore()
}
