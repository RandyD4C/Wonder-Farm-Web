function townWaterlife(g, t, night) {
  for (let j = 0; j < 3; j++) {
    let angle = t * 0.31 - 0.22 * j,
      dir = sin(angle) > 0 ? -1 : 1
    let x = 222 + 63 * cos(angle),
      y = 320 - x * 0.5 + 3 * sin(t * 2 + j)
    g.save()
    g.translate(round(x), round(y))
    g.scale(dir * (j ? 0.76 : 1), j ? 0.76 : 1)
    oval(g, 0, 1, 10, 2, '#2c88a8')
    rect(g, -10, 1, 16, 1, '#a7f4fa')
    for (let i = 0; i < 3; i++) rect(g, -9 - ((t * 14 + i * 4) % 12), 2 - i * 2, 3, 1, '#b9f6fb')
    let plum = j ? '#ffcf4d' : night ? '#d5d0ff' : '#fff7d7'
    oval(g, 0, -2, 6, 3, plum)
    oval(g, 4, -7, 4, 4, plum)
    rect(g, 5, -8, 1, 2, '#271e3c')
    rect(g, 8, -6, 4, 2, '#ff7d1e')
    rect(g, -7, -5, 4, 2, plum)
    rect(g, -3, -3, 5, 2, j ? '#f9a035' : '#dec596')
    g.restore()
  }
}
function townLife(g, t, night) {
  let dusk = night ? '#ffd85b' : '#ffb0bc'
  for (let j = 0; j < 8; j++) {
    let x = -288 + 82 * j + cos(t * 0.55 + j * 6) * 19,
      y = 221 + 92 * sin(t * 0.51 + j * 12.2) + sin(t * 3 + j) * 6
    if (night) {
      oval(g, x, y, 7, 6, '#ffce2822')
      shine(g, x, y, 2, '#ffe660')
    } else {
      let flap = round(1.8 + 1.8 * sin(t * 12 + j))
      for (let side of [-1, 1])
        oval(g, x + side * (flap + 1), y, flap, 3, ['#ff7c43', '#6fe2fb', '#ffe858', '#ffc7dc'][j % 4])
      rect(g, x, y - 2, 1, 5, '#51374b')
    }
  }
  for (let i = 0; i < 22; i++) {
    let q = mod(t * 0.18 + i * 0.31, 1),
      x = -372 + mod(i * 154, 680) + sin(q * 7 + i) * 12 + q * 43,
      y = 58 + mod(i * 131, 294) + q * 77
    g.globalAlpha = Math.min(q * 6, 1, (1 - q) * 6)
    rect(g, x, y, 3 + sin(q * 13), 2, dusk)
    rect(g, x + 1, y + 1, 2, 1, '#fff5d7')
  }
  g.globalAlpha = 1
}
function townDoors() {
  const doors = []
  for (const id of tTiles) {
    const kind = T.grid[id]?.k
    if (!['home', 'hall', 'station', 'bakery', 'dairy'].includes(kind)) continue
    // These buildings share the same front step in townBuilding.
    const [x, y] = tPoint(id)
    doors.push({ x: x - 7, y: y + 9, east: id % 12 > 8 })
  }
  return doors
}

function seekShelter(person, doors, progress, running) {
  // The river follows column 8. Use the stone bridge when this bank has no shelter.
  const east = (person.x + 2 * person.y) / 80 > 8
  const cross = !doors.some((door) => door.east === east)
  let entry = person
  if (cross) {
    const [x, y] = tPoint(tCell(8, 5))
    entry = { x, y }
  }
  let nearest
  let distance = Infinity
  for (const door of doors) {
    if (!cross && door.east !== east) continue
    // Undo the isometric foreshortening when choosing a nearby entrance.
    const d = (door.x - entry.x) ** 2 + 4 * (door.y - entry.y) ** 2
    if (d < distance) {
      nearest = door
      distance = d
    }
  }
  if (!nearest) return false
  const toBridge = Math.hypot(entry.x - person.x, entry.y - person.y)
  const toDoor = Math.hypot(nearest.x - entry.x, nearest.y - entry.y)
  const total = toBridge + toDoor
  // Stagger the startled reaction so nearby walkers still run as the UFO lands.
  const reaction = running ? 0.18 + (person.i % 4) * 0.05 : 0
  const duration = Math.min(1 - reaction, Math.max(0.45, total / 140))
  const fraction = Math.max(0, progress - reaction) / duration
  if (fraction >= 1 || !total) return false
  const covered = fraction * total
  const beforeBridge = covered < toBridge
  const start = beforeBridge ? person : entry
  const end = beforeBridge ? entry : nearest
  const along = beforeBridge ? covered / toBridge : (covered - toBridge) / toDoor
  const dx = end.x - start.x
  person.x = start.x + dx * along
  person.y = start.y + (end.y - start.y) * along
  if (dx) person.dir = Math.sign(dx) * (running ? 1 : -1)
  person.running = running
  person.startled = running && progress <= reaction
  person.alpha = Math.min(1, (1 - fraction) * 5)
  return true
}

