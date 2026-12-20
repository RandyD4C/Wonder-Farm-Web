const fifthPartyArt = (() => {
  const { round, sin, cos } = Math
  const ink = '#472638'
  const butter = '#fff4c6'
  const sprites = new Map()

  function sprite(g, kind, x, y, size) {
    if (!sprites.has(kind)) {
      const icon = document.createElement('canvas')
      icon.width = icon.height = 64
      if (Number.isInteger(kind)) drawFarmBadge(icon.getContext('2d'), 'avatar', kind)
      else fifthScene.icon(icon.getContext('2d'), kind)
      sprites.set(kind, icon)
    }
    g.drawImage(sprites.get(kind), round(x - size / 2), round(y - size / 2), size, size)
  }

  function food(g, x, y, recipe) {
    const { ball, box, line } = portPaint(g)
    const berry = recipe.startsWith('berry')
    const topping = berry ? '#ed3a52' : '#fb8e29'
    if (recipe === 'soup') {
      ball(x, y - 3, 17, 11, ink)
      ball(x, y - 4, 15, 10, '#cf5935')
      ball(x, y - 8, 16, 6, butter)
      ball(x, y - 8, 14, 4, '#ff9533')
      box(x - 8, y - 9, 5, 3, '#93d457')
      box(x + 4, y - 10, 4, 3, '#ffde67')
    } else if (recipe.endsWith('Bakery')) {
      ball(x, y - 2, 18, 9, ink)
      ball(x, y - 4, 17, 9, '#cd6635')
      ball(x, y - 6, 17, 8, '#ffcc62')
      ball(x, y - 6, 14, 6, topping)
      for (let i = -1; i <= 1; i++) {
        line(x + i * 8 - 4, y - 10, x + i * 8 + 3, y - 3, butter, 2)
        line(x + i * 8 - 4, y - 3, x + i * 8 + 3, y - 10, '#ffc463', 2)
      }
    } else {
      ball(x, y - 3, 12, 11, ink)
      ball(x, y - 3, 10, 10, '#45b5bf')
      for (const [dx, dy, color] of [[-6, -10, topping], [6, -10, butter], [0, -20, topping]]) {
        ball(x + dx, y + dy, 8, 8, ink)
        ball(x + dx, y + dy, 7, 7, color)
        box(x + dx - 4, y + dy - 5, 4, 2, butter)
      }
      ball(x + 2, y - 29, 4, 4, '#cc2944')
    }
  }

  function kitchen(g, order, members, t) {
    const { box, line, ball, spark, glow } = portPaint(g)
    g.imageSmoothingEnabled = false
    const served = order?.finished
    const recipe = order?.recipe || 'soup'
    const color = recipe.endsWith('Creamery') ? '#299195' : '#ce4351'
    box(0, 0, 480, 166, '#783f35')
    for (let i = 0; i < 15; i++) {
      box(32 * i, 0, 30, 140, i % 2 ? '#bd7044' : '#d58a56')
      box(32 * i, 0, 3, 140, '#ecac65')
      box(32 * i + 22, 0, 8, 140, '#a95939')
    }
    for (const x of [80, 240, 400]) {
      box(x - 55, 15, 110, 78, ink)
      box(x - 51, 15, 102, 76, served ? '#5c518b' : '#6bbad5')
      if (served) {
        for (let j = 0; j < 7; j++) spark(x + (j * 71 % 81) - 40, 33 + (j * 19 % 43), 2, butter)
      } else {
        ball(x - 27, 46, 19, 4, butter)
        ball(x - 32, 43, 9, 6, butter)
        ball(x + 36, 70, 17, 8, '#ffb5ae')
      }
      box(x - 2, 15, 4, 73, '#874238')
      box(x - 51, 55, 102, 4, '#874238')
    }
    for (let i = 0; i < 16; i++) {
      const x = i * 30 + 15
      const stripe = i % 2 ? butter : color
      box(x - 15, 0, 30, 16, stripe)
      ball(x, 16, 15, 9, ink)
      ball(x, 14, 14, 9, stripe)
    }
    for (const x of [160, 320]) {
      line(x, 0, x, 43, ink, 2)
      ball(x, 46, 8, 12, ink)
      ball(x, 46, 6, 10, '#ffc049')
      box(x - 2, 40, 4, 8, butter)
      glow(x, 46, 20, '#ffdb5888')
    }
    const plates = order?.plates || [{}, {}, {}]
    plates.forEach((plate, index) => {
      const x = index * 160 + 80
      const code = plate.served || plate.cooked || plate.prepared
      const avatar = members.find(p => p.id === code)?.avatar ?? members[index % members.length].avatar
      const bounce = round(sin(t * 3 + index) * 2)
      ball(x, 96, 24, 22, ink)
      ball(x, 96, 22, 20, ['#3f9283', '#e97043', '#8367bc'][index])
      sprite(g, avatar, x, 64 + bounce, 58)
      if (plate.served) sprite(g, 'emote1', x + 36, 45 + bounce, 28)
    })

    box(0, 96, 480, 70, ink)
    box(0, 100, 480, 52, '#ffdf96')
    box(0, 153, 480, 13, '#ab5331')
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < 4; j++) {
        const colors = ['#fff0c5', '#fba478', '#e76955']
        box(i * 20, 102 + 12 * j, 20, 12, colors[(i % 2) + (j % 2)])
      }
    }

    plates.forEach((plate, i) => {
      const x = i * 160 + 80
      ball(x, 129, 39, 15, ink)
      ball(x, 126, 38, 14, butter)
      ball(x, 126, 31, 10, '#f7be78')
      if (plate.served) return food(g, x, 124, recipe)
      if (plate.cooked) {
        ball(x, 120, 22, 12, ink)
        box(x - 22, 107, 45, 14, ink)
        box(x - 20, 108, 41, 14, '#438393')
        box(x - 14, 108, 4, 14, '#a8e6d8')
        ball(x, 106, 23, 8, ink)
        ball(x, 105, 21, 7, '#90d2cb')
        ball(x, 98, 6, 4, ink)
        for (const side of [-1, 1]) {
          if (plate.readyAt < gameTime()) spark(x + 29 * side, 102 + sin(t * 5) * 3, 4, butter)
          else {
            const amount = (t * .8 + .3 * side + 1) % 1
            g.globalAlpha = 1 - amount
            ball(x + side * 12, 100 - amount * 21, 4 + amount * 3, 5, '#fff9e2')
            g.globalAlpha = 1
          }
        }
      } else if (plate.prepared) {
        const items = fifthCatalog.buildings[recipe] || ['berry', 'pumpkin']
        sprite(g, items[0], x - 10, 115, 35)
        sprite(g, items[1], x + 11, 119, 28)
      }
    })
  }

  function fishing(g, trip, members, t) {
    const { box, ball, line, spark } = portPaint(g)
    const target = trip?.targets[trip.leg]
    const laneX = lane => 56 + lane * 92
    const boat = laneX(trip?.lane ?? 2)
    const fish = laneX(target?.lane ?? 2)
    const depth = trip?.weight ? 134 : 175 - (trip?.leg ?? 0) * 13
    const colors = g.createLinearGradient(0, 0, 0, 220)
    colors.addColorStop(0, '#73c2dc')
    colors.addColorStop(.43, '#faf4c3')
    colors.addColorStop(.44, '#53e4d2')
    colors.addColorStop(1, '#235994')
    g.imageSmoothingEnabled = false
    box(0, 0, 480, 220, colors)
    ball(399, 40, 20, 20, '#ffec9f')
    for (let i = 0; i < 6; i++) {
      const x = ((i * 113 + t * 5) % 600) - 60
      const y = 26 + i * 10
      ball(x, y, 34, 4, '#fffadd')
      ball(x - 12, y - 5, 13, 7, '#fffadd')
    }
    for (let i = 0; i < 5; i++) {
      const x = laneX(i)
      if (target?.lane === i) {
        box(x - 42, 97, 84, 123, '#d5ffb550')
        for (const side of [-1, 1]) line(x + 42 * side, 97, x + 42 * side, 220, '#bffff6')
      }
      for (let j = 110; j < 220; j += 10) box(x + 45, j, 1, 5, '#d7fffc66')
    }
    for (let i = 0; i < 55; i++) {
      const x = (i * 37) % 490 + 3 * sin(t + i)
      const y = 99 + i * 13 % 117
      box(x, y, 9 + i % 11, 2, '#cefffb62')
    }
    const side = boat > 240 ? -1 : 1
    const phase = trip?.weight ? 'caught' : target ? 'reeling' : 'idle'
    const tip = drawOceanBoat(g, boat, 98, t, side, 0, phase)
    if (target) {
      line(tip.x, tip.y, fish, depth, ink, 2)
      line(tip.x, tip.y, fish, depth, butter)
      const buoy = tip.x + (fish - tip.x) * (105 - tip.y) / (depth - tip.y)
      ball(buoy, 104, 6, 8, ink)
      ball(buoy, 104, 5, 7, '#ef4f47')
      box(buoy - 5, 104, 11, 4, butter)
    }
    const species = fifthCatalog.shoals[trip?.fish ?? 0]
    drawOceanFish(g, species.sprite, fish, depth + 4 * sin(t * 3), trip?.weight ? 134 : 86, t, -side)
    if (trip?.weight) {
      for (let i = 0; i < 12; i++) spark(fish + cos(i) * 78, depth + sin(i) * 49, 2 + sin(t * 3 + i), butter)
    }
  }

  return { kitchen, fishing, food }
})()
