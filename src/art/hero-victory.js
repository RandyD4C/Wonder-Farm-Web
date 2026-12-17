// Pose the limbs on the defender's own pixel grid, then draw props that leave it.
function drawHeroVictory(g, id, ctx, t) {
  const gold = '#ffca37', white = '#fffadc', mint = '#76ffcf', pink = '#ff729c'
  const sides = [-1, 1]
  const beat = 2 * PI * t
  const bounce = abs(sin(beat))
  const lift = (1 - cos(beat * 2)) / 2

  function pose(x, y, tilt, reach) {
    drawDefender(ctx, id, 24, 24, t, 'cheer', reach, 'skill')
    g.save()
    g.translate(round(x), round(y))
    g.rotate(tilt)
    g.drawImage(ctx.canvas, -24, -24)
    g.restore()
  }

  function emblem(x, y, size, angle = 0) {
    g.save()
    g.translate(round(x), round(y))
    g.rotate(angle)
    g.scale(size, size)
    g.translate(-12, -12)
    drawMoveIcon(g, id)
    g.restore()
  }

  switch (id) {
    case 'villager':
      // Fist pumps under a pair of looping fireflies.
      pose(0, -9 * bounce, 0.12 * sin(beat), lift)
      for (const side of sides) {
        const x = side * (13 + 9 * cos(beat))
        const y = -27 + side * 7 * sin(beat)
        oval(g, x, y, 6, 6, '#c4ff514a')
        emblem(x, y, 0.52)
      }
      break
    case 'farmer':
      // Bow, then raise a sheaf of wheat in each hand.
      pose(0, -3 * lift, 0.24 * (1 - lift), lift)
      for (const side of sides) emblem(18 * side, -3 - 19 * lift, 0.79, side * 0.4)
      break
    case 'cow':
      // Swing the cowbell in time with a two-step.
      pose(4 * sin(beat), -3 * bounce, -0.14 * sin(beat), lift)
      for (const side of sides) {
        const p = (t * 1.6 + side * 0.25 + 1) % 1
        const x = side * (18 + 5 * sin(PI * p)), y = -7 - 27 * p
        oval(g, x, y, 3, 2, gold)
        rect(g, x + 2, y - 8, 2, 8, gold)
        rect(g, x + 3, y - 8, 3, 3, white)
      }
      break
    case 'chicken': {
      const hop = abs(sin(beat * 1.5))
      pose(4 * sin(beat), -14 * hop, 0.24 * sin(beat * 1.5), abs(sin(beat * 4)))
      for (const side of sides) emblem(side * (18 + 4 * hop), 12 - 20 * hop, 0.48, side * hop)
      break
    }
    case 'cat':
      // A lucky cat beckons as paw prints climb up either side.
      pose(0, -2 * lift, -0.16 * sin(beat), lift)
      for (const side of sides) {
        const p = (t + 1 + side * 0.25) % 1
        emblem(20 * side, 9 - 42 * p, 0.53 * sin(p * PI), side * 0.35)
      }
      break
    case 'baker':
      pose(0, -2 * bounce, 0, bounce)
      emblem(12 + 7 * bounce, -4 - 30 * bounce, 0.67, 2 * beat)
      break
    case 'sheep': {
      // Static sparks trace a heart over the fleece.
      pose(3 * sin(beat), -4 * bounce, 0.2 * sin(beat), bounce)
      for (let i = 0; i < 18; i++) {
        const a = i * PI / 9 + t * 2
        const y = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a)
        shine(g, 13 * sin(a) ** 3, -31 - y * 0.68, i % 3 ? 1 : 2, i % 3 ? pink : white)
      }
      break
    }
    case 'archer':
      pose(0, 0, -0.18 * lift, lift)
      for (const side of sides) {
        const p = (t * 1.5 + 1 + side * 0.12) % 1
        const x = side * (13 + 11 * p), y = -5 - 31 * p
        rect(g, x, y, 1, 12, gold)
        for (let j = 0; j < 4; j++) rect(g, x - j, y + j, 1 + j * 2, 1, mint)
        shine(g, x, y, 2, white)
      }
      break
    case 'beekeeper':
      pose(0, -2 * bounce, 0.16 * sin(beat), 0.6 + 0.4 * cos(beat))
      for (const side of sides) emblem(side * 23 * sin(beat), -26 + 8 * sin(2 * beat), 0.56, side * 0.24)
      break
    case 'astronomer':
      // Constellation wheel, with a floating star in each hand.
      for (let i = 0; i < 8; i++) {
        const a = beat / 3 + i * PI / 4
        emblem(23 * cos(a), -13 + 21 * sin(a), i % 2 ? 0.3 : 0.49)
      }
      pose(0, -6 - 3 * sin(beat), -0.07 * cos(beat), 0.8 + 0.2 * sin(beat))
      break
    case 'engineer':
      pose(0, -3 * lift, -0.1 * cos(beat), lift)
      for (const side of sides) {
        const a = beat + side * PI / 2
        emblem(13 * cos(a), -27 + 6 * sin(2 * a), 0.58, side * beat * 2)
      }
      break
    case 'knight': {
      const salute = Math.min(1, t * 3)
      pose(0, 0, -0.08 * sin(beat), salute)
      shine(g, 16 + 2 * sin(beat), -7 - 17 * salute, 3 + round(2 * sin(3 * beat)), white)
      for (const side of sides) {
        const a = beat * 1.4 + side * PI / 2
        emblem(22 * sin(a), 12 + 5 * cos(a), 0.6, a)
      }
      break
    }
    case 'alchemist':
      pose(0, -4 * bounce, 0, 0.72 + 0.28 * lift)
      for (let i = 0; i < 8; i++) {
        const p = (t * 1.2 + i / 8) % 1
        const x = 16 + 7 * sin(7 * p + i), y = -13 - 25 * p
        oval(g, x, y, 3, 3, i % 2 ? mint : pink)
        rect(g, x - 1, y - 2, 2, 2, white)
      }
      break
    case 'dragon':
      // Loop on a cloud and puff little flames into the air.
      for (let i = -2; i <= 2; i++) oval(g, 8 * i, 13 + 2 * sin(beat + i), 8, 5, i % 2 ? white : '#acf1ff')
      pose(-5 + 3 * cos(beat), -9 + 4 * sin(beat), -0.19, lift)
      for (let i = 0; i < 3; i++) {
        const p = (t * 2 + i / 3) % 1
        emblem(15 + 8 * sin(p * PI / 2), -9 - 27 * p, 0.62 - p * 0.38)
      }
      break
  }
}
