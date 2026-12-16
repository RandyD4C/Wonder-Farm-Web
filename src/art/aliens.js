// Both sprites use the same pixel grid and outline as the ranch animals.
function drawInvader(ctx, kind, x, y, t = 0, pose = 'idle') {
  const { r, d, e, l, draw, K } = ranchTile(48, 48)
  const { sin, round } = Math
  const act = pose === 'act',
    hurt = pose === 'hurt',
    down = pose === 'down'
  const phase = t + { scout: 0.1, slime: 1.8, captain: 3.1, medic: 0.9 }[kind]
  const bob = down ? 0 : round(sin(phase * 3.7))
  const wave = down ? 0 : round(2 * sin(phase * 5))
  const blink = !act && phase % 3.9 < 0.14
  const white = '#fffef1',
    gold = '#ffbe32',
    lemon = '#fff68d',
    amber = '#db6a2b'
  const dark = '#221d3e',
    blue = '#395698',
    mint = '#68ffe5',
    pink = '#ff7694'

  function star(u, v, color) {
    r(u - 1, v - 1, 3, 3, color)
    r(u - 3, v, 7, 1, color)
    r(u, v - 3, 1, 7, color)
    r(u, v - 1, 1, 3, white)
  }

  function eye(u, v, radius, iris) {
    const line = kind === 'captain' ? gold : dark
    if (down) {
      l(u - 2, v - 2, u + 2, v + 2, line)
      l(u + 2, v - 2, u - 2, v + 2, line)
    } else if (hurt || blink) {
      r(u - radius, v + 1, 2 * radius + 1, 1, line)
      r(u - radius + 1, v, 2 * radius - 1, 1, line)
    } else {
      e(u, v, radius, radius + 1, dark)
      r(u - 1, v - radius, 3, 1, dark)
      r(u - 1, v + radius, 3, 1, iris)
      d(u + radius - 1, v + radius - 1, iris)
      r(u - 1, v - radius + 1, 2, radius === 2 ? 1 : 2, white)
      d(u + 1, v, white)
    }
  }

  function mouth(u, v) {
    if (down || hurt) r(u - 1, v, 3, 1, K)
    else if (act) {
      e(u, v, 3, 2, K)
      r(u - 1, v + 1, 3, 1, pink)
    } else {
      r(u - 1, v, 3, 1, K)
      d(u - 2, v - 1, K)
      d(u + 2, v - 1, K)
    }
  }

  if (kind === 'scout') {
    // A lime pilot with a comet pack, flying scarf and two springy antennae.
    const leaf = '#9ee84b',
      shade = '#49ae63',
      lime = '#e0fc68'
    const h = 18 + bob
    l(27, 27, 40, 23 + wave, '#a02b58', 5)
    l(28, 27, 41, 22 + wave, '#ff5c44', 3)
    r(38, 23 + wave, 4, 1, gold)
    e(34, 33, 5, 6, blue)
    r(34, 28, 4, 7, '#7bcaff')
    r(35, 29, 2, 3, white)
    r(33, 36, 6, 3, dark)
    if (!down) {
      e(36, 40, 2, 3 + bob, '#16bac9')
      r(35, 39, 3, 3, mint)
      r(36, 39, 1, 3 + bob, white)
    }
    for (const i of [-1, 1]) {
      const foot = 23 + i * 5,
        floor = 39 + i * bob
      e(foot, floor, 4, 3, blue)
      r(foot - 4, floor - 1, 5, 2, '#8fc9ff')
      r(foot - 4, floor + 1, 8, 1, dark)
      const bulb = 23 + i * (10 + bob),
        tip = 5 + i * bob
      l(23 + i * 7, h - 6, bulb, tip, K, 2)
      e(bulb, tip, 3, 2, amber)
      e(bulb, tip - 1, 2, 1, gold)
      r(bulb - 1, tip - 1, 2, 1, white)
    }
    e(23, 32, 9, 6, '#6278b7')
    e(21, 32, 7, 5, '#e9faff')
    e(19, 32, 3, 2, blue)
    r(18, 31, 3, 2, mint)
    for (const i of [-1, 1]) {
      const hand = i < 0 && act ? 8 : 23 + 10 * i
      const lift = i < 0 && act ? 26 : 31 + wave * i
      e(hand, lift, 4, 3, '#277867')
      e(hand - 1, lift - 1, 3, 2, leaf)
      r(hand - 2, lift - 2, 2, 1, lime)
    }
    e(22, 27, 10, 2, '#ab2e4b')
    r(14, 27, 15, 1, '#ff7750')
    e(23, h, 15, 9, '#28675e')
    e(23, h - 1, 15, 9, shade)
    e(21, h - 2, 13, 8, leaf)
    r(17, h - 10, 11, 1, leaf)
    e(20, h - 5, 10, 4, lime)
    r(15, h - 8, 6, 1, white)
    r(12, h - 7, 3, 1, white)
    eye(13, h, 2, mint)
    eye(25, h, 3, mint)
    r(10, h + 3, 3, 1, '#ff9b62')
    r(28, h + 3, 4, 1, '#ff9b62')
    mouth(18, h + 4)
  } else if (kind === 'slime') {
    // A one-eyed tidepool creature whose droplets lag behind each hop.
    const aqua = '#3af7e6',
      sea = '#19baca',
      deep = '#3165a9'
    const h = 23 + bob
    for (const [u, v, size] of [
      [9, 13 - wave, 2],
      [38, 9 + wave, 3],
      [33, 4 + bob, 1],
    ]) {
      e(u, v, size, size, sea)
      d(u - 1, v - 1, white)
    }
    e(24, h + 10, 18, 8, deep)
    for (let i = 0; i < 4; i++) {
      const u = 10 + 9 * i,
        v = 37 + (i % 2 ? bob : -bob)
      e(u, v, 6, 5, deep)
      e(u, v - 2, 5, 4, sea)
      r(u - 3, v + 2, 5, 1, '#939aff')
    }
    e(24, h, 15, 14, deep)
    e(22, h, 14, 14, sea)
    e(22, h - 3, 13, 11, aqua)
    e(24, h - 10, 7, 6, aqua)
    e(27 + bob, h - 14, 4, 4, aqua)
    r(25 + bob, h - 17, 4, 2, '#c2fff3')
    e(16, h - 9, 4, 2, '#affffc')
    r(13, h - 10, 4, 2, white)
    for (const [u, v] of [
      [11, 10],
      [34, -3],
      [37, 6],
      [31, 12],
      [18, 14],
    ]) {
      r(u, h + v, 2, 2, aqua)
      d(u, h + v, white)
    }
    e(20, h, 10, 9, '#2067a1')
    e(20, h, 9, 8, white)
    e(19, h, 8, 7, '#fff3b0')
    if (!hurt && !down && !blink) {
      e(18, h, 6, 7, '#eb4266')
      e(18, h - 1, 6, 5, '#9d356d')
      e(18, h + 4, 4, 2, '#ff8b51')
    }
    eye(17, h - 1, 4, pink)
    mouth(20, h + 11)
  } else if (kind === 'captain') {
    // Admiral's cap, curled tentacles and a high scarlet collar.
    const plum = '#664098',
      violet = '#a96aed',
      lilac = '#e9a0ff'
    const h = 21 + bob
    e(29, 33, 12, 7, '#9c285b')
    l(29, 28, 42, 36 + bob, '#ec3f5b', 3)
    l(32, 32, 40, 37 + bob, '#ff896e', 2)
    for (let i = 0; i < 4; i++) {
      const u = 10 + i * 8,
        v = 37 + round(sin(phase * 4 + i) * 2)
      const side = i < 2 ? -1 : 1
      e(u, v, 4, 4, plum)
      e(u, v - 2, 3, 4, violet)
      e(u + 3 * side, v - 2, 2, 2, violet)
      r(u - 1, v + 1, 3, 1, lilac)
    }
    e(22, 31, 11, 6, dark)
    r(17, 33, 11, 2, amber)
    r(18, 33, 6, 1, gold)
    for (const i of [-1, 1]) {
      const u = 23 + i * 13,
        v = 26 + (i < 0 && act ? -6 : wave * i)
      e(u, v + 3, 5, 4, '#ad2e4d')
      e(u, v + 1, 5, 3, '#fc595c')
      r(u - 3, v - 1, 5, 1, '#ffaf64')
    }
    e(23, h, 14, 10, plum)
    e(21, h, 13, 9, violet)
    e(21, h, 12, 6, '#41204d')
    e(21, h - 1, 11, 5, dark)
    if (down || hurt || blink) {
      eye(14, h, 3, gold)
      eye(26, h, 3, gold)
    } else {
      for (const i of [-1, 1]) {
        const u = 20 + i * 6
        e(u, h, 3, 3, '#ff864b')
        e(u, h - 1, 3, 2, lemon)
        r(u - 1, h - 1, 2, 2, white)
        l(u + 2 * i - 1, h - 5, u - 3 * i - 1, h - 3, dark, 3)
      }
    }
    for (const i of [-1, 1]) {
      const v = h + 6
      l(20, v, 20 + i * 7, v + 3, plum, 3)
      l(20, v - 1, 20 + i * 7, v + 2, lilac, 2)
      e(20 + i * 8, v + 1, 2, 2, lilac)
    }
    e(23, h - 12, 17, 6, '#51549d')
    e(21, h - 13, 14, 5, '#7f84cd')
    r(15, h - 18, 14, 1, '#7f84cd')
    r(14, h - 17, 11, 1, '#c4d6ff')
    r(10, h - 12, 26, 6, dark)
    r(10, h - 10, 26, 2, gold)
    r(11, h - 10, 12, 1, lemon)
    e(18, h - 6, 14, 2, dark)
    r(6, h - 7, 15, 1, blue)
    e(19, h - 12, 5, 4, amber)
    star(19, h - 12, lemon)
  } else {
    // Winged healer with a floating halo and a tiny heart brooch.
    const rose = '#c63c7a',
      peach = '#ffb5b7',
      cream = '#fff3dc'
    const h = 22 + bob
    for (const i of [-1, 1]) {
      const u = 24 + i * 13
      for (let j = 0; j < 3; j++) {
        const v = h + 5 + j * 3 + wave
        l(u, 33, u + i * (6 - j), v, '#64b5d7', 3)
        l(u, 31, u + i * (6 - j), v - 2, '#ddfbff', 3)
        d(u + i * (6 - j), v - 2, white)
      }
      e(u, h - 4, 5, 7, rose)
      e(u, h - 5, 4, 6, pink)
      r(u - 2, h - 9, 4, 2, peach)
      const v = 40 + bob * i
      e(24 + i * 5, v, 3, 3, rose)
      e(24 + i * 5, v - 1, 3, 2, pink)
    }
    e(24, 34, 10, 6, '#a9679d')
    e(24, 33, 10, 5, cream)
    e(24, 33, 7, 4, '#66dcbc')
    for (const i of [-1, 1]) {
      const u = 23 + i * 10,
        v = act ? 27 : 33 + wave * i
      e(u, v, 3, 3, pink)
      e(u - 1, v - 1, 2, 2, peach)
    }
    e(23, h, 13, 9, rose)
    e(23, h - 1, 13, 9, pink)
    e(21, h - 1, 11, 8, peach)
    e(20, h, 10, 6, cream)
    eye(14, h, 2, '#ff96ec')
    eye(25, h, 2, '#ff96ec')
    r(12, h + 3, 3, 1, pink)
    r(26, h + 3, 3, 1, pink)
    mouth(19, h + 3)
    for (let i = 0; i < 4; i++) r(18 + i, 33 + i, 8 - i * 2, 1, rose)
    r(18, 32, 3, 2, pink)
    r(22, 32, 3, 2, pink)
    d(19, 32, white)
    e(22, h - 11, 10, 5, '#a9679d')
    e(22, h - 12, 10, 5, white)
    r(19, h - 13, 7, 3, '#25b48a')
    r(21, h - 15, 3, 7, '#25b48a')
    r(21, h - 15, 2, 1, mint)
    r(16, 2, 14, 1, gold)
    r(14, 3, 18, 1, lemon)
    r(18, 3, 6, 1, white)
  }
  if (act) star(5, 18 + wave, lemon)
  if (hurt) star(40, 7 + wave, '#ff986c')
  ctx.save()
  ctx.translate(round(x) - 24, round(y) - 24)
  if (down) ctx.translate(0, 3)
  draw(ctx)
  ctx.restore()
}

