const fifthFishingArt = (() => {
  const { columns, rows, cell, candidates, swim } = fifthFishingRules
  const { sin, cos, PI, round, min, abs } = Math
  const ink = '#252546'
  const foam = '#e9fff9'
  const gold = '#ffe567'
  const mint = '#70ffc1'
  const width = 500
  const height = 300
  const surface = 100
  const laneX = lane => 50 + lane * 100
  const x = i => laneX(i % columns)
  const y = i => 125 + Math.floor(i / columns) * 50
  const blend = (a, b, part) => round(a + (b - a) * part)
  const palettes = [
    ['#5cc5ef', '#ffedb4', '#41d2cb', '#147692', '#103567', '#679e96', '#296b6a', '#7bbb57'],
    ['#8a88dd', '#ffb988', '#57cbcc', '#3860aa', '#351e64', '#ba6d85', '#634471', '#ae5674'],
    ['#4b6d9e', '#c4ddf0', '#4bc9e9', '#2166a2', '#15284b', '#5984a8', '#29446c', '#508591'],
    ['#171850', '#a775ac', '#638cd5', '#413582', '#171537', '#563587', '#28315b', '#536bad'],
  ]
  let scenery
  let water

  function coast(fish) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const g = canvas.getContext('2d')
    const { ball, box, line, spark, glow } = portPaint(g)
    const [sky, dawn, top, middle, deep, distant, rock, grass] = palettes[fish]
    const gradient = g.createLinearGradient(0, 0, 0, height)
    for (const [at, color] of [[0, sky], [.22, dawn], [.23, top], [.58, middle], [1, deep]]) {
      gradient.addColorStop(at, color)
    }
    box(0, 0, width, height, gradient)
    const night = fish === 3
    const sun = night ? '#e6faff' : '#fff2b1'
    if (night) {
      for (let i = 0; i < 65; i++) spark((i * 73) % width, (i * i * 83) % 63, i % 3 ? 0 : 1, foam)
      for (let i = 0; i < 250; i++) {
        const base = 28 + 9 * sin(i * 0.08) + 6 * sin(i * 0.03)
        const ray = g.createLinearGradient(0, base - 36, 0, base)
        ray.addColorStop(0, '#53ffef00')
        ray.addColorStop(1, '#78ffe9a8')
        box(2 * i, base - 36, 2, 36, ray)
      }
    }

    ball(367, 30, 17, 17, sun)
    glow(367, 30, 35, '#fffcd37d')
    if (night) ball(361, 25, 13, 13, '#7767ac')
    for (let i = 0; i < 6; i++) {
      const cx = (i * 139 + 39) % width
      const cy = 6 + (i * 47 % 34)
      const color = night ? '#cca9df66' : fish === 2 ? '#aaacc9' : '#fffade9c'
      ball(cx, cy, 35, 3, color)
      ball(cx + 6, cy - 4, 10, 5, color)
    }

    for (let i = 0; i < width; i++) {
      const ridge = 51 + 7 * sin(i * 0.047 + fish) + 5 * cos(i * 0.08) + 2 * sin(i * 0.22)
      const hill = 66 + 13 * sin(i * 0.024 - 1) - 7 * cos(i * 0.04)
      box(i, ridge, 1, 68 - ridge, distant)
      if (fish > 1 && ridge < 44) box(i, ridge, 1, 44 - ridge, '#e8f1ffcf')
      if (hill < 66) {
        box(i, hill, 1, 67 - hill, rock)
        box(i, hill, 1, 3 + i % 3, grass)
      }
    }

    for (const edge of [50, 445]) {
      for (let j = 0; j < 7; j++) {
        const cx = edge + 11 * j - 32
        const cy = 54 - 6 * cos(j)
        if (fish === 1) {
          line(cx, cy - 12, cx + 3, cy + 8, rock, 2)
          for (const side of [-1, 1]) line(cx, cy - 12, cx + 8 * side, cy - 8, rock, 2)
        } else {
          line(cx, cy - 12, cx - 5, cy, rock, 4)
          line(cx, cy - 12, cx + 5, cy, rock, 4)
          box(cx, cy, 2, 8, rock)
          line(cx, cy - 13, cx - 3, cy - 7, fish === 3 ? foam : grass, 2)
        }
      }
    }

    // A striped signal tower marks the inlet from a distance.
    box(79, 33, 10, 30, rock)
    for (let j = 0; j < 4; j++) box(80, 34 + 7 * j, 7, 7, j % 2 ? '#dc5670' : foam)
    box(77, 29, 14, 8, rock)
    box(80, 29, 8, 6, gold)
    for (let j = 0; j < 6; j++) box(83 - j, 23 + j, 2 * j + 2, 1, '#bf334c')
    glow(84, 31, 13, '#ffda637d')

    for (let i = 0; i < 46; i++) {
      const cx = (i * 83) % width
      const cy = 69 + i * 17 % 30
      box(cx, cy, 10 + i % 8, 1, '#ddfffc73')
    }

    box(0, surface, width, 200, '#111a5355')
    for (const cx of [25, 42, 227, 290, 298, 475]) {
      for (let i = 0; i < 200; i++) box(cx - i * 0.3, surface + i, 20 + i * 0.2, 1, '#83e8ff0d')
    }

    // Kelp and luminous anemones live below the playing lanes.
    for (let i = 0; i < width; i += 3) {
      const h = 4 + abs(7 * sin(i * 0.042)) + (i % 7)
      box(i, height - h, 3, h, '#10173c66')
    }
    for (let i = 0; i < 36; i++) {
      const cx = i * 143 % width
      const size = 8 + i * 13 % 19
      const color = i % 5 ? '#2d8f978f' : '#ea8d9db0'
      for (let j = 0; j < size; j++) {
        const xx = cx + 2 * sin(j * 0.34 + i)
        box(xx, height - 1 - j, 3, 1, color)
        if (j % 6 === 0) line(xx, height - j, xx + (j % 4 ? 4 : -4), height - j - 5, color, 2)
      }
    }

    return canvas
  }

  function background(g, fish, time) {
    if (water !== fish) {
      scenery = coast(fish)
      water = fish
    }

    g.drawImage(scenery, 0, 0)
    const { box, ball, spark } = portPaint(g)
    for (let i = 0; i < 44; i++) {
      const cx = (i * 97 + 4 * sin(i + time)) % width
      const cy = height - (i * 83 + time * (4 + i % 8)) % 195
      if (i % 4) box(cx, cy, 2, 2, '#c8fff873')
      else {
        ball(cx, cy, 2, 2, '#8be3e457')
        box(cx, cy - 1, 1, 1, foam)
      }
    }
    for (let i = 0; i < width; i += 4) {
      box(i, surface + sin(i * 0.11 + time * 2), 4, 2, '#bdfff4a5')
    }
    for (let i = 0; i < 13; i++) {
      const cx = (i * 73 + time * 7) % width
      const cy = 69 + i * 13 % 30
      spark(cx, cy, 1 + sin(time + i), foam)
    }
  }

  function grid(g) {
    const { box } = portPaint(g)
    for (let col = 1; col < columns; col++) {
      for (let i = surface; i < height; i += 6) box(col * 100, i, 1, 3, '#c5fffd7f')
    }
    for (let row = 1; row < rows; row++) {
      for (let i = 0; i < width; i += 6) box(i, surface + row * 50, 3, 1, '#c5fffd7f')
    }
  }

  function ring(g, cx, cy, radius, color, t) {
    const { box } = portPaint(g)
    for (let i = 0; i < 16; i++) {
      const angle = PI * i / 8 + t
      const left = cx + radius * cos(angle)
      const top = cy + radius * sin(angle)
      box(left - 2, top - 2, 5, 5, ink)
      box(left - 1, top - 1, 3, 3, color)
    }
  }

  function boat(g, lane, time, type, targetX, targetY) {
    const cx = laneX(lane)
    const side = lane > 2 ? -1 : 1
    const { line, ball, box } = portPaint(g)
    const tip = drawOceanBoat(g, cx, 95, time, side, 0.1, type)
    if (targetX == null) return

    const knot = targetX + (tip.x - targetX) * 0.38
    line(tip.x, tip.y, knot, 99, ink, 2)
    line(knot, 99, targetX, targetY, ink, 2)
    line(tip.x, tip.y, knot, 99, foam)
    line(knot, 99, targetX, targetY, foam)
    ball(knot, 99, 4, 6, ink)
    ball(knot, 99, 3, 5, '#f84947')
    box(knot - 3, 98, 7, 3, foam)
  }

  function survey(g, trip, time) {
    const { ball, spark, box } = portPaint(g)
    const here = cell(trip)
    for (const ping of trip.readings) {
      const cx = x(ping.cell)
      const cy = y(ping.cell)
      ball(cx, cy, 12, 12, '#102442dd')
      g.font = 'bold 18px system-ui,sans-serif'
      g.fillStyle = foam
      g.textAlign = 'center'
      g.fillText(ping.distance, cx, cy + 6)
    }

    if (trip.readings.length) {
      for (const c of candidates(trip.readings)) {
        ring(g, x(c), y(c), 13, gold, time)
        spark(x(c), y(c), 5, gold)
      }
    } else {
      for (let i = 0; i < columns * rows; i++) {
        box(x(i) - 1, y(i) - 1, 3, 3, '#b3eeffe0')
      }
    }

    if (!trip.readings.some(ping => ping.cell === here)) {
      ball(x(here), y(here), 5, 5, ink)
      ball(x(here), y(here), 4, 4, '#ff653c')
      box(x(here) - 3, y(here) - 2, 7, 3, foam)
    }
  }

  function pursuit(g, trip, time, now, reduced) {
    const { ball, glow } = portPaint(g)
    const { target, previous, next, fraction, ready } = swim(trip, now)
    const progress = reduced ? 1 : min(1, fraction / 0.22)
    const cx = blend(x(previous), x(target), progress)
    const cy = blend(y(previous), y(target), progress)
    const side = x(next) > x(target) ? 1 : -1
    for (let i = 1; i < 10; i++) {
      const step = (i + (time % 1)) / 11
      ball(blend(x(target), x(next), step), blend(y(target), y(next), step), 1, 1, '#d0ffffff')
    }
    ring(g, x(next), y(next), 11, gold, time)
    if (ready) glow(cx, cy, 47, '#adff9ed4')
    drawOceanFish(g, fifthCatalog.shoals[trip.fish].sprite, cx, cy, 76, time, side)
  }

  function search(g, trip, { time, now, reduced, previousLane, steering }) {
    const { box } = portPaint(g)
    const here = cell(trip)
    grid(g)
    box(x(here) - 50, surface, 100, height - surface, '#8ffffb29')
    box(0, y(here) - 25, width, 50, '#fff5a82e')
    const lane = previousLane + (trip.lane - previousLane) * steering
    boat(g, lane, time, 'waiting', x(here), y(here))
    if (trip.phase === 'survey') survey(g, trip, time)
    else pursuit(g, trip, time, now, reduced)

    const ready = trip.phase === 'chase' && swim(trip, now).ready
    ring(g, x(here), y(here), 21, ready ? mint : foam, -time)
  }

  function buoy(g, cx, cy, t) {
    const { ball, spark, box, glow } = portPaint(g)
    glow(cx, cy, 20, '#ffc40098')
    ball(cx, cy, 8, 10, ink)
    ball(cx, cy, 7, 8, '#ff9c2a')
    box(cx - 5, cy - 5, 11, 6, gold)
    box(cx - 2, cy - 6, 4, 4, foam)
    spark(cx + 8, cy - 10, 3 + sin(t * 3), gold)
  }

  function reef(g, trip, time, previous, progress) {
    const { board } = trip
    const { box, ball, line } = portPaint(g)
    const cx = blend(x(previous), x(board.position), progress)
    const cy = blend(y(previous), y(board.position), progress)
    const goalX = x(board.goal)
    const goalY = y(board.goal)
    grid(g)
    boat(g, (cx - 50) / 100, time, 'reeling', cx, cy)
    for (const rock of board.rocks) {
      const left = x(rock)
      const top = y(rock)
      for (const i of [-1, 1, 0]) {
        const u = left + 19 * i
        const v = top + 9 * abs(i)
        ball(u, v, 17, 12, ink)
        ball(u, v - 2, 15, 9, '#5c5986')
        ball(u, v - 6, 13, 6, '#9690b3')
        box(u - 6, v - 10, 6, 2, '#d2bed0')
        box(u + 5, v + 3, 4, 3, ink)
      }
    }
    for (const c of board.floats) buoy(g, x(c), y(c) + 2 * sin(time * 2 + c), time)
    for (let i = -19; i <= 20; i += 6) {
      line(goalX + i, goalY - 13, goalX - i / 2, goalY + 17, '#d8ffff')
      line(goalX - 18, goalY + i / 2, goalX + 18, goalY + i / 2, '#d8ffff')
    }
    ring(g, goalX, goalY, 21, board.floats.length ? foam : mint, -time)
    drawOceanFish(g, fifthCatalog.shoals[trip.fish].sprite, cx, cy, 76, time, x(previous) > cx ? -1 : 1)
  }

  function slalom(g, wave, run) {
    const { box, ball, line } = portPaint(g)
    const beats = run.tick / wave.ticks
    const gate = Math.floor(beats)
    for (let i = 1; i < columns; i++) {
      for (let v = 100; v < 158; v += 9) box(100 * i, v, 1, 5, '#cafbffc7')
    }
    for (let i = gate + 1; i >= gate; i--) {
      if (i >= wave.lanes.length) continue
      const cx = laneX(wave.lanes[i])
      const cy = 102 + (i + 1 - beats) * 28
      const aligned = run.lane === wave.lanes[i]
      const color = aligned ? mint : gold
      g.globalAlpha = i === gate ? 1 : 0.45
      box(cx - 47, cy - 3, 94, 6, ink)
      box(cx - 46, cy - 2, 92, 4, color)
      for (const side of [-1, 1]) {
        ball(cx + side * 42, cy, 6, 7, ink)
        ball(cx + side * 42, cy, 5, 5, color)
        box(cx + side * 42 - 3, cy - 2, 6, 2, foam)
      }
      const current = wave.currents[i]
      if (!current) continue
      box(cx - 18, cy - 8, 37, 17, ink)
      for (const dx of [-11, -2, 7]) {
        for (const side of [-1, 1]) {
          line(cx + dx, cy + 5 * side, cx + dx + 5 * current, cy, '#75eeff', 2)
        }
      }
    }
    g.globalAlpha = 1
  }

  function gauge(g, wave, run) {
    const { box, ball } = portPaint(g)
    const value = n => 58 + 384 * n
    const middle = value(run.target)
    const half = wave.aim * 384
    const cursor = value(run.tension)
    const inside = abs(middle - cursor) <= half
    box(43, 259, 414, 29, ink)
    box(46, 262, 408, 23, '#224164')
    box(middle - half, 262, 2 * half, 23, '#219e84')
    box(middle - half, 262, 2 * half, 3, mint)
    for (let i = 0; i <= 16; i++) box(value(i / 16), 278, 2, 6, '#fffdcd88')
    ball(cursor, 273, 10, 10, ink)
    ball(cursor, 273, 8, 8, inside ? mint : '#ff8460')
    box(cursor - 4, 269, 6, 3, foam)
    for (const cx of [24, 476]) box(cx - 6, 272, 13, 3, foam)
    box(475, 267, 3, 13, foam)
  }

  function fight(g, trip, time, wave, helm, rod) {
    const { glow, spark } = portPaint(g)
    const cx = round(250 + sin(time * 1.2) * 112)
    const cy = round(206 + 5 * cos(time * 3))
    if (!trip.cleared.helm && !rod.playing) slalom(g, wave, helm)
    boat(g, helm.lane, time, 'reeling', cx, cy)
    glow(cx, cy, 83, '#92ffc75e')
    drawOceanFish(g, fifthCatalog.shoals[trip.fish].sprite, cx, cy, 136 + 8 * trip.fish, time, cos(time * 1.2))
    if (!trip.cleared.rod && !helm.playing) gauge(g, wave, rod)
    if (trip.cleared.rod) {
      for (let i = 0; i < 12; i++) spark(cx + 76 * cos(i), cy + 36 * sin(i), 2, gold)
    }
  }

  function postcard(g, fish, time, caught) {
    const { glow, spark, ball } = portPaint(g)
    const cx = round(250 + 28 * sin(time * 0.7))
    const cy = round(192 + 5 * sin(time * 2))
    boat(g, 2, time, caught ? 'caught' : 'idle')
    glow(cx, cy, 139, caught ? '#ffeb65cb' : '#63ebfad3')
    for (const side of [-1, 1]) {
      const tx = cx + side * 165
      for (let i = 0; i < 3; i++) {
        drawOceanFish(g, fish + i, tx + i * 24 * side, 151 + 40 * i + 6 * sin(i + time), 35, time, -side)
      }
    }
    if (caught) {
      for (let i = 0; i < 32; i++) {
        const a = i * 0.59 + time * 0.3
        spark(cx + (135 + 17 * sin(i)) * cos(a), cy + 72 * sin(a), 3 + 2 * sin(i + time * 3), gold)
      }
    }

    ball(cx, 284, 85, 6, '#1c1b4b60')
    drawOceanFish(g, fifthCatalog.shoals[fish].sprite, cx, cy, caught ? 232 : 200, time, 1)
  }

  function draw(g, trip, view) {
    const { time, previous, progress, wave, helm, rod } = view
    const fish = trip?.fish ?? 0
    g.save()
    g.imageSmoothingEnabled = false
    background(g, fish, time)
    if (!trip || trip.weight) postcard(g, fish, time, !!trip)
    else if (trip.phase === 'reef') reef(g, trip, time, previous, progress)
    else if (trip.phase === 'fight') fight(g, trip, time, wave, helm, rod)
    else search(g, trip, view)
    g.restore()
  }

  return { draw, width, height, surface }
})()
