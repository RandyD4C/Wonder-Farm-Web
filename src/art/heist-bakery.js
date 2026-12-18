// The walkable floor is baked into the scene once. All solid scenery follows the collision tiles.
function drawHeistBakery(g, map, light) {
  const { box, ball, line, glow, spark } = portPaint(g)
  const ink = '#291c35', wine = '#532840', oak = '#883e35', chestnut = '#b9613d'
  const caramel = '#ee974d', honey = '#ffc464', cream = '#fff1b6'
  const r = Math.round
  const width = g.canvas.width, tile = width / 15, middle = width / 2
  const left = middle - 16, right = middle + 16
  g.save()

  // Staggered floorboards in the shop and terracotta tiles in the kitchen.
  box(0, 0, width, 352, ink)
  for (let row = 0; row < 18; row++) {
    const y = 32 + row * 16
    for (let x = tile - row % 3 * 16; x < right; x += 48) {
      const k = (x * 7 + row * 3) % 13
      box(x, y, 48, 16, '#75434c')
      box(x + 1, y + 1, 47, 15, ['#915151', '#975957', '#985550', '#9e5a50'][k % 4])
      box(x + 2, y + 1, 45, 1, '#d888625e')
      box(x + 4 + k, y + 5, k + 8, 1, '#d8886240')
      box(x + 24 - k, y + 11, 20, 1, '#78394750')
      if (k < 3) {
        ball(x + 24, y + 10, 4, 1, '#81434988')
        box(x + 22, y + 10, 4, 1, '#ac6555')
      }
    }
    for (let i = 0; right + i * 16 < width - tile; i++) {
      const x = right + i * 16
      box(x, y, 16, 16, '#844f58')
      box(x + 1, y + 1, 15, 15, (row + i) % 2 ? '#a6645b' : '#b27361')
      box(x + 2, y + 1, 13, 1, '#ffd28c3a')
      box(x + 1, y + 2, 1, 12, '#ffd28c27')
      box(x + 1, y + 15, 15, 1, '#612c4740')
    }
  }
  box(tile, 32, width - 2 * tile, 288, light.shade + '73')
  const span = left - tile
  for (const x of [tile, right]) {
    glow(x + span * (.5 + light.tilt * .16), 190, span * .45 + 72, light.lamp + '48')
    box(x, 32, span, 8, '#24183944')
    box(x, 32, 5, 288, '#24183933')
    box(x + span - 4, 32, 4, 288, '#24183936')
    box(x, 314, span, 6, '#24183938')
  }

  function bricks(x, y, w, h) {
    box(x, y, w, h, ink)
    for (let j = 0; j < h; j += 8) {
      for (let i = -(j % 16); i < w; i += 16) {
        const u = Math.max(0, i), span = Math.min(w, i + 16) - u
        box(x + u + 1, y + j, span - 1, 7, (u + j) % 3 ? '#61324a' : '#703847')
        box(x + u + 2, y + j, span - 3, 1, '#9e5250')
        box(x + u + 2, y + j + 1, 2, 1, '#834250')
        box(x + u + 1, y + j + 6, span - 1, 1, '#452540')
      }
    }
  }
  function timber(x, y, w, h) {
    box(x, y, w, h, ink)
    box(x + 2, y + 1, w - 4, h - 3, oak)
    box(x + 2, y + 1, w - 4, 2, chestnut)
    box(x + 2, y + 2, w - 4, 1, '#e88b47')
    for (const t of [x + 4, x + w - 6]) box(t, y + 3, 2, 2, wine)
  }
  function lamp(x, y) {
    glow(x, y, 76 + light.tilt * 12, light.lamp + '8a')
    box(x - 2, y - 11, 5, 19, ink)
    box(x - 6, y - 6, 13, 13, ink)
    for (const dy of [-8, 6]) {
      box(x - 7, y + dy, 15, 4, ink)
      box(x - 6, y + dy + 1, 13, 2, chestnut)
      box(x - 5, y + dy + 1, 8, 1, honey)
    }
    box(x - 5, y - 4, 11, 10, '#e55729')
    box(x - 4, y - 4, 9, 9, honey)
    box(x - 2, y - 3, 5, 8, cream)
    glow(x, y, 22, light.lamp + '68')
    box(x - 2, y - 3, 4, 6, '#fffdec')
  }
  function windowAt(x, moon) {
    timber(x - 28, 0, 57, 31)
    box(x - 24, 3, 49, 23, ink)
    box(x - 22, 5, 45, 21, light.sky)
    box(x - 22, 12, 45, 14, light.moon + '35')
    box(x - 22, 19, 45, 7, light.moon + '59')
    if (moon) {
      ball(x - 9, 13, 6, 6, '#fff4bf')
      ball(x - 6, 11, 5, 5, light.sky)
    } else {
      spark(x - 9, 14, 2, '#adffff')
      line(x - 3, 13, x - 10, 7, '#b4efff')
    }
    spark(x + 11, 10, 2, '#99dbff')
    for (const dx of [-17, -8, 5, 15]) box(x + dx, 7 + dx * dx % 11, 1, 1, '#d9ffff')
    box(x - 1, 4, 3, 22, wine)
    box(x - 21, 19, 43, 2, wine)
    for (const d of [-1, 1]) {
      for (let y = 4; y <= 25; y++) {
        const u = x + d * (21 - r(Math.abs(17 - y) * .6))
        line(x + d * 24, y, u, y, '#9d2845')
        box(u - 1, y, 3, 1, '#e65251')
      }
      box(x + d * 22 - 4, 17, 9, 2, honey)
    }
    timber(x - 30, 26, 61, 6)
    // Project the window frame onto the floor before the counters cast their shadows.
    const reach = 82 + r(36 * Math.cos(map.level * 1.3))
    glow(x + light.tilt * 27, 52, 132, light.moon + '4a')
    g.save()
    for (let j = 0; j < reach; j++) {
      if (Math.abs(j - reach * .38) < 2) continue
      g.globalAlpha = .28 * (1 - j / reach)
      const u = x - 20 + r(j * light.tilt * .62)
      for (const dx of [0, 22]) box(u + dx, 32 + j, 19, 1, light.moon)
    }
    g.restore()
  }
  function oven(x) {
    box(x - 26, 0, 53, 30, wine)
    for (let i = -4; i <= 4; i++) {
      const h = 22 - r(i * i * .65)
      box(x + i * 6 - 3, 26 - h, 6, h, ink)
      box(x + i * 6 - 2, 27 - h, 5, 6, '#c55b41')
      box(x + i * 6 - 2, 27 - h, 5, 1, caramel)
    }
    for (let i = -16; i <= 16; i++) {
      const h = r(10 - i * i / 32)
      box(x + i, 27 - h, 1, h, '#d53e27')
      box(x + i, 29 - h, 1, h, '#ff9625')
    }
    for (const [dx, h] of [[-12, 4], [-8, 8], [-5, 6], [1, 11], [7, 7], [11, 5]]) {
      line(x + dx, 24, x + dx + 2, 25 - h, honey, 3)
      ball(x + dx, 25, 3, r(h * .53), '#fff694')
    }
    box(x - 10, 14, 2, 2, honey)
    box(x - 6, 12, 1, 2, caramel)
    box(x + 8, 15, 1, 2, cream)
    timber(x - 29, 27, 59, 6)
    glow(x, 24, 30, '#ff802252')
    glow(x, 28, 88, '#ffa32c42')
  }

  function bread(x, y) {
    ball(x, y + 2, 11, 6, wine)
    ball(x, y, 10, 6, oak)
    ball(x, y - 1, 9, 5, caramel)
    ball(x - 1, y - 2, 8, 4, honey)
    for (const dx of [-5, -1, 3]) {
      line(x + dx, y - 1, x + dx + 2, y - 5, chestnut, 2)
      line(x + dx - 1, y - 2, x + dx, y - 4, cream)
    }
  }
  function bowl(x, y) {
    line(x + 2, y - 2, x + 8, y - 10, wine, 3)
    line(x + 2, y - 2, x + 8, y - 10, honey, 2)
    ball(x, y, 9, 8, ink)
    ball(x, y, 8, 6, '#1c7280')
    ball(x - 2, y - 1, 5, 5, '#40c2b2')
    ball(x, y - 3, 10, 4, '#195266')
    ball(x, y - 4, 9, 3, '#81e9d7')
    ball(x, y - 4, 7, 2, cream)
    box(x - 6, y, 3, 2, '#befff4')
  }
  function pans(x) {
    timber(x - 28, 3, 56, 7)
    for (const d of [-16, 0, 16]) {
      box(x + d - 2, 6, 5, 11, ink)
      box(x + d - 1, 6, 3, 9, chestnut)
      box(x + d, 7, 1, 2, cream)
      ball(x + d, 20, 7, 7, ink)
      ball(x + d, 20, 6, 6, d ? '#d27640' : '#56969f')
      ball(x + d, 19, 4, 4, d ? '#ffb158' : '#94dbd3')
      box(x + d - 3, 16, 4, 2, cream)
    }
  }
  function herbs(x, y) {
    box(x - 10, y + 3, 21, 10, ink)
    box(x - 8, y + 5, 17, 7, '#b14b37')
    box(x - 6, y + 6, 9, 6, '#ec8044')
    box(x - 11, y + 2, 23, 4, wine)
    box(x - 10, y + 3, 21, 2, honey)
    for (const [dx, dy] of [[-8, -3], [4, -9], [-3, -8], [8, -4], [1, -1]]) {
      ball(x + dx, y + dy, 6, 6, '#1e3144')
      ball(x + dx, y + dy - 1, 5, 4, '#22705a')
      ball(x + dx - 1, y + dy - 3, 4, 2, '#67ab56')
      box(x + dx - 2, y + dy - 4, 3, 2, '#c2d35e')
    }
  }
  bricks(0, 0, width, 32)
  bricks(0, 32, tile, 288)
  bricks(width - tile, 32, tile, 288)
  bricks(0, 320, width, 32)
  for (const x of [0, width - tile]) {
    box(x, 0, 3, 352, ink)
    box(x + tile - 3, 0, 3, 352, ink)
    for (const y of [0, 61, 125, 221, 285, 345]) timber(x, y, tile, 7)
    for (const y of [48, 238]) lamp(x + tile / 2, y)
    for (const y of [110, 306]) herbs(x + tile / 2, y)
  }
  for (const x of [tile * 2, width - tile * 2]) {
    box(x - 26, 2, 52, 29, ink)
    for (const y of [9, 23]) {
      for (const dx of [-11, 11]) bread(x + dx, y)
      timber(x - 27, y + 4, 54, 5)
    }
  }
  windowAt(r(tile * 3.8), light.tilt >= 0)
  windowAt(r(tile * 9), light.tilt < 0)
  oven(r(tile * 11))
  pans(r(tile * 5.7))
  // Recessed drawer fronts and brass pulls run along the bottom wall.
  timber(0, 319, width, 8)
  for (let x = 0; x < width; x += 40) {
    box(x, 327, 40, 25, ink)
    box(x + 2, 327, 36, 21, oak)
    box(x + 5, 328, 30, 16, wine)
    box(x + 6, 330, 28, 14, '#723343')
    box(x + 5, 344, 30, 1, chestnut)
    box(x + 14, 334, 12, 5, ink)
    box(x + 15, 334, 10, 3, caramel)
    box(x + 16, 334, 6, 1, cream)
  }
  for (const x of [tile * 2, width - tile * 2]) lamp(x, 336)
  for (const [y, end] of [[0, map.gate * 32], [(map.gate + 1) * 32, 352]]) {
    bricks(left, y, 32, end - y)
    for (const x of [left, right - 6]) {
      box(x, y, 6, end - y, ink)
      box(x + 1, y + 1, 3, end - y - 2, oak)
      box(x + 1, y + 1, 1, end - y - 2, chestnut)
    }
    for (let v = y; v < end - 8; v += 64) timber(left, v, 32, 7)
    timber(left, end - 8, 32, 8)
    if (end - y >= 64) lamp(middle, y + 31)
  }

  map.blocks.forEach((counter, i) => {
    const x = counter.x * tile, y = counter.y * 32, w = counter.w * tile, h = counter.h * 32
    box(x + r(6 * light.tilt), y + 6, w, h, light.shade + '88')
    box(x, y, w, h, ink)
    for (let u = x; u < x + w; u += tile) {
      box(u + 2, y + h - 13, tile - 4, 11, oak)
      box(u + 4, y + h - 9, tile - 8, 5, chestnut)
      box(u + tile / 2 - 4, y + h - 9, 8, 3, wine)
      box(u + tile / 2 - 3, y + h - 9, 6, 2, honey)
    }
    box(x, y, w, h - 10, ink)
    box(x + 2, y + 1, w - 4, h - 13, '#d37647')
    box(x + 2, y + 1, w - 4, 2, honey)
    for (let j = 9; j < h - 14; j += 10) box(x + 2, y + j, w - 4, 1, '#ac5138')
    box(x + 2, y + h - 15, w - 4, 2, caramel)
    for (let a = 0; a < counter.w; a++) {
      for (let b = 0; b < counter.h; b++) {
        const u = x + (a + .5) * tile, v = y + 11 + b * 32
        const kind = (i + a + b) % 4
        if (!kind) bread(u, v)
        else if (kind === 1) {
          box(u - 10, v - 7, 20, 16, '#fff1c0')
          for (const d of [-8, 6]) box(u + d, v - 7, 2, 16, '#e94f55')
          bowl(u, v)
        } else if (kind === 2) {
          for (const d of [-6, 1]) {
            line(u - 9, v + d + 4, u + 7, v + d - 2, wine, 6)
            line(u - 8, v + d + 4, u + 7, v + d - 2, honey, 4)
            for (const k of [-1, 0, 1]) box(u + k * 5, v + d + 1 - 2 * k, 2, 3, chestnut)
          }
        } else {
          // A flour-dusted work surface and a rolling pin.
          ball(u, v, 8, 7, '#edbb78')
          ball(u - 1, v, 8, 6, '#ffebbb')
          for (const [dx, dy] of [[-9, -6], [8, 5], [-5, 7], [-12, 5], [7, -7]]) box(u + dx, v + dy, 2, 1, cream)
          line(u - 13, v - 6, u + 10, v + 3, wine, 4)
          line(u - 12, v - 5, u + 10, v + 4, chestnut, 2)
          line(u - 9, v - 6, u + 2, v - 2, oak, 8)
          line(u - 8, v - 5, u + 2, v - 1, caramel, 6)
          line(u - 7, v - 5, u + 4, v - 1, honey, 2)
        }
      }
    }
  })
  g.restore()
}
