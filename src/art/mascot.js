// 114 x 102 transparent pixel sprite. The feet rest on row 96.
function farmMascot(ctx, t = 0) {
  const { sin, cos, round, abs, max, min, sqrt } = Math
  const grid = Array(114 * 102)
  function r(x, y, w, h, c) {
    x = round(x)
    y = round(y)
    for (let j = max(0, y); j < min(102, y + h); j++)
      grid.fill(c, j * 114 + max(0, x), j * 114 + min(114, x + w))
  }
  function d(x, y, c) {
    r(x, y, 1, 1, c)
  }
  function e(x, y, a, b, c) {
    for (let j = -b; j <= b; j++) {
      let k = round(a * sqrt(1 - (j / (b + 0.22)) ** 2))
      r(x - k, y + j, 2 * k + 1, 1, c)
    }
  }
  function strip(x, y, rows, c) {
    rows.forEach((a, i) => r(x - a, y + i, 2 * a + 1, 1, c))
  }
  function line(x, y, u, v, k, color) {
    const n = max(abs(u - x), abs(v - y), 1)
    for (let i = 0; i <= n; i++) r(x + ((u - x) * i) / n, y + ((v - y) * i) / n, k, k, color)
  }
  function gleam(x, y, c) {
    r(x - 1, y - 3, 2, 6, c)
    r(x - 3, y - 1, 6, 2, c)
    r(x, y, 1, 1, white)
  }
  const ink = '#392238',
    line2 = '#61303b',
    berry = '#942e44',
    mahogany = '#8b4028',
    wood = '#bb562c',
    dark = '#261c33'
  const coat = '#ff9627',
    sun = '#ffbc40',
    mane = '#ea6220',
    stripe = '#ce4221',
    apricot = '#ffd774'
  const milk = '#fff6d7',
    pearl = '#fffeee',
    white = '#ffffff',
    sand = '#ffd199',
    mocha = '#cf8659',
    peach = '#ffae8a'
  const pink = '#ff877c',
    rose = '#ff615d',
    cherry = '#ef3543',
    garnet = '#ba2b46',
    straw = '#ffc837',
    lemon = '#fff47a'
  const denim = '#2f396b',
    sea = '#1166a3',
    teal = '#1694c2',
    sky = '#33d6e0',
    foam = '#a9ffff'
  const leaf = '#146b59',
    grass = '#36aa47',
    lime = '#a0e340'
  const bob = round(sin(t * 3.2) * 1.15),
    blink = (t + 1.7) % 4.4,
    shut = blink < 0.16 || (blink > 0.27 && blink < 0.36)
  const glance = round(-0.25 + 0.65 * sin(t * 1.63)),
    wave = sin(t * 6)
  const waveX = 16 + round(4.1 * wave),
    waveY = 56 + round(2.55 * cos(t * 6)) + bob
  // Shadows on the grass.
  e(56, 94, 29, 5, '#2a2d492e')
  e(53, 95, 22, 3, '#29234458')
  e(87, 95, 20, 3, '#2c294f45')
  // Tail arcs behind the right shoulder.
  const tail = []
  for (let j = 0; j <= 37; j++) {
    const q = j / 37
    tail.push([
      round(67 + 32 * sin(q * 1.94) + sin(t * 3) * 6 * q * q),
      round(85 - 33 * q * q + sin(t * 2 + q) * 5 * q),
    ])
  }
  for (const [x, y] of tail) e(x, y, 7, 7, ink)
  tail.forEach(([x, y], i) => {
    e(x, y, 5, 5, i > 31 ? sand : i % 11 < 5 ? wood : mane)
    e(x - 1, y - 1, 4, 4, i > 31 ? pearl : i % 11 < 5 ? mane : sun)
  })
  const [tx, ty] = tail[37]
  for (let i of [25, 29]) {
    const [a, b] = tail[i]
    line(a - 4, b - 1, a + 2, b + 1, 3, stripe)
    line(a - 3, b, a + 1, b + 1, 2, mane)
  }
  e(tx, ty, 5, 5, sand)
  e(tx - 1, ty - 1, 4, 4, pearl)
  // Work boots and soft toes.
  for (const x of [42, 65]) {
    e(x, 89, 10, 8, ink)
    e(x, 89, 8, 6, mocha)
    e(x, 90, 8, 5, sand)
    e(x - 1, 89, 7, 5, milk)
    e(x - 2, 89, 6, 4, pearl)
    r(x - 6, 95, 11, 1, mocha)
    r(x - 4, 92, 1, 3, mocha)
    r(x, 93, 1, 2, mocha)
  }
  // Upraised arm, then the orange cat in blue dungarees.
  const wx = waveX,
    wy = waveY
  const sleeve = (k, c, ox = 0, oy = 0) => {
    for (let i = 0; i < 20; i++) {
      const q = i / 19
      e(round(wx + (39 - wx) * q) + ox, round(wy + (69 - wy) * q + 4 * sin(q * 3.14)) + oy, k, k, c)
    }
  }
  sleeve(7, ink)
  sleeve(5, mane)
  sleeve(4, sun, 0, -1)
  e(54, 73 + bob, 23, 19, ink)
  e(54, 73 + bob, 21, 17, mane)
  e(53, 73 + bob, 20, 16, coat)
  e(51, 73 + bob, 16, 15, sand)
  e(51, 72 + bob, 14, 14, pearl)
  e(73, 72 + bob, 9, 13, ink)
  e(73, 72 + bob, 7, 11, mane)
  e(72, 71 + bob, 6, 11, sun)
  r(48, 86, 12, 7, ink)
  for (let x of [43, 64]) {
    e(x, 83, 11, 8, ink)
    e(x, 83, 9, 6, denim)
    e(x, 82, 9, 5, sea)
    r(x - 7, 87, 15, 2, teal)
    r(x - 6, 87, 9, 1, sky)
  }
  const bibY = 71 + bob
  r(33, bibY, 39, 14, ink)
  r(35, bibY + 1, 35, 13, denim)
  r(36, bibY + 1, 31, 13, sea)
  r(38, bibY + 1, 26, 12, teal)
  r(37, bibY + 1, 28, 2, sky)
  for (let side of [-1, 1]) {
    let x = 52 + side * 11
    r(x - 4, bibY - 8, 9, 13, denim)
    r(x - 2, bibY - 8, 5, 12, teal)
    r(x - 2, bibY - 8, 2, 12, sky)
    e(x, bibY + 1, 3, 3, denim)
    e(x, bibY + 1, 2, 2, wood)
    e(x, bibY, 2, 2, straw)
    r(x - 1, bibY - 1, 2, 1, milk)
  }
  strip(52, bibY + 5, [7, 7, 7, 7, 6, 5, 3], denim)
  strip(52, bibY + 6, [6, 6, 5, 4, 3], teal)
  r(46, bibY + 5, 13, 1, foam)
  r(50, bibY + 7, 4, 2, sky)
  // Little red neckerchief.
  strip(52, 61 + bob, [14, 14, 13, 11, 9, 7, 5, 3, 2], ink)
  strip(52, 61 + bob, [13, 13, 12, 10, 8, 6, 4, 2], garnet)
  strip(52, 62 + bob, [10, 9, 7, 5, 4, 2], cherry)
  r(49, 66 + bob, 4, 1, pink)
  // Straw hat crown and the back edge of the wide brim.
  const hx = 54 + round(sin(t * 1.5) * 0.75),
    hy = 4 + bob
  {
    const x = hx,
      y = hy
    e(x, y + 22, 45, 10, ink)
    e(x, y + 22, 43, 8, wood)
    e(x, y + 20, 43, 7, straw)
    strip(x, y, [8, 13, 16, 19, 20, 22, 23, 24, 25, 25, 26, 27, 27, 27, 27, 27, 27, 26, 24], ink)
    strip(x, y + 2, [8, 13, 16, 18, 19, 21, 22, 23, 23, 24, 24, 25, 25, 25, 25, 25], wood)
    strip(x - 1, y + 2, [7, 12, 15, 17, 18, 20, 21, 22, 22, 23, 23, 24, 24, 24, 24], straw)
    e(x - 3, y + 8, 15, 5, '#ffe45b')
    r(x - 10, y + 3, 16, 2, lemon)
    r(x - 16, y + 5, 10, 2, milk)
    r(x - 18, y + 7, 4, 2, lemon)
    for (let j = 0; j < 3; j++)
      for (let i = -3; i <= 3; i++) {
        let xx = x + i * 5 + (j % 2) * 2,
          yy = y + 6 + j * 3 + round(i * i * 0.26)
        r(xx, yy, 2, 1, i < 0 ? lemon : '#eda036')
        d(xx - 1, yy + 1, '#f3ab33')
      }
    for (let i = -25; i <= 25; i++) {
      const u = x + i,
        v = y + 12 + round(i * i * 0.005)
      r(u, v, 1, 7, berry)
      r(u, v + 1, 1, 4, cherry)
      r(u, v + 1, 1, 1, pink)
    }
  }
  // Rounded tabby face with white chin and tufts.
  const x = hx,
    y = 23 + bob
  const head = [
    10, 15, 19, 22, 24, 25, 26, 27, 28, 29, 29, 30, 30, 31, 31, 31, 32, 32, 32, 32, 32, 32, 32, 32, 32, 33,
    33, 33, 33, 32, 31, 31, 30, 29, 27, 25, 23, 20, 16, 12, 8,
  ]
  strip(x, y, head, ink)
  strip(
    x,
    y + 1,
    head.slice(1, -2).map((a) => a - 2),
    mocha,
  )
  strip(
    x - 1,
    y + 2,
    head.slice(2, -3).map((a) => a - 3),
    coat,
  )
  strip(
    x - 2,
    y + 3,
    head.slice(3, -5).map((a) => a - 4),
    sun,
  )
  for (let side of [-1, 1]) {
    // Bands on the cheeks.
    for (let j = 0; j < 2; j++) {
      let xx = x + 29 * side,
        yy = y + 15 + j * 5
      line(xx, yy, xx - side * (j ? 5 : 7), yy - 1, 3, mane)
      line(xx, yy, xx - side * (j ? 3 : 5), yy - 1, 2, stripe)
    }
  }
  // Hat brim, diamond straw stitches.
  for (let j = -42; j <= 42; j++) {
    let a = x + j,
      b = y + round(j * j * 0.0022) + 1
    if (abs(j) > 32) r(a, b + 6, 1, 2, ink)
    r(a, b, 1, 7, mahogany)
    r(a, b, 1, 5, '#ef982a')
    r(a, b, 1, 3, '#ffdf52')
    if (j % 5 === 0) r(a, b + 1, 1, 2, '#e89723')
    if (j % 5 === 2 || j % 5 === -2) r(a, b + 1, 1, 2, lemon)
    if (abs(j) < 41) r(a, b + 5, 1, 1, '#ffd553')
    if (abs(j) < 27) r(a, b + 7, 1, 2, mane)
  }
  for (const i of [-1, 1]) {
    const a = x + i * 43
    r(a - 1, y + 4, 3, 6, ink)
    r(a - i, y + 5, 1, 4, mahogany)
  }
  for (const side of [-1, 1]) {
    // Ears rising through the sun hat.
    const tip = x + side * 28,
      top = y - 15 + (side === 1 && sin(t * 5) > 0.96 ? 1 : 0)
    for (let j = 0; j <= 25; j++) {
      const a = tip + side * min(4, round((j + 1) * 0.32))
      const b = tip - side * min(17, round(j * 0.82) + 2),
        l = min(a, b),
        w = abs(a - b) + 1
      r(l, top + j, w, 1, ink)
      if (j > 1) r(l + 2, top + j, w - 4, 1, mane)
      if (j > 2) r(l + 3, top + j, w - 6, 1, sun)
      if (j >= 6 && j < 22) r(l + 5, top + j, w - 10, 1, wood)
      if (j > 7 && j < 21) r(l + 6, top + j, w - 12, 1, j < 14 ? rose : pink)
      if (j >= 20) r(l + (side === 1 ? 0 : 3), top + j, w - 3, 1, sun)
      if (j >= 22) r(l + (side === 1 ? 0 : 4), top + j, w - 4, 1, sun)
    }
    let ix = tip - side * 4
    r(ix - 3, top + 18, 6, 4, apricot)
    r(ix - 1, top + 16, 3, 4, milk)
    r(ix + side * 3, top + 19, 3, 2, milk)
  }
  for (let i of [-1, 0, 1]) {
    strip(x - 3 + 8 * i, y + 9, i ? [3, 3, 2, 2, 1] : [3, 3, 3, 2, 2, 1, 1], mane)
  }
  // Cream muzzle.
  strip(
    x - 3,
    y + 15,
    [1, 2, 3, 3, 4, 4, 5, 6, 7, 8, 10, 12, 15, 18, 24, 27, 27, 26, 25, 23, 21, 18, 14, 9],
    milk,
  )
  for (let side of [-1, 1]) {
    let ax = x + side * 18 - 2
    e(ax, y + 29, 11, 5, milk)
    e(ax, y + 29, 10, 4, pearl)
  }
  e(x - 3, y + 30, 17, 7, pearl)
  for (let side of [-1, 1]) {
    const ex = x - 3 + side * 14 + glance,
      ey = y + 21
    r(ex - 4, ey - 9, 6, 2, '#e57729')
    r(ex - 4, ey - 10, 6, 2, apricot)
    r(ex - 3, ey - 11, 4, 1, apricot)
    if (shut) {
      line(ex - 5, ey + 1, ex, ey - 2, 2, ink)
      line(ex, ey - 2, ex + 4, ey + 1, 2, ink)
    } else {
      e(ex, ey, 5, 7, ink)
      e(ex, ey + 1, 4, 5, '#a34232')
      e(ex, ey - 1, 4, 5, dark)
      r(ex - 5, ey - 4, 11, 2, ink)
      r(ex - 3, ey - 5, 4, 4, white)
      r(ex - 4, ey - 4, 2, 2, white)
      r(ex + 2, ey, 2, 2, white)
      r(ex - 1, ey + 5, 3, 1, '#ffc864')
      d(ex + 2, ey + 4, straw)
    }
    e(ex + side * 6, ey + 7, 4, 2, peach)
    r(ex + side * 6 - 3, ey + 6, 7, 2, pink)
    d(ex + side * 6 - 2, ey + 6, pearl)
    d(ex + side * 6, ey + 6, pearl)
  }
  // Little open smile.
  let nx = x - 3 + glance,
    ny = y + 24
  strip(nx, ny, [2, 2, 1, 0], ink)
  r(nx - 1, ny, 3, 1, rose)
  strip(nx, ny + 4, [4, 4, 4, 3, 3, 2], ink)
  strip(nx, ny + 6, [3, 2, 2], rose)
  r(nx - 1, ny + 6, 3, 1, pink)
  for (let side of [-1, 1]) {
    r(nx + side * 4 - 2, ny + 4, 5, 2, ink)
    r(nx + side * 6 - 1, ny + 3, 2, 2, ink)
    let a = x + side * 27
    line(a, y + 26, a + side * 9, y + 24, 1, line2)
    line(a, y + 29, a + side * 8, y + 30, 1, line2)
  }
  // Leaf and flower tucked into the hat.
  const fx = x + 31,
    fy = y - 1
  for (let [u, v] of [
    [7, -9],
    [12, -3],
  ]) {
    line(fx + 1, fy - 1, fx + u, fy + v, 4, ink)
    line(fx + 2, fy - 1, fx + u, fy + v + 1, 3, leaf)
    line(fx + 3, fy - 2, fx + u, fy + v, 2, grass)
    line(fx + 3, fy - 2, fx + u - 1, fy + v, 1, lime)
  }
  for (let j = 0; j < 5; j++) {
    let u = fx + round(5 * sin(j * 1.257)),
      v = fy - round(5 * cos(j * 1.257))
    e(u, v, 3, 3, line2)
    e(u, v - 1, 2, 2, cherry)
    r(u - 1, v - 3, 2, 2, pink)
  }
  e(fx, fy, 3, 3, wood)
  e(fx, fy - 1, 2, 2, straw)
  r(fx - 1, fy - 2, 2, 2, lemon)
  // Beckoning paw with three toe beans.
  e(wx, wy, 10, 10, ink)
  e(wx, wy, 8, 8, sand)
  e(wx - 1, wy - 1, 7, 7, pearl)
  for (let j = -1; j <= 1; j++) {
    let x1 = wx + 5 * j,
      y1 = wy - 5 + abs(j) * 2
    e(x1, y1, 2, 2, pink)
    d(x1 - 1, y1 - 1, peach)
  }
  e(wx, wy + 3, 4, 3, rose)
  e(wx, wy + 2, 3, 2, pink)
  r(wx - 2, wy + 1, 2, 1, peach)
  if (wave < 0.3) gleam(5, wy - 14, lemon)
  // A small woven basket of produce.
  const bx = 87,
    by = 82
  e(bx, by - 1, 19, 5, ink)
  e(bx, by - 1, 17, 4, wood)
  // Carrots and leaves.
  for (let [u, v] of [
    [98, 64],
    [108, 66],
    [108, 71],
  ]) {
    line(96, 74, u, v, 4, ink)
    line(96, 74, u, v, 3, leaf)
    line(97, 73, u, v, 2, grass)
    r(u, v, 2, 2, lime)
  }
  line(90, 78, 97, 72, 7, ink)
  line(90, 78, 97, 72, 5, mane)
  e(97, 76, 6, 5, ink)
  e(97, 76, 5, 4, coat)
  r(95, 73, 5, 2, apricot)
  line(95, 76, 98, 78, 1, mane)
  // Apple and grapes.
  e(78, 77, 8, 7, ink)
  e(78, 77, 7, 6, garnet)
  e(77, 76, 6, 5, cherry)
  r(74, 73, 5, 2, rose)
  r(74, 73, 3, 2, milk)
  r(78, 67, 2, 6, mahogany)
  e(82, 68, 4, 3, ink)
  e(82, 68, 3, 2, grass)
  r(82, 66, 3, 1, lime)
  for (let [u, v] of [
    [88, 76],
    [94, 78],
    [85, 80],
    [91, 82],
    [99, 81],
  ]) {
    e(u, v, 4, 4, ink)
    e(u, v, 3, 3, '#703189')
    e(u, v - 1, 2, 2, '#ba67e3')
    r(u - 1, v - 2, 2, 1, pearl)
  }
  strip(bx, by, [19, 19, 19, 19, 18, 17, 17, 17, 17, 16, 16, 16, 15, 14, 12], ink)
  for (let j = 0; j < 11; j++) {
    const w = 16 - round(j * 0.34)
    r(bx - w, by + 2 + j, 2 * w + 1, 1, mahogany)
    r(bx - w, by + 2 + j, w * 2 - 4, 1, '#e9842f')
    for (let i = 0; i < 5; i++) {
      const u = bx - w + 1 + i * 5 + (j % 6 > 2 ? 2 : 0)
      r(u, by + 2 + j, 4, 1, j % 3 ? straw : wood)
    }
  }
  r(bx - 18, by + 1, 37, 4, line2)
  r(bx - 17, by + 1, 35, 3, coat)
  r(bx - 16, by + 1, 32, 1, lemon)
  r(bx - 4, by + 1, 9, 5, berry)
  r(bx - 3, by + 1, 7, 4, rose)
  r(bx - 1, by + 1, 2, 2, milk)
  // Other paw is carrying the basket.
  e(72, 76 + bob, 6, 6, ink)
  e(72, 76 + bob, 5, 5, sand)
  e(71, 75 + bob, 4, 4, pearl)
  r(70, 77 + bob, 1, 3, mocha)
  r(73, 77 + bob, 1, 3, mocha)
  // Chick hops as the farmer waves.
  const jump = max(0, sin(t * 3.6 - 0.4)) ** 3
  const cx = 18 + round(2 * sin(t * 2)),
    cy = 86 - round(jump * 8)
  e(cx, 96, 11 - round(4 * jump), 2, '#30274055')
  for (let side of [-1, 1]) {
    e(cx + side * 5, cy + 9, 4, 2, ink)
    e(cx + side * 5, cy + 9, 3, 1, mane)
    const k = cy + 3 - round(jump * 6)
    e(cx + side * 10, k, 4, 4, ink)
    e(cx + side * 10, k, 3, 3, straw)
  }
  e(cx, cy, 12, 10, ink)
  e(cx, cy, 10, 9, '#ffad23')
  e(cx, cy - 1, 10, 8, '#ffda29')
  e(cx, cy + 5, 7, 3, lemon)
  r(cx - 6, cy - 7, 6, 2, lemon)
  r(cx - 6, cy - 7, 3, 1, milk)
  line(cx - 2, cy - 9, cx - 4, cy - 13, 2, mahogany)
  line(cx, cy - 9, cx + 1, cy - 13, 2, mahogany)
  r(cx - 3, cy - 10, 5, 2, straw)
  for (let side of [-1, 1]) {
    const a = cx + side * 5 + 1
    if ((t + 1.2) % 2.65 < 0.12) r(a - 1, cy, 3, 1, ink)
    else {
      e(a, cy - 1, 1, 2, ink)
      d(a, cy - 2, white)
    }
    r(a - 2, cy + 2, 4, 2, pink)
  }
  strip(cx + 1, cy, [2, 3, 2, 1], mahogany)
  r(cx - 1, cy + 1, 5, 1, mane)
  r(cx, cy, 3, 1, coat)
  // Paint only occupied runs to preserve the island underneath.
  ctx.save()
  for (let j = 0; j < 102; j++) {
    for (let i = 0; i < 114;) {
      const v = grid[j * 114 + i],
        a = i++
      while (i < 114 && grid[j * 114 + i] === v) i++
      if (v) {
        ctx.fillStyle = v
        ctx.fillRect(a, j, i - a, 1)
      }
    }
  }
  ctx.restore()
}
