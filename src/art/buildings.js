function townBuilding(ctx, x, y, kind, t, night, phase = 0) {
  const { sin, cos, PI, max, min, abs, round, floor, sqrt } = Math
  const key = kind + (night ? 1 : 0),
    cache = townBuilding.sprites || (townBuilding.sprites = {})
  const fresh = !cache[key],
    cv = fresh
      ? typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(80, 88)
        : typeof document !== 'undefined'
          ? document.createElement('canvas')
          : null
      : null
  if (cv) {
    cv.width = 80
    cv.height = 88
  }
  const initialAlpha = ctx.globalAlpha
  ctx.save()
  ctx.translate(round(x), round(y))
  let g = cv ? cv.getContext('2d') : ctx
  if (cv) g.translate(40, 68)
  let seed = 1362,
    rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const box = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(round(x), round(y), round(w), round(h))
  }
  function line(x, y, u, v, c, w = 1) {
    let steps = max(1, round(max(abs(x - u), abs(y - v))))
    for (let i = 0; i <= steps; i++) box(x + ((u - x) * i) / steps, y + ((v - y) * i) / steps, w, w, c)
  }
  function oval(x, y, w, h, c) {
    h = max(1, round(h))
    for (let i = -h; i <= h; i++) {
      let l = round(sqrt(1 - (i * i) / (h + 0.31) ** 2) * w)
      box(x - l, y + i, l * 2 + 1, 1, c)
    }
  }
  const ink = '#492d42',
    brown = '#844136',
    wood = '#bb7447',
    peach = '#ffc672',
    cream = '#fff3c1',
    white = '#fffdec',
    dark = '#302947',
    blue = '#3984a4',
    ocean = '#64e3e0',
    red = '#cb4343',
    gold = '#ffb933',
    emerald = '#24534d'
  let lamps = []
  function windowAt(x, y, w, h) {
    box(x - 1, y - 1, w + 2, h + 2, brown)
    box(x, y, w, h, ink)
    box(x + 1, y + 1, w - 2, h - 2, night ? '#ffc552' : blue)
    box(x + 1, y + 1, w - 2, 2, night ? cream : '#9fe6e4')
    box(x + 1, y + h - 3, w - 2, 2, night ? gold : '#395778')
    if (w >= 6) {
      box(x + floor(w / 2), y, 1, h, cream)
      box(x, y + 3, w, 1, peach)
    }
    box(x - 1, y + h, w + 2, 1, cream)
    lamps.push([x + floor(w / 2), y + floor(h / 2)])
  }
  function plant(x, y, size, blossom = false) {
    let pal = blossom
      ? ['#843555', '#c74674', '#ee7099', '#ffacc2', '#fff5d6']
      : ['#1f494b', '#307449', '#45994c', '#8cc948', '#e0f672']
    oval(x, y, size + 1, size * 0.76, pal[0])
    oval(x, y - 1, size, size * 0.75, pal[1])
    oval(x - 1, y - 2, size * 0.9, size * 0.7, pal[2])
    oval(x - 2, y - size * 0.5 - 1, size * 0.7, size * 0.43, pal[3])
    for (let i = 0; i < size * 2; i++) {
      let a = rnd() * 6.28,
        b = rnd(),
        u = cos(a) * size * b,
        v = sin(a) * size * 0.78 * b
      box(
        x + u - 1,
        y + v - 2,
        1 + floor(rnd() * 3),
        1 + floor(rnd() * 1.7),
        pal[max(1, min(4, round(2.5 - 1.35 * sin(a) + rnd() * 0.8)))],
      )
    }
  }
  function flowers(x, y, n) {
    for (let j = 0; j < n; j++) {
      let u = x + j * 3,
        v = y - round(rnd() * 2)
      box(u - 1, v, 3, 3, emerald)
      box(u - 1, v, 1, 2, '#9ed336')
      box(u, v - 2, 2, 2, j % 2 ? '#fb6794' : cream)
      box(u + 1, v - 1, 1, 1, gold)
    }
  }
  function chimney(x, y) {
    box(x - 4, y, 9, 14, ink)
    box(x - 3, y + 1, 7, 12, '#a24943')
    box(x - 3, y + 1, 4, 13, '#ed8959')
    for (let j = 3; j < 13; j += 3) box(x - 3, y + j, 7, 1, '#a33c3f')
    box(x - 5, y - 1, 11, 4, ink)
    box(x - 4, y - 1, 9, 2, peach)
  }
  const roofPal = {
    home: ['#863148', '#c8423a', '#f57243', '#ffa14e'],
    bakery: ['#97384a', '#ca4141', '#ed6344', '#ffae55'],
    dairy: ['#144966', '#206577', '#39a593', '#79dfba'],
    hall: ['#222e66', '#254d92', '#347dd0', '#7fcef0'],
    station: ['#562d45', '#862d42', '#bf3335', '#fe704d'],
  }
  function house(name) {
    let palette = roofPal[name],
      hall = name === 'hall',
      store = name === 'bakery' || name === 'dairy',
      station = name === 'station'
    let h = hall ? 24 : station ? 20 : 17,
      a = -23,
      b = 9,
      y = 8 - h,
      top = y - (store ? 11 : 14),
      pale = station ? '#e56955' : name === 'dairy' ? '#caece1' : hall ? '#fff4c0' : '#ffdc91'
    let depth = 16
    box(a - 1, y, b - a + 3, h + 1, ink)
    box(a, y + 1, b - a + 1, h - 2, pale)
    for (let i = 0; i <= depth; i++) {
      let rise = round(i / 2)
      box(b + i + 1, y - rise, 1, h + 1, ink)
      box(
        b + i + 1,
        y - rise + 1,
        1,
        h - 3,
        station ? '#a84046' : name === 'dairy' ? '#75acab' : hall ? '#cd8e58' : '#df985d',
      )
      box(b + i + 1, y - rise + h - 3, 1, 2, brown)
    }
    line(b + depth + 1, y - depth / 2, b + depth + 1, 0, ink)
    for (let j = 3; j < h - 2; j += 4) {
      line(a + 1, y + j, b - 1, y + j, station ? '#be4141' : name === 'dairy' ? '#99cdcb' : '#f1ba77')
      line(b + 1, y + j, b + depth, y + j - 7, station ? '#932d45' : name === 'dairy' ? '#40828b' : '#bd7452')
    }
    for (let u of [a, b]) {
      box(u, y, 2, h, brown)
      box(u, y, 1, h, station ? cream : wood)
    }
    for (let u of [b + 4, b + 11]) windowAt(u, 3 - (u - b) / 2 - 8, 5, 7)
    for (let i = 0; i < 4; i++) {
      let dx = i * 4
      box(a + dx, y + h - 3, 4, 2, wood)
    }
    for (let i = 0; i < 2; i++) {
      let u = i ? 0 : -21
      if (!hall) windowAt(u, -5, 7, 8)
      else {
        box(u, -10, 6, 14, wood)
        box(u + 1, -9, 4, 13, cream)
        box(u + 3, -8, 2, 11, '#e6b270')
      }
    }
    box(-13, -6, 12, 14, ink)
    box(-12, -6, 10, 13, brown)
    box(-11, -5, 8, 12, station ? '#743548' : emerald)
    box(-10, -4, 6, 4, night ? gold : '#6dcccf')
    box(-8, -4, 1, 4, peach)
    box(-6, 2, 2, 1, gold)
    box(-14, 7, 14, 2, '#935347')
    box(-14, 7, 14, 1, cream)
    box(-13, 9, 12, 2, brown)
    box(-13, 9, 12, 1, '#eab578')

    if (name === 'dairy') {
      box(11, top - 8, 10, 15, ink)
      box(12, top - 7, 8, 14, cream)
      box(17, top - 7, 3, 14, '#d9bb83')
      oval(16, top - 8, 5, 3, ink)
      oval(16, top - 8, 4, 2, '#a6dfde')
    }
    for (let j = 0; j <= y - top; j++) {
      let w = round((16 * j) / (y - top))
      box(-7 - w, top + j, 2 * w + 1, 1, pale)
    }
    for (let i = 0; i <= depth + 2; i++) {
      let rise = round(i / 2)
      for (let j = 0; j <= y - top + 2; j++) {
        let u = -7 + round((j * 18) / (y - top + 2)) + i,
          v = top - 3 + j - rise
        let tile = j % 4 === 0 ? 1 : j % 4 === 1 ? 3 : 2
        if ((i + (j >> 2) * 3) % 6 === 0 && tile === 2) tile = 1
        box(u, v, 2, 2, i === depth + 2 ? palette[0] : palette[tile])
      }
    }
    for (let offset = 0; offset <= 1; offset++) {
      line(-7, top - 4 + offset, 11, top - 13 + offset, offset ? palette[3] : ink, 2)
      line(11, y - 1 + offset, 29, y - 10 + offset, offset ? brown : ink, 2)
    }
    for (let d of [-1, 1]) {
      line(-8, top - 4, -8 + d * 18, y - 2, ink, 4)
      line(-8, top - 3, -8 + d * 18, y - 1, palette[2], 3)
      line(-7, top - 1, -7 + d * 17, y + 1, cream)
      line(-7, top + 1, -7 + d * 16, y + 2, brown)
    }
    box(a - 1, y + 1, 35, 2, brown)
    box(a - 1, y + 1, 35, 1, cream)
    if (name === 'home' || name === 'bakery') {
      chimney(12, top - 17)
      line(8, top - 4, 15, top - 7, palette[0])
    }
    if (name === 'home') {
      oval(-7, top + 8, 5, 5, brown)
      oval(-7, top + 8, 4, 4, peach)
      oval(-7, top + 8, 3, 3, night ? gold : blue)
      box(-7, top + 5, 1, 7, cream)
      box(-10, top + 8, 7, 1, cream)
    }
    if (store) {
      for (let j = 0; j < 9; j++) {
        let col = j % 2 ? cream : name === 'dairy' ? '#44bed1' : '#ee3f42'
        box(-25 + 4 * j, y + 1, 4, 5, brown)
        box(-25 + 4 * j, y, 4, 4, col)
        box(-24 + 4 * j, y + 4, 2, 1, col)
      }
      oval(-7, top + 4, 10, 6, ink)
      oval(-7, top + 4, 9, 5, gold)
      oval(-7, top + 4, 8, 4, store && name === 'dairy' ? blue : '#a34738')
      if (name === 'bakery') {
        oval(-7, top + 4, 6, 2, peach)
        for (let i = 0; i < 3; i++) line(-11 + i * 3, top + 4, -10 + i * 3, top + 2, cream)
      } else {
        box(-10, top + 2, 7, 6, white)
        box(-9, top, 5, 3, white)
        box(-9, top, 5, 1, red)
        box(-9, top + 4, 5, 2, ocean)
      }
    }
    if (station) {
      box(-15, top - 5, 16, 13, ink)
      box(-14, top - 4, 14, 12, red)
      box(-16, top - 7, 18, 3, ink)
      box(-15, top - 6, 16, 1, cream)
      oval(-7, top + 1, 7, 7, ink)
      oval(-7, top + 1, 6, 6, gold)
      oval(-7, top + 1, 5, 5, cream)
      line(-7, top + 1, -7, top - 3, ink)
      line(-7, top + 1, -4, top + 1, ink)
      box(-24, y + 2, 35, 3, ink)
      box(-24, y + 2, 35, 2, '#57918b')
      box(-25, y + 1, 37, 1, gold)
    }
    if (hall) {
      for (let u of [-23, -15, 0, 7]) {
        box(u, y + 2, 3, h - 3, '#deb271')
        box(u, y + 2, 2, h - 3, cream)
        box(u - 1, y + 3, 5, 2, white)
        box(u - 1, 5, 5, 2, white)
      }
      box(-7, top - 16, 2, 14, brown)
      box(-8, top - 16, 3, 2, gold)
      oval(-7, top + 7, 5, 5, ink)
      oval(-7, top + 7, 4, 4, gold)
      box(-8, top + 4, 2, 7, cream)
      box(-10, top + 6, 7, 2, cream)
    }
    plant(-22, 4, 4)
    plant(19, 3, 4)
    flowers(2, 7, 4)
    flowers(-24, 7, 3)
  }
  function mill() {
    for (let i = 0; i < 38; i++) {
      let w = 10 + round(i * 0.22)
      box(-w, i - 29, 2 * w, 1, ink)
      box(1 - w, i - 29, 2 * w - 2, 1, '#b67650')
      box(1 - w, i - 29, w + 2, 1, '#ffe5a0')
      if (i % 5 === 2) {
        box(1 - w, i - 29, 4, 1, '#e8b269')
        box(6, i - 28, 5, 1, '#84403d')
      }
    }
    box(-6, -6, 12, 15, ink)
    box(-5, -5, 10, 13, wood)
    box(-4, -4, 7, 12, emerald)
    box(-3, -3, 5, 3, night ? gold : ocean)
    box(-21, -12, 42, 3, brown)
    box(-21, -12, 42, 1, cream)
    for (let x = -20; x <= 20; x += 5) box(x, -16, 1, 6, wood)
    box(-20, -16, 41, 1, peach)
    for (let i = 0; i < 14; i++) {
      let w = 2 + i
      box(-w, -42 + i, w * 2, 1, ink)
      box(-w + 1, -42 + i, w * 2 - 2, 1, '#af3841')
      box(-w + 1, -42 + i, w + 2, 1, i % 4 ? '#f6693e' : '#ffbb62')
    }
    box(-16, -29, 32, 3, brown)
    box(-16, -29, 32, 1, cream)
    windowAt(-11, -23, 5, 7)
    windowAt(5, -23, 5, 7)
    plant(18, 2, 5)
    plant(-18, 2, 5)
    flowers(-17, 7, 4)
    flowers(9, 8, 3)
  }
  function park() {
    for (let d of [-1, 1]) {
      plant(20 * d, -5, 7)
      plant(12 * d, -9, 6, true)
      plant(25 * d, -2, 4)
      flowers(21 * d - 3, 4, 3)
    }
    oval(0, 2, 21, 9, ink)
    oval(0, 1, 20, 9, '#998479')
    oval(0, -1, 20, 8, '#fae8b2')
    oval(0, -1, 18, 7, blue)
    oval(0, 0, 16, 5, '#3ccdc9')
    box(-4, -16, 9, 17, '#63576e')
    box(-3, -15, 7, 16, '#babfbb')
    box(-2, -14, 3, 15, cream)
    oval(0, -12, 10, 5, ink)
    oval(0, -13, 10, 4, '#d8daca')
    oval(0, -14, 9, 3, cream)
    oval(0, -14, 8, 2, blue)
    oval(0, -18, 3, 4, '#f3c34b')
    flowers(-12, 9, 3)
    flowers(5, 9, 3)
  }
  function tree() {
    line(-2, -3, -3, -28, ink, 6)
    line(-2, -4, -3, -27, wood, 3)
    for (let d of [-1, 1]) {
      line(0, -8, 10 * d, -22, ink, 4)
      line(0, -8, 10 * d, -22, wood, 2)
      plant(11 * d, 0, 5)
      flowers(d * 10 - 3, 5, 4)
    }
    for (let [a, b, w] of [
      [-12, -22, 12],
      [10, -24, 13],
      [-3, -32, 15],
      [-16, -31, 10],
      [8, -35, 11],
      [0, -41, 11],
      [-4, -24, 11],
    ])
      plant(a, b, w, true)
  }
  if (fresh) {
    oval(0, 3, 26, 7, '#27523e44')
    if (kind === 'tree') tree()
    else if (kind === 'park') park()
    else if (kind === 'mill') mill()
    else if (roofPal[kind]) house(kind)
    if (night && cv) {
      g.save()
      g.globalCompositeOperation = 'source-atop'
      box(-40, -68, 80, 88, '#211c525b')
      g.restore()
      for (let [u, v] of lamps) {
        oval(u, v, 7, 6, '#ffc35425')
        box(u - 1, v - 2, 3, 4, '#ffdb7a')
        box(u, v - 1, 1, 2, cream)
      }
    }
    if (cv) cache[key] = cv
  }
  g = ctx
  if (cache[key]) g.drawImage(cache[key], -40, -68)
  if (kind === 'mill') {
    for (let i = 0; i < 4; i++) {
      let a = t * 1.37 + phase * t * 0.6 + (i * PI) / 2
      for (let j = 1; j <= 25; j++) {
        let p = j > 7 ? 6 : 1
        for (let k = 0; k <= p; k++)
          box(
            cos(a) * j - sin(a) * k,
            -28 + sin(a) * j + cos(a) * k,
            2,
            2,
            k === 0 || k === p ? ink : k === 1 || j % 6 === 0 ? wood : cream,
          )
      }
    }
    oval(0, -28, 4, 4, ink)
    oval(0, -28, 3, 3, red)
    box(-1, -30, 3, 3, gold)
  }
  if (kind === 'hall') {
    for (let j = 0; j < 13; j++)
      box(-5 + j, -45 + sin(t * 4 - j * 0.39), 1, 7 - round(j * 0.23), j < 10 ? red : gold)
  }
  if (kind === 'park') {
    for (let side of [-1, 1])
      for (let j = 0; j < 12; j++) {
        let f = (j / 12 + t * 1.08) % 1
        box(15 * side * f, -21 + 20 * f - (65 + 22 * sin(t * 3)) * f * (1 - f), 3, 3, j % 2 ? white : ocean)
        if (j < 6) box(6 * side, -12 + f * 12, 2, 3, j % 3 ? white : ocean)
      }
    for (let j = 0; j < 4; j++) box(-13 + 8 * j, -1 + sin(t * 3 + j), 4, 1, white)
  }
  if (kind === 'tree') {
    for (let j = 0; j < 6; j++) {
      let u = (j * 0.23 + t * 0.21 + x * 0.37 + 1000) % 1
      box(-21 + j * 8 + sin(t * 2 + j + x) * 5 + u * 7, -38 + u * 43, 3, 2, '#ffd4db')
    }
  }
  if (kind === 'bakery' || kind === 'home') {
    for (let j = 0; j < (phase ? 6 : 3); j++) {
      let a = (j / (phase ? 6 : 3) + t * 0.43 + abs(x + y) * 0.017) % 1
      g.globalAlpha = initialAlpha * 0.67 * (1 - a)
      oval(
        12 + 10 * a + sin(t * 2 + j) * a * 4,
        (kind === 'home' ? -41 : -38) - a * 28,
        3 + round(a * 5),
        3 + round(a * 4),
        '#fffef9',
      )
    }
    g.globalAlpha = initialAlpha
  }
  if (phase && kind === 'dairy') {
    for (let j = 0; j < 3; j++) {
      let a = (t * 0.6 + j * 0.33) % 1
      oval(16 + sin(t + j) * 4, -33 - a * 14, 2, 2, '#91ebe9')
      box(15 + sin(t + j) * 4, -34 - a * 14, 1, 1, white)
    }
  }
  ctx.restore()
}
