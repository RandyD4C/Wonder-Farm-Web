// Shared by both heists. Coordinates are tile centres on a 15 × 11 board.
const heistGrid = (() => {
  const hz = 30
  const at = (x, y) => ({ x, y })
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  const moves = [at(1, 0), at(-1, 0), at(0, 1), at(0, -1)]
  const verticalFirst = [moves[2], moves[3], moves[0], moves[1]]

  function floor(map, x, y, open) {
    if (x < 1 || y < 1 || x > 13 || y > 9) return false
    if (map.gate && x === 7) return open && y === map.gate
    return !map.blocks.some(c => x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h)
  }

  // Check the chicken's feet, leaving room to steer through a one-tile opening.
  function fits(map, x, y, open) {
    const left = Math.round(x - .25), right = Math.round(x + .25)
    const top = Math.round(y - .25), bottom = Math.round(y + .25)
    return floor(map, left, top, open) && floor(map, right, top, open) &&
      floor(map, left, bottom, open) && floor(map, right, bottom, open)
  }

  function steer(map, p, direction, open, speed) {
    const { x, y } = p
    const stride = direction.x && direction.y ? speed * Math.SQRT1_2 : speed
    const nextX = x + direction.x * stride, nextY = y + direction.y * stride
    // Resolve each axis independently so a blocked diagonal slides along the wall.
    if (direction.x && fits(map, nextX, y, open)) p.x = nextX
    if (direction.y && fits(map, p.x, nextY, open)) p.y = nextY
    p.dir = Math.sign(p.x - x) || p.dir
    return p.x !== x || p.y !== y
  }

  function path(map, from, to, open, directions = moves) {
    const queue = [at(from.tx, from.ty)]
    const seen = new Set([from.tx + from.ty * 15])
    for (const tile of queue) {
      if (tile.x === to.x && tile.y === to.y) {
        const steps = []
        for (let p = tile; p.prev; p = p.prev) steps.push(at(p.x, p.y))
        return steps.reverse()
      }
      for (const d of directions) {
        const x = tile.x + d.x, y = tile.y + d.y, key = x + y * 15
        if (seen.has(key) || !floor(map, x, y, open)) continue
        seen.add(key)
        queue.push({ x, y, prev: tile })
      }
    }
    return []
  }
  function actor(tile, dir) {
    return { ...tile, tx: tile.x, ty: tile.y, dir, left: 0, stun: 0 }
  }
  function walk(a, target, frames) {
    a.dir = Math.sign(target.x - a.x) || a.dir
    a.tx = target.x
    a.ty = target.y
    a.left = frames
  }
  function move(a) {
    if (!a.left) return
    a.x += (a.tx - a.x) / a.left
    a.y += (a.ty - a.y) / a.left
    a.left--
  }

  function visible(guard, bird, tick) {
    return !bird.hidden && !(bird.id === guard.ignore && tick < guard.ignoreUntil)
  }
  function pursue(h, guard, birds, home, radius, speed, directions) {
    const call = birds.find(b => b.shout)
    if (call) {
      guard.lure = call.id
      guard.until = h.tick + 3 * hz
    }
    const target = birds.find(b => b.id === guard.lure && h.tick < guard.until) ||
      birds.filter(b => distance(b, guard) < radius)
        .sort((a, b) => distance(guard, a) - distance(guard, b))[0]
    guard.alert = !!target
    if (!guard.left) {
      const dest = target ? at(Math.round(target.x), Math.round(target.y)) : home
      const first = distance(guard, dest) && path(h.map, guard, dest, false, directions)[0]
      if (first) walk(guard, first, speed)
    }
    move(guard)
  }
  function capture(h, guard, birds) {
    const caught = birds.find(b => distance(b, guard) < .68)
    if (!caught) return false
    if (caught === h.player) return true
    // A recorded chicken buys time once, even if it parks under the guard.
    guard.stun = 3 * hz
    guard.ignore = caught.id
    guard.ignoreUntil = h.tick + 8 * hz
    guard.until = 0
    return false
  }
  return { hz, at, distance, verticalFirst, floor, fits, steer, path, actor, walk, move, visible, pursue, capture }
})()
