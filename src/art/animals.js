// Tiny drawing board for hard edged contours and a shared palette.
function ranchTile(w, h) {
  const arr = new Array(w * h),
    K = '#432639'
  function r(x, y, a, b, v) {
    x = Math.round(x)
    y = Math.round(y)
    for (let i = Math.max(0, y); i < Math.min(h, y + b); i++)
      for (let j = Math.max(0, x); j < Math.min(w, x + a); j++) arr[i * w + j] = v
  }
  function d(x, y, v) {
    r(x, y, 1, 1, v)
  }
  function e(x, y, a, b, v) {
    for (let i = -b; i <= b; i++) {
      let j = Math.round(a * Math.sqrt(1 - (i * i) / b / b))
      r(x - j, y + i, 2 * j + 1, 1, v)
    }
  }
  function l(x, y, xx, yy, v, k = 1) {
    let n = Math.max(1, Math.abs(xx - x), Math.abs(yy - y))
    for (let i = 0; i <= n; i++) r(x + (i * (xx - x)) / n, y + (i * (yy - y)) / n, k, k, v)
  }
  function ring() {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let i = x + y * w
        if (!arr[i] && ((x && arr[i - 1]) || (x < w - 1 && arr[i + 1]) || arr[i - w] || arr[i + w]))
          arr[i] = 0
      }
    for (let i = 0; i < w * h; i++) if (arr[i] === 0) arr[i] = K
  }
  function draw(ctx) {
    ring()
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w;) {
        let v = arr[y * w + x],
          j = x + 1
        while (j < w && arr[y * w + j] === v) j++
        if (v) {
          ctx.fillStyle = v
          ctx.fillRect(x, y, j - x, 1)
        }
        x = j
      }
  }
  return { r, d, e, l, draw, ring, K }
}
function ranchAnimal(ctx, x, y, type, t = 0, state = 'hungry', index = 0, dir = 1) {
  let { sin, cos, round, abs, max } = Math,
    phase = t + index * 0.713,
    happy = state === 'happy',
    fed = state === 'fed',
    ready = state === 'ready'
  let board = ranchTile(74, 59),
    { r, d, e, l, draw, ring, K } = board
  const H = '#fffcec',
    W = '#fff3d5',
    S = '#e5cbba',
    B = '#ad7e7f',
    P = '#ff998b',
    R = '#ce3444',
    F = '#ff5c51',
    J = '#f89629',
    G = '#ffd34b',
    L = '#fff99d'
  const bob = round((1 + sin(phase * 3.1)) * 0.49),
    blink = phase % 3.7 < 0.15,
    hop = happy ? round(7 * abs(sin(t * 8))) : 0
  const cycle = (phase * (type === 0 ? 1.9 : 1.15)) % 5
  const down = fed
    ? max(0, sin((Math.min(cycle, 2) * Math.PI) / 2)) ** 2
    : state === 'hungry'
      ? 0.27 * max(0, sin(phase * 2.2)) ** 3
      : 0
  ctx.save()
  ctx.translate(round(x), round(y))
  ctx.scale(dir < 0 ? -1 : 1, 1)
  const sw = type === 0 ? 12 : 23
  ctx.fillStyle = '#4426343b'
  ctx.fillRect(-sw, -2, sw * 2, 5)
  ctx.fillRect(-sw + 4, -3, sw * 2 - 8, 1)
  ctx.fillRect(-sw + 4, 3, sw * 2 - 8, 1)
  ctx.translate(-36, -55 - hop)
  if (type === 0) {
    let variant = index % 3,
      cream = variant === 0,
      base = [W, '#e99a4f', '#fff1cd'][variant],
      shade = [S, '#b8623a', '#ea9c52'][variant],
      light = [H, '#ffcd68', H][variant]
    let y = 42 + bob,
      flap = round(sin(phase * 3) * 1.4),
      xx = 42 + round(down * 3),
      yy = 34 + bob + round(down * 12)
    for (let a of [30, 39]) {
      let h = hop && a === 30 ? 2 : 0
      r(a, 47 - h, 2, 6, J)
      r(a - 1, 52 - h, 5, 2, J)
      r(a, 52 - h, 4, 1, G)
    }
    // A fan of layered tail feathers.
    for (let a = 0; a < 3; a++) {
      let ax = 20 + a * 2,
        ay = y - 4 - a * 3 + flap
      l(ax, ay, 28, y + 1, K, 4)
      l(ax, ay, 28, y, shade, 3)
      l(ax, ay, 27, y - 2, base, 2)
      d(ax, ay, light)
    }
    e(34, y, 11, 8, shade)
    e(34, y - 2, 11, 7, base)
    e(35, y - 3, 9, 6, light)
    r(29, y + 4, 10, 2, base)
    r(27, y + 2, 6, 2, base)
    r(38, y + 2, 5, 2, base)
    // Scalloped wing, warm rim and three feather tips.
    let wy = y + (happy ? -2 : 0)
    e(31, wy, 6, 4, cream ? '#be9c95' : '#a15436')
    e(31, wy - 1, 6, 4, shade)
    e(31, wy - 2, 5, 3, base)
    r(28, wy - 4, 5, 2, light)
    r(26, wy - 2, 3, 2, light)
    for (let a = 0; a < 3; a++) r(27 + a * 3, wy + 1 + (a === 0 ? -1 : 0), 2, 1, base)
    e(xx + 2, yy + 6, 2, 3, R)
    r(xx + 1, yy + 4, 2, 3, F)
    // Face and comb.
    e(xx, yy, 7, 7, shade)
    e(xx, yy - 1, 7, 6, base)
    e(xx, yy - 2, 6, 5, light)
    for (let j = 0; j < 3; j++) {
      let cx = xx - 4 + j * 3,
        cy = yy - 7 - (j === 1 ? 2 : 0)
      e(cx, cy, 2, 2, '#a72a3c')
      e(cx, cy - 1, 2, 1, F)
      r(cx - 1, cy - 2, 2, 1, '#ffaca1')
    }
    r(xx - 5, yy - 7, 9, 2, R)
    r(xx - 5, yy - 7, 7, 1, F)
    if (blink || happy) {
      r(xx + 1, yy, 3, 1, K)
      if (happy) d(xx + 2, yy - 1, K)
    } else {
      r(xx + 1, yy - 2, 3, 4, K)
      d(xx + 2, yy - 1, H)
    }
    r(xx - 3, yy + 1, 3, 2, P)
    r(xx - 4, yy + 1, 2, 1, P)
    r(xx + 6, yy, 4, 3, '#a6512f')
    r(xx + 6, yy, 5, 2, J)
    r(xx + 6, yy, 3, 1, G)
    if (down > 0.8) d(xx + 8, yy + 4, G)
  } else {
    const V = '#3c344b',
      M = '#5a5063',
      U = '#867084'
    let a = 36 + bob,
      b = 32 + bob + round(down * 10),
      u = 50 + round(down * 2),
      flick = round(4 * sin(phase * 3.3))
    let stripe = ['#ea4254', '#0ca499', '#4485cc'][index % 3]
    let tx = 10 + flick,
      ty = 40 + round(sin(phase * 3) * 2)
    l(19, a - 8, 13, a - 4, B, 2)
    l(13, a - 4, tx, ty, W, 2)
    e(tx + 1, ty + 3, 2, 3, M)
    r(tx, ty, 1, 4, U)
    // Far hooves, udder and forelegs.
    for (let j of [24, 40]) {
      r(j, 41, 5, 11, B)
      r(j, 49, 6, 4, V)
    }
    e(29, a + 9, 7, 4, '#db7666')
    e(28, a + 8, 6, 4, P)
    r(25, a + 11, 2, 3, P)
    r(30, a + 11, 2, 2, P)
    for (let j of [18, 35]) {
      r(j, 39, 7, 14, S)
      r(j + 2, 39, 4, 12, H)
      r(j, 46, 7, 2, W)
      r(j, 50, 7, 1, B)
      r(j, 51, 8, 3, V)
      r(j + 1, 51, 6, 1, M)
    }
    // Barrel with irregular Holstein spots.
    e(32, a, 17, 11, B)
    r(19, a - 10, 25, 20, B)
    e(32, a - 1, 17, 11, S)
    r(22, a - 12, 20, 20, S)
    e(32, a - 3, 17, 9, W)
    r(21, a - 12, 21, 16, W)
    e(32, a - 7, 14, 5, H)
    r(20, a - 9, 3, 2, H)
    let spot = (x, y, z) => {
      for (let i = 0; i < z.length; i++) {
        let [left, width] = z[i]
        r(x + left, y + i, width, 1, i < 2 ? M : V)
      }
    }
    spot(15, a - 11, [
      [7, 6],
      [5, 9],
      [4, 10],
      [3, 10],
      [2, 11],
      [1, 11],
      [1, 10],
      [0, 11],
      [0, 9],
      [0, 6],
      [0, 5],
      [0, 4],
      [0, 4],
      [1, 2],
    ])
    spot(26, a - 2, [
      [3, 5],
      [2, 7],
      [1, 10],
      [0, 11],
      [0, 10],
      [0, 10],
      [2, 8],
      [4, 5],
      [5, 3],
    ])
    spot(31, a - 12, [
      [1, 7],
      [0, 8],
      [0, 8],
      [2, 7],
      [4, 5],
      [6, 3],
    ])
    r(21, a - 9, 3, 1, U)
    // Ribbon and swinging bell.
    l(39, a - 11, 42, a + 6, K, 3)
    l(40, a - 11, 43, a + 5, stripe, 3)
    let bx = 40 + round(sin(phase * 3)),
      by = a + 7
    r(bx, by + 4, 3, 3, K)
    r(bx - 1, by, 5, 6, '#b66728')
    r(bx - 2, by + 3, 7, 2, '#b66728')
    r(bx, by, 3, 5, J)
    r(bx - 1, by, 3, 4, G)
    r(bx - 2, by + 3, 7, 1, G)
    r(bx, by + 1, 1, 2, L)
    // Horns, ears and head.
    for (let z of [-1, 1]) {
      let ear = z === 1 ? 0 : round(sin(phase * 4) * 1.4)
      e(u + z * 10, b - 5 + ear, 4, 3, V)
      e(u + z * 11, b - 5 + ear, 3, 2, M)
      e(u + z * 11, b - 4 + ear, 2, 1, P)
      r(u + z * 7 - 1, b - 11, 4, 5, '#bc7a43')
      r(u + z * 7, b - 12, 3, 4, '#edaf60')
      r(u + z * 8, b - 13, 2, 4, '#ffe8ae')
      d(u + z * 8, b - 13, H)
    }
    e(u, b, 10, 10, B)
    r(u - 9, b - 5, 19, 12, S)
    e(u, b - 1, 10, 10, W)
    e(u, b - 5, 8, 6, H)
    spot(u - 10, b - 10, [
      [5, 3],
      [3, 5],
      [2, 6],
      [2, 5],
      [1, 7],
      [1, 7],
      [0, 8],
      [0, 8],
      [0, 9],
      [0, 9],
      [1, 7],
      [2, 5],
      [4, 2],
    ])
    if (index % 3 === 1) e(u + 5, b - 6, 3, 3, M)
    r(u - 1, b - 11, 5, 2, W)
    r(u, b - 12, 2, 3, H)
    r(u - 1, b - 9, 3, 2, H)
    for (let z of [-1, 1]) {
      let ex = u + z * 6 + 1
      if (happy || blink) {
        r(ex - 1, b, 3, 1, K)
        if (happy) d(ex, b - 1, K)
      } else {
        r(ex - 1, b - 3, 3, 5, '#2b1d30')
        d(ex - 1, b - 3, H)
        d(ex, b - 2, H)
      }
      r(ex - 2, b + 2, 4, 2, P)
    }
    e(u + 1, b + 6, 9, 5, '#a14e56')
    e(u + 1, b + 5, 9, 4, '#f19687')
    e(u, b + 4, 8, 3, '#ffbeaa')
    r(u - 4, b + 2, 4, 1, '#ffdcc3')
    for (let z of [-1, 1]) r(u + z * 4, b + 4, 2, 2, '#763e46')
    r(u, b + 8, 3, 1, '#ac5552')
  }
  draw(ctx)
  ctx.restore()
}
function ranchIcon(ctx, x, y, id, scale = 1) {
  let { r, d, e, l, draw, K } = ranchTile(32, 32)
  const W = '#fffdf2',
    L = '#ffe082',
    Y = '#ffbb2a',
    O = '#d88121',
    D = '#8e4233',
    R = '#d13648',
    P = '#fe6055',
    S = '#b2c3dc',
    B = '#4c839d',
    T = '#816158'
  if (id === 'egg') {
    for (let i = 0; i < 25; i++) {
      let z = [3, 4, 6, 6, 7, 7, 8, 8, 9, 9, 9, 10, 10, 10, 10, 10, 10, 10, 9, 9, 8, 7, 6, 5, 3][i]
      r(16 - z, i + 3, 2 * z + 1, 1, '#ce8151')
      r(16 - z, i + 3, 2 * z - 1, 1, '#ffcf8e')
      if (i < 22) r(16 - z, i + 3, Math.round(z * 1.64), 1, '#ffedb6')
    }
    e(12, 10, 2, 3, W)
    r(10, 13, 2, 2, W)
    for (let [a, b] of [
      [14, 18],
      [13, 21],
      [17, 20],
      [22, 13],
      [19, 16],
      [11, 17],
    ])
      d(a, b, '#dda65d')
  } else if (id === 'milk') {
    r(11, 4, 10, 8, B)
    r(12, 4, 8, 8, S)
    r(12, 6, 6, 5, W)
    for (let i = 0; i < 4; i++) r(10 - i, 10 + i, 12 + 2 * i, 1, S)
    r(7, 14, 18, 13, B)
    r(8, 14, 16, 14, S)
    r(9, 14, 12, 13, W)
    r(9, 12, 10, 5, W)
    r(11, 10, 7, 3, W)
    r(10, 3, 12, 4, R)
    r(11, 3, 10, 2, P)
    r(12, 3, 3, 1, '#ffcdc2')
    r(7, 17, 18, 8, '#4669a6')
    r(8, 17, 15, 7, '#6cccec')
    e(15, 20, 4, 4, W)
    r(15, 17, 1, 6, B)
    r(14, 19, 3, 4, B)
    r(13, 20, 5, 2, B)
    d(14, 20, '#9eeeff')
    r(9, 14, 2, 2, '#d2f1ff')
  } else if (id === 'hay') {
    r(4, 12, 23, 14, D)
    r(5, 10, 22, 15, O)
    r(4, 11, 18, 12, Y)
    r(7, 7, 19, 4, Y)
    for (let i = 0; i < 4; i++) r(4 + i, 11 - i, 18, 1, L)
    for (let j = 0; j < 4; j++) {
      r(4, 12 + j * 3, 17, 1, O)
      r(5 + j, 11 + j * 3, 7, 1, L)
      r(22, 13 + j * 3, 4, 1, D)
    }
    for (let i of [7, 17]) {
      l(i, 11, i + 4, 7, D, 2)
      r(i, 12, 3, 14, D)
      r(i, 11, 2, 13, '#b46334')
      r(i, 12, 1, 9, '#fa9c38')
    }
    l(4, 11, 2, 9, Y)
    l(5, 10, 5, 7, Y)
    l(23, 10, 27, 7, L)
    l(9, 23, 5, 26, Y)
    l(20, 24, 24, 27, Y)
  } else if (id === 'pudding') {
    e(16, 24, 14, 4, B)
    e(16, 23, 14, 4, S)
    e(16, 22, 13, 4, W)
    for (let i = 0; i < 14; i++) {
      let z = 7 + Math.floor(i * 0.29)
      r(16 - z, 9 + i, 2 * z + 1, 1, O)
      r(16 - z, 9 + i, 2 * z - 2, 1, Y)
      r(17 - z, 9 + i, z, 1, L)
    }
    e(16, 22, 10, 2, O)
    e(15, 21, 9, 2, Y)
    r(10, 15, 2, 5, W)
    e(16, 11, 8, 4, D)
    e(15, 10, 7, 3, '#cd6422')
    r(10, 12, 2, 3, D)
    r(19, 12, 3, 5, D)
    e(16, 7, 5, 3, '#ffd5a7')
    e(15, 6, 4, 3, W)
    r(14, 2, 3, 3, W)
    e(19, 6, 3, 3, R)
    r(18, 4, 3, 2, P)
    d(18, 4, W)
  } else if (id === 'barn') {
    r(4, 13, 24, 14, R)
    r(6, 11, 20, 15, P)
    for (let i = 0; i < 10; i++) {
      let w = [2, 4, 6, 8, 10, 11, 12, 12, 13, 14][i]
      r(16 - w, i + 4, 2 * w, 2, K)
      r(17 - w, i + 5, 2 * w - 2, 1, '#824153')
      if (i > 2) r(20 - w, i + 6, 2 * w - 8, 1, P)
    }
    for (let j = 0; j < 8; j++) {
      let width = [1, 3, 5, 7, 8, 9, 10, 11][j]
      r(16 - width, 7 + j, width * 2, 1, P)
      r(16 - width, 7 + j, 2, 1, W)
      r(14 + width, 7 + j, 2, 1, W)
    }
    r(4, 15, 24, 2, W)
    r(5, 16, 2, 11, W)
    r(25, 16, 2, 11, W)
    r(10, 16, 12, 11, D)
    r(11, 17, 10, 10, R)
    l(11, 17, 20, 26, W)
    l(20, 17, 11, 26, W)
    r(15, 18, 1, 9, W)
    r(13, 9, 6, 5, D)
    r(14, 9, 4, 4, L)
  }
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.scale(scale, scale)
  ctx.translate(-16, -16)
  draw(ctx)
  ctx.restore()
}
