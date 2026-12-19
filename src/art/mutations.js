// A weather mutation frames the fruit, leaving its species and quality palette visible.
const cropMutationArt = (() => {
  const colors = [
    ['#9c3034', '#ef4122', '#ff8e13', '#ffde38', '#fffec7'],
    ['#005579', '#079ebc', '#21e9d6', '#9affde', '#f1ffff'],
    ['#46245c', '#d26420', '#ffcc13', '#fff465', '#ffffff'],
    ['#274195', '#297be2', '#69ceff', '#c4fcff', '#ffffff'],
    ['#432179', '#8343cc', '#dd88ff', '#ffcbff', '#fff6b2'],
    ['#692069', '#cc3294', '#ff74be', '#ffdc63', '#fffbdc'],
  ]

  // These little crests also identify an infused shoot before its fruit appears.
  const crest = [
    [
      '.....0.....',
      '....020....',
      '...0320..0.',
      '..012210.10',
      '.0122310010',
      '.0223321120',
      '01233432120',
      '01234432110',
      '01234443210',
      '.012333210.',
      '..0111110..',
      '...00000...',
    ],
    [
      '....0....',
      '...030...',
      '...030...',
      '..04320..',
      '.0443220.',
      '.0432220.',
      '043222210',
      '042222210',
      '032222310',
      '.0133310.',
      '..00000..',
    ],
    [
      '....000000.',
      '...0433320.',
      '...043320..',
      '..043320...',
      '.0433200000',
      '.0433333210',
      '0433333210.',
      '000033210..',
      '...03210...',
      '...0210....',
      '..0210.....',
      '..010......',
      '.00........',
    ],
    [
      '.....000.....',
      '..00.040.00..',
      '.02402420420.',
      '.04422422440.',
      '..024444420..',
      '0022432342200',
      '0444424244440',
      '0022432342200',
      '..024444420..',
      '.04422422440.',
      '.02402420420.',
      '..00.040.00..',
      '.....000.....',
    ],
    [
      '..00000....',
      '.044430....',
      '044330.....',
      '04330......',
      '04320......',
      '04320.....0',
      '043320...30',
      '.0433200330',
      '.023333320.',
      '..0222220..',
      '...00000...',
    ],
    [
      '.....0.....',
      '....020....',
      '....030....',
      '...02420...',
      '.002343200.',
      '02344444320',
      '.002343200.',
      '...02420...',
      '....030....',
      '....020....',
      '.....0.....',
    ],
  ]
  const wing = [
    '..........000',
    '........00430',
    '.....00044320',
    '...004443320.',
    '..044332220..',
    '.04432220000.',
    '043320004320.',
    '04320443320..',
    '0320433220...',
    '03203220000..',
    '02200043320..',
    '.022433220...',
    '.01222000....',
    '..0000.......',
  ]
  const butterfly = [
    '000.....000',
    '0420.0.0240',
    '03220002230',
    '02221012220',
    '.011000110.',
    '.032101230.',
    '.020.0.020.',
    '..0.....0..',
  ]
  const folded = ['00...00', '030.030', '0220220', '0120210', '.01010.', '.02020.', '..0.0..']
  const crystal = [
    '...0...',
    '..030..',
    '.04430.',
    '0434320',
    '0431320',
    '0321320',
    '0321220',
    '0221210',
    '.02110.',
    '..010..',
    '...0...',
  ]
  function stamp(g, palette, rows, cx, cy, mirror = false) {
    const x = round(cx) - (rows[0].length >> 1), y = round(cy) - (rows.length >> 1)
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== '.') rect(g, x + (mirror ? row.length - i - 1 : i), y + j, 1, 1, palette[row[i]])
      }
    })
  }
  function sun(g, p, a, front) {
    if (!front) {
      // Different waves for the red fringe and the white-hot tongues inside it.
      for (let x = -20; x <= 20; x++) {
        const edge = 9 - Math.max(0, abs(x) - 15) * 1.5
        const heat = 3 * sin(x * 0.78 + cos(a * 2)) + 1.6 * cos(x + a * 3)
        const y = -16 + x * x * 0.024 - heat
        for (let i = 0; i <= 4; i++) {
          const v = round(y + i * 2 + sin(x * 0.3 + a * 2) * i * 0.5)
          if (v < edge) rect(g, x, v, 1, edge - v, p[i])
        }
      }
      return
    }
    stamp(g, p, crest[0], 12 + sin(a), 9 + sin(2 * a))
    for (let j = 0; j < 6; j++) {
      const f = (a / PI + j * 0.37) % 1
      const x = (j % 2 ? 1 : -1) * (17 + sin(3 * a + j) * 3)
      const y = 11 - f * 30
      rect(g, x, y, 2, 3, p[1])
      rect(g, x, y, 1, 2, p[3])
    }
  }
  function dew(g, p, a, front) {
    if (!front) {
      stamp(g, p, crest[1], 15, -10 + 3 * cos(a))
      oval(g, 0, 12, 17, 5, p[0])
      oval(g, 0, 11, 17, 5, p[2])
      oval(g, 0, 11, 15, 4, p[3])
      oval(g, 0, 11, 13, 3, p[1])
      return
    }
    stamp(g, p, crest[1], -14, -11 + 2 * sin(a))
    stamp(g, p, crest[1], 11, 6 + 2 * sin(a))
    shine(g, 5 * sin(a), 16, 1, p[4])
    for (let j = 0; j < 4; j++) {
      const f = (a / (2 * PI) + j * 0.25) % 1
      const x = (j % 2 ? 1 : -1) * (16 + sin(2 * a + j) * 2)
      const y = 13 - f * 31
      const r = round(sin(f * PI) * 2)
      oval(g, x, y, r + 1, r + 1, p[0])
      if (r) oval(g, x, y, r, r, p[2])
      if (r > 1) oval(g, x, y, 1, 1, p[1])
      rect(g, x - (r >> 1), y - (r >> 1), 1, 1, p[4])
    }
  }
  function storm(g, p, a, front) {
    if (!front) {
      for (const d of [-1, 1]) stamp(g, p, wing, d * (14 + sin(2 * a)), -11 + 2 * cos(2 * a), d < 0)
      return
    }
    stamp(g, p, crest[2], 12, 8 + sin(2 * a))
    for (const d of [-1, 1]) {
      const y = -9 + d * sin(2 * a) * 5
      shine(g, d * 18, y, 2, p[4])
      rect(g, d * 15, y - 4, 2, 2, p[2])
      // A small arc travels down each trailing feather in turn.
      const f = (a / (2 * PI) + (d < 0 ? 0.5 : 0)) % 1
      for (let j = 0; j < 6; j++) {
        const h = round(f * 24) - 5 - j
        if (h < 0 || h > 13) continue
        const x = d * (17 + abs((h % 6) - 3))
        rect(g, x, h - 7, 2, 1, j < 2 ? p[4] : p[2])
      }
    }
  }
  function frost(g, p, a, front) {
    if (!front) {
      for (const d of [-1, 1]) {
        stamp(g, p, crystal, d * 11, -14 + sin(a))
        stamp(g, p, crystal, d * 17, -7 - sin(a))
      }
      return
    }
    stamp(g, p, crest[3], 11, 8 + sin(a))
    stamp(g, p, crest[3], -14, -8 - sin(a))
    for (let j = 0; j < 5; j++) {
      const f = (a / (2 * PI) + j * 0.2) % 1
      const x = (j % 2 ? 1 : -1) * (16 + 3 * sin(a + 2 * j))
      shine(g, x, 34 * f - 18, round(sin(f * PI)) + 1, p[2])
      shine(g, x, 34 * f - 18, 1, p[4])
    }
  }
  function moon(g, p, a, front) {
    if (!front) return
    stamp(g, p, crest[4], -12, -14 + sin(a))
    for (const d of [-1, 1]) {
      const x = d * (14 + 2 * sin(a)), y = -d * (9 + 4 * cos(a))
      stamp(g, p, sin(3 * a + d) < -0.45 ? folded : butterfly, x, y)
      shine(g, x - 4 * d, y + d * 6, 1, p[4])
      rect(g, x, y + d * 7, 1, 1, p[3])
    }
  }
  function stars(g, p, a, front) {
    // A tilted orbit passes behind the leaves and then in front of the fruit.
    for (let i = 0; i <= 80; i++) {
      const angle = i * PI / 80 + (front ? 0 : PI)
      const x = 20 * cos(angle), y = 6 * sin(angle) - x * 0.4
      rect(g, x, y, 2, 3, p[0])
      rect(g, x, y, 2, 2, p[2])
      rect(g, x, y, 2, 1, p[4])
    }
    const angle = a + 0.76, x = 20 * cos(angle), y = 6 * sin(angle) - x * 0.4
    if (front === (sin(angle) >= 0)) shine(g, x * 0.95, y, 2, p[3])
    if (front) {
      stamp(g, p, crest[5], -12 + sin(a) * 3, 10 + sin(a * 2))
      stamp(g, p, crest[5], 11, -14 + 2 * sin(a))
    }
  }

  // Rasterize a bounded 12 fps loop once. Two strips let every variety share the same art.
  const paint = [sun, dew, storm, frost, moon, stars], atlases = []
  const size = 44, frames = 24
  function atlas(id) {
    const canvas = document.createElement('canvas')
    canvas.width = frames * size
    canvas.height = 2 * size
    const g = canvas.getContext('2d')
    for (let i = 0; i < frames; i++) {
      for (let row = 0; row < 2; row++) {
        g.setTransform(1, 0, 0, 1, size * i + size / 2, size * row + size / 2)
        if (!row) {
          const halo = g.createRadialGradient(0, 0, 9, 0, 0, size / 2)
          halo.addColorStop(0, colors[id][2] + 'a8')
          halo.addColorStop(1, colors[id][2] + '00')
          rect(g, -size / 2, -size / 2, size, size, halo)
        }
        paint[id](g, colors[id], (i * PI * 2) / frames, row === 1)
      }
    }
    return canvas
  }
  function layer(g, x, y, t, scale, id, front) {
    if (!Number.isInteger(id) || !paint[id]) return
    const strip = (atlases[id] ??= atlas(id))
    const frame = mod(Math.floor(t * 12), frames)
    const width = round(size * scale)
    g.save()
    g.imageSmoothingEnabled = false
    g.drawImage(strip, frame * size, front ? size : 0, size, size,
      round(x - width / 2), round(y - width / 2), width, width)
    g.restore()
  }
  function bud(g, x, y, t, id) {
    if (!Number.isInteger(id) || !paint[id]) return
    stamp(g, colors[id], crest[id], x, y + sin(4 * t))
    shine(g, x - 7, y + 3, round(1 + sin(5 * t)), colors[id][3])
  }
  return { layer, bud }
})()