function drawUfo(ctx, x, y, t = 0) {
  const { r, d, e, l, draw, K } = ranchTile(84, 54)
  const { sin, round } = Math
  const navy = '#29204b',
    violet = '#71459c',
    lilac = '#bd9be8'
  const teal = '#278bb4',
    aqua = '#4af9ee',
    mint = '#bcfff5',
    white = '#ffffef'

  // The underside pulses as the running lights move around the rim.
  e(42, 46, 15, 5, navy)
  e(42, 47, 13, 4, teal)
  r(36, 51, 13, 1, navy)
  e(42, 48, 10, 2, aqua)
  r(35, 48, 15, 1, white)
  if (sin(t * 5) > 0) r(37, 50, 11, 1, mint)
  e(42, 38, 30, 9, navy)
  e(42, 37, 27, 9, violet)
  for (let i = -3; i <= 3; i++) {
    const u = 42 + 7 * i,
      v = 43 - round(i * i * 0.4)
    r(u - 2, v, 5, 2, navy)
    r(u - 1, v, 3, 1, sin(5 * t + i) > 0 ? aqua : lilac)
  }
  e(42, 33, 39, 9, navy)
  e(42, 32, 39, 9, '#684492')
  e(42, 30, 36, 9, lilac)
  e(42, 29, 33, 8, '#e2ccff')
  e(42, 30, 30, 7, '#9876d7')
  e(42, 28, 25, 6, navy)
  e(42, 27, 24, 6, '#ff873f')
  e(42, 26, 24, 6, '#ffed90')
  e(42, 25, 22, 6, navy)

  // Layered glass with an inset canopy.
  e(42, 19, 21, 17, navy)
  r(37, 2, 11, 1, navy)
  e(42, 19, 20, 16, aqua)
  e(42, 19, 19, 15, '#357bc4')
  e(42, 20, 17, 14, '#284181')
  r(23, 19, 39, 7, navy)
  r(24, 18, 37, 7, teal)
  r(26, 17, 33, 8, '#284181')
  e(42, 25, 18, 4, navy)
  for (const i of [-1, 1]) {
    const u = 42 + i * 9,
      v = 11 + round(sin(t * 4) * i)
    l(42 + i * 4, 17, u, v, '#77df62', 2)
    e(u, v, 2, 2, '#ff853b')
    r(u - 1, v - 1, 3, 2, '#ffe062')
    d(u - 1, v - 1, white)
  }
  const h = 20 + round(sin(t * 3.9))
  e(42, h, 12, 7, '#398e66')
  e(41, h - 1, 11, 6, '#99ec50')
  r(37, h - 7, 10, 1, '#99ec50')
  e(40, h - 3, 9, 4, '#dcfc72')
  for (const i of [-1, 1]) {
    const u = 42 + i * 6
    if ((t + 1) % 3.5 < 0.16) r(u - 2, h, 5, 1, K)
    else {
      e(u, h, 3, 3, navy)
      r(u - 1, h - 2, 2, 2, white)
      r(u - 1, h + 2, 3, 1, aqua)
    }
    r(u + 2 * i - 1, h + 3, 3, 1, '#ff936e')
  }
  r(41, h + 3, 3, 1, K)
  d(40, h + 2, K)
  d(44, h + 2, K)
  r(35, 5, 12, 1, mint)
  r(32, 6, 8, 1, white)
  l(27, 11, 30, 8, white, 2)
  r(26, 14, 2, 4, mint)
  r(58, 15, 2, 7, aqua)
  r(56, 11, 2, 3, mint)
  for (let i = -16; i <= 16; i++) {
    const v = 30 - round((i * i) / 85)
    r(42 + i, v, 1, 2, navy)
    r(42 + i, v - 1, 1, 1, mint)
  }
  for (let i = -3; i <= 3; i++) {
    const u = 42 + 11 * i,
      v = 36 - round(i * i * 0.33)
    const lit = sin(5 * t - i * 1.8) > 0
    e(u, v, 4, 3, navy)
    e(u, v, 3, 2, lit ? '#ff6936' : '#316ac0')
    e(u, v - 1, 2, 1, lit ? '#ffec52' : aqua)
    r(u - 1, v - 1, 2, 1, white)
  }
  ctx.save()
  ctx.translate(round(x) - 42, round(y) - 27 + round(sin(t * 2.8)))
  draw(ctx)
  ctx.restore()
}
