// Coordinates are in the 480 × 320 playfield. The aiming guide uses the same steps as a real flight.
const slingGame = (() => {
  const dt = 1 / 120
  const weight = [12, 5, 24] // melon, berry, pumpkin
  const value = [150, 100, 200]
  const powers = ['magnet', 'feather', 'double', 'wide']

  function route(random = Math.random) {
    // Two lines through each course, with a different mix of low and high fruit on each run.
    return [
      {
        baskets: [{ x: 247, y: 260, width: 76 }, { x: 426, y: 232, width: 76 }],
        wind: { x: 302, top: 96, bottom: 242, width: 46 },
        mushroom: { x: 170, y: 222 },
        fruit: [[110, 143, 1], [166, 108, 2], [223, 101, 1], [273, 132, 0],
          [144, 185, 0], [215, 191, 1], [348, 170, 1], [379, 112, 2]],
      },
      {
        baskets: [{ x: 202, y: 233, width: 64 }, { x: 420, y: 205, width: 68 }],
        wind: { x: 154, top: 125, bottom: 235, width: 50 },
        mushroom: { x: 301, y: 231 },
        fruit: [[98, 156, 1], [147, 98, 2], [210, 64, 0], [270, 88, 1],
          [191, 159, 0], [246, 186, 2], [327, 144, 1], [381, 85, 0]],
      },
      {
        baskets: [{ x: 267, y: 211, width: 56 }, { x: 425, y: 256, width: 60 }],
        wind: { x: 343, top: 115, bottom: 266, width: 54 },
        mushroom: { x: 194, y: 244 },
        fruit: [[107, 153, 0], [161, 115, 1], [205, 67, 2], [267, 83, 0],
          [163, 192, 2], [226, 157, 1], [312, 136, 2], [376, 186, 1], [406, 99, 0]],
      },
    ].map((board, i) => {
      const shift = Math.round(random() * 28) - 14
      board.baskets[0].x += shift
      board.baskets[1].y += shift
      board.wind.x -= Math.round(shift / 2)
      board.mushroom.x += shift
      board.fruit = board.fruit.map(([x, y, kind], j) => ({
        x, y: y + Math.round(random() * 16) - 8,
        kind: i + j > 1 && random() < .4 ? Math.floor(random() * 3) : kind,
      }))
      return board
    })
  }

  function flight(board, upgrades, vx, vy) {
    return {
      board, x: 52, y: 196, vx, vy, down: false, done: false, frame: 0, inputs: [vx, vy],
      fruit: board.fruit.slice(), cargo: [], falling: [], delivered: [], points: 0,
      drops: upgrades.includes('double') ? 2 : 1, radius: upgrades.includes('magnet') ? 40 : 23,
      load: upgrades.includes('feather') ? .45 : 1,
    }
  }

  function drop(f) {
    if (f.down || !f.drops || !f.cargo.length) return false
    f.inputs.push(f.frame)
    const fruit = f.cargo.shift()
    f.falling.push({ x: f.x, y: f.y, vy: 45, fruit })
    f.vy -= 18 + weight[fruit.kind]
    f.drops--
    return true
  }

  function caught(f, x, before, after) {
    return f.board.baskets.some(b => before <= b.y && after >= b.y && Math.abs(x - b.x) <= b.width / 2)
  }

  function step(f) {
    if (f.done) return
    f.frame++
    if (!f.down) {
      const { wind, mushroom } = f.board
      const before = f.y
      const lift = wind && Math.abs(f.x - wind.x) < wind.width / 2 && f.y >= wind.top && f.y < wind.bottom
      const mass = f.cargo.reduce((sum, fruit) => sum + weight[fruit.kind], 0)
      f.vy += (88 + mass * f.load - (lift ? 116 : 0)) * dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      if (f.y < 21) {
        f.y = 21
        f.vy = Math.abs(f.vy) * .4
      }
      for (let i = f.fruit.length - 1; i >= 0; i--) {
        const item = f.fruit[i]
        if ((f.x - item.x) ** 2 + (f.y - item.y) ** 2 > f.radius ** 2) continue
        f.fruit.splice(i, 1)
        f.cargo.push(item)
        f.cargo.sort((a, b) => weight[b.kind] - weight[a.kind])
      }
      if (mushroom && Math.abs(f.x - mushroom.x) <= 27 && before + 10 <= mushroom.y && f.y + 10 >= mushroom.y) {
        f.vy = -112
        f.bounced = true
      }
      if (caught(f, f.x, before + 10, f.y + 10)) {
        f.landed = f.down = true
        f.onBoard = f.cargo.length
        f.delivered.push(...f.cargo)
        f.cargo.length = 0
      } else if (f.x > 508 || f.y > 343) f.down = true
    }
    for (let i = f.falling.length - 1; i >= 0; i--) {
      const item = f.falling[i], before = item.y
      item.vy += 470 * dt
      item.y += item.vy * dt
      if (caught(f, item.x, before, item.y)) {
        f.delivered.push(item.fruit)
        f.hit = true
      } else if (item.y < 340) continue
      f.falling.splice(i, 1)
    }
    if (f.down && !f.falling.length) {
      f.done = true
      f.combo = !!(f.hit && f.onBoard)
      f.points = f.delivered.reduce((sum, item) => sum + value[item.kind], 0) * (f.combo ? 2 : 1)
    }
  }

  function start(courses = route(), random = Math.random) {
    return { route: courses, board: { ...courses[0] }, phase: 'aim', score: 0, delivered: 0,
      course: 0, shot: 0, powers: [], flights: [], random }
  }

  function seeded(seed = Math.floor(Math.random() * 2 ** 32)) {
    const random = roundRandom(seed)
    return { ...start(route(random), random), seed }
  }

  function launch(run, vx, vy) {
    if (run.phase !== 'aim') return
    run.flight = flight(run.board, run.powers, vx, vy)
    run.phase = 'fly'
  }

  function bank(run) {
    const f = run.flight
    if (run.phase !== 'fly' || !f.done) return
    run.flights.push(f.inputs)
    run.score += f.points
    run.delivered += f.delivered.length
    run.board.fruit = run.board.fruit.filter(item => !f.delivered.includes(item))
    if (!run.board.fruit.length) run.board.fruit = run.route[run.course].fruit
    run.shot++
    if (run.shot < 3) run.phase = 'aim'
    else if (run.course === run.route.length - 1) run.phase = 'result'
    else {
      run.phase = 'choose'
      const pool = powers.filter(id => !run.powers.includes(id))
      run.choices = []
      while (run.choices.length < 3) run.choices.push(pool.splice(Math.floor(run.random() * pool.length), 1)[0])
    }
  }

  function choose(run, id) {
    if (run.phase !== 'choose' || !run.choices.includes(id)) return
    run.powers.push(id)
    run.board = { ...run.route[++run.course] }
    if (run.powers.includes('wide')) {
      run.board.baskets = run.board.baskets.map(b => ({ ...b, width: b.width + 22 }))
    }
    run.shot = 0
    run.phase = 'aim'
  }

  return { dt, start, seeded, launch, flight, drop, step, bank, choose }
})()
