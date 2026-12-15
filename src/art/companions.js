// 48 × 44 companions. Keep the destination transparent outside each silhouette.
function cloudPet(ctx, t = 0, kind = 'chick') {
  const { sin, round, abs, max, sqrt } = Math
  const chick = kind === 'chick',
    cat = kind === 'cat'
  const phase = t + (chick ? 0 : cat ? 1.25 : 2.1),
    blink = (phase + 0.48) % 3.47 < 0.16
  const lift = sin(phase * 3.4) > 0.25 ? -1 : 0,
    wave = round(sin(phase * (chick ? 9.2 : 4.5)) * 2)
  const turn = round(sin(phase * 1.65) * 0.8)
  const grid = new Array(48 * 44)
  function r(x, y, w, h, color) {
    for (let j = max(0, y); j < y + h && j < 44; j++)
      for (let i = max(0, x); i < x + w && i < 48; i++) grid[j * 48 + i] = color
  }
  const d = (x, y, c) => r(x, y, 1, 1, c)
  function e(x, y, a, b, c) {
    for (let j = -b; j <= b; j++) {
      const k = round(a * sqrt(1 - (j / (b + 0.23)) ** 2))
      r(x - k, y + j, k * 2 + 1, 1, c)
    }
  }
  function line(x, y, u, v, k, c) {
    let n = max(abs(x - u), abs(y - v), 1)
    for (let i = 0; i <= n; i++) r(round(x + ((u - x) * i) / n), round(y + ((v - y) * i) / n), k, k, c)
  }
  function rows(x, y, widths, color) {
    widths.forEach((a, i) => r(x - a, y + i, 2 * a, 1, color))
  }
  const ink = '#382238',
    dark = '#281b31',
    cream = '#fff3d4',
    white = '#fffef6',
    shadow = '#c5b9d5',
    ice = '#eee7ef'
  const coral = '#ff857d',
    peach = '#ffb8a1',
    rose = '#ef4754',
    ruby = '#b62d4f',
    berry = '#801d3a'
  const honey = '#ffa82b',
    gold = '#ffcf37',
    lemon = '#fff488',
    orange = '#ed6d26',
    brown = '#ab4329'
  const navy = '#273463',
    violet = '#564ab2',
    blue = '#3862ce',
    sky = '#62bfff'
  const fur = '#343049',
    fur2 = '#504864',
    fur3 = '#796785'
  const eye = (x, y, iris) => {
    if (blink) {
      r(x - 2, y + 1, 5, 1, ink)
      r(x - 1, y, 3, 1, ink)
      return
    }
    e(x, y, 2, 3, dark)
    r(x - 1, y + 2, 3, 1, iris)
    d(x + 1, y + 1, iris)
    r(x - 1, y - 2, 2, 2, white)
    d(x + 1, y, white)
  }
  const smile = (x, y, c) => {
    r(x - 2, y, 4, 1, ink)
    r(x - 1, y + 1, 2, 2, ink)
    r(x - 3, y + 3, 2, 1, ink)
    r(x + 1, y + 3, 2, 1, ink)
    d(x - 4, y + 2, ink)
    d(x + 3, y + 2, ink)
    r(x - 1, y, 2, 1, c)
  }
  const star = (x, y, c) => {
    r(x - 1, y - 4, 2, 7, c)
    r(x - 2, y - 2, 4, 5, c)
    r(x - 4, y - 1, 8, 1, c)
    r(x - 3, y, 6, 1, c)
    d(x - 3, y + 3, c)
    d(x + 2, y + 3, c)
    r(x - 1, y - 2, 2, 2, white)
  }
  const x = 24 + turn,
    y = 19 + lift
  if (chick) {
    // Orange toes and two fans of flight feathers.
    for (let side of [-1, 1]) {
      const fx = 24 + side * 6,
        fy = 39 + side * round(wave / 2)
      e(fx, fy, 4, 2, brown)
      e(fx, fy - 1, 4, 2, orange)
      r(fx - 2, fy - 2, 4, 1, honey)
      const sx = 23 + side * 10
      for (let j = 2; j >= 0; j--) {
        let ax = sx + side * (9 - j * 2),
          ay = 21 + wave + j * 4
        line(sx - 2, 26 + j, ax - 1, ay, 4, orange)
        line(sx - 2, 25 + j, ax - 1, ay - 1, 4, gold)
        line(sx - 2, 24 + j, ax - 1, ay - 1, 3, lemon)
        r(ax - 1, ay - 1, 2, 2, white)
      }
    }
    e(24, 30, 11, 9, brown)
    e(24, 29, 11, 9, honey)
    e(24, 28, 10, 9, gold)
    e(24, 32, 7, 5, lemon)
    e(23, 32, 6, 4, cream)
    // Small scarlet bow under the chin.
    for (let i of [-1, 1]) {
      let u = 24 + i * 4
      e(u, 30 + lift, 3, 3, berry)
      e(u, 29 + lift, 3, 3, rose)
      r(u - 1, 30 + lift, 2, 2, ruby)
    }
    e(24, 30 + lift, 2, 2, ruby)
    r(23, 29 + lift, 3, 2, coral)
    d(24, 29 + lift, white)
    rows(x, y - 11, [5, 8, 10, 11, 12, 13, 13, 14, 14, 14, 14, 14, 14, 14, 14, 13, 13, 12, 10, 8, 5], ink)
    rows(x, y - 11, [5, 8, 10, 11, 12, 13, 13, 14, 14, 14, 14, 14, 14, 14, 13, 13, 12, 11, 9, 6], honey)
    rows(x, y - 11, [5, 8, 10, 11, 12, 13, 13, 13, 13, 13, 13, 13, 13, 13, 12, 12, 10, 8, 5], gold)
    e(x - 1, y - 2, 11, 8, '#ffe455')
    r(x - 10, y - 6, 6, 2, lemon)
    r(x - 11, y - 4, 3, 2, lemon)
    r(x - 10, y - 5, 2, 1, white)
    for (let i of [-1, 1]) {
      const u = x + i * 7 - 1
      eye(u, y - 1, brown)
      e(x + i * 10 - 1, y + 3, 2, 1, coral)
      r(x + i * 10 - 2, y + 2, 2, 1, peach)
    }
    rows(x, y + 1, [2, 4, 4, 3, 2], brown)
    rows(x, y + 1, [2, 3, 3], orange)
    r(x - 2, y + 1, 4, 1, honey)
    r(x - 1, y + 4, 2, 1, coral)
    d(x - 2, y + 1, lemon)
    // Bejewelled crown with three prongs.
    const cy = y - 10
    for (let i of [-1, 0, 1]) {
      let j = x + i * 7,
        k = cy - (i ? 4 : 6)
      line(j - 1, k, j - 2 - i * 3, cy, 3, brown)
      line(j - 1, k, j - 2 - i * 3, cy - 1, 3, gold)
      e(j, k, 1, 1, orange)
      r(j - 1, k - 1, 2, 2, lemon)
      d(j - 1, k - 1, white)
    }
    r(x - 6, cy - 1, 13, 4, brown)
    r(x - 6, cy - 2, 13, 4, honey)
    r(x - 5, cy - 2, 11, 3, gold)
    r(x - 5, cy + 1, 11, 1, lemon)
    r(x - 4, cy - 2, 2, 2, cream)
    r(x + 3, cy - 2, 2, 2, cream)
    r(x - 5, cy + 1, 11, 1, lemon)
    r(x - 5, cy, 11, 1, honey)
    e(x, cy - 1, 2, 2, brown)
    e(x, cy - 1, 1, 2, ruby)
    r(x - 1, cy - 2, 2, 2, rose)
    d(x, cy - 2, white)
  } else if (cat) {
    // Windblown cape, curled tail, and paws.
    const tail = 31 - round(wave / 2)
    line(29, 35, 39, tail + 3, 5, '#9787af')
    line(39, tail + 3, 41, tail, 5, '#9787af')
    line(29, 34, 39, tail + 2, 5, shadow)
    line(39, tail + 2, 41, tail - 1, 5, ice)
    e(43, tail - 1, 2, 2, white)
    for (let j = 0; j < 15; j++) {
      let l = 13 - round(j * 0.77),
        b = 34 - j * 0.1
      r(l, 24 + j, round(b) - l, 1, navy)
      r(l + 1, 24 + j, round(b) - l - 2, 1, j === 13 ? gold : j < 11 ? blue : violet)
    }
    line(4, 36, 12, 27, 1, sky)
    star(10, 33, lemon)
    e(23, 31, 10, 9, shadow)
    e(23, 30, 9, 9, white)
    for (let i of [17, 28]) {
      e(i, 38, 4, 3, '#897192')
      e(i, 37, 4, 3, shadow)
      e(i, 36, 4, 3, white)
      r(i - 1, 37, 1, 2, shadow)
      r(i + 1, 37, 1, 2, shadow)
    }
    e(24, 28, 13, 6, navy)
    e(24, 27, 13, 6, blue)
    rows(24, 29, [11, 10, 8, 6, 4, 3], navy)
    rows(24, 29, [10, 8, 7, 5, 3], blue)
    r(14, 30, 4, 1, sky)
    r(29, 30, 4, 1, sky)
    star(24, 32, orange)
    star(24, 31, gold)
    // Right paw raised with pink pads.
    const paw = 25 + wave
    line(29, 29, 36, paw, 5, navy)
    line(29, 28, 36, paw - 1, 5, blue)
    e(39, paw, 5, 5, ink)
    e(39, paw - 1, 5, 5, shadow)
    e(39, paw - 2, 5, 4, white)
    e(39, paw - 1, 2, 1, coral)
    d(37, paw - 3, coral)
    d(39, paw - 4, coral)
    d(41, paw - 3, coral)
    e(15, 31, 4, 3, navy)
    e(15, 30, 4, 3, shadow)
    e(15, 29, 4, 3, white)
    // Wide triangular ears.
    for (let i of [-1, 1]) {
      let tip = x + i * 13 - 1,
        top = y - 16 + (i === 1 && wave === 2 ? 1 : 0)
      for (let j = 0; j <= 13; j++) {
        let u = tip + (i === 1 ? -j : -2)
        r(u, top + j, j + 3, 1, ink)
        if (j > 0) r(u + 1, top + j, j + 1, 1, white)
        if (j >= 3) r(u + 2, top + j, j - 2, 1, j < 8 ? coral : peach)
      }
    }
    rows(x, y - 11, [6, 9, 11, 12, 13, 14, 14, 15, 15, 15, 15, 15, 15, 15, 14, 14, 13, 12, 10, 8, 5], ink)
    rows(x, y - 11, [6, 9, 11, 12, 13, 14, 14, 15, 15, 15, 15, 15, 15, 14, 14, 13, 12, 11, 9, 6], shadow)
    rows(x, y - 11, [6, 9, 11, 12, 13, 14, 14, 14, 14, 14, 14, 14, 14, 14, 13, 13, 12, 10, 7], ice)
    rows(x, y - 11, [6, 9, 11, 12, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 12, 11, 9, 6], white)
    for (let i of [-1, 1]) {
      const u = x + i * 7 - 1
      eye(u, y - 1, sky)
      r(u - 2, y - 5, 3, 1, shadow)
      r(x + i * 10 - 3, y + 2, 5, 2, peach)
      r(x + i * 10 - 2, y + 2, 2, 1, coral)
      line(x + i * 12, y + 1, x + i * 16, y, 1, ink)
      line(x + i * 12, y + 3, x + i * 15, y + 4, 1, ink)
    }
    smile(x, y, coral)
    // A gold star barrette.
    star(x - 11, y - 9, brown)
    star(x - 11, y - 10, gold)
    d(x - 11, y - 12, white)
  } else {
    // Panda's feet and jade scarf.
    e(24, 30, 11, 9, fur)
    e(24, 30, 8, 8, shadow)
    e(24, 30, 7, 7, white)
    for (let i of [-1, 1]) {
      let fx = 24 + i * 7,
        fy = 37 + i * round(wave / 2)
      e(fx, fy, 5, 4, ink)
      e(fx, fy - 1, 5, 4, fur)
      e(fx, fy - 2, 4, 3, fur2)
      e(fx, fy, 2, 1, '#c67d89')
      r(fx - 2, fy - 3, 2, 1, fur3)
      let u = x + i * 11,
        v = y - 9
      e(u, v, 5, 6, ink)
      e(u, v - 1, 5, 5, fur)
      e(u, v - 2, 4, 4, fur2)
      e(u, v, 3, 3, fur)
      r(u - 2, v - 5, 3, 1, fur3)
    }
    e(24, 27, 12, 5, '#135055')
    e(24, 26, 12, 5, '#1aa17e')
    r(16, 29, 13, 1, '#74e49d')
    rows(x, y - 12, [5, 8, 10, 12, 13, 14, 14, 15, 15, 15, 16, 16, 16, 16, 16, 15, 15, 14, 13, 11, 9, 6], ink)
    rows(x, y - 12, [5, 8, 10, 12, 13, 14, 14, 15, 15, 15, 16, 16, 16, 16, 15, 15, 14, 13, 12, 10, 7], shadow)
    rows(x, y - 12, [5, 8, 10, 12, 13, 14, 14, 15, 15, 15, 15, 15, 15, 15, 15, 14, 14, 13, 11, 8], ice)
    rows(x, y - 12, [5, 8, 10, 12, 13, 13, 14, 14, 14, 14, 14, 14, 14, 14, 13, 13, 12, 10, 7], white)
    for (let i of [-1, 1]) {
      let u = x + i * 7 - 1
      e(u, y - 1, 4, 5, fur)
      e(u + i, y, 4, 4, fur)
      e(u, y - 2, 4, 4, fur2)
      e(u + i, y, 4, 4, fur2)
      if (blink) {
        r(u - 2, y, 5, 1, cream)
        r(u - 1, y - 1, 3, 1, cream)
      } else eye(u, y - 1, '#c1957e')
      e(x + i * 10 - 1, y + 4, 2, 1, peach)
      r(x + i * 10 - 2, y + 3, 2, 1, coral)
    }
    smile(x, y + 1, fur2)
    // Bamboo stalk and leaves, held in both paws.
    const leaf = '#187551',
      tip = 18 + wave
    line(10, tip + 3, 29, 35, 5, '#233d38')
    line(10, tip + 2, 29, 34, 5, leaf)
    line(10, tip + 2, 29, 34, 3, '#8fcf3d')
    line(10, tip + 2, 29, 34, 1, '#eaff76')
    for (let j of [0, 1, 2, 3]) {
      let ax = 10 + 6 * j,
        ay = tip + 2 + round(((32 - tip) * 6 * j) / 19)
      line(ax - 1, ay + 3, ax + 2, ay - 1, 2, leaf)
      line(ax, ay + 3, ax + 3, ay - 1, 1, '#baf75d')
    }
    line(12, tip + 3, 5, tip - 7, 1, leaf)
    line(12, tip + 3, 2, tip + 2, 1, leaf)
    for (let j = 0; j < 9; j++) {
      const a = [1, 2, 3, 4, 4, 4, 3, 2, 1][j]
      r(4 + round(j * 0.45), tip - 8 + j, a, 1, leaf)
      if (a > 1) r(4 + round(j * 0.45), tip - 8 + j, a - 1, 1, '#8ed347')
      r(2 + j, tip + 2 - round(a / 2), 1, a, leaf)
      if (a > 1) r(2 + j, tip + 2 - round(a / 2), 1, a - 1, '#a1de4a')
    }
    for (let i of [-1, 1]) {
      let u = 23 + i * 8,
        v = 30 + i
      e(u, v, 5, 4, ink)
      e(u, v - 1, 5, 4, fur)
      e(u, v - 2, 4, 3, fur2)
      r(u - 2, v - 4, 3, 1, fur3)
      r(u - 1, v + 1, 1, 2, ink)
      r(u + 1, v + 1, 1, 2, ink)
    }
    // A sprout tucked by the right ear.
    const tipX = x + 10,
      tipY = y - 11
    r(tipX, tipY, 2, 2, leaf)
    r(tipX + 1, tipY - 1, 4, 2, leaf)
    r(tipX + 3, tipY - 2, 3, 2, '#70bc4a')
    r(tipX + 4, tipY - 2, 2, 1, '#d7fc6d')
    r(tipX - 1, tipY - 3, 2, 3, '#70bc4a')
    r(tipX - 2, tipY - 4, 2, 2, '#d7fc6d')
  }
  // Build a one-pixel contour and emit horizontal runs. No offscreen DOM needed.
  for (let j = 0; j < 44; j++)
    for (let i = 0; i < 48; i++) {
      const a = i + j * 48
      if (!grid[a] && ((i && grid[a - 1]) || (i < 47 && grid[a + 1]) || grid[a - 48] || grid[a + 48]))
        grid[a] = 0
    }
  ctx.save()
  for (let j = 0; j < 44; j++)
    for (let i = 0; i < 48;) {
      let u = i + 1,
        c = grid[j * 48 + i]
      while (u < 48 && grid[j * 48 + u] === c) u++
      if (c !== undefined) {
        ctx.fillStyle = c || ink
        ctx.fillRect(i, j, u - i, 1)
      }
      i = u
    }
  ctx.restore()
}
