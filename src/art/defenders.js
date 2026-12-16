// All six portraits use the ranch's pixel grid and dark outline.
function drawDefender(ctx, kind, x, y, t = 0, pose = 'idle') {
  const { r, d, e, l, draw, K } = ranchTile(48, 48)
  const { sin, round } = Math
  const act = pose === 'act',
    hurt = pose === 'hurt',
    down = pose === 'down'
  const phase =
    t + { villager: 0.6, farmer: 1.8, cow: 2.3, chicken: 0.2, beekeeper: 3.1, astronomer: 1.25 }[kind]
  const blink = down || (!act && phase % 3.8 < 0.13)
  const wave = down ? 0 : round(sin(phase * 4))
  const bob = down ? 4 : hurt ? 1 : act ? -2 : Math.min(0, wave)
  const white = '#fffdeb',
    cream = '#ffeaba',
    gold = '#ffc832',
    lemon = '#fff883'
  const red = '#e63848',
    ruby = '#9a2940',
    coral = '#ff8370',
    tan = '#d27b45'
  const mint = '#69e6ab',
    jade = '#189b7c',
    teal = '#115a61',
    blue = '#474369'

  function eye(a, b, right = false, color = K) {
    if (hurt) {
      r(a - 1, b, 3, 1, color)
      d(a + (right ? 1 : -1), b - 1, color)
      d(a + (right ? 1 : -1), b + 1, color)
    } else if (blink) {
      r(a - 1, b + 1, 3, 1, color)
    } else {
      r(a - 1, b - 2, 3, 5, color)
      d(a, b - 1, white)
      if (color === K) r(a - 1, b + 2, 2, 1, '#9f5543')
    }
  }

  function star(a, b) {
    r(a - 3, b, 7, 1, gold)
    r(a, b - 3, 1, 7, gold)
    r(a - 1, b - 1, 3, 3, lemon)
    d(a, b, white)
  }

  function calf() {
    const h = 24 + (act ? 1 : bob)
    // Tail, hooves, and spotted coat.
    const tip = 6 + wave
    l(tip, h + 1, 12, h + 4, cream, 2)
    e(tip, h - 1, 2, 3, blue)
    r(tip - 1, h - 3, 1, 3, '#86778a')
    for (const a of [15, 28, 10, 23]) {
      const front = a === 10 || a === 23
      const foot = (front ? 42 : 40) - (act && a === 23 ? 3 : 0)
      r(a, 30, 5, foot - 30, '#d7ae9e')
      if (front) r(a + 1, 33, 4, foot - 35, white)
      r(a, foot - 2, 6, 3, K)
      r(a + 1, foot - 2, 4, 1, '#806177')
    }
    e(19, h + 4, 11, 9, '#bf8a82')
    e(19, h + 2, 11, 8, cream)
    e(19, h + 1, 10, 7, white)
    e(13, h, 4, 5, blue)
    r(12, h - 4, 4, 1, '#8c8196')
    e(19, h + 7, 4, 3, blue)
    e(29, h + 7, 8, 5, ruby)
    e(29, h + 6, 8, 4, red)
    e(31 + wave, h + 11, 3, 3, '#b66535')
    e(31 + wave, h + 10, 2, 2, gold)
    r(30 + wave, h + 9, 2, 1, lemon)
    // Ears and short cream horns.
    for (const side of [-1, 1]) {
      const a = 29 + side * 12
      e(a, h - 6, 4, 3, blue)
      r(a - 2, h - 6, 5, 2, coral)
      r(a - side * 4 - 2, h - 12, 5, 6, tan)
      r(a - side * 4 - 1, h - 13, 3, 6, cream)
      r(a - side * 4 - 1, h - 13, 2, 3, white)
    }
    e(29, h - 1, 11, 11, K)
    e(29, h - 1, 10, 10, cream)
    e(29, h - 2, 10, 9, white)
    e(24, h - 5, 5, 5, blue)
    e(22, h - 2, 3, 4, blue)
    e(26, h - 2, 2, 4, white)
    r(28, h - 12, 4, 4, white)
    r(29, h - 13, 2, 2, white)
    eye(25, h - 2)
    eye(36, h - 2, true)
    r(21, h + 1, 4, 2, coral)
    e(31, h + 5, 8, 5, ruby)
    e(31, h + 5, 7, 4, '#fb897c')
    e(31, h + 4, 7, 3, '#ffb58f')
    for (const a of [29, 35]) r(a, h + 3, 2, 2, '#8f4547')
    r(26, h + 3, 2, 1, white)
  }

  function hen() {
    const h = 22 + (act ? 0 : bob)
    for (const a of [17, 28]) {
      const foot = act && a === 17 ? 39 : 42
      r(a, 35, 2, foot - 35, tan)
      r(a - 1, foot - 1, 6, 2, '#f78c2a')
      r(a, foot - 1, 4, 1, gold)
    }
    e(13, h + 2, 4, 4, cream)
    for (let i = 0; i < 3; i++) {
      const a = 6 + i * 3,
        b = h + 1 - i * 3 + wave
      l(a, b, 16, h + 7, K, 4)
      l(a, b, 16, h + 6, cream, 3)
      l(a, b, 16, h + 5, white, 2)
    }
    e(22, h + 7, 13, 10, '#d5a691')
    e(22, h + 6, 13, 9, cream)
    e(23, h + 5, 12, 8, white)
    const wing = h + (act ? 1 : 7 + wave)
    e(16, wing, 6, 5, '#c09081')
    e(16, wing - 1, 6, 5, cream)
    e(16, wing - 2, 5, 4, white)
    r(14, wing - 1, 3, 1, cream)
    r(17, wing, 2, 1, cream)
    e(28, h + 6, 8, 4, teal)
    e(28, h + 5, 8, 3, jade)
    r(23, h + 6, 7, 1, mint)
    e(31, h + 9, 2, 2, gold)
    d(31, h + 8, white)
    const reach = act ? 2 : 0
    e(28 + reach, h - 2, 10, 9, '#d5a691')
    e(28 + reach, h - 3, 10, 9, cream)
    e(29 + reach, h - 3, 9, 8, white)
    for (const a of [24, 32, 28]) {
      const b = h - (a === 28 ? 14 : 12)
      e(a + reach, b, 3, 3, ruby)
      e(a + reach, b - 1, 2, 2, red)
      r(a - 1 + reach, b - 2, 2, 1, '#ffb9a0')
    }
    r(23 + reach, h - 11, 10, 2, red)
    eye(29 + reach, h - 3)
    r(23 + reach, h - 1, 4, 2, coral)
    e(35 + reach, h + 4, 2, 3, ruby)
    r(34 + reach, h + 2, 2, 3, red)
    e(38 + reach, h, 4, 2, '#bf562a')
    r(35 + reach, h - 2, 6, 3, '#ff9325')
    r(35 + reach, h - 2, 5, 1, gold)
    r(35 + reach, h - 1, 2, 1, lemon)
  }

  function resident() {
    const farmer = kind === 'farmer',
      bee = kind === 'beekeeper',
      mage = kind === 'astronomer'
    const coat = farmer ? '#309dc5' : bee ? gold : mage ? '#7453bd' : jade
    const shade = farmer ? '#2c5785' : bee ? tan : mage ? '#443875' : teal
    const light = farmer ? '#75e5ed' : bee ? lemon : mage ? '#c997ff' : mint
    const skin = farmer ? '#ffbc7a' : bee ? '#985038' : '#ffdb9f'
    const hair = farmer ? '#873e2a' : mage ? '#d2d8ff' : '#a34d39'
    const h = 21 + bob
    for (const a of [15, 26]) {
      const foot = act && a === 15 ? 41 : 43
      r(a + 1, 34, 5, foot - 34, blue)
      r(a, foot - 4, 7, 5, '#773a35')
      r(a, foot - 2, 9, 3, '#773a35')
      r(a + 1, foot - 4, 5, 1, tan)
      r(a + 4, foot - 2, 4, 1, tan)
    }
    if (mage) {
      l(19, h + 6, 7, h + 15, shade, 4)
      l(18, h + 10, 8, h + 17, coat, 3)
      r(8, h + 17, 7, 1, gold)
    }
    // Far sleeve follows the gesture while the near hand stays by the pocket.
    const hand = act ? h + 4 : h + 13 + wave
    l(28, h + 9, act ? 37 : 32, hand, shade, 5)
    e(act ? 39 : 34, hand, 2, 2, skin)
    r(16, h + 7, 16, 10, shade)
    r(18, h + 8, 13, 7, coat)
    r(19, h + 14, 12, 1, light)
    if (farmer) {
      r(22, h + 10, 6, 4, shade)
      r(22, h + 10, 6, 1, light)
      r(20, h + 8, 2, 2, gold)
      r(29, h + 8, 2, 2, gold)
    } else if (bee) {
      for (const y of [h + 10, h + 14]) r(18, y, 13, 2, blue)
    } else {
      l(20, h + 8, 29, h + 15, mage ? gold : '#984834', 2)
      e(29, h + 14, 3, 2, mage ? light : tan)
      r(28, h + 13, 2, 1, lemon)
    }
    e(16, h + 10, 4, 5, shade)
    e(16, h + 9, 3, 4, farmer ? red : coat)
    r(14, h + 8, 3, 2, farmer ? coral : light)
    e(16, h + 14, 3, 2, K)
    r(14, h + 13, 5, 3, skin)
    r(16, h + 13, 2, 1, bee ? tan : cream)
    r(18, h + 5, 14, 4, farmer ? red : shade)
    r(20, h + 6, 10, 2, farmer ? coral : light)
    if (!bee) {
      if (!farmer && !mage) {
        e(11, h - 3, 6, 8, K)
        e(10, h - 4, 5, 6, hair)
        r(6, h - 7, 4, 2, '#ef9560')
        r(11, h - 9, 5, 4, red)
      }
      e(24, h - 4, 12, 11, K)
      e(24, h - 5, 11, 10, hair)
      e(26, h - 1, 9, 8, '#c97855')
      e(26, h - 1, 9, 7, skin)
      e(17, h, 2, 2, skin)
      r(17, h, 2, 2, '#e88859')
      l(16, h - 2, 21, h - 7, hair, 3)
      l(23, h - 7, 22, h - 5, hair, 2)
      l(29, h - 8, 33, h - 6, hair, 2)
      eye(23, h)
      eye(32, h, true)
      r(19, h + 2, 3, 2, coral)
      r(33, h + 2, 2, 2, coral)
      r(27, h + 3, 3, act ? 2 : 1, '#923d38')
      if (!act && !hurt && !down) d(30, h + 2, '#923d38')
      if (mage) {
        // A soft indigo hat, gold trim and a floating star.
        for (let i = 0; i < 12; i++) {
          const a = 17 - round(i * 0.4)
          r(a, h - 17 + i, 6 + i * 2, 1, shade)
          r(a + 2, h - 17 + i, 3 + i, 1, coat)
        }
        r(15, h - 10, 18, 2, gold)
        e(24, h - 7, 16, 3, K)
        e(24, h - 8, 16, 2, coat)
        r(10, h - 8, 12, 1, light)
        star(30, h - 11)
        if (!down) star(40, h + (act ? -2 : 8 + wave))
      } else if (farmer) {
        e(24, h - 10, 10, 6, '#e69437')
        e(24, h - 11, 9, 5, gold)
        r(19, h - 16, 10, 1, gold)
        r(18, h - 15, 8, 2, lemon)
        r(14, h - 12, 20, 3, red)
        r(16, h - 12, 9, 1, coral)
        e(24, h - 8, 16, 3, '#8b4732')
        e(24, h - 9, 16, 2, gold)
        r(10, h - 9, 12, 1, lemon)
        for (let a = 15; a < 35; a += 4) r(a, h - 8, 2, 1, '#df8f35')
      } else {
        e(23, h - 11, 11, 5, teal)
        e(23, h - 12, 10, 4, jade)
        r(18, h - 16, 10, 1, jade)
        r(17, h - 15, 8, 2, mint)
        r(14, h - 10, 22, 3, teal)
        r(21, h - 10, 18, 2, jade)
        r(28, h - 10, 10, 1, mint)
        e(16, h - 10, 3, 2, cream)
        e(16, h - 10, 2, 3, white)
        e(16, h - 10, 1, 1, gold)
        if (act) star(39, h - 3)
      }
    } else {
      e(24, h - 3, 13, 11, cream)
      e(25, h - 4, 12, 11, white)
      e(26, h - 1, 10, 8, K)
      e(26, h - 2, 9, 7, blue)
      for (let a = 19; a < 34; a += 3) r(a, h - 5, 1, 8, '#655877')
      eye(23, h, false, lemon)
      eye(32, h, true, lemon)
      r(27, h + 3, 2, 1, gold)
      e(24, h - 11, 9, 5, gold)
      r(19, h - 16, 10, 1, gold)
      r(19, h - 15, 7, 2, lemon)
      r(15, h - 12, 18, 3, K)
      e(24, h - 9, 15, 2, tan)
      r(9, h - 10, 30, 2, gold)
      r(13, h - 10, 15, 1, lemon)
      if (!down) {
        const b = h + 4 + wave * 2
        e(7, b - 3, 2, 2, '#b4ffff')
        e(8, b, 4, 2, gold)
        r(6, b - 2, 2, 5, K)
        d(10, b - 1, K)
      }
    }
  }

  if (kind === 'cow') calf()
  else if (kind === 'chicken') hen()
  else resident()
  if (hurt) star(8, 8 + wave)
  ctx.save()
  ctx.translate(Math.round(x) - 24 + (act ? 1 : hurt ? -1 : 0), Math.round(y) - 24)
  draw(ctx)
  ctx.restore()
}
