// Invaders use the same pixel grid and outline as the ranch animals.
function drawInvader(ctx, kind, x, y, t = 0, pose = 'idle', progress, move = 'attack') {
  const { r, d, e, l, draw, K } = ranchTile(48, 48)
  const { sin, cos, round, PI } = Math
  const act = pose === 'act',
    hurt = pose === 'hurt',
    down = pose === 'down',
    quake = act && move === 'quake',
    heal = act && move === 'heal'
  const still = down || motionPreference.matches
  if (still) t = 0
  const release = quake ? 0.54 : 0.34
  const p = act ? (still || progress == null ? release : progress) : 0
  const swing = sin((PI / 2) * (p < release ? p / release : (1 - p) / (1 - release))) ** 2
  const windup = p < release ? sin((PI * p) / release) ** 2 : 0
  const phase = t + {
    scout: 0.1, slime: 1.8, captain: 3.1, medic: 0.9,
    leech: 1.3, frost: 2.1, prism: 2.8, spore: 1.6,
    drill: 0.8, wisp: 2.5, regent: 3.4, titan: 0.4,
  }[kind]
  const bob = still ? 0 : round(sin(phase * 3.7))
  const wave = still ? 0 : round(2 * sin(phase * 5))
  const blink = !act && !still && phase % 3.9 < 0.14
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
    const h = 18 + bob + round(2 * windup - swing)
    const scarf = 23 + wave + round(2 * cos(phase * 7) - 5 * swing)
    l(27, 27, 40, scarf, '#a02b58', 5)
    l(28, 27, 41, scarf - 1, '#ff5c44', 3)
    r(38, scarf, 4, 1, gold)
    e(34, 33, 5, 6, blue)
    r(34, 28, 4, 7, '#7bcaff')
    r(35, 29, 2, 3, white)
    r(33, 36, 6, 3, dark)
    if (!down) {
      const flame = 3 + round(1.5 * sin(phase * 17) + swing)
      e(36, 40, 2, flame, '#16bac9')
      r(35, 39, 3, flame, mint)
      r(36, 39, 1, flame, white)
    }
    for (const i of [-1, 1]) {
      const foot = 23 + i * (5 + round(2 * swing)),
        floor = 39 + i * wave - round(3 * swing)
      e(foot, floor, 4, 3, blue)
      r(foot - 4, floor - 1, 5, 2, '#8fc9ff')
      r(foot - 4, floor + 1, 8, 1, dark)
      const bulb = 23 + i * (10 + wave) + round(4 * swing),
        tip = 6 + i * bob + round(2 * sin(phase * 6 + i) + 2 * swing)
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
      const hand = 23 + 10 * i - round((i < 0 ? 6 : -4) * swing)
      const lift = 31 + wave * i - round((i < 0 ? 5 : -3) * swing)
      l(23 + 7 * i, 31, hand, lift, blue, 3)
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
    const squash = round(sin(phase * 4) + 4 * swing - 2 * windup)
    const h = 23 + Math.max(-3, squash)
    for (const [u, v, size] of [
      [9 + wave, 13 - wave - round(6 * swing), 2],
      [38 - wave, 9 + wave + round(4 * swing), 3],
      [33 - wave, 4 + bob, 1],
    ]) {
      e(u, v, size, size, sea)
      d(u - 1, v - 1, white)
    }
    e(24, 33 + bob, 18 + round(squash / 2), 8, deep)
    for (let i = 0; i < 4; i++) {
      const u = 10 + 9 * i + round((i - 1.5) * swing),
        v = 37 + (down ? 0 : round(2 * sin(phase * 5 + i * 1.7)))
      e(u, v, 6, 5, deep)
      e(u, v - 2, 5, 4, sea)
      r(u - 3, v + 2, 5, 1, '#939aff')
    }
    e(24, h, 15 + squash, 14, deep)
    e(22, h, 14 + squash, 14, sea)
    e(22, h - 3, 13 + squash, 11, aqua)
    e(24, h - 10, 7, 6, aqua)
    const crest = 27 + wave - round(7 * swing)
    e(crest, h - 14, 4, 4, aqua)
    r(crest - 2, h - 17, 4, 2, '#c2fff3')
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
    const gaze = 19 + round(1.5 * sin(phase * 2.6) - swing)
    if (!hurt && !down && !blink) {
      e(gaze, h, 6, 7, '#eb4266')
      e(gaze, h - 1, 6, 5, '#9d356d')
      e(gaze, h + 4, 4, 2, '#ff8b51')
    }
    eye(gaze - 1, h - 1, 4, pink)
    mouth(20, h + 11)
  } else if (kind === 'captain') {
    // Admiral's cap, curled tentacles and a high scarlet collar.
    const plum = '#664098',
      violet = '#a96aed',
      lilac = '#e9a0ff'
    const h = 21 + bob + round((quake ? 5 : 2) * swing - windup)
    const cape = 36 + wave - round(8 * swing)
    e(29, 33, 12, 7, '#9c285b')
    l(29, 28, 42, cape, '#ec3f5b', 3)
    l(32, 32, 40, cape + 1, '#ff896e', 2)
    for (let i = 0; i < 4; i++) {
      const side = i < 2 ? -1 : 1
      const u = 10 + i * 8 + round(cos(phase * 4 + i) + side * 2 * swing),
        v = 37 + round(sin(phase * 4 + i) * 2 + (quake ? 2 : -1) * swing)
      e(u, v, 4, 4, plum)
      e(u, v - 2, 3, 4, violet)
      e(u + 3 * side, v - 2, 2, 2, violet)
      r(u - 1, v + 1, 3, 1, lilac)
    }
    e(22, 31, 11, 6, dark)
    r(17, 33, 11, 2, amber)
    r(18, 33, 6, 1, gold)
    for (const i of [-1, 1]) {
      const u = 23 + i * (13 + round(3 * swing))
      const v = 26 + (quake ? round(7 * swing - 9 * windup) : wave * i + round(i * 6 * swing))
      l(23 + i * 9, 31, u, v + 1, plum, 3)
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
      const curl = v + 1 + round(sin(phase * 5 + i) - 2 * swing)
      l(20, v, 20 + i * 7, v + 3, plum, 3)
      l(20, v - 1, 20 + i * 7, curl + 1, lilac, 2)
      e(20 + i * 8, curl, 2, 2, lilac)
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
  } else if (kind === 'leech') {
    // Scalloped wings snap up as the heart swells.
    const plum = '#542866', violet = '#9152c6', orchid = '#ce83ef'
    const h = 21 + bob + round(2 * windup - 2 * swing)
    const flap = down ? 11 : round(6 * sin(phase * 9) - 8 * swing)
    for (const i of [-1, 1]) {
      const u = 24 + 21 * i, v = h + flap
      for (let j = 0; j < 11; j++) {
        const top = v - 2 + round(j * (6 - flap) / 10 - 2 * sin(j * PI / 10))
        const scallop = round(3 * Math.abs(sin(j * PI / 5)))
        const x = u - j * i
        r(x, top, 1, 10 - scallop, plum)
        r(x, top + 1, 1, 7 - scallop, '#c44284')
        r(x, top, 1, 2, orchid)
      }
      l(u - 5 * i, v - 1 - round(flap / 2), u - 5 * i, v + 7 - round(flap / 2), violet)
      const ear = 24 + (11 + bob) * i, tip = h - 15 + i * wave
      l(22 + i * 8, h - 4, ear - 2, tip, plum, 5)
      l(24 + i * 8, h - 4, ear, tip + 1, pink, 2)
      d(ear, tip, orchid)
      e(24 + 5 * i, h + 17, 3, 2, plum)
      r(22 + 5 * i, h + 16, 4, 1, orchid)
    }
    e(24, h + 10, 10, 7, plum)
    e(24, h, 13, 10, plum)
    e(23, h - 1, 12, 9, violet)
    e(21, h - 5, 9, 4, orchid)
    r(16, h - 8, 5, 1, white)
    eye(15, h - 1, 2, pink)
    eye(27, h - 1, 3, pink)
    r(19, h, 4, 2, pink)
    e(21, h + 4, 5, act ? 3 : 2, dark)
    r(19, h + 5, 4, act ? 2 : 1, pink)
    for (const i of [-1, 1]) {
      r(20 + i * 3, h + 3, 2, 2, white)
      d(21 + i * 3, h + 5, white)
    }
    const beat = round(2 * swing + Math.max(0, sin(8 * phase)))
    const v = h + 11
    for (let j = 0; j < 5 + beat; j++) {
      const w = 5 + beat - j
      r(23 - w, v + j, 2 * w + 1, 1, j < 3 ? '#ff274d' : '#ba184c')
    }
    for (const i of [-1, 1]) e(23 + (3 + beat) * i, v - 1, 2, 2, '#ff274d')
    r(22, v - 2, 3, 2, plum)
    d(23, v, plum)
    r(19 - beat, v - 2, 2, 1, white)
  } else if (kind === 'frost') {
    // Snow owl with an ice crest and layered flight feathers.
    const ice = '#acf6ff', sky = '#56c9f4', cobalt = '#3273bf'
    const h = 20 + bob + round(2 * windup - swing)
    const flap = down ? 4 : round(3 * sin(phase * 6) - 13 * swing)
    for (const i of [-1, 1]) {
      const u = 23 + 6 * i, v = 39 + bob - round(3 * swing)
      e(u, v, 4, 3, amber)
      r(u - 3, v - 1, 7, 2, gold)
      for (let j = 0; j < 3; j++) {
        const tip = 22 + (18 - j * 2) * i
        const y = 24 + 4 * j + flap
        l(22 + 9 * i, 28, tip, y, cobalt, 5)
        l(22 + 9 * i, 27, tip, y - 1, sky, 4)
        l(22 + 11 * i, 26, tip, y - 1, ice, 2)
        d(tip + 1, y - 1, white)
      }
    }
    e(24, 31 + bob, 12, 9, cobalt)
    e(23, 30 + bob, 11, 9, ice)
    e(22, 30 + bob, 9, 8, white)
    for (const u of [17, 22, 27]) {
      const v = 33 + bob + (u === 22 ? 2 : 0)
      r(u - 1, v, 3, 1, sky)
      d(u, v + 1, cobalt)
    }
    for (const i of [-1, 1]) {
      const u = 24 + i * 13
      for (let j = 0; j < 9; j++) {
        const v = h - 14 + j + i * bob
        r(i < 0 ? u : u - j, v, j + 1, 1, cobalt)
        if (j > 2) r(i < 0 ? u + 1 : u - j, v, j, 1, ice)
      }
    }
    e(24, h, 15, 11, cobalt)
    e(23, h - 1, 14, 11, sky)
    for (const i of [-1, 1]) {
      const u = 22 + 6 * i
      e(u, h + 1, 7, 8, white)
      e(u, h + 1, 5, 5, '#ffb42d')
      e(u, h, 5, 4, lemon)
      eye(u - 1, h, 3, sky)
      l(21, h - 5, u + 4 * i, h - 9 + bob * i, cobalt, 2)
      l(21, h - 6, u + 4 * i, h - 10 + bob * i, white, 2)
    }
    for (let j = 0; j < 3; j++) r(19 + j, h + j * 2, 5 - 2 * j, 2, j ? amber : gold)
    star(22, h - 9, ice)
    if (act) for (const i of [-1, 1]) star(24 + 17 * i, 10 + i * wave, mint)
  } else if (kind === 'prism') {
    // A brilliant-cut gold prism, flanked by a dancing pair of spectral shards.
    const rays = ['#ff5a88', '#ffad41', lemon, '#54f0a7', '#5bc9ff', '#b172ff']
    const h = 21 + 2 * bob + round(2 * windup - swing)
    const spread = round(2 * swing)
    for (const i of [-1, 1]) {
      const u = 24 + i * (17 + spread), v = h + wave * i
      for (let j = -9; j <= 9; j++) {
        const w = round(3 - Math.abs(j) / 3)
        r(u - w, v + j, 1 + 2 * w, 1, rays[Math.floor((j + 9) * 6 / 19)])
        d(u - w, v + j, white)
      }
    }
    for (let j = -15; j <= 20; j++) {
      const w = j < -5 ? j + 16 : 11 - round((j + 5) * 11 / 25)
      const facet = round(w * 0.48)
      r(24 - w, h + j, w * 2 + 1, 1, j < -5 ? gold : amber)
      r(24 - w, h + j, w, 1, j < -5 ? white : lemon)
      r(24 - facet, h + j, facet * 2 + 1, 1, j < -5 ? lemon : gold)
    }
    r(14, h - 5, 21, 1, white)
    e(23, h, 10, 9, '#953c55')
    e(22, h, 9, 8, white)
    const u = 21 + round(sin(phase * 3) - swing)
    if (!down && !blink && !hurt) {
      e(u, h, 7, 7, '#5348c7')
      e(u, h - 1, 6, 6, act ? pink : mint)
    }
    eye(u, h, 4 - spread, blue)
    star(29, h - 7 + wave, lemon)
  } else if (kind === 'spore') {
    // A springy cap shakes off a cloud of pollen.
    const red = '#f1374a', wine = '#9c2754', coral = '#ff7961'
    const leaf = '#69d363', lime = '#d4fc5c', moss = '#278371'
    const hop = round(3 * swing)
    const h = Math.max(26, 29 + bob + round(3 * windup) - hop)
    for (const i of [-1, 1]) {
      const u = 24 + i * 7, v = 39 + i * bob - hop
      e(u, v, 6, 3, moss)
      e(u - 1, v - 1, 5, 2, leaf)
      r(u - 4, v - 2, 4, 1, lime)
      const hand = 24 + i * (13 + round(3 * swing))
      const lift = h + 5 + wave * i - round(5 * swing)
      l(u, h + 3, hand, lift, moss, 3)
      e(hand, lift, 3, 3, moss)
      e(hand, lift - 1, 3, 2, leaf)
      r(hand - 1, lift - 2, 2, 1, lime)
    }
    e(24, h + 1, 11, 9, moss)
    e(23, h + 1, 10, 8, leaf)
    e(21, h, 9, 8, '#f4ffc7')
    eye(15, h, 2, moss)
    eye(26, h, 2, moss)
    r(12, h + 3, 3, 1, pink)
    r(27, h + 3, 3, 1, pink)
    mouth(20, h + 4)
    const cap = Math.max(15, h - 11 + bob), w = 18 + round(2 * windup)
    e(24, cap, w, 8, wine)
    e(24, cap + 4, w - 2, 4, '#e38962')
    for (let j = -3; j <= 3; j++) l(24 + j * 4, cap + 4, 24 + j * 5, cap + 6, gold)
    e(24, cap - 1, w, 7, wine)
    e(24, cap - 4, w - 4, 10, red)
    e(23, cap - 2, w, 6, red)
    e(22, cap - 9, 10, 4, coral)
    r(18, cap - 13, 6, 1, white)
    for (const [a, b, radius] of [[10, -2, 2], [17, -7, 3], [26, -1, 4], [33, -8, 2], [38, 0, 2]]) {
      e(a, cap + b, radius, radius, '#ffb78e')
      e(a, cap + b - 1, radius, radius - 1, white)
    }
    if (!down) for (let j = 0; j < 5; j++) {
      const i = j % 2 ? 1 : -1
      const u = 24 + i * (18 + round(2 * cos(phase * 4 + j)))
      const v = 6 + j * 6 + round(2 * sin(phase * 5 + j) - j * swing)
      e(u, v, 1 + (j % 2), 1 + (j % 2), leaf)
      r(u - 1, v - 1, 2, 2, lime)
      d(u, v - 1, white)
    }
  } else if (kind === 'drill') {
    // Both augers telescope out of their cuffs. The helical grooves pick up speed.
    const orange = '#ff871f', rust = '#b54429', steel = '#a9bed4', iron = '#4e4773'
    const h = 22 + bob + round(windup + 2 * swing)
    for (const i of [-1, 1]) {
      const u = 24 + 7 * i
      e(u, 40, 6, 3, dark)
      e(u, 39, 5, 2, rust)
      r(u - 3, 38, 7, 1, orange)
    }
    e(24, 33, 12, 7, iron)
    e(23, 33, 11, 5, orange)
    r(16, 35, 15, 3, rust)
    r(20, 34, 5, 4, gold)
    e(23, h, 14, 10, '#593450')
    e(22, h - 1, 13, 9, '#925055')
    e(20, h + 5, 8, 5, '#ffe5c9')
    for (const u of [15, 27]) {
      e(u, h - 1, 5, 5, dark)
      e(u, h - 1, 4, 4, '#87eaf1')
      eye(u - 1, h - 1, 2, mint)
    }
    e(19, h + 2, 4, 3, '#bd3565')
    e(18, h + 1, 3, 2, pink)
    r(16, h, 3, 1, white)
    r(17, h + 6, 5, 2, white)
    d(19, h + 7, amber)
    e(24, h - 9, 14, 8, rust)
    e(23, h - 10, 13, 7, orange)
    r(17, h - 17, 10, 1, gold)
    r(16, h - 16, 5, 1, lemon)
    r(8, h - 8, 31, 3, rust)
    r(7, h - 9, 31, 2, gold)
    e(19, h - 11, 5, 5, iron)
    e(19, h - 11, 4, 4, gold)
    e(18, h - 12, 3, 3, lemon)
    if (act) star(18, h - 12, white)
    else r(16, h - 13, 3, 2, white)
    for (const i of [-1, 1]) {
      const u = 25 + i * 14 + round(i * swing)
      const v = 34 + i * wave - round(4 * swing)
      e(u, v, 6, 6, rust)
      e(u, v - 1, 6, 5, orange)
      r(u - 1, v - 5, 5, 2, gold)
      const length = 11 + round(5 * swing)
      const spin = round(phase * 7 + p * 28)
      for (let j = 0; j < length; j++) {
        const w = 5 - round(5 * j / length)
        const y = v - j, x = u - round(j * (0.12 + 0.17 * swing))
        r(x - w, y, 2 * w + 1, 1, iron)
        for (let k = -w; k < w; k++) {
          const ridge = (j + round(k / 2) + spin) % 4
          if (ridge !== 0) d(x + k, y, ridge === 1 ? white : steel)
        }
      }
    }
  } else if (kind === 'wisp') {
    // A tiny fox stokes the flame inside a swinging festival lantern.
    const red = '#e73832', wine = '#962741', fire = '#ff8c24', cream = '#fff9ce'
    const h = 25 + bob, u = 24 + bob
    e(u, h - 17, 5, 5, wine)
    e(u, h - 17, 4, 4, gold)
    e(u, h - 17, 3, 3, undefined) // Open center of the handle.
    const tassel = u + wave
    l(u - 1, h + 11, tassel - 1, h + 15, gold, 3)
    r(tassel - 2, h + 15, 5, 3, red)
    r(tassel - 1, h + 15, 2, 3, gold)
    e(u, h, 17, 14, wine)
    e(u, h - 1, 16, 13, red)
    e(u, h, 14, 12, '#742143')
    for (const i of [-1, 1]) {
      const x = u + i * 15
      l(x, h - 6, x, h + 6, gold)
      r(x - 1, h - 3, 2, 5, lemon)
      const v = h + 12 * i - 1
      r(u - 10, v, 21, 4, wine)
      r(u - 9, v, 19, 2, gold)
      r(u - 6, v, 8, 1, lemon)
    }
    const lift = round(4 * swing)
    if (!down) for (const i of [-1, 1]) {
      const x = u + i * 18
      const top = h - 7 + i * wave - 2 * lift
      const size = 1 + round(swing)
      e(x, top, size, size + lift, red)
      e(x, top + 1, size, size, gold)
      d(x, top + 1, white)
      d(x - i, top - 2 - lift, red)
    }
    const v = h + 1 - lift
    for (let j = -2; j <= 2; j++) {
      const x = u + j * 5
      const tip = v - 9 + round(2 * sin(phase * 10 + 2 * j)) - (j === 0 ? 4 : 0)
      l(x - 3, h + 3, x - 1 + wave, tip, red, 5)
      l(x - 1, h + 3, x + wave, tip + 2, fire, 3)
      l(x, h + 4, x + wave, tip + 5, gold, 2)
    }
    e(u, h + 4, 11, 7, fire)
    e(u, h + 4, 8, 6, gold)
    e(u, h + 5, 6, 5, cream)
    for (const i of [-1, 1]) {
      const ear = u + i * (9 + bob)
      for (let j = 0; j < 8; j++) {
        const y = v - 11 + j
        r(i < 0 ? ear : ear - j, y, j + 1, 2, cream)
        if (j > 2) r(ear - i - 1, y, 2, 1, red)
      }
    }
    e(u, v, 10, 7, gold)
    e(u, v - 2, 9, 5, '#ffb028')
    for (const i of [-1, 1]) {
      e(u + 5 * i, v + 3, 6, 3, cream)
      eye(u + 5 * i - 1, v - 1, 2, gold)
      r(u + 7 * i - 1, v + 3, 3, 1, red)
    }
    r(u - 2, v + 2, 3, 2, dark)
    if (act) mouth(u - 1, v + 5)
    else d(u - 1, v + 4, dark)
  } else if (kind === 'regent') {
    // The queen draws two orbiting moons into an eclipse above her crown.
    const purple = '#573991', iris = '#9062d0', dusk = '#30285e', ivory = '#fff3ae'
    const eclipse = move === 'eclipse'
    const h = 22 + bob + round(2 * windup - 2 * swing)
    const shift = round(5 * swing)
    function moon(side, front) {
      const angle = phase * 2.6 + (side < 0 ? PI : 0)
      if ((sin(angle) >= 0) !== front) return
      const rise = eclipse ? swing : 0
      const u = 24 + round((18 * cos(angle) - side * swing) * (1 - rise))
      const v = 26 + round((8 * sin(angle) + 4 * cos(angle)) * (1 - rise) - 19 * rise)
      e(u, v, 3, 3, amber)
      e(u, v - 1, 3, 3, ivory)
      r(u - 2, v - 3, 3, 1, white)
      d(u + 1, v, gold)
    }
    moon(-1, false)
    moon(1, false)
    for (const i of [-1, 1]) {
      const u = 24 + 11 * i
      const tip = u + 3 * i + wave
      l(u - 3, h - 6, tip - 3, 31 - shift, dusk, 7)
      l(u - 2, h - 4, tip - 2, 31 - shift, purple, 5)
      l(u, h + 2, tip, 31 - shift, iris, 2)
      e(tip, 34 - shift, 4, 3, dusk)
      r(tip - 1, 34 - shift, 4, 1, iris)
    }
    e(24, 39 + bob, 13, 4, dusk)
    e(24, 37 + bob, 12, 4, ivory)
    e(24, 36 + bob, 12, 4, purple)
    e(24, 33 + bob, 9, 7, dusk)
    for (const i of [-1, 1]) {
      const v = h + 11 + i * bob - (eclipse || i < 0 ? 2 * shift : 0)
      const u = 24 + i * (11 + shift)
      l(22 + 7 * i, h + 8, u - 2, v - 2, iris, 5)
      e(u, v, 4, 3, gold)
      e(u, v - 1, 4, 2, ivory)
      e(u, v - 2, 3, 2, '#e7d0ff')
      d(24 + i * 6, 37 + bob, ivory)
    }
    e(24, h - 1, 14, 12, dusk)
    e(23, h - 2, 13, 11, purple)
    e(21, h + 1, 11, 8, '#b59bef')
    e(21, h + 1, 10, 7, '#e7d0ff')
    for (const i of [-1, 1]) {
      const u = 21 + 6 * i
      eye(u, h + 1, 2, gold)
      r(u - 2, h - 2, 5, 1, dark)
      d(u + i * 3, h - 3, dark)
      r(u - 1, h + 4, 3, 1, pink)
      l(20, h - 4, 20 + i * 10, h - 8, purple, 3)
      l(21, h - 7, 21 + i * 8, h - 10, iris, 2)
      const tip = 22 + i * 11
      l(21, h - 6, tip, h - 9, amber, 3)
      l(21, h - 7, tip, h - 10, ivory, 2)
      l(tip, h - 9, tip + i * 2, h - 13, gold, 2)
      d(tip + i * 2, h - 13, white)
    }
    r(19, h + 5, 3, 1, '#9d426e')
    star(22, h + 11, gold)
    star(22, h - 5, ivory)
    const crest = Math.max(7, h - 14)
    e(22, crest, 6, 6, gold)
    e(21, crest, 6, 5, ivory)
    e(22, crest - 2, 5, 5, undefined) // Cut the crescent out against the sky.
    e(22, crest - 2, 2, 2, '#ba6cf4')
    d(21, crest - 3, white)
    moon(-1, true)
    moon(1, true)
    if (eclipse && swing > 0.65) {
      e(24, 8, 7, 7, ivory)
      e(24, 8, 6, 6, '#241d4c')
      star(19, 5, gold)
    }
  } else if (kind === 'titan') {
    // Twin launch racks rise above a heavy, spring-mounted cannon.
    const red = '#e32443', wine = '#8a2444', coral = '#ff7360', steel = '#8598b7'
    const barrage = move === 'barrage'
    const h = 21 + bob + round(2 * windup - swing)
    const lift = round(5 * swing)
    for (const i of [-1, 1]) {
      const u = 24 + i * 9
      r(u - 4, 32, 9, 8, dark)
      r(u - 3, 35, 7, 4, steel)
      r(u - 6, 39, 13, 4, dark)
      e(u - 1, 39, 6, 3, wine)
      r(u - 6, 38, 11, 3, red)
      r(u - 5, 38, 8, 1, coral)
      r(u - 5, 41, 5, 1, gold)
      const x = 24 + i * 15
      const y = 16 + bob * i - (barrage ? lift : 0)
      r(x - 7, y - 8, 15, 17, wine)
      r(x - 6, y - 9, 13, 2, coral)
      r(x - 7, y - 7, 14, 14, red)
      r(x - 6, y - 6, 12, 12, dark)
      for (let j = 0; j < 4; j++) {
        const a = x - 3 + 6 * (j % 2), b = y - 3 + (j > 1 ? 6 : 0)
        const lit = barrage && swing > 0.45
        e(a, b, 2, 2, lit ? gold : steel)
        e(a, b, 1, 1, lit ? white : red)
        d(a, b - 1, lit ? white : coral)
      }
      r(x - 5, y + 6, 10, 1, gold)
      if (!down) r(x - 1 + i * wave, y + 6, 3, 1, white)
      if (barrage && swing > 0.75) star(x, y, lemon)
    }
    e(24, 30, 14, 8, dark)
    e(23, 30, 13, 7, wine)
    e(22, 29, 12, 6, red)
    r(17, 30, 11, 7, dark)
    const vent = down ? -1 : 1 + round(sin(phase * 6))
    for (let j = 0; j < 3; j++) r(18, 31 + 2 * j, 9, 1, j === vent ? gold : steel)
    e(23, h - 5, 9, 10, wine)
    r(14, h - 11, 19, 14, wine)
    r(14, h - 11, 18, 10, red)
    e(22, h - 10, 8, 5, red)
    r(16, h - 13, 11, 2, coral)
    r(20, h - 15, 4, 8, gold)
    r(20, h - 14, 2, 5, lemon)
    r(14, h - 7, 17, 8, dark)
    r(14, h - 7, 17, 1, steel)
    for (const i of [-1, 1]) {
      const u = 22 + i * 4
      if (hurt || down || blink) r(u - 2, h - 3, 5, 1, steel)
      else {
        l(u - 2 * i, h - 3, u + 2 * i, h - 5, mint, 2)
        r(u - 1, h - 4, 3, 1, white)
      }
      r(21 + 9 * i, h - 4, 3, 6, steel)
      r(21 + 9 * i, h - 4, 3, 2, gold)
    }
    r(17, h + 1, 11, 3, red)
    r(19, h + 1, 7, 2, gold)
    for (const i of [-1, 1]) {
      const fire = i < 0 && !barrage
      const u = 24 + i * 14 - (fire ? round(2 * swing) : 0)
      const v = 30 + i * bob - (fire ? lift : 0)
      e(u + 1, v, 7, 7, wine)
      e(u, v - 1, 7, 6, red)
      r(u - 4, v - 6, 7, 2, coral)
      e(u - 1, v + 1, 6, 6, dark)
      e(u - 2, v, 5, 5, steel)
      e(u - 2, v, 4, 4, dark)
      e(u - 2, v, 2, 2, fire && act ? gold : amber)
      if (!down && wave * i > 0) e(u - 2, v, 1, 1, lemon)
      if (fire && swing > 0.5) star(u - 2, v, lemon)
    }
  } else {
    // Winged healer with a floating halo and a tiny heart brooch.
    const rose = '#c63c7a',
      peach = '#ffb5b7',
      cream = '#fff3dc'
    const h = 22 + bob + round((heal ? -2 : 2) * swing)
    const flap = round(4 * sin(phase * 9) - (heal ? 6 : 3) * swing)
    for (const i of [-1, 1]) {
      const u = 24 + i * 13
      for (let j = 0; j < 3; j++) {
        const v = h + 5 + j * 3 + flap
        l(u, 33, u + i * (6 - j), v, '#64b5d7', 3)
        l(u, 31, u + i * (6 - j), v - 2, '#ddfbff', 3)
        d(u + i * (6 - j), v - 2, white)
      }
      const ear = h - 4 + round(sin(phase * 4 + i) - 3 * swing)
      e(u, ear, 5, 7, rose)
      e(u, ear - 1, 4, 6, pink)
      r(u - 2, ear - 5, 4, 2, peach)
      const v = 40 + bob * i
      e(24 + i * 5, v, 3, 3, rose)
      e(24 + i * 5, v - 1, 3, 2, pink)
    }
    e(24, 34, 10, 6, '#a9679d')
    e(24, 33, 10, 5, cream)
    e(24, 33, 7, 4, '#66dcbc')
    for (const i of [-1, 1]) {
      const raised = heal || i < 0
      const u = 23 + i * (10 + round((raised ? 6 : 1) * swing))
      const v = 33 + wave * i - round((raised ? 8 : 0) * swing)
      l(23 + i * 7, 33, u, v, cream, 3)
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
    for (let i = 0; i < 4; i++) r(18 + i, 33 + i, 8 - i * 2, 1, heal ? gold : rose)
    r(18, 32, 3, 2, pink)
    r(22, 32, 3, 2, pink)
    d(19, 32, white)
    e(22, h - 11, 10, 5, '#a9679d')
    e(22, h - 12, 10, 5, white)
    r(19, h - 13, 7, 3, '#25b48a')
    r(21, h - 15, 3, 7, '#25b48a')
    r(21, h - 15, 2, 1, mint)
    const halo = 2 + round(sin(phase * 4.5))
    const glow = heal ? round(4 * swing) : 0
    r(16 - glow, halo, 14 + 2 * glow, 1, gold)
    r(14 - glow, halo + 1, 18 + 2 * glow, 1, lemon)
    r(18 + wave, halo + 1, 6, 1, white)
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
