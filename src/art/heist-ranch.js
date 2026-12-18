const heistRanchArt = (() => {
  const ink = '#30233b', bark = '#683240', chestnut = '#a75034', oak = '#d97a39'
  const maple = '#ffb858', cream = '#fff1bc', mint = '#6bffbd', gold = '#ffd34b'

  function rail({ box, line }, x, y, w) {
    for (const offset of [0, 10]) {
      const top = y + offset
      box(x, top, w, 7, ink)
      box(x, top + 1, w, 4, chestnut)
      box(x, top + 1, w, 2, oak)
      box(x + 3, top + 1, w - 6, 1, maple)
    }
    if (w > 24) line(x + 1, y, x + w - 4, y + 12, bark, 3)
  }
  function post({ box }, x, y) {
    box(x - 4, y, 9, 26, ink)
    box(x - 2, y + 2, 5, 22, chestnut)
    box(x - 2, y + 2, 2, 21, oak)
    box(x - 5, y - 1, 11, 7, ink)
    box(x - 4, y, 9, 4, maple)
    box(x - 3, y, 7, 2, cream)
    for (const t of [8, 18]) box(x, y + t, 2, 2, ink)
  }
  function lantern({ box, glow }, x, y) {
    glow(x, y, 38, '#ffa72b88')
    box(x - 5, y - 7, 11, 15, ink)
    box(x - 4, y - 5, 9, 10, oak)
    box(x - 3, y - 4, 7, 8, '#ffd544')
    box(x - 2, y - 3, 5, 6, '#fff9b7')
    for (const off of [-7, 6]) box(x - 4, y + off, 9, 2, maple)
    glow(x, y, 16, '#ffe56366')
  }

  function stall(p, x) {
    const { ball, box, line, glow } = p
    box(x - 52, 21, 104, 72, ink)
    box(x - 48, 28, 96, 53, '#6b3332')
    for (let j = -47; j < 46; j += 9) {
      box(x + j, 27, 8, 38, '#98373a')
      box(x + j, 37, 2, 25, '#ce523e')
    }
    box(x - 36, 32, 72, 35, ink)
    box(x - 34, 37, 68, 29, '#452235')
    for (let j = -42; j <= 42; j += 84) {
      box(x + j - 4, 31, 8, 41, chestnut)
      box(x + j - 2, 31, 4, 41, oak)
    }
    // Split roof, shingle ridges and a ridge cap.
    for (let i = -55; i <= 55; i++) {
      const top = 3 + Math.round(Math.abs(i) * .33)
      const rib = Math.abs(i) % 11
      box(x + i, top, 1, 33 - top, ink)
      box(x + i, top + 3, 1, 27 - top, rib < 2 ? '#922b41' : '#ce4140')
      box(x + i, top + 2, 1, 2, '#ff9860')
      if (rib === 2) box(x + i, top + 5, 1, 22 - top, '#ed6046')
    }
    box(x - 55, 28, 111, 6, ink)
    box(x - 54, 29, 109, 2, '#fe8753')
    box(x - 10, 12, 21, 14, ink)
    box(x - 8, 14, 17, 10, '#633444')
    for (const offset of [15, 19, 23]) box(x - 7, offset, 15, 1, oak)
    for (let j = -48; j <= 48; j += 8) {
      const y = 61 + (j % 5)
      ball(x + j, y + 6, 8, 6, '#af5d25')
      ball(x + j, y + 3, 7, 5, '#f6ac31')
      line(x + j - 1, y - 2, x + j - 4, y + 2, '#ffed82', 2)
    }
    box(x - 51, 70, 103, 23, '#754332')
    for (const j of [-49, 20]) rail(p, x + j, 72, 30)
    for (const j of [-48, -20, 20, 48]) post(p, x + j, 68)
    for (const j of [-42, 42]) lantern(p, x + j, 43)
    glow(x, 63, 45, '#ffbd613d')
  }

  function trough(p, x, y, half) {
    const { box, ball } = p
    const width = half * 2
    ball(x, y + 10, half - 1, 6, '#16283880')
    for (const a of [x - half + 8, x + half - 15]) box(a, y + 5, 8, 9, ink)
    box(x - half + 1, y - 12, width - 2, 23, ink)
    box(x - half + 3, y - 10, width - 6, 19, '#925336')
    box(x - half + 3, y + 2, width - 6, 3, '#c57c43')
    box(x - half + 3, y - 10, width - 6, 11, maple)
    box(x - half + 6, y - 9, width - 12, 8, '#133b54')
    box(x - half + 7, y - 7, width - 14, 6, '#2487ac')
    for (const a of [-21, -7, 10]) box(x + a, y - 5 + a % 3, 9, 2, '#7ddbd8')
    for (const a of [9 - half, half - 14]) {
      box(x + a, y, 5, 10, '#45384b')
      box(x + a + 1, y + 1, 3, 8, '#768094')
      box(x + a + 1, y + 2, 2, 2, cream)
    }
  }

  function scene(g, m, light) {
    const p = portPaint(g), { box, ball, glow } = p
    const width = g.canvas.width, tile = width / 15
    const px = n => (n + .5) * tile
    let seed = 68 + m.level
    const roll = n => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return Math.floor(n * seed / 4294967296)
    }
    box(0, 0, width, 352, light.sky)
    for (let i = 0; i < width / 7; i++) box(roll(width), roll(58), 2, 2, '#bfdcff')
    const side = light.tilt >= 0 ? 0 : 2
    const moon = px((m.pens[side].x + m.pens[1].x) / 2)
    glow(moon, 18, 62, light.moon + '8a')
    ball(moon, 18, 11, 11, '#fff4ba')
    ball(moon + 6 * light.tilt, 14, 9, 10, light.sky)
    box(0, 61, width, 291, '#275644')
    box(24, 90, width - 48, 238, '#367755')
    for (let i = 0; i < width - 40; i++) {
      const x = roll(width - 60) + 30, y = roll(224) + 98
      box(x, y, roll(6) + 1, 2, i % 4 ? '#449361' : '#306949')
      if (i % 9 === 0) {
        box(x, y - 2, 2, 3, '#75b956')
        box(x + 4, y - 3, 2, 4, '#69a84e')
      }
    }
    // Well-trodden tracks show the clear runs from each pen to the drive.
    for (const pen of m.pens) {
      for (let y = 92; y < 219; y += 3) {
        box(px(pen.x) - 14 - roll(6), y, 31 + roll(6), 3, '#8c7950')
        box(px(pen.x) - 11 - roll(4), y, 24 + roll(6), 3, '#a68a57')
      }
    }
    const out = px(m.exit.x)
    for (let x = 42; x < width - 42; x += 4) {
      box(x, 195 - roll(6), 4, 34 + roll(6), '#8c7950')
      box(x, 199 - roll(5), 4, 22 + roll(6), '#a68a57')
    }
    for (let y = 208; y < 352; y += 4) {
      box(out - 26 - roll(7), y, 56 + roll(5), 4, '#8c7950')
      box(out - 19 - roll(7), y, 42 + roll(6), 4, '#a68a57')
    }
    for (let i = 0; i < width / 4; i++) {
      const x = roll(width - 96) + 48, y = roll(218) + 100
      if (Math.abs(y - 208) < 15 || (y > 208 && Math.abs(x - out) < 22) ||
          (y < 208 && m.pens.some(pen => Math.abs(px(pen.x) - x) < 14)))
        box(x, y, 2 + roll(5), 2, i % 3 ? '#c39f62' : '#866545')
    }
    function bush(x, y) {
      const r = 9 + roll(8)
      ball(x, y, r, r, '#142e3b')
      ball(x, y - 3, r - 1, r - 2, '#156052')
      ball(x - 1, y - 6, r - 3, r - 5, '#31925f')
      box(x - 5, y - r, 5, 2, '#7bbc61')
      if (roll(3) === 1) {
        ball(x + 4, y - 5, 3, 3, '#e67b74')
        box(x + 3, y - 6, 2, 2, '#fff18b')
      }
    }
    for (let x = 0; x < width + 15; x += 12) {
      bush(x, 53 + roll(14))
      bush(x, 79 + roll(8))
    }
    for (const x of [17, width - 19]) {
      for (let y = 48; y < 336; y += 13) bush(x + roll(12) - 6, y)
      box(x - 3, 87, 8, 244, ink)
      box(x - 1, 87, 4, 244, oak)
      for (let y = 100; y < 328; y += 42) {
        post(p, x, y)
        if (y === 142 || y === 268) lantern(p, x, y)
      }
    }
    for (const side of [-1, 1]) {
      for (let x = out + side * 39; x >= -32 && x <= width + 32; x += 32 * side) {
        rail(p, side < 0 ? x - 32 : x, 325, 32)
        post(p, x, 320)
        bush(x + 7 + roll(16), 350)
      }
    }
    for (const x of [out - 39, out + 39]) {
      post(p, x, 318)
      lantern(p, x, 317)
    }
    for (const pen of m.pens) stall(p, px(pen.x))
    for (const b of m.blocks.slice(1)) trough(p, px(b.x + .5), b.y * 32 + 16, tile)
    box(0, 61, width, 291, light.shade + '49')
    glow(moon + light.tilt * 64, 160, 218, light.moon + '3b')
    for (const pen of m.pens) glow(px(pen.x), 74, 105 + 20 * light.tilt, light.lamp + '65')
  }

  function latch(g, x, open) {
    const p = portPaint(g), { box, ball } = p
    if (open) {
      box(x - 15, 70, 31, 24, '#ac8955')
      for (const dx of [-12, 5]) box(x + dx, 69, 7, 24, '#c29a5b')
      return
    }
    rail(p, x - 16, 72, 32)
    ball(x, 80, 9, 9, ink)
    ball(x, 80, 8, 8, oak)
    ball(x, 79, 7, 7, gold)
    box(x - 3, 73, 7, 2, cream)
    ball(x, 78, 2, 2, ink)
    box(x - 1, 79, 3, 5, ink)
  }

  function gate(g, x, held, open) {
    const p = portPaint(g), { box, ball, glow, line } = p
    for (const [i, side] of [[0, -1], [1, 1]]) {
      const cx = x + 16 * side
      if (open) {
        box(x + side * 32 - 4, 319, 8, 33, ink)
        box(x + side * 32 - 2, 320, 4, 32, oak)
      } else {
        rail(p, cx - 16, 319, 32)
        ball(cx, 326, 7, 7, ink)
        ball(cx, 326, 5, 5, held[i] ? mint : gold)
        if (held[i]) {
          line(cx - 3, 326, cx - 1, 328, ink, 2)
          line(cx - 1, 328, cx + 2, 324, ink, 2)
        } else box(cx - 1, 323, 3, 6, ink)
      }
    }
    if (open) glow(x, 318, 45, '#5dfca185')
    for (const dy of [0, 9]) {
      for (const d of [-1, 1]) {
        line(x - 3, 303 + dy, x + d * 8 - 3, 297 + dy, ink, 6)
        line(x - 2, 304 + dy, x + d * 8 - 2, 298 + dy, open ? mint : '#ffdc90', 4)
      }
    }
  }

  // Render the farm's own three Holsteins once per pose, at the smaller heist scale.
  const cattle = new Map()
  function cow(g, x, y, i, dir, pose) {
    const key = i * 3 + pose
    if (!cattle.has(key)) {
      const tile = document.createElement('canvas')
      tile.width = 74
      tile.height = 60
      ranchAnimal(tile.getContext('2d'), 37, 55, 1, [.9, .4, 1.7][pose], 'hungry', i)
      cattle.set(key, tile)
    }
    g.save()
    g.translate(Math.round(x), Math.round(y) - (pose === 1 ? 2 : 0))
    g.scale(dir, 1)
    g.drawImage(cattle.get(key), -24, -24, 48, 39)
    g.restore()
  }
  return { scene, stall, latch, gate, cow }
})()
