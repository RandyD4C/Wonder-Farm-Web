function portPaint(g) {
  const { sin, cos, abs, round, max, sqrt } = Math
  function box(x, y, w, h, c) {
    g.fillStyle = c
    g.fillRect(round(x), round(y), round(w), round(h))
  }
  function line(x, y, X, Y, c, n = 1) {
    let k = max(1, round(max(abs(x - X), abs(y - Y))))
    for (let i = 0; i <= k; i++) box(x + ((X - x) * i) / k, y + ((Y - y) * i) / k, n, n, c)
  }
  function ball(x, y, w, h, c) {
    h = max(1, round(h))
    for (let i = -h; i <= h; i++) {
      let r = round(w * sqrt(1 - (i / (h + 0.25)) ** 2))
      box(x - r, y + i, r * 2 + 1, 1, c)
    }
  }
  function spark(x, y, r, c) {
    box(x - r, y, 2 * r + 1, 1, c)
    box(x, y - r, 1, 2 * r + 1, c)
    box(x, y, 1, 1, '#fffce7')
  }
  function glow(x, y, r, c) {
    let grad = g.createRadialGradient(x, y, 1, x, y, r)
    grad.addColorStop(0, c)
    grad.addColorStop(1, c.slice(0, 7) + '00')
    box(x - r, y - r, r * 2, r * 2, grad)
  }
  return { box, line, ball, spark, glow }
}
function portAir(ctx, t, night = false, ready = false) {
  const { box, line, ball, spark, glow } = portPaint(ctx),
    { sin, cos, round, sqrt, min, max, abs } = Math
  const dark = '#542c43',
    ink = '#391e3b',
    white = '#fff6d4',
    gold = '#ffbc31',
    light = '#fff279'
  ctx.save()
  ctx.translate(40 + round(1.5 * sin(t * 0.83)), round(sin(t * 1.45) * 2))
  const swing = round(sin(t * 1.85) * 2)
  for (let k of [-1, 1]) {
    line(23 * k, 36, 11 * k + swing, 89, dark, 2)
    line(23 * k, 36, 11 * k + swing, 89, '#efa250')
    line(10 * k, 55, 8 * k + swing, 87, dark)
  }
  if (night) glow(0, 58, 15, '#ffae4388')
  // The canopy is a set of scalloped panels with a double brass rim.
  box(-8, 4, 17, 5, dark)
  box(-6, 3, 13, 4, dark)
  box(-5, 4, 11, 2, gold)
  for (let y = 6; y <= 60; y++) {
    let f = (y - 31) / 25,
      r = y <= 36 ? round(31 * sqrt(max(0, 1 - 0.96 * f * f))) : round(30 - 21 * ((y - 36) / 24) ** 1.4)
    box(-r - 1, y, 2 * r + 3, 1, ink)
    for (let x = -r + 1; x < r; x++) {
      let u = x / r,
        v = abs(u),
        band = v < 0.36 ? 0 : v < 0.74 ? 1 : 2
      let shade = u > 0.88 ? 4 : y > 50 || u > 0.66 ? 3 : y > 37 || u > 0.15 ? 2 : y < 19 ? 0 : 1
      if (v < 0.36 && v > 0.27 && u > 0) shade++
      const coral = ['#ff9981', '#ff715b', '#f45049', '#cd3342', '#9b2d47']
      let col =
        band === 1 ? ['#fff9cc', '#ffe69e', '#ffc960', '#ed9134', '#c45a24'][shade] : coral[min(4, shade)]
      if (abs(v - 0.36) < 0.023 || abs(v - 0.74) < 0.023) col = '#c9433e'
      if (y === 17 + round(2 * (1 - v))) col = '#ffc867'
      if (y >= 41 && y <= 43) col = y === 41 ? '#ffe580' : y === 42 ? '#ee942e' : '#97283b'
      if (y > 47 && y === round(48 + 5 * (1 - v))) col = '#ffa948'
      box(x, y, 1, 1, col)
    }
  }
  for (let j = -2; j <= 2; j++) {
    let x = 12 * j,
      y = 36 - abs(j) * 2
    for (let i = -6; i <= 6; i++) {
      let v = y - round(i * i * 0.125)
      box(x + i, v, 1, 3, dark)
      box(x + i, v, 1, 2, gold)
      box(x + i, v, 1, 1, white)
    }
    box(x - 1, y + 3, 3, 4, dark)
    box(x, y + 2, 1, 3, light)
  }
  line(-23, 17, -19, 13, '#fff2ad', 2)
  box(-17, 12, 4, 2, white)
  box(-25, 20, 2, 6, '#fff0a3')
  for (let j = -6; j <= 6; j++) {
    let r = 6 - abs(j)
    box(-r, 28 + j, r * 2 + 1, 1, dark)
    if (r) box(-r + 1, 28 + j, r * 2 - 1, 1, j < 1 ? light : gold)
  }
  spark(0, 28, 3, white)
  box(-10, 58, 21, 5, ink)
  box(-9, 59, 19, 2, '#d07432')
  box(-7, 59, 12, 1, light)
  ctx.translate(swing, 0)
  // Lucky travelling rabbit and silk scarf.
  for (let k of [-1, 1]) {
    let x = k * 4
    ball(x + k * 2, 71, 3, 7, ink)
    ball(x + k * 2, 71, 2, 6, '#fff6ef')
    box(x + k * 2, 67, 1, 6, '#ff9b92')
  }
  ball(0, 79, 10, 8, ink)
  ball(0, 79, 9, 7, '#ffe6c4')
  ball(-1, 78, 8, 6, '#fffdf5')
  for (let k of [-1, 1]) {
    box(k * 4 - 1, 77, 2, t % 4.2 < 0.2 ? 1 : 3, ink)
    box(k * 7 - 1, 80, 3, 1, '#ff9994')
  }
  box(-1, 80, 2, 1, dark)
  box(-2, 81, 1, 1, dark)
  box(1, 81, 1, 1, dark)
  box(-6, 84, 13, 2, '#ef4d44')
  line(6, 84, 15, 82 + sin(t * 6) * 2, '#eb4a38', 2)
  box(-12, 86, 25, 6, ink)
  box(-10, 91, 21, 8, ink)
  box(-7, 98, 15, 2, ink)
  box(-9, 91, 19, 6, '#ad572c')
  box(-11, 87, 23, 3, '#e69c43')
  box(-11, 87, 19, 1, '#fff19a')
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 2; k++) box(-8 + 4 * j + k, 91 + 3 * k, 3, 2, k ? '#d58039' : '#f0a94d')
  for (let k of [-1, 1]) {
    box(k * 6 - 1, 91, 2, 6, dark)
    box(k * 6 - 2, 85, 5, 2, white)
  }
  box(-3, 89, 7, 8, ink)
  box(-2, 90, 5, 6, '#339087')
  spark(0, 93, 2, '#ffdb67')
  if (ready) {
    let dy = round(sin(t * 4.7) * 2)
    ctx.translate(25, 65 + dy)
    glow(0, 0, 15, '#fff0569f')
    ball(0, 0, 10, 10, ink)
    ball(0, 0, 9, 9, '#fff7cf')
    ball(0, 0, 8, 8, '#ffc23a')
    box(-1, -6, 3, 7, ink)
    box(-1, 3, 3, 3, ink)
    spark(-9, -6, 2, white)
  }
  ctx.restore()
}
function portDeco(ctx, t, night = false, decor = []) {
  if (!decor) return
  const { box, line, ball, spark, glow } = portPaint(ctx),
    { sin, cos, round, abs, PI } = Math
  const ink = '#522e41',
    wood = '#985533',
    gold = '#ffc34d',
    milk = '#fff7d1',
    hi = '#fff7a2'
  ctx.save()
  if (decor[0]) {
    ctx.save()
    ctx.translate(93, 158)
    ball(1, -1, 22, 5, night ? '#355658' : '#65a644')
    for (let i = 0; i < 34; i++) {
      let r = 15 - round(i * 0.17)
      box(-r, -i, 2 * r + 1, 1, ink)
      box(-r + 2, -i, 2 * r - 3, 1, night ? '#bc8293' : '#eba26d')
      box(-r + 2, -i, r + 3, 1, night ? '#aaa2cb' : '#fff3c5')
      box(-r + 2, -i, 2, 1, night ? '#b8827f' : '#f3ca88')
    }
    box(-15, -3, 31, 4, ink)
    box(-14, -3, 29, 2, '#cd7d55')
    for (let k = 0; k < 4; k++) box(6 + sin(k) * 3, -6 - k * 5, 4, 2, wood)
    ball(-3, -11, 5, 5, ink)
    box(-8, -11, 11, 11, ink)
    ball(-3, -11, 3, 3, '#34847f')
    box(-6, -11, 7, 10, '#34847f')
    box(-2, -8, 2, 2, gold)
    box(-15, -28, 31, 6, ink)
    box(-15, -28, 31, 2, '#ffa65b')
    box(-13, -24, 27, 1, gold)
    for (let i = 0; i < 20; i++) {
      let r = 17 - round(i * 0.8)
      box(-r, -30 - i, 2 * r + 1, 1, ink)
      if (i < 18) {
        box(-r + 2, -31 - i, 2 * r - 3, 1, night ? '#9a425e' : '#cf3834')
        box(-r + 2, -31 - i, r, 1, night ? '#c0536d' : '#ff754d')
      }
    }
    line(0, -48, 0, -56, ink, 2)
    for (let i = 1; i <= 10; i++) box(i, -56 + round(sin(i * 0.4 + t * 5)), 1, 5 - round(i * 0.32), '#fc4a3f')
    for (let z of [-1, 1]) {
      box(z * 8 - 2, -20, 5, 6, ink)
      box(z * 8 - 1, -19, 3, 4, night ? '#ffe88e' : '#53858e')
      if (night) glow(z * 8, -17, 7, '#ffc75f66')
    }
    let theta = t * 0.7
    for (let i = 0; i < 4; i++) {
      let a = theta + (i * PI) / 2,
        u = cos(a),
        v = sin(a)
      line(-1, -30, 24 * u - 1, 24 * v - 30, ink, 3)
      for (let j = 8; j < 25; j++)
        for (let k = -5; k <= 1; k++) {
          box(
            j * u - k * v - 1,
            j * v + k * u - 30,
            2,
            2,
            k === 1 || k === -5 || j === 24 || j === 8
              ? ink
              : j === 20 || j === 12 || k === -1
                ? '#d78346'
                : night
                  ? '#d8bfac'
                  : milk,
          )
        }
    }
    ball(0, -29, 5, 5, ink)
    ball(0, -29, 3, 3, gold)
    box(-1, -31, 2, 2, milk)
    ctx.restore()
  }
  if (decor[1]) {
    const posts = [
      [38, 197],
      [70, 213],
      [111, 233],
      [149, 252],
      [190, 272],
    ]
    for (let i = 0; i < posts.length; i++) {
      let [x, y] = posts[i]
      box(x - 2, y - 30, 5, 31, ink)
      box(x - 1, y - 30, 3, 30, '#ba7247')
      box(x - 1, y - 30, 1, 25, gold)
      ball(x, y - 31, 3, 3, ink)
      ball(x, y - 31, 2, 2, gold)
      if (!i) continue
      let [X, Y] = posts[i - 1],
        wire = (u) => round(Y + (y - Y) * u - 28 + 4 * sin(u * PI))
      for (let j = 0; j < x - X; j++) box(X + j, wire(j / (x - X)), 1, 2, ink)
      for (let u of [0.3, 0.7]) {
        let xx = round(X + u * (x - X)),
          yy = wire(u) + 7
        line(xx, yy - 7, xx, yy, wood)
        let dx = xx + round(sin(t * 3 + i * 2 + u) * 1.2)
        if (night) glow(dx, yy, 14 + sin(t * 3 + xx), '#ffaa3eb5')
        ball(dx, yy, 4, 5, ink)
        ball(dx, yy, 3, 4, '#f97936')
        ball(dx, yy, 2, 4, gold)
        box(dx - 1, yy - 3, 2, 6, milk)
        box(dx - 2, yy - 5, 5, 1, wood)
        box(dx - 2, yy + 5, 5, 1, wood)
        box(dx, yy + 6, 1, 2, '#dc4132')
      }
    }
  }
  if (decor[2]) {
    ctx.save()
    ctx.translate(388, 162)
    const dark = '#46274e',
      mid = '#8459aa',
      rim = '#cb92f5',
      silver = '#ffdea6'
    ball(0, -2, 22, 4, night ? '#345466' : '#64964a')
    glow(0, -18, 24, night ? '#c280ffcd' : '#eabdff98')
    for (let j = 0; j < 2; j++) {
      let r = 16 + j * 3
      for (let i = -r; i <= r; i++) {
        let y = -14 - round(Math.sqrt(r * r - i * i))
        box(i - 1, y - 1, 3, 4, dark)
        box(i, y, 1, 2, j ? mid : rim)
      }
    }
    for (let k of [-1, 1]) {
      let x = k * 17
      box(x - 3, -19, 7, 19, dark)
      box(x - 2, -18, 5, 17, mid)
      box(x - 2, -18, 2, 17, rim)
      for (let y of [-18, -13, -4]) {
        box(x - 5, y, 11, 4, dark)
        box(x - 4, y + 1, 9, 1, gold)
      }
      for (let j = 0; j < 5; j++) {
        let a = j * PI * 0.1
        ball(17 * k * cos(a), -14 - 17 * sin(a), 2, 2, j % 2 ? rim : gold)
      }
    }
    function jewel(x, y, n) {
      for (let i = -n; i <= n; i++) {
        let r = round((n - abs(i)) * 0.64)
        box(x - r - 1, y + i, 2 * r + 3, 1, dark)
        box(x - r, y + i, 2 * r + 1, 1, '#a864f8')
        if (r) box(x - r, y + i, r, 1, i < 0 ? '#f8d8ff' : '#e38fff')
      }
      box(x - 1, y - 2, 2, 3, '#fff')
    }
    jewel(0, -34, 8)
    for (let x of [-17, 17]) jewel(x, -12, 5)
    for (let i = 0; i < 6; i++) {
      let v = (t * 0.33 + i / 6) % 1
      spark(11 * sin(9 * v + i), -4 - v * 24, round(1.6 * sin(v * PI)), i % 2 ? hi : '#fff2ff')
    }
    ctx.restore()
  }
  ctx.restore()
}
