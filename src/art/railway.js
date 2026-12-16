// Railway axes: u is distance along the track, v across, height is measured up.
function townTrack(ctx, x, y, night, bridge = false) {
  const cache = townTrack.tiles || (townTrack.tiles = []),
    k = (night ? 2 : 0) + (bridge ? 1 : 0)
  let tile = cache[k]
  if (!tile) {
    const off =
      typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(80, 56) : document.createElement('canvas')
    off.width = 80
    off.height = 56
    const g = off.getContext('2d')
    const put = (u, v, h, w, d, col) => {
      g.fillStyle = col
      g.fillRect(40 + u + v, 26 + (u - v) / 2 - h, w, d)
    }
    function strip(a, b, l, r, h, col) {
      for (let v = l; v < r; v += 2) for (let u = a; u < b; u += 2) put(u, v, h, 4, 1, col)
    }
    if (bridge) {
      for (let u = -20; u < 20; u += 2) put(u, -16, -1, 3, 6, '#653532')
      for (let u of [-18, -10, 8, 16]) {
        put(u, -16, 2, 4, 13, '#442639')
        put(u, -15, 1, 2, 10, '#bc6734')
        put(u, -16, -4, 4, 1, '#e3a64f')
      }
      strip(-20, 20, -16, 18, 0, '#783939')
      for (let u = -20; u < 20; u += 4) {
        strip(u, u + 2, -16, 18, 0, '#e8ac64')
        strip(u + 2, u + 4, -16, 18, 0, '#b96833')
      }
      for (let v of [-16, 16]) {
        for (let h = 0; h < 3; h++) strip(-20, 20, v, v + 2, h, h === 2 ? '#ffcd78' : '#6a3337')
        for (let u of [-18, -6, 6, 18]) {
          put(u, v, 6, 4, 5, '#67353b')
          put(u + 1, v, 6, 2, 4, '#ca783a')
          put(u, v, 7, 4, 2, '#ffdf94')
        }
      }
    } else {
      strip(-20, 20, -12, 14, 0, '#876a58')
      strip(-20, 20, -10, 12, 0, '#ac8468')
      for (let i = 0; i < 20; i++) {
        const u = ((i * 17) % 20) * 2 - 20,
          v = ((i * 7) % 4 < 2 ? -12 : 10) + 2 * (i % 2)
        put(u, v, 0, 2, 1, i % 3 ? '#d9b38b' : '#70605a')
      }
    }
    for (let u = -20; u < 20; u += 8) {
      strip(u, u + 4, -10, 12, 0, '#502d34')
      strip(u, u + 4, -10, 12, 1, '#995032')
      strip(u, u + 2, -10, 12, 1, '#e1984d')
      for (let v of [-8, 8]) put(u, v, 1, 2, 1, '#583a3c')
    }
    for (let v of [-6, 6]) {
      for (let h = 0; h < 4; h++) strip(-20, 20, v, v + 2, h, ['#493444', '#403747', '#9e9bae', '#eee1bc'][h])
      for (let u = -16; u < 20; u += 8) put(u, v, 2, 2, 1, '#787484')
    }
    if (night) {
      g.globalCompositeOperation = 'source-atop'
      g.fillStyle = '#23245672'
      g.fillRect(0, 0, 80, 56)
    }
    cache[k] = tile = off
  }
  ctx.drawImage(tile, Math.round(x) - 40, Math.round(y) - 26)
}
function townTrain(ctx, x, y, t, night, moving, tour = false) {
  const galaxy = s.club?.wear?.train === 'train'
  const { round, sin, cos, sqrt, floor, max, abs } = Math
  ctx.save()
  ctx.translate(round(x), round(y))
  const ink = '#251d35',
    sh = '#482639',
    butter = '#fff0ac',
    orange = '#e67e25',
    brass = '#ffc646',
    dark = galaxy ? '#35286b' : '#1e3448',
    coal = galaxy ? '#6456ce' : '#38586a',
    aqua = galaxy ? '#7756e3' : '#328891',
    bright = galaxy ? '#ffacf1' : '#85dccc',
    red = galaxy ? '#7457db' : '#c4333b',
    scarlet = galaxy ? '#61daf2' : '#ff5b3b',
    plum = galaxy ? '#33245f' : '#89243b',
    glass = galaxy ? '#adfffa' : night ? '#ffbf53' : '#91e5f8'
  function px(x, y, w, h, c) {
    ctx.fillStyle = c
    ctx.fillRect(round(x), round(y), w, h)
  }
  function dot(x, y, c) {
    px(x, y, 1, 1, c)
  }
  function line(x, y, l, d, c, w = 1, h = 1) {
    let n = max(1, round(max(abs(l), abs(d))))
    for (let i = 0; i <= n; i++) px(x + (l * i) / n, y + (d * i) / n, w, h, c)
  }
  function oval(x, y, w, h, c) {
    for (let i = -h; i <= h; i++) {
      let z = round(w * sqrt(1 - (i * i) / (h + 0.22) ** 2))
      px(x - z, y + i, z * 2 + 1, 1, c)
    }
  }
  function box(u, v, h, l, w, d, top, left, front) {
    let a = u + v,
      b = (u - v) / 2 - h
    for (let i = 0; i < w; i++) px(a + i, b - 0.5 * i - d + 1, 1, d, front)
    for (let i = 0; i < l; i++) px(a + i, b + 0.5 * i - d + 1, 1, d, left)
    for (let i = 0; i < w; i++) px(a + l + i, b + 0.5 * l - 0.5 * i - d, 1, d + 1, front)
    for (let i = 0; i <= w; i++) line(a + i, b - 0.5 * i - d, l, 0.5 * l, top, 2)
  }
  function rim(a, b, r, rot) {
    oval(a, b, r + 1, r + 1, ink)
    oval(a, b, r, r, '#c58a59')
    oval(a, b, r - 1, r - 1, plum)
    if (r > 3)
      for (let j = 0; j < 4; j++) {
        let p = rot + j * 1.571
        line(a, b, cos(p) * (r - 1), sin(p) * (r - 1), scarlet)
      }
    px(a - 1, b - 1, 2, 2, brass)
    dot(a - 1, b - 1, butter)
  }
  function lamp(a, b, on) {
    if (on) {
      oval(a, b, 6, 6, '#ffb63f2a')
      oval(a, b, 4, 4, '#ffd76643')
    }
    px(a - 1, b - 1, 3, 3, orange)
    px(a - 1, b - 1, 2, 2, night ? '#fff9bb' : butter)
  }
  function wagon(j) {
    ctx.save()
    ctx.translate(-36 * j, -18 * j)
    box(-18, -2, 5, 36, 4, 2, sh, ink, ink)
    box(-16, -8, 6, 32, 16, 3, brass, dark, ink)
    for (let i of [-10, 9]) rim(i - 7, i / 2 - 3, 3, moving ? t * 8 : 0)
    if (tour) {
      box(-16, -8, 9, 32, 16, 14, '#fae6ad', '#b54338', '#672d39')
      line(-24, -20, 32, 16, '#ffcb59', 1, 3)
      for (let i = -15; i < 16; i += 8) {
        line(i - 8, i / 2 - 18, 5, 2.5, ink, 1, 7)
        line(i - 7, i / 2 - 17, 3, 1.5, glass, 1, 5)
      }
      line(-24, -10, 32, 16, brass, 1, 2)
      box(-17, -9, 23, 34, 18, 2, '#347e82', '#20515f', ink)
      line(-26, -29, 34, 17, bright, 1, 2)
      ctx.restore()
      return
    }
    box(
      -16,
      -8,
      9,
      32,
      16,
      7,
      j === 2 ? '#9c4631' : '#27706e',
      j === 2 ? '#9b4334' : '#287272',
      j === 2 ? '#75322f' : '#1a4d5a',
    )
    const boxEdge = j === 2 ? '#ee9550' : '#77e2c4'
    for (let i = -16; i < 16; i += 4) line(i - 8, i / 2 - 11, 0, 5, j === 2 ? '#652939' : '#1f4056')
    for (let i = -16; i < 16; i += 10) {
      px(i - 8, i / 2 - 12, 2, 7, boxEdge)
      dot(i - 8, i / 2 - 8, butter)
    }
    line(-24, -20, 32, 16, boxEdge, 1, 2)
    line(8, -4, 16, -8, boxEdge, 1, 2)
    line(-24, -14, 32, 16, ink)
    line(8, 2, 16, -8, ink)
    for (let v = -7; v < 7; v += 5) px(16 + v, -6 - v / 2, 1, 6, ink)
    for (let i = 0; i < 3; i++) {
      let u = i * 10 - 14
      if (j === 2) {
        let h = i === 1 ? 12 : 8
        box(u, -5, 16, 8, 10, h, '#ffd37b', '#d47732', '#a8512f')
        let dx = u - 5,
          dy = (u + 5) / 2 - 16 - h
        line(dx, dy, 8, 4, sh)
        line(dx, dy, 10, -5, '#ffed9b')
        line(dx + 3, dy + 1, 10, -5, '#af4838', 2)
        line(dx + 3, dy + 2, 0, h - 1, '#803736', 2)
        line(dx + 8, dy + 4, 10, -5, '#87402c')
        px(dx + 1, dy + 2, 1, h - 2, '#ffc557')
      } else {
        for (let k of [1, -1]) {
          let dx = u + 4 + k * 3,
            dy = (u + 4 - k * 3) / 2 - 18
          oval(dx, dy, 5, 4, ink)
          oval(dx, dy - 1, 4, 4, ['#f4bc45', '#69b233', '#e55132'][i])
          oval(dx - 1, dy - 3, 2, 1, ['#fff194', '#c5ed4a', '#ffac5b'][i])
          px(dx, dy - 6, 1, 2, '#305033')
          px(dx + 1, dy - 6, 2, 1, '#94cf52')
        }
      }
    }
    ctx.restore()
  }
  wagon(2)
  wagon(1)
  // Engine chassis and working drive.
  box(-19, -2, 6, 38, 4, 2, ink, ink, ink)
  box(-16, -8, 7, 34, 16, 4, coal, red, plum)
  line(-24, -6 - 8, 34, 17, brass)
  line(10, 3, 16, -8, brass)
  let rot = moving ? t * 9 : 2
  for (let i of [-11, 0, 10]) rim(i - 7, i * 0.5 - 3, i === 10 ? 3 : 4, rot)
  let dx = cos(rot) * 2,
    dy = sin(rot) * 2
  line(-18 + dx, -8 + dy, 11, 5, ink, 2, 2)
  line(-18 + dx, -8 + dy, 11, 5, '#dccfbb', 2)
  // Red cab, sky windows and curved roof.
  box(-15, -8, 11, 13, 16, 17, red, red, plum)
  line(-23, -14, 13, 6.5, orange, 1, 2)
  for (let i = 0; i < 2; i++) {
    let dx = -22 + i * 6,
      dy = -23 + i * 3
    px(dx, dy, 5, 8, sh)
    px(dx + 1, dy + 1, 3, 5, glass)
    px(dx + 1, dy + 1, 1, 4, butter)
  }
  for (let i = 0; i < 2; i++) {
    let a = -8 + i * 7,
      b = -22 - i * 3
    px(a, b, 5, 6, sh)
    px(a + 1, b + 1, 3, 4, glass)
  }
  box(-17, -10, 28, 17, 20, 3, '#439b9c', dark, ink)
  line(-27, -34, 17, 8.5, bright, 1, 2)
  line(-12, -27, 21, -10, dark, 2, 1)
  for (let i = 0; i < 3; i++) line(-24 + i * 6, -33 + i * 3, 19, -9, '#27687c', 2)
  // Boiler with brass hoops and a sliding red buffer.
  for (let k = -1; k <= 12; k++) {
    let cy = k * 0.5 - 16,
      gold = k === 2 || k === 3 || k === 11
    oval(k, cy, 7, 7, ink)
    oval(k, cy, 6, 6, gold ? orange : coal)
    line(k - 5, cy - 4, 4, -2, gold ? butter : '#84b8bf', 2, 2)
    line(k - 6, cy - 1, 1, 4, gold ? brass : dark, 1, 1)
  }
  line(-5, -17, 13, 6.5, '#517d92', 2, 3)
  line(-4, -19, 13, 6.5, '#8cb5bc', 2, 1)
  for (let i of [-4, 1, 6]) line(i, -19 + (i + 4) * 0.5, -1, 6, brass, 2)
  oval(13, -10, 7, 7, ink)
  oval(13, -10, 6, 6, brass)
  oval(13, -10, 5, 5, plum)
  oval(13, -10, 4, 4, red)
  lamp(13, -10, night)
  line(11, 2, 14, -7, ink, 1, 3)
  line(11, 2, 14, -7, scarlet, 1, 1)
  for (let j = 0; j < 4; j++) px(12 + 4 * j, 2 - 2 * j, 2, 2, brass)
  lamp(10, 0, night)
  lamp(23, -6, night)
  // Pressure dome, funnel, sparks.
  oval(1, -23, 3, 3, orange)
  oval(1, -24, 2, 2, brass)
  dot(0, -25, butter)
  ctx.save()
  ctx.translate(2, -2)
  px(6, -30, 7, 13, ink)
  px(7, -30, 2, 12, coal)
  px(6, -22, 7, 2, brass)
  px(4, -33, 11, 5, ink)
  px(4, -30, 11, 2, red)
  px(5, -32, 9, 1, coal)
  px(5, -30, 2, 1, scarlet)
  ctx.restore()
  let smokeAlpha = ctx.globalAlpha
  if (galaxy) {
    for (let i = 0; i < 16; i++) {
      const dx = (i * 19 + t * 20) % 100
      shine(ctx, 12 - dx, -22 - dx / 2 - 10 * sin(i * 2 + t), round(1.3 + sin(t * 4 + i)), i % 2 ? '#fffab6' : '#8cffff')
    }
  }
  for (let i = 0; i < 5; i++) {
    let f = (t * (moving ? 0.52 : 0.32) + i / 5) % 1
    let a = 11 + sin(i * 8 + t * 2) * f * 4 - f * (moving ? 34 : 11),
      b = -37 - f * 26
    let r = round(2 + 4 * f)
    ctx.globalAlpha = smokeAlpha * (1 - f) * 0.89
    oval(a, b, r + 1, r, night ? '#7f8da3' : '#c4c4c7')
    oval(a - 1, b - 1, r, r - 1, galaxy ? '#bca4ff' : night ? '#bdd1cf' : '#fff7dc')
  }
  ctx.restore()
}
