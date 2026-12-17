// One sprite is 48 pixels wide. (0, 0) is the center of its final battle slot.
function drawHeroEntrance(g, id, sprite, progress) {
  const travel = Math.min(1, progress / 0.68)
  const land = Math.max(0, (progress - 0.68) / 0.32)
  const left = 1 - travel
  const arc = sin(PI * travel)
  const spring = sin(2 * PI * land) * (1 - land)
  const fade = Math.min(1, progress * 8, (1 - progress) * 5)
  const gold = '#ffce46', mint = '#72ffe2', white = '#fff9dc'
  g.imageSmoothingEnabled = false

  function hero(x, y, tilt = 0, size = 1) {
    g.save()
    g.globalAlpha = Math.min(1, progress * 9)
    oval(g, x, 20, 27 * size, 5, '#111c3699')
    g.translate(x, y + 3 * spring)
    g.rotate(tilt)
    g.scale(size * (1 + 0.09 * spring), size * (1 - 0.15 * spring))
    g.drawImage(sprite, -24, -24)
    g.restore()
  }

  function icon(x, y, size, spin = 0) {
    g.save()
    g.translate(x, y)
    g.scale(size, size)
    g.translate(-12, -12)
    drawMoveIcon(g, id, spin)
    g.restore()
  }

  function puffs(x, y, color) {
    for (let i = 0; i < 6; i++) {
      const u = (i - 2.5) * (6 + 9 * land)
      const r = round((4 + i % 3) * (1 - land))
      if (r) oval(g, x + u, y - land * (7 + i % 3 * 4), r, r, color)
    }
  }

  g.globalAlpha = fade
  switch (id) {
    case 'villager': {
      // Run in with a firefly orbiting the raised hand.
      const x = -60 * left ** 1.5
      hero(x, -8 * abs(sin(travel * PI * 2)), arc * 0.18)
      for (let i = 0; i < 7; i++) {
        const a = progress * 8 - i * 0.26
        shine(g, x + 24 * cos(a), -9 - 19 * sin(a), i < 2 ? 2 : 1, i % 2 ? '#beff63' : white)
      }
      break
    }
    case 'farmer':
      // A row of wheat springs up behind the farmer's boots.
      for (let i = 0; i < 4; i++) {
        const growth = Math.min(1, Math.max(0, travel * 4 - i))
        if (growth) icon(-36 + 16 * i, 20 - 9 * growth, 0.8 * growth)
      }
      hero(-45 * left, -21 * arc, -0.25 * arc)
      for (let i = 0; i < 7; i++) {
        const a = i * 1.7
        rect(g, 28 * cos(a), 15 - (16 + 23 * abs(sin(a))) * sin(land * PI), 2, 4, gold)
      }
      break
    case 'cow': {
      const x = -84 * left ** 1.6 + 7 * arc
      puffs(x - 16 * left, 18, '#ddae7d')
      hero(x, -4 * abs(sin(travel * PI * 3)), 0.17 * sin(travel * 4 * PI))
      if (land) icon(18, -14 - 15 * land, 0.55)
      break
    }
    case 'chicken':
      for (let i = 0; i < 3; i++) {
        const y = -45 + 54 * progress - i * 12
        icon(23 * sin(i * 2 + progress * 6), y, 0.44)
      }
      hero(-26 * left + 12 * sin(2 * PI * travel), -64 * left - 6 * abs(sin(4 * PI * travel)), -0.3 * sin(3 * PI * travel))
      break
    case 'cat':
      // A high pounce followed by a quick low hop.
      hero(-68 * left, -abs(sin(travel * 2 * PI)) * (42 * left + 6), -0.4 * sin(4 * PI * travel))
      if (travel > 0.5) icon(-31, 15, 0.52)
      if (land) icon(21, 11 - land * 15, 0.6)
      break
    case 'baker':
      puffs(-18 * left, 16, '#ffefda')
      hero(-34 * left ** 2, -7 * arc, -0.18 * sin(3 * PI * travel))
      icon(26 * travel - 9, -14 - 24 * arc, 0.78 - 0.45 * land)
      break
    case 'sheep': {
      const x = -62 * left
      hero(x, -15 * arc, -2 * PI * left)
      for (const side of [-1, 1]) icon(x + side * 22, -8 + 6 * sin(progress * 24 + side), 0.52)
      break
    }
    case 'archer':
      // Slide down a diagonal flight path behind two arrows.
      for (let i = 0; i < 2; i++) {
        const x = -44 * left + 22 - i * 10
        const y = -34 * left + 9 * i
        for (let j = 0; j < 32; j++) rect(g, x - j, y - j * 0.75, 2, 1, mint)
        for (let j = 0; j < 6; j++) rect(g, x - j, y - 4, 2, j, gold)
      }
      hero(-58 * left, -44 * left, 0.24 * arc)
      break
    case 'beekeeper':
      for (let i = 0; i < 3; i++) {
        const a = progress * 8 + i * 2 * PI / 3
        icon(26 * cos(a), -12 * left + 22 * sin(a), 0.48)
      }
      hero(-12 * left, -25 * left + 3 * sin(4 * PI * travel), 0.15 * sin(2 * PI * travel))
      break
    case 'astronomer':
      for (let i = 0; i < 6; i++) {
        const a = i * PI / 3 + progress * 4
        const radius = 33 - arc * 19
        icon(radius * cos(a), radius * sin(a) * 0.75, i % 2 ? 0.44 : 0.7)
      }
      hero(0, -10 * arc, 0, 1 - left ** 2)
      break
    case 'engineer': {
      const x = -36 * left ** 2, y = -27 * arc
      for (const boot of [-7, 5]) {
        rect(g, x + boot, y + 17, 5, (9 + 5 * sin(progress * 75)) * arc, '#ff762e')
        rect(g, x + boot + 1, y + 17, 3, 7 * arc, white)
      }
      hero(x, y)
      icon(x - 21, y + 8, 0.6, progress * 9)
      break
    }
    case 'knight': {
      const x = -90 * left ** 3 + arc * 6
      for (let i = 0; i < 6; i++) {
        rect(g, x - 15 - 45 * left, i * 5 - 12, 48 * left, 2, i % 2 ? mint : white)
      }
      hero(x, -4 * arc, 0.36 * arc)
      icon(x + 19, 17 - 35 * travel, 1.25)
      break
    }
    case 'alchemist':
      for (let i = 0; i < 9; i++) {
        const y = 20 - ((progress + i * 0.37) % 1) * 54
        const x = 24 * sin(i * 5 + progress * 3)
        oval(g, x, y, 2 + i % 4, 2 + i % 4, i % 2 ? '#ff75c5' : '#acdfff')
        rect(g, x - 1, y - 2, 2, 2, white)
      }
      hero(0, 18 * left - 22 * arc, -0.2 * arc, 1 - left ** 3)
      break
    case 'dragon':
      puffs(-45 * left, 15 - 18 * left, '#b0eaff')
      for (let i = 0; i < 4; i++) icon(-65 * left - 13 * i, -40 * left ** 2 + 5 * sin(i + travel * 8), 0.65 - i * 0.12)
      hero(-65 * left, -40 * left ** 2 + 8 * sin(2 * PI * travel), 0.32 * sin(2 * PI * travel))
      break
  }
}
