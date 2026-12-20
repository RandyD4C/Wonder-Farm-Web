// Compact sprites for the farm's accounts page. One character is one pixel.
const farmArt = (() => {
  const palette = {
    k: '#39283b', n: '#713842', b: '#ac5033', o: '#ed842a', a: '#ffb928',
    y: '#ffdb48', l: '#fff185', w: '#fffce3', f: '#ffd48d', t: '#e8985c',
    r: '#df3950', h: '#ff6443', p: '#ffa282', d: '#175645', g: '#309851',
    e: '#6fd642', j: '#b5f452', m: '#f6ffa0', v: '#522e80', u: '#874cda',
    i: '#b788ff', x: '#ead1ff', s: '#253e91', q: '#3961e3', c: '#24a4fa',
    z: '#42e8ff', W: '#c3ffff',
  }
  const sprites = {
    logo: [
      '............ddddd...',
      '..ddddd...ddjjjmd...',
      '..dmjjjdddjeeeejd...',
      '..djeeeedjejjjegd...',
      '..dgejjegejgeegd....',
      '...dgeegekgdggd.....',
      '....ddggdgd.dd......',
      '......dddgdbb.......',
      '.....bbylllllbb.....',
      '....bllwyyyayyab....',
      '...blwyabboooayab...',
      '...blyaoyllaaoaan...',
      '..blyaoallloaaoaon..',
      '..blwaoaalloaaoaon..',
      '..blyaoaalloaaoaon..',
      '...byyaolllloaaan...',
      '...bayyaooooayoon...',
      '....noayyyyyaoon....',
      '.....nnoooaoonn.....',
      '.......nnnnnn.......',
    ],
    avatar: [
      '.......kkkkkk.......',
      '.....kklyyyaakk.....',
      '....klllyyayaaok....',
      '....klyyyyyaaook....',
      '...koyyayayaaaobk...',
      '...krrhhhhrrrnnnk...',
      '..kkrrrnnnnnnnnnkk..',
      '.klllyyyyyyyyaaaook.',
      'klyayyyyyayaaaaaoobk',
      'kkkooooobboobbbbnkkk',
      '..knnnbtfffftbbnnk..',
      '..knbtfffffffftbnk..',
      '..ktffkkffffkkfftk..',
      '..ktffkkffffkkfftk..',
      '..knhppfnffnfpphnk..',
      '...kntfffnnffftnk...',
      '....kknttffftnkk....',
      '.....krzwwwwzrk.....',
      '....khrccwwccrhk....',
      '....khrcyccycrhk....',
    ],
    gems: [
      '...............c....',
      '..............czc...',
      '....sssssssss..c....',
      '...szWWWzzzzWss.....',
      '..szWwwWzcczWWzs....',
      '.szWWWWccccczWWzs...',
      'szWzzWccccccczWzzs..',
      'sWWwwWWWWzzzzzzcccs.',
      '.szzcczzzzzzcccccqs.',
      '..szcczzzzzzccqqqs..',
      '...scqczzzzccqqqs...',
      '....scqczzzcqqqs....',
      '.....sqczzzcqqs.....',
      '......sqczcqqs......',
      '.......sqzcqs.......',
      '........szqs........',
      '.........ss.........',
    ],
    member: [
      '.........nn.........',
      '........nlyn........',
      '........nyan........',
      '.nn......nn......nn.',
      'nlyn....nlyn....nlyn',
      'nyaan...nlan...naayn',
      '.nblyn.nlyyan.nlybn.',
      '.nallynlyyaaanlyyan.',
      '..nlyylyybbayyaaan..',
      '..nlyaaybppbaaaaan..',
      '..nlybaabhrbaabaan..',
      '..nybcbayrraabqban..',
      '...naaaaobooooaan...',
      '...nbbbbbbbbbbbbn...',
      '...nlllyyyyyyyyan...',
      '...naaaaoooooooon...',
      '....nnnnnnnnnnnn....',
    ],
    pass: [
      '..nnnnnnnnnnnnnnnn..',
      '.nlyyyyyyyyyyyyyaon.',
      'nlylllllllllllllyaon',
      'nlyvvvuuuuuuuvvvyaon',
      'nlyviuuuulyuuvivyaon',
      '.nyviuuulyyuuvivyan.',
      '..nvullyyyyyouuvyn..',
      '..nvuuuyyyyouuuvyn..',
      '.nyviuuoyyyouvivyan.',
      'nlyviuuyyuoyuvivyaon',
      'nlyviuuouuuouvivyaon',
      'nlyvvvvvvvvvvvvvyaon',
      '.nayaaaoaoaoaoaooon.',
      '..nnnnnnnnnnnnnnnn..',
    ],
    gift: [
      '.....nnn....nnn.....',
      '....nlyan..nlyan....',
      '...nlyboynnlyboyn...',
      '...nyanboaaobnoon...',
      '....nooayyyoooon....',
      '..nnnnnnnnnnnnnnnn..',
      '.nhpppppyllypphhhrn.',
      '.nhhhhhhyllyhhhrrrn.',
      '.nrrrrrrayyarrnnrrn.',
      '.nnnnnnnoaaonnnnnnn.',
      '..nrhrrrayyarrnrrn..',
      '..nrphhhyllyhhrrrn..',
      '..nrphhhyllyhhrrrn..',
      '..nrhhhhyllyhhrrrn..',
      '..nrhhhhlyyahrnrrn..',
      '..nrrrrrayyarrnnrn..',
      '..nnnnnnnnnnnnnnnn..',
    ],
  }

  // Draw the hill in layers, keeping the sky transparent over the navigation.
  function landscape(box) {
    const leaf = '#1e7451', green = '#51aa43', lime = '#9dd94b', sun = '#ebe85c'
    const shade = '#164d44', wood = '#783e38', bark = '#af5c34', tan = '#e4974d'
    const wheat = '#ffd778', cream = '#ffefb2', white = '#fff8dd'
    const red = '#c84238', orange = '#f66935'
    function rows(x, y, widths, color) {
      widths.forEach((w, i) => box(x - w, y + i, 2 * w + 1, 1, color))
    }
    function terrain(points, color) {
      points.forEach(([x, y], i) => box(x, y, (points[i + 1]?.[0] ?? 128) - x, 64 - y, color))
    }
    function cloud(x, y, color) {
      box(x, y, 18, 1, color)
      box(x + 2, y - 2, 13, 2, color)
      box(x + 5, y - 4, 6, 2, color)
      box(x + 6, y - 5, 4, 1, color)
      box(x + 19, y, 2, 1, color)
    }
    cloud(8, 21, '#8cbda0')
    cloud(41, 12, '#d6e8be')
    cloud(114, 14, '#80ba96')
    for (const [x, y] of [[27, 10], [33, 7], [64, 17]]) {
      box(x, y, 2, 1, cream)
      box(x + 3, y, 2, 1, cream)
      box(x + 2, y + 1, 1, 1, cream)
    }
    terrain([[0, 41], [4, 39], [9, 36], [15, 33], [22, 31], [32, 33], [39, 31],
      [51, 29], [56, 27], [62, 26], [67, 28], [71, 31], [78, 33], [91, 31],
      [100, 28], [108, 25], [113, 23], [119, 22], [125, 24]], '#38866b')
    terrain([[0, 46], [6, 44], [13, 40], [21, 37], [34, 39], [45, 36], [59, 35],
      [64, 32], [70, 33], [77, 32], [94, 29], [99, 28], [109, 30], [118, 33]], '#6aaf56')

    function pine(x, y, dark, light) {
      box(x, y - 3, 1, 4, wood)
      rows(x, y - 17, [0, 0, 1, 1, 2, 1, 2, 2, 3, 3, 2, 3, 3, 4, 4], dark)
      for (const [dx, dy] of [[0, 17], [-1, 15], [-2, 11], [-3, 6]]) {
        box(x + dx, y - dy, 1, 2, light)
        if (dx) box(x + dx + 1, y - dy, 1, 1, light)
      }
    }
    for (const [x, y] of [[13, 43], [31, 40], [55, 38], [61, 36], [67, 39],
      [72, 39], [107, 37], [123, 33]]) pine(x, y, '#247758', '#80ba50')

    terrain([[0, 49], [7, 47], [14, 45], [24, 44], [38, 42], [48, 40], [63, 39],
      [73, 37], [99, 36], [109, 38], [119, 40]], lime)
    terrain([[0, 53], [20, 50], [43, 48], [62, 45], [85, 44], [98, 46], [117, 49]], '#7ec441')
    for (let i = 0; i < 55; i++) {
      const x = 11 * i % 127, y = 49 + 7 * i % 15
      box(x, y, 1 + i % 3, 1, i % 2 ? lime : '#6db642')
    }

    // A winding path leads from the garden gate to the mill.
    function trail(y, left, right) {
      left.forEach((x, i) => {
        box(x - 1, y + i, right[i] - x + 2, 1, '#c89944')
        box(x, y + i, right[i] - x, 1, wheat)
      })
    }
    trail(39, [88, 87, 85, 82, 77, 74, 72, 70, 68, 67, 67, 67, 68],
      [94, 94, 93, 91, 88, 85, 83, 81, 79, 78, 78, 79, 81])
    trail(52, [69, 69, 68, 66, 64, 61, 58, 56, 53, 51, 49, 46],
      [82, 82, 82, 81, 80, 79, 77, 75, 73, 71, 69, 67])
    for (const [x, y] of [[85, 42], [74, 46], [71, 50], [77, 53], [68, 56], [61, 60], [64, 62]]) {
      box(x, y, 2, 1, '#e9ac56')
      box(x + 2, y + 1, 2, 1, cream)
    }

    // Timber cottage, lit windows and tiled gable.
    box(32, 41, 29, 3, green)
    box(33, 33, 24, 9, wood)
    box(34, 34, 14, 7, tan)
    box(49, 34, 7, 7, bark)
    for (const x of [35, 44, 51]) {
      box(x, 35, 4, 5, wood)
      box(x + 1, 36, 2, 3, wheat)
      box(x + 1, 36, 1, 2, white)
      box(x, 39, 4, 1, bark)
    }
    box(39, 36, 4, 6, wood)
    box(40, 37, 2, 5, '#50363a')
    box(40, 39, 1, 1, wheat)
    box(49, 22, 4, 6, wood)
    box(50, 23, 1, 4, orange)
    box(48, 21, 6, 2, bark)
    box(50, 18, 3, 2, '#a3bf94')
    box(52, 16, 3, 1, '#a3bf94')
    for (let i = 0; i < 11; i++) {
      box(40 - i, 24 + i, 12 + i * 2, 1, wood)
      box(41 - i, 24 + i, 10 + i * 2, 1, i % 3 ? red : orange)
      box(40 - i, 24 + i, 2, 1, wheat)
      box(42 + i, 24 + i, 1, 1, bark)
      if (i >= 2) box(42 - i, 24 + i, 2 * i - 2, 1, tan)
    }
    box(40, 28, 3, 4, wood)
    box(41, 29, 1, 2, wheat)
    box(40, 33, 3, 1, bark)

    // Mortar, cap and four radial wooden sails.
    box(80, 39, 24, 2, green)
    const mill = [6, 6, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8, 9, 9, 9, 9, 10, 10, 10, 10]
    mill.forEach((r, i) => {
      box(91 - r, 20 + i, r * 2 + 1, 1, bark)
      box(92 - r, 20 + i, r * 2 - 1, 1, tan)
      box(92 - r, 20 + i, r + 1, 1, cream)
      box(93, 20 + i, 2, 1, wheat)
    })
    for (const [x, y] of [[86, 30], [89, 32], [84, 35], [87, 36], [96, 34], [97, 37]]) {
      box(x, y, 2, 1, x > 92 ? bark : tan)
    }
    box(87, 33, 5, 7, wood)
    box(88, 32, 3, 1, wood)
    box(88, 34, 3, 6, bark)
    box(89, 34, 1, 6, wood)
    box(90, 36, 1, 1, wheat)
    box(89, 25, 4, 5, wood)
    box(90, 26, 2, 3, wheat)
    box(90, 26, 1, 2, white)
    box(88, 30, 6, 1, bark)
    box(91, 6, 1, 5, wood)
    box(86, 6, 5, 2, red)
    box(87, 6, 4, 1, orange)
    rows(91, 10, [1, 2, 3, 4, 5, 6, 6, 7, 8, 9, 9, 8], wood)
    rows(91, 11, [1, 2, 3, 4, 5, 5, 6, 7, 8], red)
    for (const [x, y] of [[90, 11], [88, 13], [86, 15], [85, 17]]) {
      box(x, y, 4, 2, orange)
      box(x, y, 1, 1, wheat)
    }
    box(83, 19, 17, 1, orange)
    for (let i = 0; i < 4; i++) {
      function point(dx, dy, color) {
        for (let r = 0; r < i; r++) [dx, dy] = [-dy, dx]
        box(91 + dx, 20 + dy, 1, 1, color)
      }
      for (let x = 0; x <= 17; x++) {
        const y = Math.round(x * 0.65)
        if (x <= 14) {
          point(x, y, wood)
          point(x, y + 1, bark)
        }
        const near = Math.max(0, x - 14) * 2 + 1
        const far = Math.min(6, (x - 4) * 2)
        for (let t = near; t <= far; t++) {
          const edge = t === far || t + 2 * (14 - x) === 1
          point(x, y - t, edge ? wood : (x - Math.round(t / 2)) % 3 ? white : tan)
        }
      }
    }
    rows(91, 18, [1, 2, 2, 2, 1], wood)
    rows(91, 19, [0, 1, 0], wheat)

    // Fruit trees, fence and a small patch of carrots.
    function tree(x, y, radius) {
      box(x - 6, y - 1, 16, 2, green)
      box(x - 1, y - 10, 4, 10, wood)
      box(x - 1, y - 9, 1, 9, tan)
      for (let j = 1; j < 5; j++) box(x - 1 - j, y - 4 - j, 2, 2, bark)
      function tuft(dx, dy, r, dark, light) {
        for (let i = -r; i <= r; i++) {
          const w = Math.round(Math.sqrt((r + 0.1) ** 2 - i * i))
          box(x + dx - w, y + dy + i, 2 * w + 1, 1, dark)
          if (i < r / 2) box(x + dx - w, y + dy + i, Math.max(1, 2 * w - 1), 1, light)
        }
      }
      tuft(0, -9 - radius, radius, shade, leaf)
      tuft(-4, -11, radius - 2, leaf, green)
      tuft(5, -12, radius - 2, shade, leaf)
      tuft(2, -16, radius - 2, leaf, green)
      tuft(-3, -16, radius - 3, green, lime)
      for (const [dx, dy] of [[-5, -17], [3, -18], [0, -14], [-8, -12]]) {
        box(x + dx, y + dy, 2, 1, lime)
      }
      for (const [dx, dy] of [[-5, -14], [1, -16], [5, -12], [-2, -10]]) {
        box(x + dx, y + dy, 2, 2, red)
        box(x + dx, y + dy, 1, 1, wheat)
      }
    }
    tree(22, 45, 8)
    tree(117, 43, 10)
    function fence(x, y, count) {
      for (const h of [2, 5]) {
        box(x, y + h, count * 7, 2, bark)
        box(x, y + h, count * 7, 1, wheat)
      }
      for (let i = 0; i <= count; i++) {
        const dx = x + i * 7
        box(dx, y + 1, 3, 7, wood)
        box(dx, y + 1, 2, 7, tan)
        box(dx, y + 1, 1, 6, wheat)
        box(dx + 1, y, 1, 1, cream)
        box(dx + 1, y + 3, 1, 1, bark)
      }
    }
    fence(24, 41, 5)
    fence(103, 42, 4)
    for (let i = 0; i < 3; i++) {
      const x = 14 - 4 * i, y = 50 + 5 * i
      box(x, y, 38, 5, '#ba6a35')
      box(x, y, 38, 1, tan)
      box(x, y + 3, 38, 2, '#864631')
      for (let n = 0; n < 6; n++) {
        const dx = x + 1 + 6 * n
        box(dx, y + 1, 4, 2, orange)
        box(dx + 1, y + 1, 2, 1, wheat)
        box(dx - 1, y - 1, 5, 2, leaf)
        box(dx, y, 3, 2, green)
        box(dx + 1, y - 2, 2, 3, lime)
        box(dx, y - 1, 2, 1, sun)
      }
    }

    function hen(x, y) {
      box(x - 1, y + 1, 8, 1, green)
      box(x + 1, y, 1, 1, bark)
      box(x + 3, y, 1, 1, bark)
      box(x, y - 1, 5, 1, tan)
      box(x - 1, y - 4, 7, 3, cream)
      box(x, y - 6, 4, 4, white)
      box(x + 3, y - 4, 4, 1, white)
      box(x + 5, y - 5, 2, 1, white)
      box(x + 3, y - 2, 2, 1, wheat)
      box(x + 1, y - 5, 1, 1, wood)
      box(x - 2, y - 4, 2, 1, orange)
      box(x, y - 7, 3, 1, red)
      box(x + 1, y - 8, 1, 1, red)
    }
    hen(90, 55)
    hen(101, 58)

    function grass(x, y, color) {
      box(x, y, 5, 3, color)
      box(x - 1, y - 1, 2, 2, color)
      box(x + 2, y - 2, 1, 3, color)
      box(x + 4, y - 1, 2, 2, color)
      box(x + 2, y, 2, 1, lime)
    }
    for (const [x, y] of [[4, 51], [11, 48], [25, 47], [57, 43], [63, 44],
      [77, 39], [98, 42], [109, 51], [120, 50], [54, 51], [50, 55], [85, 59]]) {
      grass(x, y, green)
    }
    terrain([[0, 55], [6, 58], [9, 61], [15, 63], [22, 64], [74, 63],
      [87, 62], [100, 63], [109, 61], [115, 59], [122, 56]], leaf)
    for (const [x, y] of [[0, 54], [4, 58], [9, 62], [17, 63], [79, 63], [89, 62],
      [94, 62], [109, 60], [115, 60], [120, 57], [125, 55]]) grass(x, y, leaf)
    for (const [x, y] of [[3, 54], [10, 60], [58, 53], [53, 55], [76, 42],
      [86, 61], [93, 59], [111, 58], [119, 55], [122, 50]]) {
      box(x, y, 1, 4, green)
      box(x - 1, y, 3, 1, x % 2 ? white : sun)
      box(x, y - 1, 1, 3, x % 2 ? white : sun)
      box(x, y, 1, 1, orange)
    }
  }

  function paint(canvas, kind) {
    canvas.width = kind === 'farm' ? 128 : 20
    canvas.height = kind === 'farm' ? 64 : 20
    const ctx = canvas.getContext('2d')
    function box(x, y, w, h, color) {
      ctx.fillStyle = color
      ctx.fillRect(x, y, w, h)
    }
    if (kind === 'farm') return landscape(box)
    if (!Object.hasOwn(sprites, kind)) return
    const icon = sprites[kind]
    const top = Math.floor((20 - icon.length) / 2)
    icon.forEach((line, y) => {
      for (let x = 0; x < line.length; x++) {
        if (line[x] !== '.') box(x, y + top, 1, 1, palette[line[x]])
      }
    })
  }
  return { paint }
})()