let walkTime, lastParadeTime, lastAlert
let shelterProgress = 0
function townParade(actors, t, playing = true) {
  const { alert, battle, report, remaining } = invasion.state
  const danger = alert || !!battle || !!report
  // A fresh practice can start before the previous walk home has finished.
  if (alert && !lastAlert) shelterProgress = remaining < invasion.responseTime ? 1 : 0
  lastAlert = alert
  // Pause each walker's route during the round trip. Cars stay on the scene clock.
  const dt = Math.max(0, Math.min(0.1, t - (lastParadeTime ?? t)))
  lastParadeTime = t
  walkTime ??= t
  if (battle || report) shelterProgress = 1
  else if (!danger && !shelterProgress) walkTime += dt
  else if (motionPreference.matches) shelterProgress = danger ? 1 : 0
  else if (!danger) shelterProgress = Math.max(0, shelterProgress - dt / 2.2)
  else if (playing) shelterProgress = Math.min(1, shelterProgress + dt / 2.8)
  const doors = (alert || shelterProgress > 0) && shelterProgress < 1 ? townDoors() : null
  let ways = townPaths()
  for (let i = 0; i < ways.length; i++) {
    let route = ways[i],
      l = route.length - 1
    let fleet = (l >= 4 && i % 3 !== 0) || l >= 7
    let count = l >= 7 ? 4 : l >= 4 ? 3 : l >= 2 ? 2 : 1
    for (let n = 0; n < count; n++) {
      let car = fleet && n === 0,
        pace = car ? 1.16 + (i % 4) * 0.135 : 0.49 + 0.06 * ((n + i) % 3)
      if (!car && shelterProgress === 1) continue
      let along = mod((car ? t : walkTime) * pace + i * 1.517 + n * ((l * 2) / count) + 0.14, 2 * l)
      let v = along > l ? 2 * l - along : along
      let j = Math.min(l - 1, Math.floor(v)),
        [x, y] = tPoint(route[j]),
        [X, Y] = tPoint(route[j + 1])
      let dir = Math.sign(X - x) * (along > l ? -1 : 1)
      let side = car ? 0 : (n + i) % 2 ? 1 : -1
      const actor = {
        x: x + (X - x) * (v - j) + side * 6,
        y: y + (Y - y) * (v - j) - Math.sign(X - x) * side * 3,
        walker: true,
        i: i + 5 * n,
        car,
        dir,
      }
      if (car || !doors || seekShelter(actor, doors, shelterProgress, danger)) actors.push(actor)
    }
  }
}
function townLocomotive(actors, t) {
  let trainAt = 6,
    alpha = 1,
    tour = !T.train,
    moving = false
  if (tour) {
    let q = mod(t + 1.2, 12)
    if (q < 4.25) {
      const v = q / 4.25
      trainAt = -0.2 + 6.2 * (2 * v - v * v)
      alpha = Math.min(1, q * 1.4)
      moving = true
    } else if (q >= 7.25) {
      let v = (q - 7.25) / 4.75
      trainAt = 6 + 7.4 * v * v
      alpha = Math.min(1, (1 - v) * 4)
      moving = true
    }
  } else {
    let dt = Math.max(0, (tNow() - T.train.start) / 1000)
    if (dt < 4) {
      trainAt = 6 + 8 * (dt / 4) ** 1.6
      alpha = Math.min(1, (4 - dt) * 1.8)
      moving = true
    } else if (dt < 21) alpha = 0
    else if (dt < 25) {
      trainAt = -0.25 + 6.25 * (1 - ((25 - dt) / 4) ** 1.7)
      alpha = Math.min(1, (dt - 21) * 1.6)
      moving = true
    }
  }
  if (alpha > 0)
    actors.push({ x: (trainAt - 8) * 40, y: (trainAt + 8) * 20, train: true, alpha, moving, tour })
}
