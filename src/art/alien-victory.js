// Each winner has a 48px stage, centered on its body. Keep the sprite's own
// moving limbs and layer the celebration around them.
function drawAlienVictory(g, id, ctx, t) {
  const white = '#fffde7', gold = '#ffcc38', mint = '#6effdc', pink = '#ff6694'
  const rise = Math.min(1, t * 3)
  const sides = [-1, 1]
  function pose(x, y, tilt = 0, move = 'attack', lift = rise, squash = 0) {
    drawInvader(ctx, id, 24, 24, t, 'act', lift * 0.34, move)
    g.save()
    g.translate(round(x), round(y + 19 * squash))
    g.rotate(tilt)
    g.scale(1 + squash, 1 - squash)
    g.drawImage(ctx.canvas, -24, -24)
    g.restore()
  }

  function heart(x, y, color) {
    rect(g, x - 4, y - 3, 3, 2, color)
    rect(g, x + 1, y - 3, 3, 2, color)
    for (let i = 0; i < 5; i++) rect(g, x - 4 + i, y - 1 + i, 9 - 2 * i, 1, color)
    rect(g, x - 3, y - 2, 2, 1, white)
  }

  switch (id) {
    case 'scout': {
      // Jetpack slalom, ending in a one-handed salute.
      const bank = sin(t * 8)
      const x = 5 * bank, y = -rise * (12 - 4 * cos(t * 12))
      for (let i = 0; i < 6; i++) {
        const p = (t * 3 + i / 6) % 1
        rect(g, x + 12 + 3 * sin(i + 24 * t), y + 16 - y * p, 2, 5 - p * 4, i % 2 ? mint : white)
      }
      pose(x, y, bank * 0.2)
      shine(g, x - 18, y - 4, 2 + round(sin(t * 15)), gold)
      break
    }
    case 'slime': {
      const hop = abs(sin(PI * t * 2))
      pose(0, -12 * hop, 0, 'attack', 1 - hop, 0.18 - 0.28 * hop)
      for (let i = 0; i < 7; i++) {
        const p = (t + i / 7) % 1
        const x = (i % 2 ? 1 : -1) * (23 + 2 * sin(9 * p))
        const y = 18 - 55 * p
        oval(g, x, y, 3, 3, '#9efbff')
        oval(g, x, y, 2, 2, '#269ada')
        rect(g, x - 1, y - 2, 2, 2, white)
      }
      break
    }
    case 'medic':
      pose(0, -7 * rise - 3 * sin(t * 7), 0.13 * sin(t * 5), 'heal', 0.7 + 0.3 * sin(t * 11))
      for (const side of sides) {
        const p = (t * 1.4 + side * 0.25 + 1) % 1
        heart(side * (20 + 4 * sin(PI * p)), -6 - 31 * p, pink)
      }
      break
    case 'leech': {
      // The bat hangs upside down for a beat, then somersaults back.
      const turn = Math.min(1, t * 1.9) + Math.max(0, Math.min(1, (t - 1.05) * 1.9))
      pose(0, -11 * rise, PI * turn, 'attack', 0.5 + 0.5 * cos(t * 12))
      heart(18 * sin(turn * PI), -34 + 5 * sin(t * 9), '#ff315c')
      break
    }
    case 'frost':
      pose(0, -9 * rise, 0, 'attack', 0.6 - 0.4 * cos(t * 14))
      for (let i = 0; i < 7; i++) {
        const a = i * PI / 6 + 0.1 * sin(t * 4)
        const x = 25 * cos(a), y = -11 - 25 * sin(a)
        shine(g, x, y, 3 + round(sin(t * 9 + i)), '#75e7ff')
        for (const dx of sides) for (const dy of sides) rect(g, x + dx, y + dy, 1, 1, white)
      }
      break
    case 'prism': {
      const colors = [pink, '#ff8f44', gold, mint, '#64cbff', '#c68aff']
      for (let i = 0; i < colors.length; i++) {
        const a = (i - 2.5) * 0.26 + 0.1 * cos(t * 5)
        const length = 26 + 10 * rise + 3 * sin(t * 8 + i)
        for (let j = 10; j < length; j++) rect(g, j * sin(a) - 1, -j * cos(a), 3, 2, colors[i])
        shine(g, length * sin(a), -length * cos(a), 2, white)
      }
      pose(0, -4 - 3 * sin(t * 7), 0.18 * cos(t * 5))
      break
    }
    case 'spore':
      pose(4 * sin(t * 7), -4 * abs(sin(t * 7)), 0.19 * sin(t * 7))
      for (let i = 0; i < 5; i++) {
        const p = (t * 0.9 + i / 5) % 1
        const x = (i - 2) * 12, y = -13 - (22 - abs(i - 2) * 5) * sin(PI * p)
        for (let j = 0; j < 4; j++) {
          const a = 5 * t + j * PI / 2
          oval(g, x + 3 * cos(a), y + 3 * sin(a), 2, 2, i % 2 ? pink : white)
        }
        oval(g, x, y, 2, 2, gold)
      }
      break
    case 'drill':
      // Pump the drills and juggle two freshly mined gems.
      pose(0, -2 * abs(sin(t * 11)), 0.14 * sin(t * 11), 'attack', 0.6 + 0.4 * cos(t * 11))
      for (const side of sides) {
        const y = -10 - 23 * abs(sin(t * 5.5 + side * PI / 4))
        for (let i = -5; i <= 5; i++) {
          const w = 5 - abs(i)
          rect(g, side * 21 - w, y + i, 2 * w + 1, 1, i < 0 ? mint : '#3582fb')
        }
        shine(g, side * 21 - 1, y - 2, 2, white)
      }
      break
    case 'wisp':
      pose(4 * sin(t * 5), -7 * rise, 0.22 * sin(t * 5))
      for (let i = 0; i < 8; i++) {
        const p = (t * 1.3 + i / 8) % 1
        const x = (i % 2 ? 1 : -1) * (22 + 4 * sin(9 * p)), y = 7 - 43 * p
        oval(g, x, y, 2, 4, '#ff6034')
        rect(g, x - 1, y, 3, 3, gold)
        rect(g, x, y, 1, 2, white)
      }
      break
    case 'captain': {
      const y = 10 - 14 * rise + 2 * sin(t * 8)
      rect(g, -19, y - 29, 2, 37, gold)
      for (let i = 0; i < 11; i++) {
        const height = 6 - (i >> 1)
        rect(g, -19 - i, y - 21 + 2 * sin(t * 10 - i * 0.4) - height, 1, 2 * height, '#ff3857')
      }
      shine(g, -18, y - 29, 3, white)
      pose(0, -3 * rise, 0.07 * cos(t * 8))
      break
    }
    case 'regent':
      pose(0, -8 * rise, 0, 'eclipse')
      for (let i = 0; i < 5; i++) {
        const a = t * 3 + i * 2 * PI / 5
        shine(g, 23 * cos(a), -32 + 6 * sin(a), sin(a) > 0 ? 3 : 2, i % 2 ? gold : white)
      }
      break
    case 'titan':
      // The raised missile racks fire a salute of paired fireworks.
      pose(0, 2 * abs(sin(t * 8)), 0, 'barrage', 0.8 + 0.2 * sin(t * 8))
      for (const side of sides) {
        const p = (t * 1.5 + (side + 1) * 0.25) % 1
        const x = 16 * side
        if (p < 0.35) rect(g, x - 1, -20 - 30 * p, 3, 6, white)
        else for (let i = 0; i < 10; i++) {
          const a = i * PI / 5, radius = 15 * (p - 0.35)
          shine(g, x + radius * cos(a), -30 + radius * sin(a), 1, i % 2 ? gold : white)
        }
      }
      break
  }
}
