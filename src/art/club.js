// Forty-eight-pixel event sprites. Every size uses the same integer grid.
const clubSprites = (() => {
  const { sin, cos, round, sqrt, abs, min, max, floor, PI } = Math
  const ink = '#42233e', blue = '#25204e', white = '#fffef4', cream = '#fff3b6',
    gold = '#ffbd33', amber = '#ed7924', bronze = '#a5482e', red = '#f43c51',
    rose = '#ff7783', wine = '#a22a47', pink = '#ff9dc6', purple = '#7b48c9',
    violet = '#462975', lilac = '#bc93ff', aqua = '#79fcf4', sky = '#49bde3',
    indigo = '#3e48a4', mint = '#60edb3', jade = '#17a88b', pine = '#116673'
  function surface(w, h) {
    const cv = document.createElement('canvas')
    cv.width = w
    cv.height = h
    return cv
  }
  function brush(g) {
    const box = (x, y, w, h, color) => {
      g.fillStyle = color
      g.fillRect(round(x), round(y), round(w), round(h))
    }
    const pt = (x, y, c) => box(x, y, 1, 1, c)
    const oval = (x, y, a, b, c) => {
      for (let i = -b; i <= b; i++) {
        const w = round(a * sqrt(1 - (i / (b + .2)) ** 2))
        box(x - w, y + i, w * 2 + 1, 1, c)
      }
    }
    const line = (x, y, u, v, c, k = 1) => {
      const count = max(1, round(max(abs(x - u), abs(y - v))))
      for (let j = 0; j <= count; j++) box(x + (u - x) * j / count, y + (v - y) * j / count, k, k, c)
    }
    const pill = (x, y, w, h, c, cut = 2) => {
      box(x, y + cut, w, h - cut * 2, c)
      for (let i = 0; i < cut; i++) {
        const d = cut - i
        box(x + d, y + i, w - d * 2, 1, c)
        box(x + d, y + h - 1 - i, w - d * 2, 1, c)
      }
    }
    function sparkle(x, y, k, c = cream) {
      if (k < 1) return
      box(x - k, y, k * 2 + 1, 1, c)
      box(x, y - k, 1, k * 2 + 1, c)
      if (k >= 3) box(x - 1, y - 1, 3, 3, c)
      pt(x, y, white)
    }
    function star(x, y, k = 1, shade = amber, light = gold) {
      const w = [0,1,1,2,5,4,3,3,3,4,2]
      const band = (i, c, pad) => box(x - w[i] * k - pad, y + (i - 5) * k - pad, (w[i] * 2 + 1) * k + 2 * pad, k + 2 * pad, c)
      for (let i = 0; i < w.length; i++) band(i, ink, 1)
      for (let i = 0; i < w.length; i++) band(i, i < 7 ? light : shade, 0)
      for (const c of [shade, ink]) {
        line(x - 3 * k, y + 5 * k, x, y + 3 * k, c, k)
        line(x + 3 * k, y + 5 * k, x, y + 3 * k, c, k)
      }
      box(x - k, y - 3 * k, k, 4 * k, cream)
      box(x - 4 * k, y - k, 5 * k, k, cream)
      box(x - k, y - k, k, k, white)
    }
    return { box, pt, oval, line, pill, sparkle, star }
  }
  function paint(g, id, t) {
    const { box, pt, oval, line, pill, sparkle, star } = brush(g)
    const swing = round(1.5 * sin(4 * t)), blink = (t + .2) % 3.2 < .15
    const sides = [-1, 1]
    function eye(x, y, color = '#8f534d') {
      if (blink) {
        box(x - 2, y, 5, 1, ink)
        box(x - 1, y - 1, 3, 1, ink)
      } else {
        oval(x, y, 2, 3, '#271e38')
        box(x - 1, y + 2, 3, 1, color)
        box(x - 1, y - 2, 2, 2, white)
        pt(x + 1, y, white)
      }
    }
    function cheeks(x, y, dx) {
      for (const s of sides) {
        box(x + s * dx - 2, y, 5, 2, rose)
        box(x + s * dx - 1, y, 2, 1, '#ffd0bc')
      }
    }
    function smile(x, y) {
      box(x - 1, y, 3, 1, ink)
      pt(x, y + 1, ink)
      pt(x, y, rose)
      for (const s of sides) {
        box(x + s * 2 - 1, y + 2, 3, 1, ink)
        pt(x + s * 4, y + 1, ink)
      }
    }
    function coin(x, y, radius) {
      oval(x, y, radius, radius, ink)
      oval(x, y, radius - 1, radius - 1, bronze)
      oval(x, y - 1, radius - 1, radius - 2, gold)
      oval(x, y - 1, radius - 2, radius - 3, cream)
      oval(x, y, radius - 3, radius - 3, amber)
      oval(x, y + 1, radius - 4, radius - 4, gold)
      if (radius >= 7) {
        box(x - 2, y - 2, 5, 5, bronze)
        box(x - 1, y - 1, 3, 3, '#793552')
        box(x - 2, y + 3, 5, 1, cream)
      } else {
        box(x - 1, y - 1, 3, 3, bronze)
      }
      box(x - 4, y - radius + 3, 3, 1, white)
    }
    function jewelry(x, y, hue, bright) {
      oval(x, y, 4, 4, ink)
      oval(x, y, 3, 3, amber)
      oval(x, y - 1, 3, 2, cream)
      oval(x, y, 2, 2, hue)
      box(x, y, 2, 2, bright)
      box(x - 1, y - 1, 2, 1, white)
    }
    function goldCat() {
      // Tail, round body and the two folded feet.
      oval(36, 34, 7, 6, ink)
      oval(36, 34, 5, 5, amber)
      oval(36, 33, 4, 3, gold)
      box(39, 29, 2, 4, bronze)
      oval(23, 33, 15, 12, ink)
      oval(23, 33, 13, 10, '#ffc483')
      oval(23, 31, 12, 10, white)
      for (const x of [13, 32]) {
        oval(x, 42, 6, 4, ink)
        oval(x, 42, 5, 3, '#ffc483')
        oval(x, 41, 5, 2, white)
        for (const k of [-1, 2]) box(x + k, 43, 1, 2, bronze)
      }
      // Ear tufts and calico markings.
      for (const s of sides) {
        for (let i = 0; i <= 13; i++) {
          const x = 24 + s * 12 - s * i * .22
          const w = floor(i * .56) + 2
          box(x - w, 2 + i, w * 2 + 1, 1, ink)
          if (i >= 2) box(x - w + 2, 2 + i, w * 2 - 3, 1, s < 0 ? amber : white)
          if (i >= 5) box(x - w + 4, 2 + i, w * 2 - 7, 1, '#ff8c96')
        }
      }
      oval(24, 18, 17, 12, ink)
      oval(24, 18, 16, 11, '#ffcc93')
      oval(24, 17, 15, 10, white)
      oval(24, 21, 14, 6, white)
      oval(17, 11, 6, 3, amber)
      oval(16, 11, 5, 3, gold)
      oval(30, 11, 5, 3, '#5c4256')
      box(28, 8, 4, 1, '#b47676')
      box(23, 8, 2, 5, amber)
      box(24, 8, 1, 4, gold)
      eye(17, 18)
      eye(31, 18)
      cheeks(24, 21, 10)
      smile(24, 21)
      for (const s of sides) {
        line(24 + s * 13, 21, 24 + s * 19, 20, ink)
        line(24 + s * 13, 23, 24 + s * 18, 25, ink)
      }
      pill(11, 27, 25, 6, ink)
      pill(12, 28, 23, 4, red, 1)
      box(14, 28, 19, 1, rose)
      oval(22, 31, 4, 4, ink)
      oval(22, 31, 3, 3, gold)
      box(20, 29, 4, 1, cream)
      box(20, 31, 5, 1, bronze)
      box(21, 32, 2, 2, ink)
      coin(31, 36, 8)
      oval(38, 33, 5, 4, ink)
      oval(38, 33, 4, 3, '#ffcb86')
      oval(38, 32, 4, 2, white)
      // Beckoning paw.
      const y = 21 + round(3 * sin(t * 5))
      pill(4, y, 10, 39 - y, ink, 4)
      pill(6, y, 7, 37 - y, '#ffcc8e', 3)
      pill(6, y, 5, 35 - y, white, 2)
      oval(8, y, 6, 6, ink)
      oval(8, y, 5, 5, '#ffd291')
      oval(8, y - 1, 5, 4, white)
      oval(8, y + 1, 3, 2, rose)
      for (const k of [-3, 0, 3]) box(7 + k, y - 3 + abs(k / 3), 2, 2, pink)
      sparkle(4, 8, 3 + swing, gold)
      sparkle(43, 28, 2 - swing, cream)
    }
    function bunny() {
      oval(24, 35, 14, 11, blue)
      oval(24, 35, 13, 10, jade)
      oval(24, 34, 12, 9, mint)
      for (const s of sides) {
        const x = 24 + s * 7
        const drift = round(s * swing * .5)
        oval(x + s * 2 + drift, 12, 5, 11, ink)
        oval(x + s * 2 + drift, 12, 4, 10, white)
        oval(x + s * 2 + drift, 13, 2, 8, '#ff93b9')
        box(x + s * 2 + drift, 7, 1, 7, '#ffc8cf')
      }
      oval(24, 23, 16, 11, ink)
      oval(24, 23, 15, 10, '#b4c3e7')
      oval(24, 22, 15, 9, white)
      oval(24, 25, 14, 6, white)
      for (const s of sides) eye(24 + 7 * s, 22, '#295fa9')
      cheeks(24, 25, 11)
      smile(24, 25)
      // Foliage and a moonstone.
      oval(34, 13, 6, 3, pine)
      line(32, 13, 38, 12, mint, 2)
      jewelry(31, 13, jade, aqua)
      // Crescent silhouette, open towards the rabbit.
      for (let x = -19; x <= 19; x++) {
        const h = sqrt(1 - x*x / 366)
        const low = round(25 + h * 20)
        const high = round(25 + h * h * 9)
        box(24+x, high, 1, low - high + 2, ink)
        if (low - high < 2) continue
        box(24+x, high+1, 1, low - high - 1, amber)
        box(24+x, high+1, 1, max(1, low - high - 3), gold)
        box(24+x, high+1, 1, 2, cream)
      }
      for (const x of [13, 35]) {
        oval(x, 32, 5, 4, ink)
        oval(x, 32, 4, 3, '#f0c6df')
        oval(x, 31, 4, 2, white)
      }
      star(24, 38, 1, jade, mint)
      sparkle(5, 17, 3 + swing, gold)
      sparkle(42, 6, 3 - swing, aqua)
    }
    function chick() {
      oval(24, 38, 13, 8, blue)
      oval(24, 38, 12, 6, sky)
      pill(10, 35, 28, 9, white, 4)
      for (const s of sides) {
        oval(24 + s * 10, 42, 5, 4, ink)
        oval(24 + s * 10, 42, 4, 3, amber)
        box(24 + s * 10 - 2, 41, 5, 1, gold)
        pill(20 + s * 17, 24 + swing * s, 8, 13, blue, 3)
        pill(21 + s * 17, 25 + swing * s, 6, 11, white, 2)
        box(21 + s * 17, 28 + swing * s, 6, 3, sky)
      }
      box(37, 4, 2, 17, blue)
      oval(38, 4, 3, 3, ink)
      oval(38, 4, 2, 2, red)
      pt(38, 3, cream)
      oval(23, 20, 20, 19, blue)
      oval(23, 20, 19, 18, '#869ac7')
      oval(23, 19, 18, 16, white)
      oval(23, 20, 16, 15, indigo)
      oval(23, 20, 15, 14, sky)
      oval(23, 20, 14, 13, '#8bfff8')
      for (const x of [5, 41]) {
        pill(x - 3, 16, 7, 12, blue)
        pill(x - 2, 17, 5, 10, lilac, 1)
        box(x - 1, 19, 3, 5, indigo)
        box(x - 1, 19, 3, 2, aqua)
      }
      oval(22, 14, 3, 5, bronze)
      oval(22, 14, 2, 4, red)
      oval(26, 14, 3, 3, red)
      oval(23, 23, 13, 10, bronze)
      oval(23, 23, 12, 9, '#ffad2a')
      oval(23, 22, 12, 8, '#ffe255')
      oval(22, 17, 6, 2, cream)
      eye(17, 22)
      eye(29, 22)
      cheeks(23, 25, 9)
      oval(23, 25, 4, 3, bronze)
      oval(23, 25, 3, 2, amber)
      box(21, 24, 4, 1, '#ffdaa0')
      box(20, 26, 7, 1, wine)
      oval(23, 20, 15, 14, '#7fefff16')
      line(12, 14, 16, 10, white, 2)
      box(18, 9, 4, 2, white)
      box(12, 18, 2, 2, white)
      sparkle(34, 15, 3 - swing, '#ecfffd')
      pill(16, 36, 16, 6, blue, 2)
      box(18, 37, 12, 3, sky)
      for (let k = 0; k < 3; k++) box(19 + k * 4, 38, 2, 2, [gold, aqua, rose][k])
    }
    function ufo() {
      g.save()
      g.translate(0, swing)
      for (const s of sides) {
        line(24 + 6*s, 17, 24 + 10*s, 7, blue, 2)
        jewelry(24 + 10*s, 8, pink, rose)
      }
      oval(24, 22, 16, 16, blue)
      oval(24, 22, 15, 15, sky)
      oval(24, 21, 14, 14, aqua)
      oval(24, 21, 13, 13, '#b7faed')
      oval(24, 22, 12, 10, pine)
      oval(24, 22, 11, 9, jade)
      oval(24, 21, 11, 8, '#98f471')
      oval(23, 17, 5, 2, '#d3ff87')
      eye(18, 21, violet)
      eye(30, 21, violet)
      cheeks(24, 24, 8)
      box(22, 24, 5, 3, blue)
      box(23, 26, 3, 1, red)
      line(13, 14, 17, 10, white, 2)
      sparkle(34, 14, 3, white)
      for (const s of sides) {
        const x = 24 + s * 10
        oval(x, 38, 5, 5, blue)
        oval(x, 39, 4, 3, sky)
        oval(x, 40, 3, 2, aqua)
        box(x - 1, 40, 3, 2, white)
      }
      for (const [y,w,h,c] of [[32,21,9,blue],[31,21,8,purple],[30,22,7,blue],
        [29,21,6,lilac],[28,19,5,'#fff0ff'],[27,15,4,indigo],[26,13,3,mint]]) oval(24,y,w,h,c)
      for (let i = 0; i < 5; i++) {
        const x = 24 + (i - 2) * 8, y = 36 - (i - 2) ** 2
        oval(x, y, 3, 3, blue)
        oval(x, y, 2, 2, [pink, gold, aqua][(i + floor(t*6)) % 3])
        box(x - 1, y - 1, 2, 1, white)
      }
      for (const s of sides) {
        oval(24 + 8*s, 27, 3, 2, pine)
        box(22 + 8*s, 26, 5, 2, '#aaff7a')
      }
      g.restore()
    }
    function packageBox() {
      pill(6, 19, 36, 26, ink, 3)
      pill(8, 20, 32, 23, wine)
      pill(8, 21, 32, 19, red)
      box(10, 21, 4, 18, rose)
      box(7, 20, 34, 6, wine)
      pill(3, 13, 42, 11, ink)
      pill(5, 14, 38, 8, red, 1)
      box(6, 15, 36, 2, '#ff94a1')
      box(5, 20, 38, 2, wine)
      box(18, 14, 12, 29, bronze)
      box(20, 14, 8, 29, gold)
      box(21, 14, 3, 28, cream)
      box(18, 22, 12, 2, ink)
      for (const s of sides) {
        const x = 24 + s * 10
        oval(x, 9, 8, 7, ink)
        oval(x, 9, 7, 6, amber)
        oval(x, 8, 7, 5, gold)
        oval(x, 9, 4, 3, bronze)
        box(x - 3, 4, 7, 1, cream)
        line(x, 8, 24, 14, amber, 2)
        line(x, 8, 24, 14, cream)
      }
      jewelry(24, 12, red, rose)
      star(24, 32)
      sparkle(8, 31, 3 + swing, cream)
      sparkle(42, 10, 3 - swing, gold)
    }
    function card(pass) {
      const edge = pass ? violet : pine, mid = pass ? purple : jade
      const light = pass ? lilac : mint
      pill(2, 10, 44, 30, blue, 4)
      pill(3, 11, 42, 28, bronze, 3)
      pill(3, 11, 42, 26, gold, 3)
      pill(4, 11, 40, 24, cream, 2)
      pill(5, 13, 38, 22, edge, 2)
      pill(6, 14, 36, 18, mid, 1)
      for (let x = 7; x < 39; x++) {
        const u = max(0, min(13, round(6 + 4 * cos(x / 7))))
        box(x, 14, 1, u, light)
      }
      for (const x of [9,39]) {
        box(x - 2, 15, 5, 1, cream)
        box(x, 15, 1, 4, cream)
        box(x - 2, 31, 5, 1, cream)
        box(x, 28, 1, 4, cream)
      }
      if (pass) {
        for (const x of [3,44]) {
          oval(x, 24, 3, 4, blue)
          g.save()
          g.globalCompositeOperation = 'destination-out'
          oval(x === 3 ? 2 : 45, 24, 3, 3, white)
          g.restore()
        }
        for (let i = 0; i < 6; i++) box(34, 14 + i * 4, 1, 2, cream)
        star(21, 23, 2)
        for (let j = 0; j <= 25; j++) {
          pt(10+j, 31 - floor(.4*j), white)
          pt(9+j, 32 - floor(.4*j), pink)
        }
      } else {
        for (const s of sides) {
          for (let j = 0; j < 8; j++) box(24 + s*(9-j), 17+j, 2, 11-j, j < 2 ? bronze : gold)
          oval(24 + s*9, 16, 2, 2, bronze)
          oval(24 + s*9, 16, 1, 1, cream)
        }
        for (let i = 0; i < 9; i++) box(24-i, 14+i, 2*i+1, 1, i < 3 ? cream : gold)
        box(16, 22, 18, 7, gold)
        box(16, 26, 18, 2, bronze)
        box(16, 29, 18, 1, cream)
        jewelry(24, 23, sky, aqua)
      }
      sparkle(40, 9, 4 + swing, gold)
      sparkle(5, 40, 3 - swing, white)
    }
    function frame(type) {
      const cool = type === 'frameMint', cosmic = type === 'frameCosmos'
      const shade = cool ? pine : cosmic ? violet : bronze
      const middle = cool ? jade : cosmic ? purple : amber
      const edge = cool ? mint : cosmic ? lilac : gold
      const shine = cool ? '#e8ffcf' : cosmic ? aqua : cream
      for (const [pad,c] of [ink,shade,middle,edge,shine,edge,shade,ink].entries()) {
        pill(3 + pad, 4 + pad, 42 - pad*2, 40 - pad*2, c, 7 - floor(pad*.6))
      }
      g.save()
      g.globalCompositeOperation = 'destination-out'
      pill(11, 12, 26, 24, white, 3)
      g.restore()
      for (const x of [9, 38]) {
        for (const y of [10, 37]) jewelry(x, y, middle, shine)
        if (cool) {
          for (const s of sides) {
            for (let i = 0; i < 3; i++) {
              const a = x + 2*s, b = 18 + i*6
              line(a, b, x + 5*s, b - 5, pine, 3)
              line(a, b, x + 5*s, b - 5, mint, 2)
              pt(a, b, white)
            }
          }
        }
      }
      if (cosmic) {
        for (let i = 0; i < 110; i++) {
          const q = i * .057
          const a = 23 + 23*cos(q), b = 23 + sin(q)*9 - 9*cos(q)
          pt(a, b, aqua)
          pt(a, b+1, '#c0caff')
        }
        star(34, 28)
      }
      star(23, 7, 1, middle, edge)
      jewelry(23, 40, middle, shine)
      sparkle(10, 8, 3 + swing, shine)
      sparkle(39, 36, 3 - swing, shine)
    }
    function effect(sprout) {
      if (sprout) {
        oval(24, 39, 15, 5, ink)
        oval(24, 38, 14, 4, bronze)
        oval(24, 37, 12, 3, '#cd8252')
        for (const s of sides) {
          const h = s < 0 ? 4 : 0
          for (let j = 0; j < 14; j++) {
            const w = round(5*sin(PI*j/13)), x = 23 + s*(j+2), y = 28+h-j
            box(x, y-w-2, 2, w*2+5, pine)
            box(x, y-w, 2, w*2+2, jade)
            box(x, y-w, 2, w+1, mint)
          }
          line(24, 27+h, 24+s*10, 18+h, '#e4ff86', 2)
        }
        box(21, 20, 6, 19, pine)
        box(22, 21, 3, 17, mint)
        star(23, 10+swing)
      } else {
        for (let j = 0; j < 8; j++) {
          const a = j * PI / 4
          line(24 + cos(a)*14, 24 + sin(a)*14, 24 + cos(a)*20, 24 + sin(a)*20, amber, 2)
        }
        coin(24, 23 + swing, 13)
        coin(10, 33 - swing, 6)
        coin(37, 12 - swing, 6)
      }
      for (let i = 0; i < 6; i++) {
        const k = t * .6 + i * PI/3
        sparkle(24+19*cos(k), 24+19*sin(k), round(2+1.5*sin(t*4+i)), i%2 ? gold : white)
      }
    }
    function locomotive() {
      for (let j = 0; j < 4; j++) {
        const d = (j + (t * 3) % 1) / 4
        oval(34 - d * 10, 13 - d * 9, 2, 2, '#eeeaff')
        sparkle(34 - d * 10, 13 - d * 9, 2, aqua)
      }
      pill(3, 11, 22, 25, blue)
      pill(5, 14, 17, 19, purple)
      pill(7, 15, 13, 11, blue)
      box(8, 16, 11, 9, sky)
      box(8, 16, 11, 3, indigo)
      line(9, 21, 13, 17, white, 2)
      box(13, 16, 2, 9, gold)
      pill(1, 9, 25, 6, blue, 2)
      box(3, 10, 21, 3, '#a083ff')
      box(3, 10, 21, 1, white)
      box(31, 13, 7, 11, blue)
      box(33, 14, 3, 7, purple)
      box(29, 12, 11, 5, blue)
      box(30, 13, 9, 2, gold)
      pill(19, 19, 24, 16, blue, 4)
      pill(21, 21, 20, 12, indigo, 3)
      box(22, 22, 17, 4, sky)
      for (const x of [23, 31]) {
        box(x, 21, 3, 12, amber)
        box(x, 21, 2, 7, gold)
        box(x, 22, 2, 2, cream)
      }
      oval(41, 27, 4, 7, blue)
      oval(41, 27, 3, 5, lilac)
      oval(41, 27, 2, 3, cream)
      pill(2, 32, 44, 7, blue)
      box(4, 33, 40, 3, violet)
      box(6, 33, 37, 1, gold)
      for (const x of [11,25,38]) {
        oval(x, 37, 6, 6, blue)
        oval(x, 37, 5, 5, sky)
        oval(x, 37, 4, 4, indigo)
        oval(x, 37, 2, 2, gold)
        pt(x+4*cos(t*7), 37+4*sin(t*7), white)
      }
      line(11+cos(t*7)*3,37+sin(t*7)*3,38+cos(t*7)*3,37+sin(t*7)*3,lilac,2)
      star(13,29)
      sparkle(43,25,2 + swing, cream)
    }
    if (id === 'lucky') goldCat()
    else if (id === 'bunny') bunny()
    else if (id === 'astro') chick()
    else if (id === 'ufo') ufo()
    else if (id === 'gift') packageBox()
    else if (id === 'member' || id === 'pass') card(id === 'pass')
    else if (id.startsWith('frame')) frame(id)
    else if (id === 'spark' || id === 'sprout') effect(id === 'sprout')
    else if (id === 'train') locomotive()
    else if (id === 'moon') {
      g.imageSmoothingEnabled = false
      g.drawImage(scenery(false), 0, 5, 48, 39)
      star(24, 31)
      sparkle(39, 35, 2 + swing, gold)
      sparkle(9, 9, 2 - swing, gold)
    }
  }
  const sprites = new Map()
  function sprite(id, t) {
    let record = sprites.get(id)
    if (!record) {
      record = { cv: surface(48,48) }
      sprites.set(id,record)
    }
    const index = floor(t * 12)
    if (record.index !== index) {
      const g = record.cv.getContext('2d')
      g.clearRect(0, 0, 48, 48)
      paint(g, id, index / 12)
      record.index = index
    }
    return record.cv
  }
  const backdrops = []
  function scenery(night) {
    const index = night ? 1 : 0
    if (backdrops[index]) return backdrops[index]
    const cv = backdrops[index] = surface(480, 380)
    const g = cv.getContext('2d')
    const { box, pt, oval, line, pill, sparkle, star } = brush(g)
    // Sunlit lunar regolith, with the field diamond centred at (240, 184).
    let seed = 8304
    const rnd = n => floor(((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n)
    const dust = night
      ? ['#242347','#433e7b','#6b64ad','#958acc','#a79ee1','#d6cdff']
      : ['#40366c','#796fae','#ad9ddb','#cfbef2','#e5dafa','#fff3ed']
    const rock = night
      ? ['#141839','#26205d','#363087','#5342ae','#7165ce','#977aee']
      : ['#221e52','#382b72','#5345a0','#7f65c8','#a587e2','#c5a5fa']
    const frost = night ? '#abbef8' : '#fffbff', steel = night ? '#5e6aca' : '#8faaf5'
    const lake = night ? '#352a8a' : '#395fb1'
    const ash = dust[3]
    const outside = (x,y) => abs(x - 240) * .5 + abs(y - 184) > 86
    const radius = x => 117 * (1 - (abs(x - 240) / 224) ** 1.31)
    const front = x => round(184 + radius(x) + 1.8 * sin(x * .17) + .9 * sin(x * .5))
    const back = x => round(184 - radius(x) + 1.8 * sin(x * .13))
    const ledge = x => round(24 + 24 * cos(x * .085) + 12 * sin(x * .33) + 25 * sin(x * .021 + 2))
    const basalt = (x, y, w, h) => {
      for (let i = 0; i < w; i++) {
        const k = floor(4 * i / w), len = h - round(abs(i - w / 2) * min(28,h) / w) + rnd(3)
        const shade = [2,4,3,1][k]
        box(x + i, y, 1, len + 1, rock[0])
        box(x + i, y, 1, len - 2, rock[max(1,shade-1)])
        box(x + i, y, 1, round(len*.58 + 2*sin(i*.4)), rock[shade])
        if (i === 1) box(x+i,y+5,1,len*.3,rock[5])
        if (rnd(4) === 0) box(x+i,y+len-6-rnd(7),1,3,rock[shade])
        box(x + i, y - 2, 1, 4 + rnd(3), dust[shade])
      }
    }
    // Earthrise, a turquoise planet with two banks of bright clouds.
    const earth = (x, y) => {
      oval(x,y,30,30,'#6695ff38')
      oval(x,y,27,27,'#80edff57')
      oval(x,y,24,24,aqua)
      oval(x+1,y+1,23,23,'#2354b7')
      oval(x-2,y-2,20,20,'#32a4e0')
      for (let i = -18; i <= 18; i++) {
        const w = floor(sqrt(20 * 20 - i * i))
        for (let j = -w; j <= w; j++) {
          const f = sin(i * .38 + j * .11) + sin(j * .47 + sin(i * .47)) + cos((i - j) * .42)
          if (f > .65) pt(x+j-2,y+i-2, i + j < -6 ? '#b7ef9f' : '#53ca9f')
        }
      }
      for (const [u,v,w] of [[-17,-11,15],[-12,-13,14],[1,-5,15],[5,-7,6],[-21,0,14],[-15,2,15],[-7,10,17],[3,8,12],[6,7,7]]) {
        box(x+u,y+v,w,2,'#eceeff')
        box(x+u+3,y+v+2,w-5,1,'#b5eaff')
      }
      oval(x+35,y-15,5,5,'#a790d3')
      oval(x+33,y-16,3,3,'#ffdce4')
      sparkle(x-16,y-16,3,white)
    }
    earth(318,40)
    // Wrinkled rim and hanging, faceted basalt columns.
    for (let x = 17; x < 464;) {
      const w = 8 + rnd(15)
      const y = front(x) - 9
      const h = min(372-y,max(13,18 + rnd(13) + radius(x) * .31 + ledge(x) * .28))
      basalt(x,y,min(w,464-x),round(h))
      x += w
    }
    for (let x = 17; x <= 463; x++) {
      const start = back(x), end = front(x)
      box(x, start - 2, 1, end - start + 11, rock[0])
      box(x, start - 1, 1, end - start + 9, rock[4])
      box(x, start, 1, end - start + 5, dust[1])
      box(x, start, 1, end - start + 2, dust[5])
      box(x, start + 2, 1, end - start - 4, ash)
      for (let k = 0; k < 3; k++) {
        const d = 11 + 3 * sin(x*.031+k*4) + 2 * sin(x*.13+k*2)
        const y = k === 2 ? start + d : end - d - k*3
        if (y > start + 1 && y < end - 3) box(x, y, 1, 2, dust[k ? 2 : 4])
      }
      if (x % 5 < 2) box(x,end+5,1,3+rnd(3),rock[3])
    }
    for (let i = 0; i < 1800; i++) {
      const x = 20 + rnd(440), y = back(x) + 3 + rnd(2*radius(x))
      if (y < front(x)-4) box(x,y,1+rnd(4),1+rnd(2),rnd(2)?dust[2]:dust[4])
    }
    function crater(x,y,r) {
      const h = max(2,round(r*.43))
      oval(x+1,y+2,r+1,h+1,dust[2])
      oval(x,y-1,r+1,h+1,dust[5])
      oval(x,y,r,h,dust[4])
      oval(x,y,r-2,h-1,dust[1])
      oval(x+1,y+1,r-4,max(1,h-2),dust[2])
      box(x-r+5,y+1,max(1,r*.4),1,dust[3])
      for (let j = 0; j < r/3; j++) {
        const a = rnd(360)*PI/180
        box(x+(r+1)*cos(a),y+(h+1)*sin(a),2,1,dust[rnd(2)?2:4])
      }
    }
    for (const [x,y,r] of [[59,179,21],[80,159,7],[287,95,15],[258,89,5],[400,197,9],
        [365,227,14],[176,264,8],[251,280,16],[270,267,6],[100,224,7],[321,253,8],[340,243,4]]) crater(x,y,r)
    for (let j = 0; j < 190; j++) {
      const x = 35 + rnd(410), y = back(x)+4+rnd(radius(x)*2)
      if (!outside(x,y)|| y>front(x)-4) continue
      const r = 1+rnd(3)
      oval(x,y,r+1,r-1,dust[1])
      oval(x,y-1,r,r-1,dust[2])
      box(x-r+1,y-r,r,1,dust[5])
    }
    // Blue and rose crystal prisms grow in small geodes.
    function shard(x, y, h, lean, color) {
      const palette = color ? [violet,'#b85ad3','#f289e1','#ffd2fc'] : [indigo,'#338edb','#41e5ee',aqua]
      const width = round(h*.24)
      for (let j = 0; j <= h; j++) {
        const center = round(x+lean*j/h)
        const w = max(1,round(width*min(.67+.46*j/h,3.5*(1-j/h))))
        box(center-w-1,y-j,w*2+3,1,blue)
        box(center-w,y-j,w*2+1,1,palette[0])
        box(center-w,y-j,w,1,palette[2])
        if (j>h*.69) box(center-w,y-j,w,1,palette[3])
        if (j>=h*.64) box(center,y-j,w,1,palette[1])
        box(center-w,y-j,1,1,white)
        if (j < h*.72) pt(center,y-j,palette[3])
      }
    }
    function gems(x,y,h,c=0) {
      oval(x,y,round(h*.67),round(h*.17),dust[1])
      shard(x-7,y-2,round(.75*h),-round(.32*h),c)
      shard(x+5,y-2,h,round(.12*h),1-c)
      shard(x+10,y+1,round(.52*h),round(.26*h),c)
      shard(x-1,y+3,round(.45*h),-2,c)
      sparkle(x+3,y-h+4,3,white)
    }
    gems(285,100,29,1)
    oval(74,148,31,9,rock[2])
    oval(74,146,31,9,dust[3])
    gems(65,148,33)
    gems(423,180,43,1)
    gems(302,264,24)
    gems(143,239,19,1)
    // Paired glass greenhouse and airlock, surrounded by an illuminated walkway.
    oval(142,127,64,18,dust[2])
    for (let k=0;k<18;k++) {
      const x = 77 + k*3
      box(x,109-k*.31,4,31-k*.6,rock[k%5===0?1:3])
    }
    oval(142,116,65,22,dust[4])
    oval(142,115,65,21,dust[3])
    oval(157,107,78,16,dust[2])
    oval(153,104,74,16,dust[1])
    oval(151,101,72,15,steel)
    for (let j=0;j<3;j++) {
      const x=163+j*12, y=117+j*4
      oval(x,y,8,3,dust[1])
      oval(x,y-1,7,2,frost)
    }
    function dome(x,y,r,h) {
      const glass = night ? ['#1d3572','#1b639d','#2a9cb9','#48e6df'] : ['#245494','#2e93cd','#58cde1','#b7f8f1']
      for (let j=0;j<=h;j++){
        const w=round(r*sqrt(1-(j/h)**2))
        box(x-w-3,y-j,w*2+7,1,blue)
        box(x-w-2,y-j,w*2+5,1,steel)
        box(x-w,y-j,w*2+1,1,glass[0])
        box(x-w,y-j,round(1.75*w),1,glass[1])
        box(x-w+1,y-j,round(1.38*w),1,glass[2])
        if (j>.45*h) box(x-w+2,y-j,round(.3*w),1,glass[3])
      }
      for(let j=-r+6;j<r-3;j+=7) {
        const z=round((1-abs(j)/r)*h*.54)
        line(x+j,y,x+j,y-z,pine,2)
        for (let k=0;k<3;k++) {
          const yy=y-k*z/4-2
          oval(x+j-3,round(yy-2),4,2,jade)
          oval(x+j+3,round(yy-4),4,2,mint)
        }
        oval(x+j,y-z,3,3,j%3 ? amber:rose)
        pt(x+j-1,y-z-2,cream)
      }
      for (let j=0;j<h;j++) {
        const w=round(r*sqrt(1-(j/h)**2))
        for (let m of [-1,-.54,.54,1]) {
          box(x+w*m-1,y-j,3,1,lake)
          box(x+w*m-1,y-j,1,1,frost)
        }
      }
      box(x-r+3,y-h*.41,r*2-5,2,steel)
      box(x-r+3,y-h*.41,r*2-5,1,frost)
      pill(x-r-3,y,r*2+7,10,blue)
      pill(x-r-1,y+1,r*2+3,7,steel)
      box(x-r+1,y+1,r*2-1,3,frost)
      box(x-r+1,y+6,r*2-1,1,aqua)
      sparkle(x-r*.7,y-h*.66,3,white)
    }
    oval(109,120,29,9,dust[1])
    for (const x of [89,101,113,125]) {
      box(x-3,115,7,8,blue)
      box(x-2,116,4,6,steel)
      box(x-2,116,1,6,white)
    }
    dome(109,106,26,27)
    // White ceramic pressure shell with dark viewport, solar beacon and gold door trim.
    box(175,18,3,40,blue)
    box(176,20,1,38,white)
    oval(176,18,4,4,blue)
    oval(176,18,3,3,rose)
    pill(161,29,32,10,blue)
    pill(163,31,28,7,steel)
    box(164,31,24,2,frost)
    dome(175,70,45,36)
    pill(131,73,90,33,blue,5)
    pill(133,75,86,29,steel,4)
    pill(134,75,77,22,frost,3)
    for (const x of [146,204]) {
      oval(x,86,10,10,blue)
      oval(x,85,9,9,gold)
      oval(x,85,7,7,indigo)
      oval(x,85,5,5,night ? amber : sky)
      box(x-3,81,4,2,white)
      box(x+1,85,2,5,night ? cream : aqua)
      box(x-4,98,9,2,indigo)
    }
    pill(156,66,38,43,blue,6)
    pill(158,68,34,39,steel,5)
    pill(160,69,30,33,frost,5)
    pill(163,76,24,30,blue,4)
    pill(165,78,20,28,bronze,3)
    pill(166,79,18,25,amber,2)
    box(167,80,16,18,gold)
    box(169,81,12,15,cream)
    box(174,78,2,27,bronze)
    star(175,73)
    for(let j=0;j<3;j++) {
      box(160-j*2,105+j*3,30+4*j,4,blue)
      box(161-j*2,105+j*3,28+4*j,2,frost)
    }
    // A pair of blue solar arrays with metallic gold struts.
    function solar(x,y) {
      oval(x+3,y,23,5,dust[1])
      for (const sign of [-1,1]) {
        const a=x+sign*13
        box(a-2,y-20,5,20,blue)
        box(a-1,y-20,2,18,steel)
        box(a-4,y-3,9,3,gold)
      }
      for(let j=0;j<23;j++){
        const a=x-14-floor(j/2),z=y-31+j
        box(a,z,43,1,j===0||j===22?blue:indigo)
        for(let k=0;k<5;k++)box(a+k*10+1,z,1,1,j%7===0?cream:aqua)
        if(j%7===1)box(a+1,z,41,1,sky)
        box(a+14,z,5,1,'#86f8ff72')
      }
      line(x-14,y-31,x-25,y-9,blue,2)
      line(x+28,y-31,x+17,y-9,blue,2)
    }
    solar(340,120)
    solar(382,141)
    // Warm beacons frame the diamond without covering planted fruit.
    for (const [x,y] of [[74,208],[126,237],[200,274],[367,225],[398,157],[234,92]]) {
      oval(x,y,5,2,dust[1])
      box(x-2,y-10,5,10,blue)
      box(x-1,y-8,2,7,steel)
      pill(x-4,y-14,9,9,blue)
      pill(x-3,y-13,7,6,amber)
      box(x-2,y-12,5,3,cream)
    }
    for (const [x,y,r] of [[74,264,7],[122,301,4],[356,304,8],[406,269,5],[199,357,4]]) {
      basalt(x-r,y,2*r,round(r*1.6))
      oval(x,y-2,r,round(r*.5),dust[4])
    }
    return cv
  }
  function moon(ctx, t, night, weather) {
    ctx.drawImage(scenery(night), 0, 0)
    const { box, oval, sparkle } = brush(ctx)
    ctx.save()
    // Pulsing dock lights and drifting crystal dust above the rim.
    for(const [x,y] of [[74,208],[126,237],[200,274],[367,225],[398,157],[234,92]]) {
      ctx.globalAlpha = (night ? .32 : .16) + .07 * sin(t*2+x)
      oval(x,y-10,10,9,gold)
      ctx.globalAlpha = 1
      box(x-1,y-12,3,2,white)
    }
    const beacon = max(0, sin(4*t))
    ctx.globalAlpha = beacon * .46
    oval(176,18,8,8,rose)
    ctx.globalAlpha = 1
    sparkle(176,18,round(2*beacon),white)
    for (let i=0;i<42;i++) {
      const angle = i*2.39996
      const v = (t*.22+i*.119)%1
      const x = 240 + cos(angle)*205 + 4*sin(i+v*4)
      const y = 184 + sin(angle)*109 - 20*v
      if (abs(x-240)*.5+abs(y-184)<88) continue
      ctx.globalAlpha = sin(v*PI)
      sparkle(x,y,round(2*sin(v*PI)),i%2 ? aqua : cream)
    }
    ctx.restore()
  }
  return { moon, sprite }
})()

function drawClubArt(ctx, id, t = 0) {
  ctx.save()
  ctx.resetTransform()
  ctx.imageSmoothingEnabled = false
  const { width, height } = ctx.canvas
  ctx.clearRect(0, 0, width, height)
  ctx.drawImage(clubSprites.sprite(id, t), 0, 0, width, height)
  ctx.restore()
}

// Blit into a scene without clearing the shared canvas.
function drawClubSprite(ctx, id, x, y, t = 0, scale = 1) {
  ctx.save()
  const size = Math.round(48 * scale)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(clubSprites.sprite(id, t), Math.round(x - size / 2), Math.round(y - size / 2), size, size)
  ctx.restore()
}

function drawStarTrain(ctx, x, y, t = 0, scale = 1) {
  drawClubSprite(ctx, 'train', x, y, t, scale)
}

function drawMoonFarm(ctx, t = 0, night = false, weather = 0) {
  clubSprites.moon(ctx, t, night, weather)
}
