// One cached island plate. The sails, chimney, waterfall and hens animate independently.
const { paintManor, paintManorIcon } = (() => {
  const { sin, cos, abs, round, sqrt, PI } = Math
  const ink = '#49263d', bark = '#844034', oak = '#c96536', honey = '#ffa840'
  const gold = '#ffd23b', lemon = '#fff599', milk = '#fff0b7', snow = '#fffef2'
  const wine = '#922743', red = '#d63645', coral = '#ff6744', peach = '#ffb17d'
  const pine = '#185947', leaf = '#339342', lime = '#94d634', mint = '#d1f55a'
  const navy = '#214676', sea = '#149cb8', pool = '#5be7ea', ice = '#cbffff'

  function pen(g) {
    function box(x, y, w, h, c) {
      g.fillStyle = c
      g.fillRect(round(x), round(y), w, h)
    }
    function oval(x, y, w, h, c) {
      for (let j = -h; j <= h; j++) {
        const r = round(w * sqrt(1 - (j / (h + .24)) ** 2))
        box(x - r, y + j, r * 2 + 1, 1, c)
      }
    }
    function line(x, y, u, v, c, size = 1) {
      const steps = Math.max(1, round(abs(x - u)), round(abs(y - v)))
      for (let i = 0; i <= steps; i++) {
        box(x + (u - x) * i / steps, y + (v - y) * i / steps, size, size, c)
      }
    }
    function star(x, y, r, c = gold) {
      box(x - r, y - 1, r * 2 + 1, 3, c)
      box(x - 1, y - r - 1, 3, r * 2 + 3, c)
      box(x - r, y, r * 2 + 1, 1, snow)
      box(x, y - r - 1, 1, r * 2 + 3, snow)
    }
    return { box, oval, line, star }
  }

  function orchard(g, x, y, blossom) {
    const { box, oval, line } = pen(g)
    const [shade, mid, top, lit] = blossom
      ? ['#993b65', '#e35b86', '#ff96a6', '#ffd1ad']
      : [pine, leaf, lime, mint]
    line(x - 7, y - 15, x, y - 8, bark, 3)
    line(x + 6, y - 12, x, y - 5, bark, 3)
    box(x - 2, y - 14, 5, 15, bark)
    box(x - 1, y - 12, 2, 12, oak)
    for (let layer = 0; layer <= 1; layer++) {
      for (const [dx, dy, r] of [[-7, -15, 8], [7, -16, 9], [0, -22, 11]]) {
        oval(x + dx, y + dy, r, r - 1, layer ? mid : shade)
        if (layer) {
          oval(x + dx - 1, y + dy - 3, r - 2, r - 4, top)
          oval(x + dx - 3, y + dy - 5, 3, 1, lit)
        }
      }
      y -= 2
    }
    for (const [dx, dy] of [[-10, -12], [-3, -21], [4, -12], [10, -16]]) {
      oval(x + dx, y + dy, 2, 2, blossom ? gold : red)
      box(x + dx - 1, y + dy - 1, 2, 1, snow)
    }
  }

  function cottage(g, level) {
    const { box, oval, line, star } = pen(g)
    const royal = level >= 50
    const [ridge, shingle, bright, trim] = royal ? [navy, '#317aca', '#48d1eb', gold] : [wine, red, coral, peach]
    if (level >= 10) {
      oval(131, 47, 14, 13, navy)
      oval(131, 47, 13, 12, sea)
      oval(131, 45, 12, 9, pool)
      oval(128, 42, 6, 4, ice)
      box(123, 45, 22, 1, milk)
      for (let dx = -6; dx <= 6; dx += 6) {
        line(131, 35, 131 + dx, 43, milk)
        box(131 + dx, 43, 1, 11, milk)
      }
      box(120, 51, 25, 5, bark)
      box(120, 52, 25, 2, honey)
    }
    // A wide tiled roof behind a projecting timber gable.
    box(86, 32, 41, 25, bark)
    box(88, 38, 37, 16, milk)
    box(115, 37, 10, 17, '#f3b762')
    box(116, 18, 7, 14, bark)
    box(117, 18, 4, 14, honey)
    box(115, 17, 9, 3, ridge)
    box(116, 17, 7, 1, trim)
    for (let j = 0; j < 17; j++) {
      const w = 15 + round(j * .56)
      box(106 - w, 22 + j, w * 2 + 1, 1, ridge)
      box(107 - w, 22 + j, w * 2 - 2, 1, j % 4 === 3 ? shingle : bright)
      box(105 + w, 22 + j, 1, 1, trim)
    }
    box(81, 38, 51, 3, ridge)
    box(82, 38, 49, 1, trim)
    for (const x of [88, 118]) {
      box(x, 43, 7, 9, bark)
      box(x + 1, 44, 5, 6, sea)
      box(x + 1, 44, 5, 3, ice)
      box(x + 3, 44, 1, 6, bark)
      box(x - 1, 51, 9, 2, snow)
    }
    box(94, 33, 23, 24, bark)
    box(96, 33, 19, 21, milk)
    for (let j = 0; j < 20; j++) {
      const w = Math.min(15, round(j * .88))
      box(103 - w, 17 + j, w * 2 + 5, 1, ridge)
      if (j > 0) box(104 - w, 17 + j, w * 2 + 3, 1, shingle)
      if (j > 1) box(105 - w, 17 + j, w * 2 + 1, 1, trim)
      if (w > 1) box(107 - w, 17 + j, w * 2 - 3, 1, bark)
      if (w > 3) box(109 - w, 17 + j, w * 2 - 7, 1, milk)
    }
    box(104, 22, 3, 16, oak)
    box(95, 31, 21, 2, oak)
    box(95, 37, 21, 2, oak)
    oval(105, 32, 4, 4, bark)
    oval(105, 32, 3, 3, royal ? sea : gold)
    box(104, 30, 2, 2, snow)
    oval(105, 46, 6, 6, bark)
    box(99, 46, 13, 11, bark)
    for (let j = -1; j <= 1; j++) box(104 + 3 * j, 44 + abs(j), 2, 11 - abs(j), oak)
    box(107, 49, 2, 2, gold)
    box(97, 56, 17, 2, honey)
    box(96, 58, 19, 1, bark)
    if (royal) {
      box(104, 7, 3, 12, oak)
      box(105, 7, 1, 11, gold)
      star(105, 9, 4)
    }
  }

  function island(level) {
    const cv = document.createElement('canvas')
    cv.width = 200
    cv.height = 100
    const g = cv.getContext('2d')
    const { box, oval, line } = pen(g)
    if (level === 100) {
      const bands = ['#ff6d89', '#ffbf50', '#fff68a', '#80f9ab', '#5ec5ff', '#c497ff']
      bands.forEach((c, i) => {
        for (let x = -49; x <= 49; x++) {
          box(104 + x, 49 - sqrt(49 ** 2 - x ** 2) * .92 + 2 * i, 1, 3, c)
        }
      })
    }
    // Tapered basalt outcrops and overhanging grass.
    for (let j = 0; j < 37; j++) {
      const w = round((37 - j) * 2.1)
      box(102 - w, 59 + j, w * 2 + 1, 1, '#643957')
      box(102 - w, 59 + j, w, 1, '#985059')
    }
    for (let j = 0; j < 11; j++) {
      const x = 34 + j * 13
      const depth = 9 + round(23 * sin(j * PI / 10)) + (j * 7 % 6)
      for (let k = 0; k < depth; k++) {
        const r = Math.min(8, depth - k)
        const u = x + round((103 - x) * k * .006)
        box(u - r, 59 + k, 2 * r + 1, 1, '#643957')
        box(u - r + 1, 59 + k, r, 1, '#985059')
        if (k < depth * .8) box(u - r + 1, 59 + k, 3, 1, '#da7750')
      }
    }
    for (const [y, c] of [[65, bark], [63, oak], [61, pine], [59, leaf], [56, lime]]) {
      oval(102, y, 79, 15, c)
    }
    oval(102, 55, 75, 14, mint)
    oval(101, 57, 73, 12, '#b4e34b')
    for (let j = 0; j < 20; j++) {
      const x = 27 + 8 * j, y = 60 + round(14 * sqrt(1 - ((x - 103) / 79) ** 2))
      oval(x, y, 5, 2 + j % 3, pine)
      oval(x - 1, y - 2, 5, 2 + j % 3, leaf)
      oval(x - 2, y - 4, 4, 2, lime)
      if (j % 3 === 2) {
        line(x, y, x - 4, y + 10, pine, 2)
        box(x - 4, y + 9, 3, 3, leaf)
        box(x - 1, y + 6, 3, 2, leaf)
        box(x - 4, y + 4, 3, 2, lime)
      }
    }
    for (let j = 0; j < 11; j++) {
      const x = 106 - round(6 * sin(j * .36))
      box(x - 7 - j, 58 + j, 16 + 2 * j, 1, '#f4c36d')
      box(x - 3 - j, 58 + j, 9 + 2 * j, 1, '#ffe794')
    }
    oval(144, 61, 14, 5, leaf)
    oval(144, 61, 13, 4, sea)
    oval(145, 62, 11, 3, pool)
    orchard(g, 43, 53, false)
    orchard(g, 157, 54, level >= 40)
    if (level >= 15) {
      for (let j = 0; j <= 31; j++) {
        const y = 19 + round(5 * sin(j * PI / 31))
        box(120 + j, y, 1, 1, bark)
        if (j % 7 === 3) {
          const c = [coral, gold, sea][Math.floor(j / 7) % 3]
          for (let k = 0; k <= 4; k++) box(119 + j + round(k / 2), y + 1 + k, 5 - 2 * round(k / 2), 1, c)
        }
      }
    }
    cottage(g, level)
    // Stucco windmill tower.
    for (let j = 0; j < 28; j++) {
      const r = round(6 + j * .2)
      box(65 - r, 25 + j, 2 * r + 1, 1, bark)
      box(66 - r, 25 + j, 2 * r - 1, 1, honey)
      box(66 - r, 25 + j, 2 * r - 5, 1, snow)
    }
    for (let j = 0; j < 10; j++) {
      box(63 - j, 17 + j, 2 * j + 5, 1, wine)
      box(64 - j, 17 + j, 2 * j + 1, 1, coral)
    }
    box(52, 27, 27, 2, wine)
    box(50, 37, 31, 3, bark)
    box(51, 37, 29, 1, honey)
    box(61, 43, 8, 10, bark)
    box(62, 44, 5, 9, oak)
    for (const x of [36, 43, 50, 146, 153, 160, 167]) {
      box(x, 50, 10, 5, oak)
      box(x, 50, 10, 1, milk)
      box(x, 52, 10, 1, lime)
      box(x, 48, 3, 9, bark)
      box(x, 48, 2, 8, milk)
    }
    for (let j = 0; j < 2; j++) {
      const x = 47 + j * 8, y = 55 + j * 7
      box(x, y, 38, 6, oak)
      box(x, y, 38, 2, bark)
      for (let k = 0; k < 4; k++) {
        const u = x + 5 + 9 * k
        oval(u, y + 1, 4, 3, j ? red : oak)
        oval(u, y, 3, 2, j ? coral : gold)
        box(u - 2, y - 3, 5, 2, pine)
        box(u - 3, y - 4, 3, 2, leaf)
        box(u - 2, y, 1, 1, milk)
      }
    }
    for (const x of [34, 39, 47, 83, 93, 116, 121, 130, 161, 168]) {
      const y = 57 + x * 11 % 7
      box(x, y, 1, 4, leaf)
      box(x - 1, y, 3, 2, x % 2 ? coral : snow)
      box(x, y, 1, 1, gold)
    }
    return cv
  }

  function rotor(g, t) {
    const { box, oval } = pen(g)
    for (let i = 0; i < 4; i++) {
      const angle = t * .65 + i * PI / 2 + .55
      const dx = cos(angle), dy = sin(angle)
      for (let j = 2; j <= 21; j++) {
        for (let k = 0; k <= (j < 7 ? 0 : 5); k++) {
          const edge = k === 0 || k === 5 || j === 7 || j === 21
          box(64 + dx * j - dy * k, 25 + dy * j + dx * k, 2, 2, edge ? bark : j % 5 ? snow : honey)
        }
      }
    }
    oval(65, 26, 4, 4, ink)
    oval(65, 26, 3, 3, honey)
    box(63, 24, 3, 2, lemon)
  }

  function chick(g, t) {
    const { box, oval } = pen(g)
    const x = round(113 + sin(t) * 9)
    const y = 65 - round(abs(sin(t * 6)))
    oval(x, 67, 6, 1, '#665e393a')
    const d = cos(t) > 0 ? 1 : -1
    for (const i of [-1, 1]) box(x + 2 * i, y, 1, 2, oak)
    oval(x, y - 3, 5, 3, bark)
    oval(x, y - 4, 4, 3, gold)
    oval(x - d * 2, y - 4, 2, 2, milk)
    const u = x + d * 3, v = y - (abs(cos(t)) < .35 ? 3 : 7)
    oval(u, v, 3, 3, bark)
    oval(u, v, 3, 2, lemon)
    box(u - 1, v - 4, 3, 2, red)
    box(u + d, v - 1, 1, 2, ink)
    box(u + d * 4 - 1, v + 1, 3, 1, oak)
  }

  let cached, lastLevel
  function paintManor(canvas, t, level) {
    const g = canvas.getContext('2d')
    const { box, oval, star } = pen(g)
    if (!cached || lastLevel !== level) {
      cached = island(level)
      lastLevel = level
    }
    t /= 1000
    g.clearRect(0, 0, 200, 100)
    for (const [mx, y] of [[26, 36], [143, 22], [170, 81]]) {
      const x = round(mx + 4 * sin(t * .55 + y))
      oval(x, y, 21, 3, '#ffffff9c')
      oval(x - 6, y - 4, 7, 5, snow)
      oval(x + 4, y - 5, 8, 8, snow)
      oval(x, y, 16, 2, snow)
    }
    if (level >= 20) {
      const y = 39 + round(3 * sin(t + 1))
      for (let i = 0; i < 10; i++) box(174 + i, y + i, 22 - i * 2, 1, i < 3 ? oak : bark)
      oval(185, y, 11, 3, leaf)
      oval(185, y - 1, 10, 2, mint)
      if (level >= 30) {
        box(181, y - 13, 8, 12, wine)
        box(182, y - 13, 6, 12, snow)
        box(182, y - 9, 6, 4, coral)
        box(180, y - 16, 10, 4, wine)
        box(182, y - 15, 6, 2, gold)
        box(182, y - 18, 6, 2, red)
        if (sin(t * 3) > 0) star(185, y - 14, 3)
      }
    }
    g.save()
    g.translate(0, round(1.5 * sin(t * 1.5)))
    g.drawImage(cached, 0, 0)
    rotor(g, t)
    for (let i = 0; i < 3; i++) {
      const h = (t * 6 + i * 4) % 12
      g.globalAlpha = 1 - h / 12
      oval(119 + h * .55, 15 - h, 2 + round(h / 3), 2 + round(h / 6), snow)
    }
    g.globalAlpha = 1
    for (let j = 0; j < 12; j++) {
      const h = round(19 + sin(t * 4 + j * 3) * 2 + 6 * sin(j * PI / 12))
      const x = 138 + j
      box(x, 62, 1, h, j % 3 ? pool : '#37c5e0')
      box(x, 62 + (t * 24 + j * 7) % (h - 4), 1, 4, ice)
      box(x, 65 + h + sin(t * 6 + j), 1, 2, ice)
    }
    box(140, 61, 7, 1, snow)
    if (level >= 5) chick(g, t)
    if (level >= 40) {
      for (let i = 0; i < 5; i++) {
        const drop = (t * 9 + i * 7) % 35
        box(166 - drop * .54 + 4 * sin(i + t * 3), 22 + drop, 2, 2, '#ffd1da')
      }
    }
    for (const [x, y] of [[19, 53], [38, 15], [83, 10], [155, 12], [182, 65], [59, 86], [132, 55]]) {
      const size = round(1 + 2 * sin(t * 2.6 + x))
      if (size > 0) star(x, y, size)
    }
    g.restore()
  }

  function paintManorIcon(canvas, id, rank) {
    const g = canvas.getContext('2d')
    const { box, oval, line, star } = pen(g)
    g.clearRect(0, 0, 40, 40)
    if (id === 'plant') {
      for (const [x, y] of [[21, 8], [31, 8], [32, 17]]) {
        oval(x, y, 6, 6, ink)
        oval(x, y, 4, 4, leaf)
        oval(x - 1, y - 1, 3, 3, lime)
        line(22, 17, x, y, pine, 2)
      }
      for (let i = 0; i < 24; i++) {
        const r = round(Math.min(8, sqrt(i) * 3.2, (24 - i) * .52))
        const x = 21 - i * .68, y = 15 + i * .81
        oval(x, y, r + 2, r + 2, ink)
      }
      for (let i = 0; i < 24; i++) {
        const x = 21 - i * .68, y = 15 + i * .81
        const r = round(Math.min(8, sqrt(i) * 3.2, (24 - i) * .52))
        oval(x, y, r, r, '#d94d23')
        if (r > 1) oval(x - 1, y - 1, r - 1, r - 1, '#ff9128')
      }
      line(11, 22, 17, 15, lemon, 2)
      line(12, 24, 14, 26, oak, 2)
      line(20, 19, 23, 22, oak, 2)
      star(8, 11, 3)
    } else if (id === 'research') {
      oval(19, 24, 15, 13, ink)
      oval(19, 24, 13, 11, sea)
      oval(18, 23, 12, 10, ice)
      box(12, 5, 14, 11, ink)
      box(14, 5, 10, 12, ice)
      box(10, 3, 18, 7, ink)
      box(12, 5, 14, 3, honey)
      box(12, 5, 10, 1, lemon)
      oval(19, 26, 11, 8, '#7933b4')
      oval(18, 25, 10, 6, '#c256dc')
      oval(19, 22, 11, 3, '#ff92eb')
      box(9, 20, 3, 6, snow)
      box(11, 17, 3, 3, snow)
      star(22, 26, 3, '#ffaddf')
      star(32, 11, 3)
    } else if (id === 'ranch') {
      for (const [x, y] of [[13, 9], [19, 7], [25, 10]]) {
        oval(x, y, 5, 5, ink)
        oval(x, y, 3, 3, red)
      }
      oval(20, 23, 16, 14, ink)
      oval(20, 23, 14, 12, '#f9c885')
      oval(19, 22, 13, 11, snow)
      oval(20, 31, 4, 5, ink)
      oval(20, 30, 2, 4, coral)
      for (const x of [12, 25]) {
        box(x, 19, 3, 6, ink)
        box(x, 19, 1, 1, milk)
        box(x - 2, 26, 6, 3, '#ffaba1')
      }
      oval(20, 26, 6, 4, bark)
      oval(20, 26, 4, 2, honey)
      box(17, 24, 6, 2, gold)
    } else if (id === 'trade') {
      box(5, 12, 30, 22, ink)
      box(7, 15, 26, 18, oak)
      box(10, 15, 20, 13, bark)
      box(3, 26, 34, 10, ink)
      box(5, 28, 30, 6, oak)
      box(5, 28, 30, 2, honey)
      for (let i = 0; i < 5; i++) {
        const x = 6 + 7 * i
        oval(x, 15, 5, 5, ink)
        oval(x, 15, 3, 3, i % 2 ? milk : red)
      }
      for (let j = 0; j < 11; j++) {
        const r = round(12 + j * .5)
        box(18 - r, 4 + j, 2 * r + 4, 1, ink)
        if (j < 2) continue
        for (let k = 0; k < 5; k++) box(20 - r + round(k * 2 * r / 5), 4 + j, 7, 1, k % 2 ? snow : coral)
      }
      oval(25, 28, 10, 10, ink)
      oval(25, 28, 8, 8, honey)
      oval(24, 27, 7, 7, gold)
      oval(25, 28, 5, 5, oak)
      star(25, 28, 3)
    } else if (id === 'explore') {
      oval(20, 6, 6, 6, ink)
      oval(20, 6, 4, 4, gold)
      oval(20, 6, 2, 2, ink)
      oval(20, 22, 17, 16, ink)
      oval(20, 22, 15, 14, honey)
      oval(19, 21, 14, 13, lemon)
      oval(20, 22, 12, 12, navy)
      oval(20, 22, 10, 10, sea)
      for (const d of [-1, 1]) {
        box(19, 21 + d * 9, 2, 3, ice)
        box(19 + d * 9, 21, 3, 2, ice)
        for (let i = 7; i >= 0; i--) {
          const r = 4 - round(i * .55)
          line(20 + d * i - r, 22 - d * i - r, 20 + d * i + r, 22 - d * i + r, d === 1 ? coral : ice, 2)
        }
      }
      oval(20, 22, 4, 4, ink)
      oval(20, 22, 2, 2, gold)
    } else if (id === 'medal') {
      const enamel = rank >= 50 ? '#9545da' : rank >= 20 ? sea : leaf
      for (const d of [-1, 1]) {
        line(14 + d * 3, 19, 14 + d * 10, 27, ink, 11)
        line(16 + d * 3, 19, 16 + d * 10, 27, red, 7)
        line(18 + d * 3, 19, 18 + d * 10, 27, gold, 2)
      }
      oval(20, 17, 16, 16, ink)
      oval(20, 17, 14, 14, honey)
      oval(19, 16, 13, 13, lemon)
      oval(20, 17, 11, 11, ink)
      oval(20, 17, 10, 10, enamel)
      const points = [0, 1, 1, 2, 2, 3, 9, 9, 8, 7, 6, 5, 5, 5, 6, 6, 6]
      points.forEach((w, i) => {
        box(20 - w, 8 + i, w * 2 + 1, 1, i < 7 ? lemon : gold)
        if (i >= 14) box(20 - (i - 14) * 2, 8 + i, (i - 14) * 4 + 1, 1, enamel)
      })
      box(17, 16, 2, 4, bark)
      box(22, 16, 2, 4, bark)
      star(8, 8, 3)
    }
    if (rank >= (id === 'medal' ? 100 : 20)) star(33, 6, 4)
  }

  return { paintManor, paintManorIcon }
})()
