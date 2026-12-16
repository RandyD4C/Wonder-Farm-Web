// Use the same 32-pixel grid for profile portraits and the smaller ranking icons.
function drawFarmBadge(ctx, kind, index = 0) {
  const ink = '#402638', eye = '#2a1d31', white = '#fffef2', cream = '#ffefc8'
  const pink = '#ff928e', red = '#e64a4e', wine = '#9e3550', lilac = '#c5b5cf'
  const orange = '#ed7429', gold = '#ffbd38', lemon = '#ffed77', brown = '#ad5331'
  const tan = '#e59248', cocoa = '#8d4839', milk = '#fff4e7', sky = '#59c8ff'
  const pixels = new Array(32 * 32)
  function box(x, y, w, h, color) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) pixels[j * 32 + i] = color
  }
  function dot(x, y, color) {
    box(x, y, 1, 1, color)
  }
  function oval(x, y, rx, ry, color) {
    for (let i = -ry; i <= ry; i++) {
      const dx = Math.round(rx * Math.sqrt(1 - (i / (ry + 0.22)) ** 2))
      box(x - dx, y + i, 2 * dx + 1, 1, color)
    }
  }
  function rows(x, y, widths, color) {
    widths.forEach((w, i) => box(x - w, y + i, 2 * w + 1, 1, color))
  }
  function outline() {
    const mask = pixels.slice()
    for (let i = 0; i < 1024; i++) {
      const side = (i % 32 && mask[i - 1]) || (i % 32 < 31 && mask[i + 1])
      if (!mask[i] && (side || mask[i - 32] || mask[i + 32])) pixels[i] = ink
    }
  }
  function eyes(y, iris) {
    for (const x of [10, 21]) {
      box(x - 1, y - 2, 4, 5, eye)
      box(x, y - 3, 2, 7, eye)
      box(x, y + 2, 2, 1, iris)
      box(x - 1, y - 2, 2, 2, white)
      dot(x + 1, y, white)
    }
  }
  function cheeks(y) {
    for (const x of [6, 25]) {
      box(x - 1, y, 3, 2, pink)
      box(x - 1, y, 2, 1, '#ffc1a0')
    }
  }
  function nose(y, color) {
    box(14, y, 4, 1, ink)
    box(15, y, 2, 3, ink)
    box(15, y, 2, 1, color)
    box(13, y + 3, 2, 1, ink)
    box(17, y + 3, 2, 1, ink)
    dot(12, y + 2, ink)
    dot(19, y + 2, ink)
  }
  function head(base, shade, top = 7) {
    oval(15, 17, 12, 10, shade)
    oval(16, 17, 12, 10, shade)
    oval(15, 16, 11, 16 - top, base)
    oval(16, 16, 11, 16 - top, base)
    box(5, 16, 22, 5, base)
    oval(15, 20, 10, 5, base)
    oval(16, 20, 10, 5, base)
  }
  function collar(color, shade, bell = false) {
    oval(15, 26, 8, 3, ink)
    oval(16, 26, 8, 3, ink)
    box(8, 25, 16, 3, color)
    box(10, 28, 12, 1, shade)
    if (bell) {
      box(13, 26, 6, 4, ink)
      box(14, 27, 4, 3, gold)
      box(14, 27, 3, 1, lemon)
      box(15, 29, 2, 1, brown)
    }
  }
  function cat() {
    collar('#46cc99', '#178067', true)
    for (let i = 0; i < 2; i++) {
      const x = i ? 24 : 7
      rows(x, 3, [1, 2, 3, 3, 4, 4, 4, 4, 4, 4, 4], orange)
      rows(x, 4, [1, 2, 2, 3, 3, 3, 3], gold)
      rows(x, 6, [0, 1, 2, 2, 2, 2, 2], wine)
      rows(x, 7, [0, 1, 2, 2, 2], pink)
    }
    head(gold, orange)
    box(14, 7, 4, 3, orange)
    box(15, 9, 2, 3, orange)
    box(10, 8, 2, 3, orange)
    box(20, 8, 2, 3, orange)
    box(7, 11, 3, 1, lemon)
    box(6, 12, 2, 2, lemon)
    oval(15, 23, 8, 3, cream)
    oval(16, 23, 8, 3, cream)
    oval(15, 21, 4, 3, white)
    oval(16, 21, 4, 3, white)
    eyes(16, '#58c795')
    cheeks(19)
    nose(20, pink)
    box(2, 21, 5, 1, cocoa)
    box(25, 21, 5, 1, cocoa)
    box(3, 24, 4, 1, cocoa)
    box(25, 24, 4, 1, cocoa)
  }
  function bunny() {
    collar('#ab80ee', '#7152b2')
    oval(10, 8, 4, 7, lilac)
    oval(10, 8, 3, 7, white)
    oval(10, 8, 1, 5, pink)
    oval(22, 8, 4, 6, lilac)
    oval(22, 7, 3, 5, white)
    oval(22, 8, 1, 4, pink)
    oval(25, 5, 3, 3, white)
    box(25, 7, 3, 1, '#ead7ed')
    oval(15, 19, 12, 9, lilac)
    oval(16, 19, 12, 9, lilac)
    oval(15, 18, 11, 9, white)
    oval(16, 18, 11, 9, white)
    oval(15, 20, 12, 6, milk)
    oval(16, 20, 12, 6, milk)
    box(8, 17, 16, 6, white)
    eyes(18, '#bb78cb')
    cheeks(21)
    nose(21, pink)
    for (const [x, y] of [[23, 7], [26, 10], [23, 13], [20, 10]]) {
      oval(x, y, 2, 2, wine)
      oval(x, y, 2, 1, red)
      oval(x, y - 1, 1, 1, pink)
      dot(x - 1, y - 1, white)
    }
    oval(23, 10, 2, 2, brown)
    oval(23, 10, 1, 1, gold)
    box(22, 9, 2, 1, lemon)
  }
  function chick() {
    for (const x of [10, 21]) {
      oval(x, 28, 3, 1, orange)
      box(x - 2, 28, 5, 1, gold)
    }
    oval(15, 17, 12, 10, orange)
    oval(16, 17, 12, 10, orange)
    oval(15, 16, 11, 10, gold)
    oval(16, 16, 11, 10, gold)
    oval(15, 15, 11, 9, lemon)
    oval(16, 15, 11, 9, lemon)
    box(8, 11, 4, 1, white)
    box(9, 10, 4, 1, white)
    for (const x of [4, 27]) {
      oval(x, 21, 2, 4, orange)
      oval(x, 20, 2, 3, gold)
      box(x - 1, 18, 2, 2, lemon)
    }
    eyes(15, orange)
    cheeks(18)
    box(12, 18, 8, 4, brown)
    box(14, 17, 4, 6, brown)
    box(13, 18, 6, 2, orange)
    box(14, 18, 4, 1, gold)
    box(14, 21, 4, 1, red)
    box(15, 4, 2, 4, '#217453')
    for (const [x, y] of [[12, 4], [19, 3]]) {
      oval(x, y, 3, 2, '#349954')
      box(x - 2, y - 1, 5, 1, '#b3ed63')
      box(x - 1, y, 4, 1, '#72ce51')
    }
  }
  function cow() {
    const slate = '#50445b', grey = '#807387'
    collar('#50a8ef', '#2d56ac', true)
    for (const x of [5, 26]) {
      oval(x, 12, 4, 3, slate)
      oval(x, 13, 3, 1, pink)
    }
    for (const x of [9, 22]) {
      rows(x, 3, [0, 1, 1, 2, 2, 3, 3], brown)
      rows(x, 3, [0, 0, 1, 1, 1, 2], gold)
      box(x - 1, 6, 1, 2, lemon)
    }
    head(white, lilac)
    oval(9, 14, 5, 5, slate)
    oval(11, 11, 3, 3, slate)
    box(9, 10, 2, 1, grey)
    box(7, 11, 2, 2, grey)
    oval(21, 9, 2, 2, slate)
    box(22, 9, 3, 2, slate)
    eyes(15, sky)
    cheeks(18)
    oval(15, 22, 7, 4, wine)
    oval(16, 22, 7, 4, wine)
    oval(15, 22, 6, 3, pink)
    oval(16, 22, 6, 3, pink)
    box(11, 20, 9, 1, '#ffb7af')
    for (const x of [12, 18]) box(x, 21, 2, 2, wine)
  }
  function pup() {
    collar(red, wine)
    head('#ffcd74', tan)
    for (const x of [5, 26]) {
      oval(x, 13, 4, 8, cocoa)
      oval(x, 12, 3, 7, brown)
      oval(x, 10, 3, 5, tan)
      box(x - 1, 7, 3, 1, '#ffd49c')
    }
    oval(10, 15, 4, 6, tan)
    rows(15, 9, [1, 1, 1, 2, 2, 2, 2, 2, 3, 3], cream)
    oval(15, 21, 7, 5, cream)
    oval(16, 21, 7, 5, cream)
    eyes(15, gold)
    cheeks(19)
    box(13, 18, 6, 2, ink)
    box(14, 20, 4, 1, ink)
    box(14, 18, 2, 1, '#b18388')
    box(15, 21, 2, 1, ink)
    box(12, 22, 8, 1, ink)
    box(13, 23, 6, 2, ink)
    box(14, 25, 4, 1, ink)
    box(14, 23, 4, 2, red)
    box(15, 24, 2, 1, pink)
  }
  function bear() {
    collar(gold, orange)
    for (const x of [7, 24]) {
      oval(x, 9, 5, 5, cocoa)
      oval(x, 8, 4, 4, tan)
      oval(x, 9, 3, 3, brown)
      oval(x, 9, 2, 2, '#ffb37a')
    }
    head('#d88143', cocoa)
    box(11, 8, 7, 1, tan)
    for (const x of [10, 21]) box(x - 1, 11, 3, 1, cream)
    oval(15, 21, 6, 4, cream)
    oval(16, 21, 6, 4, cream)
    eyes(16, tan)
    cheeks(20)
    nose(19, cocoa)
    box(13, 19, 6, 1, ink)
    box(14, 20, 4, 1, ink)
    box(15, 19, 2, 1, '#c88268')
    for (const x of [12, 19]) box(x, 27, 2, 2, orange)
  }
  function medal() {
    const [mid, light, dark, ribbon, stripe] = [
      [gold, lemon, '#b7541f', wine, '#ff6260'],
      ['#b9d8f3', '#f3fbff', '#56618c', '#30549b', sky],
      ['#e99555', '#ffc28b', '#984436', '#733f92', '#b487f3'],
    ][index] || []
    for (let i = 0; i < 11; i++) {
      const x = 8 - Math.floor(i / 2)
      for (const start of [x, 24 - x]) {
        box(start, 18 + i, 8, 1, ribbon)
        box(start + 2, 18 + i, 4, 1, stripe)
      }
    }
    for (const x of [3, 21]) {
      box(x, 29, 3, 1, ribbon)
      box(x + 5, 29, 3, 1, ribbon)
      box(x, 28, 2, 2, stripe)
      box(x + 6, 28, 2, 2, stripe)
    }
    oval(15, 13, 11, 11, ink)
    oval(15, 12, 11, 11, dark)
    oval(15, 11, 11, 10, mid)
    oval(15, 11, 10, 9, light)
    oval(15, 12, 9, 9, mid)
    oval(15, 12, 8, 8, dark)
    oval(15, 13, 7, 7, mid)
    oval(15, 12, 6, 6, light)
    const digit = [
      ['00110', '01110', '11110', '00110', '00110', '00110', '11111'],
      ['11110', '10011', '00011', '00110', '01100', '11000', '11111'],
      ['11110', '00011', '00011', '01110', '00011', '00011', '11110'],
    ][index]
    for (const shift of [1, 0]) {
      digit.forEach((line, y) => {
        for (let i = 0; i < 5; i++)
          if (line[i] === '1') dot(13 + i, 9 + y + shift, shift ? mid : ink)
      })
    }
    box(7, 6, 5, 1, white)
    box(9, 4, 1, 5, white)
    box(21, 17, 3, 1, white)
    box(22, 16, 1, 3, white)
  }
  function cup() {
    for (const x of [1, 22]) {
      box(x, 6, 9, 3, orange)
      box(x + 1, 6, 7, 1, lemon)
      box(x, 8, 1, 5, gold)
      box(x + 8, 8, 1, 5, gold)
      box(x + 1, 12, 7, 2, gold)
      box(x + 2, 14, 5, 2, orange)
    }
    box(13, 18, 6, 7, brown)
    box(14, 20, 4, 4, gold)
    box(14, 20, 1, 4, lemon)
    box(11, 23, 10, 2, gold)
    box(8, 25, 16, 4, brown)
    box(9, 25, 14, 2, tan)
    box(7, 28, 18, 2, ink)
    box(12, 26, 8, 2, gold)
    box(12, 26, 6, 1, lemon)
    for (let i = 0; i < 15; i++) {
      const x = 6 + Math.round(7 * (i / 14) ** 3)
      box(x, 5 + i, 32 - 2 * x, 1, brown)
      box(x + 1, 5 + i, 30 - 2 * x, 1, orange)
      box(x + 1, 5 + i, 26 - 2 * x, 1, gold)
      if (i < 12) box(x + 2, 5 + i, 2, 1, lemon)
    }
    box(5, 2, 22, 4, brown)
    box(6, 2, 20, 3, gold)
    box(7, 2, 18, 1, lemon)
    box(9, 2, 4, 1, white)
    const star = [
      '.....dd.....',
      '....dwwd....',
      '....dwwd....',
      'ddddwwwwdddd',
      '.dwwwwwwwwd.',
      '..dwwwwwwd..',
      '...dwwwwd...',
      '..dwwwwwwd..',
      '..dwwddwwd..',
      '..dwd..dwd..',
      '..dd....dd..',
    ]
    star.forEach((line, y) => {
      for (let x = 0; x < line.length; x++) {
        if (line[x] === 'd') dot(x + 10, y + 7, brown)
        if (line[x] === 'w') dot(x + 10, y + 7, x < 6 ? white : lemon)
      }
    })
  }
  function pals() {
    oval(14, 9, 2, 7, lilac)
    oval(14, 8, 2, 6, white)
    box(14, 4, 1, 7, pink)
    oval(24, 9, 3, 7, lilac)
    oval(24, 8, 2, 6, white)
    box(24, 4, 1, 7, pink)
    oval(20, 16, 10, 7, lilac)
    oval(20, 15, 9, 7, white)
    box(16, 12, 2, 4, eye)
    box(24, 12, 2, 4, eye)
    dot(16, 12, white)
    dot(24, 12, white)
    box(26, 16, 2, 2, pink)
    box(20, 15, 2, 1, wine)
    box(19, 17, 4, 1, ink)
    outline()
    for (const x of [4, 17]) {
      rows(x, 12, [1, 2, 2, 3, 3, 3, 3, 3], ink)
      rows(x, 13, [1, 1, 2, 2, 2, 2], gold)
      rows(x, 15, [0, 1, 1], pink)
    }
    oval(10, 22, 9, 8, ink)
    oval(10, 22, 8, 7, orange)
    oval(10, 21, 8, 6, gold)
    oval(10, 25, 5, 3, cream)
    for (const x of [6, 14]) {
      box(x - 1, 19, 3, 4, eye)
      dot(x - 1, 19, white)
      box(x - 1, 23, 3, 1, pink)
    }
    box(9, 23, 3, 1, ink)
    box(8, 25, 2, 1, ink)
    box(11, 25, 2, 1, ink)
    dot(10, 24, ink)
    box(9, 15, 3, 3, orange)
    box(22, 22, 7, 3, red)
    box(22, 21, 3, 1, red)
    box(26, 21, 3, 1, red)
    box(23, 25, 5, 1, red)
    box(24, 26, 3, 1, red)
    dot(25, 27, red)
    box(23, 22, 2, 1, pink)
  }
  if (kind === 'avatar') [cat, bunny, chick, cow, pup, bear][index]?.()
  if (kind === 'medal' && index >= 0 && index <= 2) medal()
  if (kind === 'cup') cup()
  if (kind === 'pals') pals()
  outline()

  // Snap both edges of each stripe to the destination pixel grid, even for 28px buttons.
  const { width, height } = ctx.canvas
  const size = Math.min(width, height)
  const edges = Array.from({ length: 33 }, (_, i) => Math.round((size * i) / 32))
  // Keep the thin horizontal strokes of the numbers intact on compact medals.
  if (size === 28 && kind === 'medal') {
    for (let i = 1; i <= 32; i++) edges[i] = edges[i - 1] + ([2, 8, 23, 29].includes(i - 1) ? 0 : 1)
  }
  ctx.save()
  ctx.resetTransform()
  ctx.clearRect(0, 0, width, height)
  ctx.translate(Math.floor((width - size) / 2), Math.floor((height - size) / 2))
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32;) {
      const color = pixels[y * 32 + x]
      let end = x + 1
      while (end < 32 && pixels[y * 32 + end] === color) end++
      if (color) {
        ctx.fillStyle = color
        ctx.fillRect(edges[x], edges[y], edges[end] - edges[x], edges[y + 1] - edges[y])
      }
      x = end
    }
  }
  ctx.restore()
}
