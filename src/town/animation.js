function townWaterlife(g, t, night) {
  for (let j = 0; j < 3; j++) {
    let angle = t * 0.31 - 0.22 * j,
      dir = sin(angle) > 0 ? -1 : 1
    let x = 222 + 63 * cos(angle),
      y = 320 - x * 0.5 + 3 * sin(t * 2 + j)
    g.save()
    g.translate(round(x), round(y))
    g.scale(dir * (j ? 0.76 : 1), j ? 0.76 : 1)
    oval(g, 0, 1, 10, 2, '#2c88a8')
    rect(g, -10, 1, 16, 1, '#a7f4fa')
    for (let i = 0; i < 3; i++) rect(g, -9 - ((t * 14 + i * 4) % 12), 2 - i * 2, 3, 1, '#b9f6fb')
    let plum = j ? '#ffcf4d' : night ? '#d5d0ff' : '#fff7d7'
    oval(g, 0, -2, 6, 3, plum)
    oval(g, 4, -7, 4, 4, plum)
    rect(g, 5, -8, 1, 2, '#271e3c')
    rect(g, 8, -6, 4, 2, '#ff7d1e')
    rect(g, -7, -5, 4, 2, plum)
    rect(g, -3, -3, 5, 2, j ? '#f9a035' : '#dec596')
    g.restore()
  }
}
function townLife(g, t, night) {
  let dusk = night ? '#ffd85b' : '#ffb0bc'
  for (let j = 0; j < 8; j++) {
    let x = -288 + 82 * j + cos(t * 0.55 + j * 6) * 19,
      y = 221 + 92 * sin(t * 0.51 + j * 12.2) + sin(t * 3 + j) * 6
    if (night) {
      oval(g, x, y, 7, 6, '#ffce2822')
      shine(g, x, y, 2, '#ffe660')
    } else {
      let flap = round(1.8 + 1.8 * sin(t * 12 + j))
      for (let side of [-1, 1])
        oval(g, x + side * (flap + 1), y, flap, 3, ['#ff7c43', '#6fe2fb', '#ffe858', '#ffc7dc'][j % 4])
      rect(g, x, y - 2, 1, 5, '#51374b')
    }
  }
  for (let i = 0; i < 22; i++) {
    let q = mod(t * 0.18 + i * 0.31, 1),
      x = -372 + mod(i * 154, 680) + sin(q * 7 + i) * 12 + q * 43,
      y = 58 + mod(i * 131, 294) + q * 77
    g.globalAlpha = Math.min(q * 6, 1, (1 - q) * 6)
    rect(g, x, y, 3 + sin(q * 13), 2, dusk)
    rect(g, x + 1, y + 1, 2, 1, '#fff5d7')
  }
  g.globalAlpha = 1
}
function townParade(actors, t) {
  let ways = townPaths()
  for (let i = 0; i < ways.length; i++) {
    let route = ways[i],
      l = route.length - 1
    let fleet = (l >= 4 && i % 3 !== 0) || l >= 7
    let count = l >= 7 ? 4 : l >= 4 ? 3 : l >= 2 ? 2 : 1
    for (let n = 0; n < count; n++) {
      let car = fleet && n === 0,
        pace = car ? 1.16 + (i % 4) * 0.135 : 0.49 + 0.06 * ((n + i) % 3)
      let along = mod(t * pace + i * 1.517 + n * ((l * 2) / count) + 0.14, 2 * l)
      let v = along > l ? 2 * l - along : along
      let j = Math.min(l - 1, Math.floor(v)),
        [x, y] = tPoint(route[j]),
        [X, Y] = tPoint(route[j + 1])
      let dir = Math.sign(X - x) * (along > l ? -1 : 1)
      let side = car ? 0 : (n + i) % 2 ? 1 : -1
      actors.push({
        x: x + (X - x) * (v - j) + side * 6,
        y: y + (Y - y) * (v - j) - Math.sign(X - x) * side * 3,
        walker: true,
        i: i + 5 * n,
        car,
        dir,
      })
    }
  }
}
function townLocomotive(actors, t) {
  let trainAt = 6,
    alpha = 1,
    tour = !T.train,
    moving = false
  if (tour) {
    let q = mod(t + 1.2, 12)
    if (q < 4.25) {
      const v = q / 4.25
      trainAt = -0.2 + 6.2 * (2 * v - v * v)
      alpha = Math.min(1, q * 1.4)
      moving = true
    } else if (q >= 7.25) {
      let v = (q - 7.25) / 4.75
      trainAt = 6 + 7.4 * v * v
      alpha = Math.min(1, (1 - v) * 4)
      moving = true
    }
  } else {
    let dt = Math.max(0, (tNow() - T.train.start) / 1000)
    if (dt < 4) {
      trainAt = 6 + 8 * (dt / 4) ** 1.6
      alpha = Math.min(1, (4 - dt) * 1.8)
      moving = true
    } else if (dt < 21) alpha = 0
    else if (dt < 25) {
      trainAt = -0.25 + 6.25 * (1 - ((25 - dt) / 4) ** 1.7)
      alpha = Math.min(1, (dt - 21) * 1.6)
      moving = true
    }
  }
  if (alpha > 0)
    actors.push({ x: (trainAt - 8) * 40, y: (trainAt + 8) * 20, train: true, alpha, moving, tour })
}
