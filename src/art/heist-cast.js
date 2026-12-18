const heistCast = (() => {
  const ink = '#251c38', slate = '#463857', white = '#fffef0', cream = '#ffe3ad'
  const red = '#f33443', wine = '#a32045', pink = '#ff8170', gold = '#ffb82b', lemon = '#fff077'

  // A single right-facing tile per pose, mirrored at the collision anchor.
  function sprite(paint) {
    const frames = []
    return (g, x, y, dir = 1, step = 0) => {
      if (!frames[step]) {
        const tile = ranchTile(32, 40)
        const frame = document.createElement('canvas')
        frame.width = 32
        frame.height = 40
        paint(tile, step === 1 ? 1 : step === 2 ? -1 : 0)
        tile.draw(frame.getContext('2d'))
        frames[step] = frame
      }
      g.save()
      g.translate(Math.round(x), Math.round(y))
      if (dir < 0) g.scale(-1, 1)
      g.drawImage(frames[step], -16, -28)
      g.restore()
    }
  }

  const chicken = sprite(({ r, d, e, l }, stride) => {
    const shade = '#c6afba', down = '#fff2d3', b = Math.min(0, stride)
    for (const side of [-1, 1]) {
      const x = 15 + side * (3 + stride * 2), y = side * stride < 0 ? 34 : 36
      r(x - 1, 32, 2, y - 31, '#eb722a')
      r(x - 1, y, 4, 1, gold)
    }
    // Tail and two ends of the fluttering neckerchief.
    e(7, 28 + b, 3, 3, shade)
    l(4, 24 + b, 8, 29 + b, white, 3)
    l(4, 28 + b, 8, 30 + b, down, 2)
    l(3, 18 + stride * 2, 12, 25 + b, wine, 3)
    l(3, 18 + stride * 2, 12, 25 + b, red, 2)
    l(3, 22 + stride * 2, 11, 25 + b, red, 2)
    r(4, 19 + stride * 2, 2, 1, pink)
    e(15, 29 + b, 8, 5, shade)
    e(16, 29 + b, 7, 4, down)
    e(17, 29 + b, 6, 3, white)
    e(17, 27 + b, 7, 2, wine)
    r(10, 26 + b, 13, 3, red)
    e(10, 30 + stride, 4, 2, shade)
    e(10, 29 + stride, 4, 2, down)
    r(8, 28 + stride, 5, 2, white)
    // Puffy cheeks, comb and a dark domino mask.
    e(18, 21 + b, 8, 6, shade)
    e(19, 21 + b, 7, 6, white)
    r(14, 25 + b, 10, 1, down)
    for (const [x, y] of [[14, 15], [18, 13], [21, 14]]) {
      e(x, y + b, 2, 2, wine)
      e(x, y - 1 + b, 2, 2, red)
      r(x - 1, y - 2 + b, 2, 1, pink)
    }
    r(10, 19 + b, 17, 4, ink)
    r(11, 19 + b, 5, 1, slate)
    for (const x of [17, 24]) {
      e(x, 21 + b, 3, 3, ink)
      r(x - 2, 20 + b, 4, 3, white)
      r(x - 1, 20 + b, 2, 3, ink)
      d(x - 1, 20 + b, white)
      r(x - 2, 24 + b, 2, 1, pink)
    }
    e(21, 24 + b, 3, 1, '#d76824')
    r(19, 23 + b, 5, 2, gold)
    r(20, 23 + b, 3, 1, lemon)
  })

  const dog = sprite(({ r, d, e, l }, stride) => {
    const dark = '#743642', low = '#af5028', fur = '#ec8b35', light = '#ffc25c'
    const b = Math.min(0, stride)
    l(4, 20 + stride * 2, 7, 28 + b, low, 4)
    l(4, 20 + stride * 2, 7, 26 + b, fur, 3)
    e(5, 20 + stride * 2, 2, 2, cream)
    for (const side of [-1, 1]) {
      const x = 14 + side * (6 + stride * 2), y = side * stride < 0 ? 33 : 35
      r(x - 2, 29, 5, y - 28, low)
      e(x + 1, y, 3, 1, cream)
    }
    e(13, 28 + b, 9, 6, low)
    e(12, 27 + b, 8, 5, fur)
    e(9, 26 + b, 4, 3, dark)
    e(18, 30 + b, 4, 4, cream)
    e(17, 28 + b, 8, 2, wine)
    r(10, 27 + b, 14, 2, red)
    e(18, 30 + b, 2, 2, dark)
    e(18, 30 + b, 1, 1, gold)
    d(18, 29 + b, lemon)
    // Floppy ears and a white blaze down the muzzle.
    e(24, 18 + stride, 4, 5, dark)
    e(18, 20 + b, 9, 7, low)
    e(18, 19 + b, 8, 6, fur)
    e(14, 17 + b, 4, 3, light)
    e(10, 19 + stride, 4, 6, dark)
    e(10, 18 + stride, 3, 5, low)
    r(8, 15 + stride, 2, 5, fur)
    e(21, 19 + b, 2, 6, cream)
    for (const x of [16, 24]) {
      r(x - 1, 17 + b, 3, 1, dark)
      r(x - 1, 19 + b, 3, 3, ink)
      d(x - 1, 19 + b, white)
    }
    e(21, 25 + b, 4, 2, ink)
    e(22, 27 + b, 1, 2, pink)
    d(22, 28 + b, red)
    for (const x of [19, 24]) e(x, 24 + b, 4, 2, cream)
    e(22, 22 + b, 3, 1, ink)
    r(20, 21 + b, 2, 1, slate)
    d(17, 24 + b, low)
    d(26, 24 + b, low)
  })

  const baker = sprite(({ r, d, e, l }, stride) => {
    const shade = '#a6a3c3', cloth = '#e9e3ed', skin = '#ffbb7a', hair = '#712e32'
    const b = Math.min(0, stride)
    for (const side of [-1, 1]) {
      const x = 15 + side * (4 + stride), y = side * stride < 0 ? 33 : 35
      r(x - 2, 28, 5, 7, slate)
      r(x - 2, y, 6, 2, ink)
      r(x - 1, y, 4, 1, hair)
    }
    // The rolling pin swings in the far hand.
    r(26, 14 + stride, 2, 16, hair)
    r(25, 16 + stride, 4, 9, '#b45d32')
    r(25, 16 + stride, 3, 8, '#f89942')
    r(26, 16 + stride, 1, 7, cream)
    e(25, 27 + stride, 2, 2, skin)
    e(15, 26 + b, 9, 7, shade)
    e(15, 25 + b, 8, 7, cloth)
    e(17, 26 + b, 6, 5, white)
    r(17, 24 + b, 1, 6, shade)
    for (const x of [15, 20]) for (const y of [26, 29]) d(x, y + b, ink)
    e(15, 22 + b, 7, 2, wine)
    l(15, 22 + b, 19, 24 + b, red, 2)
    e(7 + stride, 25 - stride, 3, 4, shade)
    e(7 + stride, 24 - stride, 3, 3, white)
    e(8 + stride, 29 - stride, 2, 2, skin)
    e(16, 15 + b, 9, 8, hair)
    e(17, 16 + b, 8, 6, skin)
    e(9, 17 + b, 2, 2, skin)
    r(11, 12 + b, 2, 5, hair)
    for (const x of [15, 22]) {
      r(x - 1, 13 + b, 3, 1, hair)
      r(x - 1, 15 + b, 2, 2, ink)
      r(x - 2, 17 + b, 4, 2, pink)
      e(x, 20 + b, 3, 1, ink)
      e(x, 19 + b, 3, 1, hair)
    }
    e(19, 18 + b, 2, 1, '#fa7549')
    r(18, 17 + b, 3, 1, cream)
    // Puffy chef's hat with a pleated band.
    r(8, 8 + b, 17, 5, shade)
    r(9, 8 + b, 15, 4, white)
    for (const x of [10, 14, 21]) r(x, 9 + b, 1, 3, cloth)
    for (const [x, y] of [[10, 7], [21, 7], [15, 6]]) {
      e(x, y + b, 5, 4, cloth)
      e(x, y - 1 + b, 4, 3, white)
    }
  })

  const pie = sprite(({ r, d, e, l }) => {
    const crust = '#e57225'
    e(16, 33, 11, 4, '#9486a3')
    e(16, 32, 12, 4, white)
    e(16, 31, 11, 4, '#ae4824')
    r(6, 29, 21, 4, crust)
    for (let x = 7; x <= 25; x += 3) r(x, 30, 2, 3, gold)
    e(16, 27, 12, 5, gold)
    e(16, 27, 10, 4, wine)
    for (const x of [10, 15, 20]) {
      l(x, 25, x + 3, 29, gold, 2)
      l(x, 29, x + 3, 25, gold, 2)
    }
    for (let x = 5; x <= 27; x += 2) {
      const y = 31 - Math.round((x - 16) ** 2 / 38)
      e(x, y, 1, 1, gold)
      d(x, y - 1, lemon)
    }
    for (const [x, y] of [[10, 24], [22, 24], [16, 22]]) {
      e(x, y, 3, 3, wine)
      e(x, y - 1, 3, 2, red)
      r(x - 1, y - 2, 2, 1, white)
      d(x + 1, y, gold)
      r(x - 2, y - 4, 5, 1, '#288c43')
      r(x - 1, y - 5, 2, 2, '#87d847')
    }
  })

  return { chicken, dog, baker, pie }
})()
