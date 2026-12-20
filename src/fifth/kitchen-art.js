const fifthKitchenArt = (() => {
  const { switches } = fifthKitchenRules
  const { round, sin } = Math
  const ink = '#452539'
  const cream = '#fff9ce'
  const lanes = ['#ff6952', '#60eacc', '#ffce47', '#a9a1ff']
  const skies = [
    ['#64bcd9', '#ffda96'], ['#449cd5', '#aff7f1'],
    ['#b571a7', '#ffb077'], ['#373468', '#896bad'],
  ]
  const width = 384
  const height = count => 84 + count * 56
  const rowY = row => 104 + row * 56

  function positions(count) {
    const gates = switches[count]
    const columns = gates.at(-1).column + 1
    return gates.map(({ column, row }) => ({
      row,
      x: round(66 + (column + .5) * 252 / columns),
      y: rowY(row + .5),
    }))
  }

  function kitchen(g, course, count, cold) {
    const { box, ball, spark } = portPaint(g)
    const sky = g.createLinearGradient(0, 0, 0, 70)
    sky.addColorStop(0, skies[course][0])
    sky.addColorStop(1, skies[course][1])
    box(0, 0, width, 75, sky)
    ball(299, 35, 11, 11, '#fff8ba')
    if (course === 3) {
      for (let i = 1; i < 26; i++) spark(i * 59 % width, 21 + i * 7 % 40, i % 2, cream)
    } else {
      for (const x of [9, 101, 164, 235, 329, 366]) {
        const y = 48 + x % 16
        ball(x, y, 31, 6, '#fff6d9')
        ball(x + 3, y - 4, 12, 10, '#fff6d9')
      }
    }

    for (let i = 0; i < 16; i++) {
      const x = i * 24
      const stripe = i % 2 ? cream : cold ? '#39bbae' : '#ec5253'
      box(x, 0, 24, 10, stripe)
      ball(x + 12, 10, 12, 9, ink)
      ball(x + 12, 8, 12, 9, stripe)
      box(x + 3, 0, 3, 10, '#fff7b64d')
    }

    for (const x of [9, 375]) {
      box(x - 7, 0, 14, 72, ink)
      box(x - 5, 0, 10, 72, '#ac5935')
      box(x - 4, 0, 2, 72, '#ef9450')
    }

    box(0, 71, width, height(count) - 71, '#653332')
    for (let y = 74; y < height(count); y += 28) {
      box(0, y, width, 26, '#c77741')
      box(0, y, width, 3, '#ec9b50')
      box(0, y + 21, width, 5, '#b75f37')
      for (let x = 8; x < width; x += 58) {
        box(x + y % 19, y + 7 + x % 10, 10 + x % 29, 2, '#d98742')
        box(x + y % 23, y + 12, 14 + x % 14, 2, '#b7653e')
      }
    }

    box(0, 71, width, 4, '#ffdc87')
    box(0, height(count) - 6, width, 6, ink)
  }

  function staff(g, crew, order, t) {
    const { box, ball, line, glow } = portPaint(g)
    for (const x of [27, 357]) {
      line(x, 14, x, 32, ink, 2)
      ball(x, 38, 8, 11, ink)
      ball(x, 38, 6, 9, '#ffa232')
      box(x - 4, 33, 4, 8, cream)
      glow(x, 38, 19, '#ffdd6688')
    }

    for (const [i, member] of crew.entries()) {
      const x = (i + 1) * width / (crew.length + 1)
      fifthScene.avatar(g, { member, x, y: 72, activity: 'bake' }, t + i)
      if (!t) continue
      const success = order.pots.find(pot => pot.chef === member.id && gameTime() - pot.at < 950)
      if (success) {
        g.save()
        g.translate(round(x) + 23, 30 + round(2 * sin(t * 6)))
        fifthArt.emote(g, success.perfect ? 3 : 1)
        g.restore()
      }
    }
  }

  function dining(g, crew, recipe, course, served, t) {
    const { box, ball, spark, glow } = portPaint(g)
    const cold = recipe.endsWith('Creamery')
    const count = fifthKitchenRules.courses[course].lanes
    const wall = fifthArt.sprite('stove' + course + cold, width, height(count),
      ctx => kitchen(ctx, course, count, cold))
    g.imageSmoothingEnabled = false
    g.drawImage(wall, 0, 0, width, 71, 0, 0, width, 103)
    const spacing = (width - 32) / crew.length
    for (let i = 0; i <= crew.length; i++) {
      const x = round(16 + i * spacing)
      box(x - 3, 0, 6, 103, ink)
      box(x - 2, 0, 4, 103, '#a75737')
      ball(x, 50, 10, 15, ink)
      ball(x, 50, 8, 13, '#ffb938')
      ball(x - 3, 48, 3, 8, cream)
      glow(x, 50, 21, '#ffdd6699')
    }

    for (const [i, member] of crew.entries()) {
      const x = round(16 + (i + .5) * spacing)
      g.save()
      g.translate(x, 104)
      g.scale(1.55, 1.55)
      fifthScene.avatar(g, { member, x: 0, y: 0, activity: served ? null : 'bake', emote: served ? 0 : null }, t + i)
      g.restore()
      if (served) {
        g.save()
        g.translate(x + 26, 38 + round(sin(t * 4 + i) * 2))
        fifthArt.emote(g, 1)
        g.restore()
      }
    }

    box(0, 102, width, 64, ink)
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < 5; j++) {
        const colors = cold ? ['#fff9d7', '#7ed5c4', '#41ada8'] : ['#fff9d7', '#ffae78', '#e36a56']
        box(i * 16, 105 + j * 10, 16, 10, colors[(i % 2) + (j % 2)])
      }
    }

    box(0, 156, width, 10, '#ae5634')
    box(0, 156, width, 3, '#ffcc65')
    for (let i = 0; i < crew.length; i++) {
      const x = round(16 + (i + .5) * spacing)
      ball(x, 133, 34, 14, ink)
      ball(x, 131, 33, 13, cream)
      ball(x, 131, 27, 10, '#ffcc80')
      fifthPartyArt.food(g, x, 130, recipe)
      for (let j = 0; j < 3; j++) {
        const progress = (t * .6 + j / 3) % 1
        const left = x - 8 + 8 * j + sin(t * 2 + j) * 2
        if (cold) spark(x + (j - 1) * 23, 115 + sin(t + j) * 7, 2, cream)
        else {
          g.globalAlpha = 1 - progress
          ball(left, 111 - progress * 22, 3 + progress, 3 + progress, '#fffce8')
          g.globalAlpha = 1
        }
      }
    }
  }

  function track(prep, origin) {
    const points = [[48, rowY(origin)]]
    let row = origin
    for (const [index, gate] of positions(prep.input.length).entries()) {
      if (!(prep.mask & (1 << index)) || (row !== gate.row && row !== gate.row + 1)) continue
      points.push([gate.x - 24, rowY(row)])
      row = row === gate.row ? row + 1 : row - 1
      points.push([gate.x + 24, rowY(row)])
    }

    points.push([336, rowY(row)])
    return { points, row }
  }

  function belt(g, points, color, t) {
    g.save()
    g.beginPath()
    for (const [x, y] of points) g.lineTo(x, y)
    g.lineJoin = 'round'
    for (const [size, shade] of [[19, ink], [15, '#62444b'], [9, color]]) {
      g.lineWidth = size
      g.strokeStyle = shade
      g.stroke()
    }

    g.lineWidth = 3
    g.strokeStyle = '#fffbe7be'
    g.setLineDash([8, 12])
    g.lineDashOffset = -round(t * 26)
    g.stroke()
    g.restore()
  }

  function pantry(g, y, item, color) {
    const { box, ball } = portPaint(g)
    box(5, y - 16, 53, 39, ink)
    box(7, y - 14, 49, 32, '#f0a646')
    box(7, y - 12, 49, 27, '#894030')
    ball(31, y, 21, 22, ink)
    ball(31, y, 19, 20, cream)
    fifthArt.crop(g, item, 31, y - 2, 36)
    box(6, y + 14, 51, 9, ink)
    box(8, y + 16, 47, 5, color)
    for (const x of [11, 49]) box(x, y + 17, 3, 3, ink)
  }

  function stove(g, y, item, match, t) {
    const { box, ball, line, spark } = portPaint(g)
    const enamel = match ? '#189a80' : '#963a3a'
    box(323, y + 20, 54, 5, ink)
    for (let x = 336; x <= 364; x += 7) {
      ball(x, y + 19, 4, 4 + 2 * sin(t * 5 + x), '#ff6d28')
      ball(x, y + 20, 2, 3, '#fff367')
    }

    ball(350, y + 7, 22, 10, ink)
    box(328, y - 9, 45, 17, ink)
    box(323, y - 6, 55, 6, ink)
    ball(350, y + 6, 20, 9, enamel)
    box(330, y - 8, 41, 15, enamel)
    box(334, y - 2, 3, 9, '#fff7db80')
    ball(350, y - 8, 23, 8, ink)
    ball(350, y - 8, 21, 6, '#fde7b4')
    fifthArt.crop(g, item, 350, y - 7, 37)
    if (match) {
      ball(369, y - 17, 10, 10, ink)
      ball(369, y - 17, 8, 8, '#05715a')
      line(364, y - 18, 367, y - 15, cream, 2)
      line(367, y - 15, 372, y - 21, cream, 2)
      spark(332, y - 14 + sin(t * 3), 3, '#fffaa3')
    }
  }

  function deliver(g, points, item, progress) {
    const { ball } = portPaint(g)
    const x = 48 + 288 * progress
    const next = points.findIndex(([u]) => u >= x)
    if (next < 1) return
    const [a, b] = points[next - 1]
    const [c, d] = points[next]
    const y = b + (x - a) * (d - b) / (c - a)
    ball(x, y, 17, 17, ink)
    ball(x, y, 15, 15, cream)
    fifthArt.crop(g, item, x, y, 30)
  }

  function plating(g, order, t) {
    const { box, ball, spark } = portPaint(g)
    for (const [i, pot] of order.pots.entries()) {
      const y = rowY(i)
      const cooked = pot.done || pot.beat > 0
      const x = pot.done ? 337 : cooked ? 193 : 47
      box(41, y - 6, 302, 12, ink)
      box(45, y - 3, 294, 6, pot.done ? '#63ea98' : '#ffde6f')
      const steps = fifthKitchenRules.courses[order.course].beats === 1 ? [47, 337] : [47, 193, 337]
      for (const stage of steps) {
        ball(stage, y, 12, 12, ink)
        ball(stage, y, 9, 9, stage <= x ? '#63ea98' : '#ffde6f')
        if (stage < x) spark(stage, y, 6, cream)
      }

      ball(x, y + 4, 35, 17, ink)
      ball(x, y + 2, 33, 16, cream)
      ball(x, y + 2, 26, 11, '#ffc069')
      if (cooked) fifthPartyArt.food(g, x, y + 3, order.recipe)
      else fifthArt.crop(g, pot.item, x, y - 4, 36)
      if (pot.done) fifthArt.firework(g, x, y, t, 27)
    }
  }

  function draw(g, order, crew, t, delivery) {
    const cold = order.recipe.endsWith('Creamery')
    const prep = delivery?.tray || order.prep
    const n = prep?.input.length || order.pots.length
    const interior = fifthArt.sprite('stove' + order.course + cold, width, height(n),
      ctx => kitchen(ctx, order.course, n, cold))
    g.imageSmoothingEnabled = false
    g.drawImage(interior, 0, 0)
    staff(g, crew, order, t)
    if (!prep) return plating(g, order, t)

    const routes = prep.input.map((item, i) => track(prep, i))
    for (const [i, { points, row }] of routes.entries()) {
      belt(g, points, lanes[i], t)
      pantry(g, rowY(i), prep.input[i], lanes[i])
      stove(g, rowY(row), prep.target[row], prep.input[i] === prep.target[row], t)
    }

    if (delivery) {
      routes.forEach(({ points }, i) => deliver(g, points, prep.input[i], delivery.progress))
    }
  }

  return { width, height, positions, draw, dining }
})()
