function ghIcon(ctx, name) {
  const size = 32,
    pix = new Array(1024),
    K = '#402638',
    D = '#7c4050',
    B = '#ab563d',
    A = '#e97830',
    O = '#ffac36',
    Y = '#ffdc58',
    L = '#fff398',
    W = '#fff9e5',
    T = '#965231',
    U = '#2c507d',
    C = '#358ace',
    H = '#61d4f3',
    I = '#c6fffa',
    G = '#186658',
    M = '#43a967',
    N = '#b5e760',
    R = '#cb3b50',
    P = '#ff6777',
    F = '#ffb0ad',
    V = '#876395',
    S = '#bdc7e7'
  function dot(x, y, c) {
    x = Math.round(x)
    y = Math.round(y)
    if (x >= 0 && y >= 0 && x < 32 && y < 32) pix[y * 32 + x] = c
  }
  function r(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c)
  }
  function oval(x, y, w, h, c) {
    for (let j = -h; j <= h; j++) {
      let z = Math.round(w * Math.sqrt(1 - (j * j) / (h * h)))
      r(x - z, y + j, 2 * z + 1, 1, c)
    }
  }
  function seg(x, y, a, b, color, width = 1) {
    let n = Math.max(1, Math.abs(a - x), Math.abs(b - y))
    for (let i = 0; i <= n; i++) r(x + ((a - x) * i) / n, y + ((b - y) * i) / n, width, width, color)
  }
  function star(x, y, c, s = 2) {
    r(x - s, y, 2 * s + 1, 1, c)
    r(x, y - s, 1, 2 * s + 1, c)
    if (s > 2) r(x - 1, y - 1, 3, 3, c)
  }
  function outline(c = K) {
    let src = pix.slice()
    for (let i = 0; i < 1024; i++)
      if (!src[i] && ((i % 32 && src[i - 1]) || (i % 32 !== 31 && src[i + 1]) || src[i - 32] || src[i + 32]))
        pix[i] = c
  }
  function turf() {
    r(3, 26, 26, 3, G)
    r(6, 29, 20, 1, G)
    r(4, 26, 24, 2, M)
    r(6, 25, 20, 2, N)
  }
  function leaf(x, y, d) {
    for (let j = 0; j < 6; j++) {
      let h = [1, 2, 3, 4, 3, 2][j]
      r(x + d * j, y - j - h + 1, 1, h + 1, G)
      r(x + d * j, y - j - h + 1, 1, h, N)
      r(x + d * j, y - j, 1, 1, M)
    }
  }
  function flower(x, y, color) {
    star(x, y, color, 1)
    dot(x, y, Y)
  }
  function ring(x, y, a, b) {
    oval(x, y, a, b, K)
    oval(x, y, a - 1, b - 1, B)
    oval(x, y - 1, a - 1, b - 2, Y)
    oval(x, y - 1, a - 3, b - 4, A)
    oval(x, y, a - 3, b - 4, O)
  }
  switch (name) {
    case 'logo': {
      turf()
      for (let j = 0; j <= 12; j++) {
        let x = 5 + Math.floor(j / 4)
        r(15 - x, 13 + j, x * 2 + 1, 1, K)
        r(16 - x, 13 + j, x * 2 - 1, 1, '#d6814c')
        r(16 - x, 13 + j, x + 1, 1, '#ffd58a')
        r(17 - x, 13 + j, 2, 1, W)
      }
      r(12, 21, 6, 5, K)
      r(13, 21, 4, 5, T)
      r(13, 21, 1, 4, A)
      dot(16, 23, Y)
      r(18, 17, 3, 3, T)
      r(19, 17, 1, 2, H)
      for (let j = 0; j < 8; j++) {
        let z = Math.round(j * 1.24)
        r(15 - z, 6 + j, 2 * z + 1, 1, K)
        if (j) r(16 - z, 6 + j, 2 * z - 1, 1, R)
        if (j > 1) r(16 - z, 6 + j, z - 1, 1, P)
      }
      r(6, 14, 19, 1, T)
      for (let k = 0; k < 4; k++) {
        const wheel = (x, y, c) => {
          for (let j = 0; j < k; j++) [x, y] = [-y, x]
          dot(15 + x, 12 + y, c)
        }
        for (let i = 0; i < 13; i++) {
          let q = -Math.round(i * 0.54)
          if (i < 5) {
            wheel(i, q, T)
            wheel(i, q + 1, O)
            wheel(i, q - 1, K)
            continue
          }
          for (let j = 0; j < 6; j++)
            wheel(
              i,
              q + j - 1,
              j === 0 || j === 5 || i === 12 || i === 5
                ? K
                : j === 1
                  ? T
                  : j === 2
                    ? O
                    : j === 5
                      ? Y
                      : j === 4
                        ? L
                        : W,
            )
          if (i > 5 && i < 12 && i % 3 === 1) for (let j = 1; j < 5; j++) wheel(i, q + j, B)
        }
      }
      oval(15, 12, 3, 3, K)
      oval(15, 12, 2, 2, O)
      r(14, 11, 2, 2, L)
      leaf(6, 27, -1)
      leaf(25, 27, 1)
      flower(3, 23, P)
      flower(6, 25, W)
      flower(26, 23, P)
      flower(28, 25, L)
      break
    }
    case 'bell': {
      r(14, 3, 5, 4, T)
      r(15, 3, 3, 3, O)
      dot(16, 4, K)
      oval(16, 27, 3, 2, B)
      r(14, 26, 4, 2, Y)
      for (let y = 0; y < 17; y++) {
        let z = [2, 4, 5, 6, 7, 7, 8, 8, 8, 8, 8, 8, 9, 9, 10, 11, 11][y]
        r(16 - z, y + 8, 2 * z + 1, 1, T)
        r(16 - z, y + 8, 2 * z - 1, 1, A)
        r(16 - z, y + 8, z + 3, 1, O)
        r(16 - z, y + 8, z, 1, Y)
        r(16 - z + 1, y + 8, 2, 1, L)
      }
      r(4, 24, 25, 3, T)
      r(4, 23, 25, 2, O)
      r(6, 23, 14, 2, Y)
      r(7, 23, 8, 1, W)
      r(9, 21, 15, 1, B)
      r(12, 18, 2, 2, W)
      r(10, 15, 2, 3, W)
      seg(15, 8, 7, 14, U, 3)
      seg(15, 7, 7, 13, H, 2)
      seg(18, 8, 24, 14, U, 3)
      seg(18, 7, 24, 13, C, 2)
      for (let side of [-1, 1])
        for (let i = 0; i < 8; i++) {
          let h = 1 + Math.floor(i / 2)
          if (i === 7) h--
          r(16 + i * side, 8 - h, 1, h * 2 + 1, U)
          r(16 + i * side, 8 - h, 1, h * 2, C)
          if (i > 2) r(16 + i * side, 8 - h, 1, 2, H)
          if (i > 3) r(16 + i * side, 8, 1, 1, U)
        }
      r(14, 5, 5, 6, U)
      r(14, 5, 4, 4, H)
      r(15, 5, 2, 1, W)
      star(27, 5, Y, 1)
      break
    }
    case 'book': {
      r(4, 6, 22, 22, U)
      r(5, 3, 21, 23, G)
      r(6, 4, 18, 19, '#2bb6a9')
      r(6, 4, 2, 20, '#6ceacd')
      r(8, 4, 2, 19, '#1e9488')
      r(10, 4, 1, 20, G)
      r(11, 4, 1, 19, H)
      r(5, 23, 21, 1, G)
      r(5, 24, 20, 3, '#efc175')
      r(6, 24, 18, 2, W)
      r(7, 26, 11, 1, S)
      r(6, 28, 20, 1, G)
      for (let y of [6, 17]) {
        r(5, y, 5, 3, G)
        r(5, y, 5, 2, O)
        r(5, y, 2, 1, L)
      }
      for (let j = 0; j < 5; j++) {
        r(21 + j, 3 + j, 5 - j, 1, Y)
        r(21 + j, 22 - j, 5 - j, 1, O)
      }
      star(18, 13, G, 6)
      star(18, 12, Y, 5)
      r(16, 10, 5, 5, O)
      r(17, 11, 3, 3, L)
      dot(18, 12, W)
      r(19, 24, 4, 5, R)
      r(19, 24, 2, 5, P)
      dot(19, 29, P)
      dot(22, 29, R)
      break
    }
    case 'water': {
      oval(23, 16, 7, 7, U)
      oval(23, 15, 7, 6, C)
      oval(23, 15, 5, 4, null)
      oval(16, 10, 6, 6, U)
      oval(16, 9, 6, 5, H)
      oval(16, 10, 4, 4, null)
      seg(2, 11, 12, 22, U, 4)
      seg(3, 11, 12, 20, C, 3)
      seg(4, 11, 12, 19, H, 2)
      r(9, 12, 15, 14, U)
      r(10, 13, 13, 11, C)
      r(11, 13, 9, 10, H)
      r(12, 13, 2, 9, I)
      r(8, 11, 17, 3, U)
      r(9, 11, 15, 2, H)
      r(10, 11, 10, 1, W)
      r(9, 24, 15, 2, U)
      r(10, 24, 11, 1, C)
      seg(1, 13, 6, 8, T, 2)
      seg(1, 12, 5, 8, Y, 2)
      star(17, 18, L, 3)
      r(16, 17, 3, 3, O)
      dot(16, 17, W)
      for (let [x, y] of [
        [2, 20],
        [6, 25],
      ]) {
        r(x, y - 2, 1, 2, H)
        r(x - 1, y, 3, 2, C)
        dot(x - 1, y, I)
      }
      break
    }
    case 'spade': {
      turf()
      oval(8, 24, 5, 2, T)
      oval(11, 23, 5, 2, B)
      leaf(24, 26, 1)
      seg(10, 19, 23, 6, T, 4)
      seg(10, 19, 23, 6, O, 2)
      seg(11, 18, 23, 6, L)
      for (let i = 0; i < 13; i++) {
        let span = [2, 4, 5, 6, 6, 7, 7, 6, 6, 5, 5, 4, 3][i],
          x = 12 - Math.floor(i * 0.35)
        r(x - span, i + 13, 2 * span, 1, U)
        r(x - span, i + 13, span + 2, 1, S)
        r(x - span, i + 13, 2, 1, I)
      }
      seg(8, 23, 15, 16, U)
      seg(9, 24, 15, 18, C)
      seg(12, 16, 15, 13, T, 3)
      seg(20, 4, 26, 10, R, 3)
      seg(20, 3, 26, 9, P, 2)
      seg(18, 9, 20, 4, R, 2)
      seg(18, 10, 26, 10, R, 2)
      seg(21, 4, 23, 6, F)
      r(21, 8, 2, 2, null)
      r(21, 7, 1, 1, null)
      r(23, 9, 1, 1, null)
      break
    }
    case 'cat': {
      for (let j = 0; j < 11; j++)
        for (let x of [4, 18]) {
          let a = j < 8 ? j : 8
          r(x === 4 ? 4 : 27 - a, 4 + j, a + 1, 1, A)
          if (j > 3) r(x === 4 ? 6 : 29 - a, 4 + j, a - 3, 1, P)
        }
      oval(16, 18, 13, 10, A)
      oval(15, 17, 12, 9, O)
      for (let x of [11, 15, 19]) r(x, 8, 2, x === 15 ? 5 : 3, B)
      r(3, 16, 4, 2, B)
      r(25, 16, 4, 2, B)
      r(4, 20, 3, 1, B)
      r(25, 20, 3, 1, B)
      oval(16, 22, 9, 5, W)
      for (let x of [9, 20]) {
        r(x, 15, 3, 5, K)
        dot(x, 15, W)
      }
      r(6, 20, 4, 2, F)
      r(22, 20, 4, 2, F)
      r(15, 19, 3, 2, D)
      r(16, 21, 1, 2, K)
      r(14, 22, 2, 1, K)
      r(17, 22, 2, 1, K)
      r(1, 22, 5, 1, T)
      r(26, 22, 5, 1, T)
      r(2, 25, 5, 1, T)
      r(25, 25, 5, 1, T)
      break
    }
    case 'pollen': {
      r(15, 14, 3, 15, G)
      leaf(15, 28, -1)
      leaf(18, 27, 1)
      for (let [x, y] of [
        [16, 7],
        [9, 12],
        [23, 12],
        [11, 19],
        [21, 19],
      ]) {
        oval(x, y, 6, 5, R)
        oval(x, y - 1, 5, 4, P)
        oval(x - 1, y - 2, 3, 2, F)
        r(x - 2, y - 3, 2, 1, W)
      }
      oval(16, 14, 6, 5, B)
      oval(16, 13, 5, 4, Y)
      oval(16, 14, 4, 2, O)
      r(13, 11, 3, 2, L)
      star(28, 4, Y, 1)
      star(4, 23, O, 1)
      break
    }
    case 'coin': {
      ring(16, 16, 13, 13)
      r(6, 9, 2, 4, L)
      r(10, 5, 7, 2, L)
      r(21, 24, 2, 1, Y)
      r(25, 19, 1, 3, L)
      for (let j = -6; j <= 6; j++) {
        let z = 5 - Math.round(Math.abs(j) * 0.75)
        r(16 - z, j + 16, z * 2 + 1, 1, T)
        r(16 - z, j + 15, z * 2 + 1, 1, Y)
        r(16 - z, j + 15, z, 1, L)
      }
      star(8, 8, W, 2)
      break
    }
    case 'medal': {
      for (let y = 0; y < 17; y++) {
        let x = 9 - Math.floor(y * 0.3),
          w = y > 12 ? 16 - y + 4 : 8
        r(x, y + 13, w, 1, R)
        r(32 - x - w, y + 13, w, 1, D)
        r(x + 1, y + 13, 2, 1, P)
        r(33 - x - w, y + 13, 2, 1, P)
      }
      ring(16, 13, 11, 11)
      oval(16, 13, 8, 7, B)
      oval(16, 13, 7, 6, A)
      for (let [x, y] of [
        [11, 11],
        [16, 10],
        [21, 11],
      ]) {
        r(x - 1, y - 1, 2, 6, L)
        dot(x, y - 2, W)
      }
      r(10, 13, 12, 4, Y)
      r(11, 16, 10, 2, L)
      r(15, 14, 2, 2, P)
      break
    }
    case 'chest': {
      r(3, 10, 26, 17, T)
      r(5, 7, 22, 18, B)
      r(7, 5, 18, 2, D)
      r(5, 8, 21, 4, A)
      r(6, 6, 19, 2, O)
      r(9, 6, 5, 1, L)
      r(2, 14, 28, 3, K)
      r(2, 15, 28, 1, Y)
      r(4, 20, 24, 1, D)
      r(4, 23, 24, 1, D)
      for (let x of [6, 22]) {
        r(x, 7, 4, 8, Y)
        r(x, 8, 1, 6, W)
        r(x + 3, 8, 1, 6, O)
        r(x, 17, 4, 9, O)
        r(x, 17, 1, 8, Y)
        r(x, 23, 4, 1, A)
      }
      r(12, 13, 8, 8, T)
      r(13, 13, 6, 7, Y)
      r(15, 15, 2, 3, K)
      r(16, 18, 1, 1, K)
      star(26, 4, L)
      break
    }
    case 'cloud': {
      for (let j = 0; j < 8; j++)
        seg(
          13 + Math.round(9 * Math.cos(j * 0.785)),
          13 + Math.round(9 * Math.sin(j * 0.785)),
          13 + Math.round(11 * Math.cos(j * 0.785)),
          13 + Math.round(11 * Math.sin(j * 0.785)),
          O,
          2,
        )
      oval(13, 13, 7, 7, A)
      oval(13, 12, 6, 6, Y)
      r(10, 8, 4, 2, L)
      star(25, 5, Y, 1)
      for (let [x, y, a] of [
        [9, 22, 5],
        [18, 19, 8],
        [25, 22, 5],
      ])
        oval(x, y, a, a, U)
      r(9, 22, 16, 6, U)
      for (let [x, y, a] of [
        [9, 22, 5],
        [18, 19, 7],
        [25, 22, 5],
      ])
        oval(x, y, a, a, S)
      r(8, 21, 17, 6, S)
      for (let [x, y, a] of [
        [9, 21, 4],
        [17, 18, 6],
        [24, 21, 4],
      ])
        oval(x, y, a, a, W)
      r(8, 21, 16, 4, W)
      break
    }
  }
  outline()
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size;) {
      const col = pix[y * 32 + x]
      let e = x + 1
      while (e < size && col === pix[y * 32 + e]) e++
      if (col) {
        ctx.fillStyle = col
        ctx.fillRect(x, y, e - x, 1)
      }
      x = e
    }
}
