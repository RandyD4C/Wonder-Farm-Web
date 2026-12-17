function guardMelee(kind, move) {
  return (
    kind === 'chicken' ||
    kind === 'cat' ||
    kind === 'knight' ||
    (move === 'basic' && (kind === 'cow' || kind === 'villager'))
  )
}

// All defenders use the ranch's pixel grid and dark outline.
function drawDefender(ctx, kind, x, y, t = 0, pose = 'idle', progress, move = 'basic') {
  const { r, d, e, l, draw, K } = ranchTile(48, 48)
  const { sin, cos, round, PI } = Math
  const cheer = pose === 'cheer',
    act = pose === 'act' || cheer,
    hurt = pose === 'hurt',
    down = pose === 'down',
    skill = act && move === 'skill'
  // Static portraits and reduced motion show the release pose.
  const still = down || motionPreference.matches
  if (still) t = 0
  const release = guardMelee(kind, move) ? 0.55 : 0.34
  const p = act ? (still || progress == null ? release : progress) : 0
  const swing = cheer ? p : sin((PI / 2) * (p < release ? p / release : (1 - p) / (1 - release))) ** 2
  const windup = !cheer && p < release ? sin((PI * p) / release) ** 2 : 0
  const phase = t + {
    villager: 0.6, farmer: 1.8, cow: 2.3, chicken: 0.2, beekeeper: 3.1, astronomer: 1.25,
    cat: 1.2, baker: 2.7, sheep: 0.45, archer: 1.65, engineer: 2.9, knight: 0.8, alchemist: 2.1, dragon: 3.5,
  }[kind]
  const blink = down || (!act && !still && phase % 3.8 < 0.13)
  const wave = still ? 0 : round(sin(phase * 4))
  const bob = down ? 4 : hurt ? 1 : act ? round(2 * windup - 2 * swing) : Math.min(0, wave)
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
    } else if (cheer && swing > 0.54) {
      r(a - 1, b - 2, 3, 1, color)
      for (const side of [-1, 1]) r(a + 2 * side, b - 1, 1, 2, color)
    } else if (skill && kind === 'cow') {
      r(a - 1, b, 3, 1, color)
      d(a, b - 1, color)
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

  function gingerCat() {
    const ginger = '#ff9a27', stripe = '#ca4921'
    const h = 21 + bob
    const tip = 7 + wave
    const tail = h + round(4 * cos(phase * 4) - 6 * swing)
    l(18, h + 14, 6, h + 9, stripe, 5)
    l(6, h + 9, tip, tail, ginger, 5)
    r(7, h + 5, 4, 2, stripe)
    e(tip + 2, tail, 3, 3, cream)
    for (const a of [17, 29]) {
      const foot = 41 - round((skill ? 6 : 2) * swing)
      l(a, h + 10, a, foot - 2, stripe, 4)
      e(a + 2, foot, 4, 2, cream)
      r(a, foot - 1, 4, 1, white)
    }
    e(24, h + 10, 10, 8, stripe)
    e(24, h + 9, 9, 8, ginger)
    e(27, h + 10, 6, 7, white)
    for (const i of [-1, 1]) {
      const reach = i > 0 || skill ? swing : windup
      const a = (i < 0 ? 16 : 34) + round(reach * (i < 0 ? 5 : 6))
      const b = h + 12 + i * wave - round(reach * (skill ? 7 : 11))
      l(23 + i * 6, h + 8, a - 1, b - 2, ginger, 4)
      e(a, b, 3, 3, cream)
      r(a - 1, b - 2, 4, 2, white)
      if (reach > 0.7) r(a, b, 2, 2, coral)
      // The ears turn independently, ahead of the head.
      const ear = 25 + i * 10
      for (let j = 0; j < 10; j++) {
        const u = ear - i * round(j / 4)
        r(u - round(j / 2), h - 15 + j + wave * i, j + 2, 1, stripe)
        if (j > 2) r(u - round(j / 3) + 1, h - 15 + j + wave * i, j - 2, 1, '#ffb59b')
      }
    }
    e(25, h + 7, 10, 4, '#24518c')
    r(17, h + 6, 16, 3, '#32b5de')
    e(27, h + 11, 3, 3, tan)
    e(27, h + 10, 2, 2, gold)
    d(26, h + 9, lemon)
    e(25, h - 1, 13, 10, stripe)
    e(25, h - 2, 13, 9, ginger)
    r(20, h - 10, 10, 1, gold)
    for (const a of [22, 26, 30]) r(a, h - 10, 2, a === 26 ? 5 : 3, stripe)
    for (const a of [22, 32]) e(a, h + 4, 6, 4, white)
    eye(21, h - 1)
    eye(33, h - 1, true)
    for (const i of [-1, 1]) {
      r(25 + i * 12 - 3, h + 2, 6, 1, K)
      r(25 + i * 12 - 2, h + 5, 4, 1, K)
      r(26 + i * 2, h + 4, 3, 1, K)
    }
    r(26, h + 2, 3, 2, ruby)
    if (act) r(26, h + 5, 3, 2, coral)
  }

  function sheep() {
    const wool = '#decaf0', face = '#74425b', horn = '#dd863d'
    const h = 23 + bob
    const puff = round(3 * swing + (1 + wave) / 2)
    for (const a of [11, 17, 26, 32]) {
      r(a, 31, 4, 11, face)
      r(a, 39, 5, 4, K)
      r(a, 39, 4, 1, '#ab7f97')
    }
    e(22, h + 5, 15, 9, wool)
    for (const [a, b] of [[11, 6], [18, 9], [26, 9], [13, 0], [22, -3]]) {
      e(a, h + b, 6 + puff, 6 + puff, '#ae84bd')
      e(a, h + b - 1, 6 + puff, 6 + puff, wool)
      e(a, h + b - 3, 5 + puff, 4 + puff, white)
    }
    e(29, h + 7, 8, 4, '#704193')
    r(23, h + 6, 12, 2, '#bd88f5')
    const bell = 30 + round(2 * sin(phase * 4.8))
    e(bell, h + 10, 3, 3, gold)
    r(bell - 1, h + 8, 2, 3, lemon)
    for (const i of [-1, 1]) {
      const a = 29 + 12 * i
      const ear = h - 3 + round(2 * sin(phase * 6 + i))
      e(a, ear, 4, 3, face)
      r(a - 2, ear - 1, 5, 2, coral)
      e(a - i * 2, h - 8, 5, 5, horn)
      e(a - i * 2, h - 9, 4, 4, gold)
      e(a - i * 2, h - 8, 2, 2, horn)
      r(a - i * 2, h - 12, 2, 1, lemon)
    }
    e(29, h - 2, 10, 10, face)
    e(30, h - 3, 9, 9, '#985863')
    for (const a of [22, 36, 29]) {
      const b = h - (a === 29 ? 12 : 9) - round(swing)
      e(a, b, 5, 5, wool)
      e(a, b - 1, 5, 4, white)
    }
    eye(26, h - 1)
    eye(36, h - 1, true)
    e(31, h + 4, 5, 3, '#f6b090')
    r(30, h + 2, 3, 2, K)
    d(31, h + 4, K)
    if (skill) {
      star(10, h - 11 + wave)
      star(40, h + 7 - wave)
    }
  }

  function cloudDragon() {
    const sky = '#52deed', sea = '#2678b1', ice = '#bcffff'
    const h = 22 + bob
    const head = Math.max(19, h + round(2 * sin(phase * 3) - 3 * windup))
    const wing = h - 9 + round(4 * sin(phase * 5) - 5 * swing)
    // Wing spars rise while the tail curls in the opposite direction.
    const tail = h + 7 + round(4 * sin(phase * 4))
    l(7, tail, 13, h + 14, sea, 5)
    l(8, tail, 17, h + 12, sky, 4)
    e(8, tail, 5, 3, ice)
    e(7, tail - 2, 3, 3, white)
    for (let i = 0; i < 3; i++) {
      const tip = 3 + i
      const edge = wing + i * 6
      l(17, h + 8, tip, edge, sea, 4)
      l(17, h + 7, tip, edge, '#618fec', 3)
      l(16, h + 7, tip, edge, sky)
    }
    l(19, h + 6, 5, wing, sky, 2)
    e(24, h + 8, 11, 9, sea)
    e(24, h + 6, 10, 9, sky)
    e(29, h + 8, 6, 8, cream)
    for (let j = 0; j < 3; j++) r(26, h + 7 + j * 3, 7, 1, '#e8a74b')
    for (const a of [17, 30]) {
      const foot = 41 + wave - round(4 * swing)
      e(a, foot, 5, 3, sea)
      e(a, foot - 1, 4, 2, sky)
      r(a + 1, foot, 3, 2, white)
    }
    for (const a of [19, 35]) {
      l(a, head - 8, a - 6, head - 15, tan, 3)
      l(a, head - 9, a - 6, head - 16, gold, 2)
      l(a - 3, head - 11, a, head - 15, lemon, 2)
    }
    for (const [a, b] of [[16, -7], [15, -2], [16, 3], [19, 7]]) {
      e(a, head + b, 4, 4, ice)
      e(a, head + b - 1, 3, 3, white)
    }
    e(27, head - 2, 12, 10, sea)
    e(27, head - 3, 11, 9, sky)
    e(24, head - 9, 5, 4, ice)
    l(27, head - 9, 23, head - 15, red, 3)
    l(29, head - 9, 27, head - 15, '#ff8835', 2)
    r(25, head - 10, 5, 3, gold)
    l(14, head - 8, 10, head - 11, sea, 3)
    l(15, head - 9, 10, head - 12, sky, 2)
    eye(23, head - 2)
    eye(34, head - 2, true)
    r(18, head, 3, 2, coral)
    const jaw = head + 6 + round((skill ? 5 : 3) * swing)
    e(35, jaw, 7, 3, sea)
    e(35, jaw - 1, 7, 3, cream)
    if (act) {
      r(31, head + 4, 10, jaw - head - 5, ruby)
      r(33, head + 5, 8, jaw - head - 6, '#ff9733')
    }
    e(35, head + 3, 8, 4, sea)
    e(36, head + 2, 7, 4, ice)
    r(33, head, 5, 1, white)
    for (const a of [35, 40]) r(a, head + 1, 2, 2, blue)
    r(39, head + 6, 2, 2, white)
    if (act) r(32, head + 6, 2, 2, white)
  }

  function calf() {
    const h = 24 + (act ? round(2 * windup - swing) : bob)
    // Tail, hooves, and spotted coat.
    const tip = 6 + wave
    const tail = h + round(4 * cos(phase * 4) - 5 * swing)
    l(tip, tail, 12, h + 4, cream, 2)
    e(tip, tail - 1, 2, 3, blue)
    r(tip - 1, tail - 3, 1, 3, '#86778a')
    for (const a of [15, 28, 10, 23]) {
      const front = a === 10 || a === 23
      const foot = (front ? 42 : 40) - (a === (skill ? 10 : 23) ? round(5 * swing) : 0)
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
    const bell = 31 + round(2 * sin(phase * 4.5) + (skill ? 5 * sin(4 * PI * p) : 0))
    l(30, h + 7, bell, h + 10, ruby, 2)
    e(bell, h + 11, 3, 3, '#b66535')
    e(bell, h + 10, 2, 2, gold)
    r(bell - 1, h + 9, 2, 1, lemon)
    const head = h + round((skill ? -5 : 5) * swing - 3 * windup + sin(phase * 2.6))
    // Ears and short cream horns.
    for (const side of [-1, 1]) {
      const a = 29 + side * 12
      const ear = head - 6 + round(3 * Math.max(0, sin(phase * 5 + side)) ** 5 - 2 * swing)
      e(a, ear, 4, 3, blue)
      r(a - 2, ear, 5, 2, coral)
      r(a - side * 4 - 2, head - 12, 5, 6, tan)
      r(a - side * 4 - 1, head - 13, 3, 6, cream)
      r(a - side * 4 - 1, head - 13, 2, 3, white)
    }
    e(29, head - 1, 11, 11, K)
    e(29, head - 1, 10, 10, cream)
    e(29, head - 2, 10, 9, white)
    e(24, head - 5, 5, 5, blue)
    e(22, head - 2, 3, 4, blue)
    e(26, head - 2, 2, 4, white)
    r(28, head - 12, 4, 4, white)
    r(29, head - 13, 2, 2, white)
    eye(25, head - 2)
    eye(36, head - 2, true)
    r(21, head + 1, 4, 2, coral)
    e(31, head + 5, 8, 5, ruby)
    e(31, head + 5, 7, 4, '#fb897c')
    e(31, head + 4, 7, 3, '#ffb58f')
    for (const a of [29, 35]) r(a, head + 3, 2, 2, '#8f4547')
    r(26, head + 3, 2, 1, white)
  }

  function hen() {
    const distance = Math.min(Math.abs(p - 0.45), Math.abs(p - 0.65))
    const peck = skill && !cheer && !still && progress != null ? Math.max(0, 1 - distance / 0.1) : swing
    const h = 22 + (act ? round(2 * peck) : bob)
    for (const a of [17, 28]) {
      const foot = a === 17 ? 42 - round(4 * peck) : 42
      r(a, 35, 2, foot - 35, tan)
      r(a - 1, foot - 1, 6, 2, '#f78c2a')
      r(a, foot - 1, 4, 1, gold)
    }
    e(13, h + 2, 4, 4, cream)
    for (let i = 0; i < 3; i++) {
      const a = 6 + i * 3,
        b = h + 1 - i * 3 + wave - round(6 * peck)
      l(a, b, 16, h + 7, K, 4)
      l(a, b, 16, h + 6, cream, 3)
      l(a, b, 16, h + 5, white, 2)
    }
    e(22, h + 7, 13, 10, '#d5a691')
    e(22, h + 6, 13, 9, cream)
    e(23, h + 5, 12, 8, white)
    const flap = act ? peck : Math.max(0, sin(phase * 4.6)) ** 4 * 0.57
    const wing = h + 7 - round(8 * flap)
    const shoulder = 16 - round(4 * flap)
    e(shoulder, wing, 6, 5, '#c09081')
    e(shoulder, wing - 1, 6, 5, cream)
    e(shoulder, wing - 2, 5, 4, white)
    r(shoulder - 2, wing - 1, 3, 1, cream)
    r(shoulder + 1, wing, 2, 1, cream)
    e(28, h + 6, 8, 4, teal)
    e(28, h + 5, 8, 3, jade)
    r(23, h + 6, 7, 1, mint)
    e(31, h + 9, 2, 2, gold)
    d(31, h + 8, white)
    const reach = act ? round(5 * peck) - 2 : round(sin(phase * 4.6))
    const head = h + (act ? round(6 * peck - 2) : wave)
    e(28 + reach, head - 2, 10, 9, '#d5a691')
    e(28 + reach, head - 3, 10, 9, cream)
    e(29 + reach, head - 3, 9, 8, white)
    for (const a of [24, 32, 28]) {
      const b = head - (a === 28 ? 14 : 12)
      e(a + reach, b, 3, 3, ruby)
      e(a + reach, b - 1, 2, 2, red)
      r(a - 1 + reach, b - 2, 2, 1, '#ffb9a0')
    }
    r(23 + reach, head - 11, 10, 2, red)
    eye(29 + reach, head - 3)
    r(23 + reach, head - 1, 4, 2, coral)
    e(35 + reach, head + 4, 2, 3, ruby)
    r(34 + reach, head + 2, 2, 3, red)
    e(38 + reach, head, 4, 2, '#bf562a')
    r(35 + reach, head - 2, 6, 3, '#ff9325')
    r(35 + reach, head - 2, 5, 1, gold)
    r(35 + reach, head - 1, 2, 1, lemon)
  }

  function boots() {
    for (const a of [15, 26]) {
      const foot = 43 - (a === 15 ? round(4 * swing) : 0)
      r(a + 1, 34, 5, foot - 34, blue)
      r(a, foot - 4, 7, 5, '#773a35')
      r(a, foot - 2, 9, 3, '#773a35')
      r(a + 1, foot - 4, 5, 1, tan)
      r(a + 4, foot - 2, 4, 1, tan)
    }
  }

  function face(h, skin, hair) {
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
    if (cheer) {
      r(25, h + 2, 6, 2, ruby)
      r(26, h + 4, 4, 1, coral)
    } else {
      r(27, h + 3, 3, act ? 2 : 1, '#923d38')
      if (!act && !hurt && !down) d(30, h + 2, '#923d38')
    }
  }

  function specialist(shade, coat, trim, skin, hair) {
    const h = 21 + bob
    const knight = kind === 'knight'
    const archer = kind === 'archer'
    const baker = kind === 'baker'
    const engineer = kind === 'engineer'
    const metal = '#b7e0ef'
    boots()
    if (knight || archer) {
      const hem = h + 15 + round(2 * sin(phase * 3.1) - 8 * swing)
      l(18, h + 6, 6, hem, shade, 5)
      l(17, h + 10, 7, hem + 2, knight ? jade : coat, 4)
      l(7, hem + 3, 17, h + 15, gold)
    } else if (engineer) {
      r(8, h + 3, 9, 13, blue)
      r(9, h + 4, 7, 10, tan)
      r(9, h + 7, 8, 3, gold)
      r(10, h - 2, 4, 6, blue)
      r(9, h - 3, 6, 2, metal)
      if (!down) e(9 + wave, h - 7 + wave, 2, 2, white)
    }
    r(15, h + 5, 17, 12, shade)
    r(17, h + 6, 14, 9, coat)
    r(16, h + 13, 16, 2, baker ? red : shade)
    r(24, h + 13, 4, 2, gold)
    if (baker) {
      for (const a of [22, 28]) r(a, h + 10, 2, 2, ruby)
    } else if (knight) {
      for (const b of [h + 9, h + 11]) r(19, b, 11, 1, trim)
    } else l(18, h + 6, 27, h + 14, tan, 2)

    const arm = h + 10 - round(3 * swing) + round(sin(phase * 3.3))
    e(15, arm, 4, 5, shade)
    e(15, arm - 1, 3, 4, coat)
    r(13, arm - 3, 4, 2, trim)
    e(15, arm + 4, 3, 2, skin)
    r(13, arm + 2, 5, 1, knight ? gold : shade)
    e(24, h + 6, 9, 3, baker ? ruby : shade)
    r(18, h + 6, 13, 2, baker ? red : trim)
    if (knight) {
      // A tall streaming plume and winged, closed visor.
      const plume = h - 9 + round(3 * cos(phase * 4.4) - 4 * swing)
      l(24, h - 13, 7, plume, teal, 5)
      l(21, h - 14, 8, plume - 2, jade, 4)
      l(19, h - 14, 6, plume - 1, mint, 2)
      r(22, h - 16, 5, 5, gold)
      e(24, h - 3, 13, 11, shade)
      e(24, h - 5, 12, 9, metal)
      e(21, h - 8, 8, 5, white)
      e(27, h, 10, 7, blue)
      r(18, h - 3, 19, 7, K)
      eye(23, h, false, mint)
      eye(32, h, true, mint)
      r(25, h - 13, 3, 14, gold)
      r(26, h - 12, 1, 9, lemon)
      r(16, h - 6, 21, 2, coat)
      r(19, h - 5, 19, 1, white)
      for (let i = 0; i < 3; i++) l(15, h + 1 + i * 2, 6 + 2 * i, h - 7 + i * 4, white, 3)
      e(16, h + 1, 3, 3, gold)
      e(16, h + 1, 2, 2, jade)
    } else {
      if (archer) {
        e(22, h - 3, 14, 13, shade)
        const feather = h - 12 + round(2 * sin(phase * 5.2))
        l(13, h - 6, 5, feather, red, 3)
        l(15, h - 5, 6, feather + 1, coral)
      }
      face(h, skin, hair)
      if (baker) {
        // Scalloped toque and tied neckerchief.
        for (const a of [15, 32, 24]) {
          const b = h - (a === 24 ? 12 : 10)
          e(a, b, 6, 5, shade)
          e(a, b - 1, 5, 4, white)
        }
        r(13, h - 10, 22, 5, shade)
        r(14, h - 10, 20, 4, white)
        r(17, h - 10, 2, 3, cream)
        l(17, h + 6, 9, h + 7 + round(2 * cos(phase * 6)), ruby, 2)
        e(16, h + 7, 2, 2, red)
      } else if (engineer) {
        e(24, h - 10, 11, 6, tan)
        e(23, h - 11, 9, 4, coat)
        r(13, h - 11, 22, 4, shade)
        for (const a of [19, 30]) {
          e(a, h - 9, 5, 4, gold)
          e(a, h - 9, 4, 3, blue)
          e(a, h - 10, 3, 2, '#48cee0')
          r(a - 2, h - 11, 2, 2, white)
        }
      } else if (archer) {
        e(21, h - 10, 12, 6, coat)
        l(12, h - 7, 11, h + 3, coat, 5)
        l(11, h - 7, 27, h - 12, trim, 2)
        l(26, h - 12, 34, h - 7, trim, 2)
        e(13, h - 4, 2, 2, gold)
      } else {
        // Potion-maker's berry beret and tiny brass spectacles.
        e(22, h - 11, 13, 6, shade)
        e(21, h - 12, 12, 5, coat)
        r(14, h - 15, 8, 2, trim)
        star(15, h - 9)
        for (const a of [23, 32]) {
          r(a - 3, h - 3, 7, 1, gold)
          r(a - 3, h + 3, 7, 1, gold)
          for (const i of [-1, 1]) r(a + i * 3, h - 2, 1, 5, gold)
        }
        r(27, h - 1, 2, 1, gold)
      }
    }

    const u = knight ? 34 + round(swing) : 36 + round(4 * swing - windup)
    const v = h + 12 + wave - round((cheer ? 15 : skill && !knight ? 11 : 6) * swing)
    l(29, h + 9, u - 2, v - 1, shade, 4)
    l(30, h + 9, u - 2, v - 1, coat, 2)
    if (baker && !cheer) {
      e(u - 1, v - 4, 6, 4, '#ae5625')
      e(u - 1, v - 5, 6, 3, '#f6a53a')
      for (const a of [u - 4, u - 1, u + 2]) l(a, v - 7, a + 1, v - 5, cream)
      if (!down && !act) {
        const steam = Math.floor((phase * 6) % 7)
        r(40 + wave, v - 10 - steam, 2, 2, white)
        d(40, v - 11 - steam, cream)
      }
    } else if (baker) {
      // Raise a baking tray to catch the tossed loaf.
      r(u - 7, v - 4, 14, 2, blue)
      r(u - 7, v - 5, 14, 1, metal)
    } else if (archer) {
      const grip = 38 + round(3 * swing)
      const pull = round(10 * windup)
      for (const side of [-1, 1]) {
        const tip = v + side * (down ? 7 : 10)
        l(grip - 4, tip, grip - 4 - pull, v, cream)
        l(grip - 4, tip, grip + 1, v + side * 5, tan, 2)
        l(grip + 1, v + side * 5, grip + 1, v, gold, 2)
      }
      if (act && !cheer && p < release) {
        for (const b of skill ? [v - 2, v + 1] : [v]) {
          r(grip - 5 - pull, b, 10 + pull, 1, gold)
          r(grip + 3, b - 1, 2, 3, lemon)
        }
      }
    } else if (engineer) {
      for (let i = 0; i < 6; i++) {
        const angle = phase * 2 + (i * PI) / 3 + swing * PI
        r(u - 1 + cos(angle) * 4, v - 6 + sin(angle) * 4, 3, 3, gold)
      }
      e(u, v - 5, 4, 4, tan)
      e(u, v - 5, 3, 3, gold)
      e(u, v - 5, 2, 2, blue)
      d(u, v - 5, skill ? mint : white)
    } else if (knight) {
      const tip = 40 + round(4 * swing - 4 * windup)
      const height = v - 15 + (cheer ? 0 : round((skill ? 19 : 12) * swing))
      l(u - 1, v, tip - 1, height, shade, 3)
      l(u, v - 1, tip, height - 1, white, 2)
      l(u, v, tip - 1, height, mint)
      r(u - 2, v - 2, 6, 2, gold)
    } else {
      r(u - 2, v - 11, 5, 7, metal)
      r(u - 1, v - 12, 3, 3, tan)
      e(u, v - 4, 5, 4, metal)
      e(u, v - 4, 4, 3, skill ? '#fa5d94' : '#76d431')
      r(u - 3, v - 6, 2, 2, white)
      const bubble = Math.floor((phase * 5) % 6)
      r(u + wave, v - 3 - bubble, 2, 2, lemon)
    }
    e(u, v, 2, 2, skin)
    r(u - 1, v - 1, 2, 1, cream)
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
    boots()
    if (mage) {
      const hem = h + 15 + round(2 * sin(phase * 3) - 6 * swing)
      l(19, h + 6, 7, hem, shade, 4)
      l(18, h + 10, 8, hem + 2, coat, 3)
      l(8, hem + 2, 15, h + 15, gold)
    } else if (farmer) {
      // Scarf tails follow the farmer's throwing arm.
      const scarf = h + 7 + round(2 * cos(phase * 5) - 3 * swing)
      l(18, h + 7, 8, scarf, ruby, 3)
      l(18, h + 7, 6, scarf - 2, red, 2)
      r(8, scarf - 2, 2, 1, coral)
    }
    // The pumpkin rolls low, the spells cast overhead, and the villager lunges forward.
    const lift = skill ? (bee ? 12 : 17) : farmer ? 2 : mage ? 10 : 6
    const hand = h + 13 + wave - round(lift * swing)
    const reach = 34 + round(7 * swing - 3 * windup)
    l(28, h + 9, reach - 2, hand, shade, 5)
    l(29, h + 9, reach - 2, hand, coat, 2)
    e(reach, hand, 2, 2, skin)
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
    const near = 16 + round(sin(phase * 3) - 3 * swing)
    const elbow = h + 10 + round(cos(phase * 3) - (cheer ? 14 : skill ? 5 : 2) * swing)
    e(near, elbow, 4, 5, shade)
    e(near, elbow - 1, 3, 4, farmer ? red : coat)
    r(near - 2, elbow - 2, 3, 2, farmer ? coral : light)
    e(near, elbow + 4, 3, 2, K)
    r(near - 2, elbow + 3, 5, 3, skin)
    r(near, elbow + 3, 2, 1, bee ? tan : cream)
    r(18, h + 5, 14, 4, farmer ? red : shade)
    r(20, h + 6, 10, 2, farmer ? coral : light)
    if (!bee) {
      if (!farmer && !mage) {
        const pony = h - 3 + round(2 * sin(phase * 4 - 1) - 5 * swing)
        e(11, pony, 6, 8, K)
        e(10, pony - 1, 5, 6, hair)
        r(6, pony - 4, 4, 2, '#ef9560')
        r(11, h - 9, 5, 4, red)
      }
      face(h, skin, hair)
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
        if (!down) star(40 + round(2 * sin(phase * 3)), h + 7 + 2 * wave - round((skill ? 9 : 5) * swing))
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
        if (skill || (act && progress == null)) star(40, hand - 5)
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
        const a = 8 + round(2 * sin(phase * 3))
        const b = h + 1 + round(4 * sin(phase * 5) - 7 * swing)
        const flutter = 1 + round(sin(phase * 22))
        e(a - 2, b - 2 - flutter, 2, 1 + flutter, '#b4ffff')
        e(a, b, 4, 2, gold)
        r(a - 2, b - 2, 2, 5, K)
        d(a + 2, b - 1, K)
      }
    }
  }

  if (kind === 'cow') calf()
  else if (kind === 'chicken') hen()
  else if (kind === 'cat') gingerCat()
  else if (kind === 'sheep') sheep()
  else if (kind === 'dragon') cloudDragon()
  else if (kind === 'baker') specialist('#d7ab93', white, cream, '#ffbd83', '#753538')
  else if (kind === 'archer') specialist('#22564e', '#459144', '#a6eb60', '#ffca89', '#bc5533')
  else if (kind === 'engineer') specialist(blue, '#f68b2e', gold, '#df905d', '#632f31')
  else if (kind === 'knight') specialist('#366791', '#73aece', mint, '#b7e0ef')
  else if (kind === 'alchemist') specialist('#7c316b', '#d54594', '#ff8ec7', '#ffd6a0', '#743669')
  else resident()
  if (hurt) star(8, 8 + wave)
  ctx.save()
  ctx.translate(round(x) - 24 + (hurt ? -1 : round(swing)), round(y) - 24)
  draw(ctx)
  ctx.restore()
}
