// One simulation tick is one frame of a chicken's recording.
const heistGame = (() => {
  const { hz, at, distance, actor, floor, fits, steer, path, walk, move, visible, pursue, capture, verticalFirst } = heistGrid
  const limit = 30 * hz
  const ticksPerTile = 6

  function reset(h) {
    const m = h.map
    Object.assign(h, {
      phase: 'ready', tick: 0, player: actor(m.spawn || m.exit, 1),
      frames: [], inputs: [], path: [], open: false, reason: '', noise: 0,
    })
    if (h.place === 'ranch') ranchHeist.reset(h)
    else Object.assign(h, { dog: actor(m.dog, -1), baker: actor(m.baker, 1), spilled: false, spill: false })
  }
  function start(level = 1, place = 'bakery') {
    const h = { place, map: heistLevels[place](level), records: [] }
    reset(h)
    return h
  }
  function next(h) {
    if (h.phase === 'next') reset(h)
  }
  function undo(h) {
    if (!h.records.length || !['ready', 'next', 'lost'].includes(h.phase)) return
    h.records.pop()
    reset(h)
  }
  function finish(h, reason) {
    h.reason = reason
    if (reason === 'escape') {
      const used = h.records.length + 1
      h.stars = used <= 3 ? 3 : used === 4 ? 2 : 1
      h.phase = 'won'
      return
    }
    h.records.push({ frames: h.frames, inputs: h.inputs, stay: reason === 'stay' })
    h.phase = h.records.length === 5 ? 'lost' : 'next'
  }
  function park(h) {
    // Inputs can arrive between frames. Include the last action in the recording.
    if (h.release >= 0 || h.spill || h.noise === hz) step(h)
    if (h.phase === 'play' && h.frames.length) finish(h, 'stay')
  }
  function cancelWalk(h) {
    const p = h.player
    h.path.length = 0
    p.left = 0
    // Tap routes and following cows need a grid cell even between tile centres.
    p.tx = Math.round(p.x)
    p.ty = Math.round(p.y)
  }
  function go(h, tile) {
    if (!['ready', 'play'].includes(h.phase)) return false
    const helper = h.map.plate && h.records.some(rec => rec.stay && distance(rec.frames.at(-1).player, h.map.plate) < .5)
    // Take the entrance aisle on the way to the switch, away from the gate dog.
    const toSwitch = h.map.plate && distance(h.map.plate, tile) === 0
    const p = h.player, open = h.open || helper
    const route = path(h.map, p, tile, open, toSwitch ? verticalFirst : undefined)
    if (!p.left && (p.x !== p.tx || p.y !== p.ty)) {
      const first = route[0]
      if (first) {
        // Rejoin the lane at its centre only if the direct approach clips a corner.
        const clear = first.x === p.tx ? fits(h.map, p.x, first.y, open) : fits(h.map, first.x, p.y, open)
        if (!clear) route.unshift(at(p.tx, p.ty))
      } else if (tile.x === p.tx && tile.y === p.ty && !action(h)) {
        route.push(tile)
      }
    }
    if (!route.length) return false
    h.path = route
    h.phase = 'play'
    return true
  }
  function action(h) {
    const p = h.player, m = h.map
    if (p.hidden) return 'leave'
    if (h.place === 'ranch') {
      if (m.plates.some(tile => distance(p, tile) < .5 && !ranchHeist.posted(h, tile))) return 'stay'
      if (ranchHeist.nearPen(h) !== -1) return 'release'
    } else {
      if (!p.pie && distance(p, m.pie) < 1.1) return 'grab'
      if (!h.spilled && distance(p, m.milk) < 1.1) return 'spill'
      if (distance(p, m.plate) < .5) return 'stay'
    }
    if (m.hide.some(b => distance(p, b) < .55)) return 'hide'
    return ''
  }
  function use(h) {
    if (h.phase !== 'play') return
    const p = h.player
    switch (action(h)) {
      case 'stay': park(h); break
      case 'release': h.release = ranchHeist.nearPen(h); break
      case 'grab': p.pie = true; break
      case 'spill': h.spill = true; break
      case 'hide': p.hidden = true; h.path = []; break
      case 'leave': p.hidden = false; break
    }
  }
  function cluck(h) {
    if (!['ready', 'play'].includes(h.phase) || h.noise || h.player.hidden) return
    h.phase = 'play'
    h.noise = hz
  }

  // Snapshots keep old routes intact even when a new chicken changes a guard's target.
  function echoes(h, tick) {
    const birds = []
    for (const rec of h.records) {
      const frame = rec.frames[tick]
      if (frame) birds.push(frame.player)
      else if (rec.stay) birds.push({ ...rec.frames.at(-1).player, left: 0, moving: false, shout: false, spill: false, release: -1 })
    }
    return birds
  }

  function patrol(h, name, birds) {
    const guard = h[name], dog = name === 'dog'
    if (guard.stun > 0) {
      guard.stun--
      return
    }
    const room = birds.filter(b => visible(guard, b, h.tick) && (dog ? b.x < 7 : b.x > 7))
    if (!dog && !guard.awake) {
      if (!room.some(b => b.pie || b.shout)) return
      guard.awake = true
    }
    // The baker steps into the aisle before chasing along it.
    pursue(h, guard, room, h.map[name], dog ? 3.5 : 8, dog ? 8 : 10, dog ? undefined : verticalFirst)
    if (!dog && h.spilled && !guard.slipped && distance(guard, h.map.milk) < .76) {
      guard.stun = 4 * hz
      guard.slipped = true
      return
    }
    if (capture(h, guard, room)) return name
  }

  function bakeryStep(h, birds) {
    const p = h.player, m = h.map
    p.spill = h.spill
    h.spill = false
    const crossing = h.open && Math.abs(p.x - 7) < .9 && Math.abs(p.y - m.gate) < .5
    h.open = crossing || birds.some(b => distance(b, m.plate) < .5)
    if (birds.some(b => b.spill)) h.spilled = true
    const caught = patrol(h, 'dog', birds) || patrol(h, 'baker', birds)
    h.frames.push({ player: { ...p }, dog: { ...h.dog }, baker: { ...h.baker }, open: h.open, spilled: h.spilled })
    return p.pie && distance(p, m.exit) < .5 ? 'escape' : caught
  }

  function step(h, direction) {
    if (h.phase === 'ready' && direction) h.phase = 'play'
    if (h.phase !== 'play') return
    const p = h.player, m = h.map, past = echoes(h, h.tick)
    p.moving = false
    if (direction) {
      p.moving = steer(m, p, direction, h.open, 1 / ticksPerTile)
      if (p.moving) p.hidden = false
      cancelWalk(h)
    } else {
      const dest = h.path[0]
      if (!p.left && dest && floor(m, dest.x, dest.y, h.open)) {
        h.path.shift()
        p.hidden = false
        walk(p, dest, Math.max(1, Math.round(distance(p, dest) * ticksPerTile)))
      }
      move(p)
    }
    p.id = h.records.length + 1
    p.shout = h.noise === hz
    if (p.shout) {
      p.callUntil = h.tick + 14
      p.callX = p.x
      p.callY = p.y
    }
    if (h.noise) h.noise--
    const birds = [...past, p]
    const outcome = h.place === 'ranch' ? ranchHeist.step(h, birds) : bakeryStep(h, birds)
    h.tick++
    if (outcome) finish(h, outcome)
    else if (h.tick === limit) finish(h, 'timeout')
  }

  // Record public controls only. Internal steps (such as parking after a
  // cluck) are already part of the simulation and must not run twice.
  function control(name, apply) {
    return (h, point) => {
      if (h.phase === 'play' || (h.phase === 'ready' && (name !== 'step' || point))) {
        h.inputs.push(point ? [name, point.x, point.y] : [name])
      }
      return apply(h, point)
    }
  }

  return {
    hz, limit, start, next, undo, action, echoes,
    go(h, tile) {
      if (!go(h, tile)) return false
      h.inputs.push(['go', tile.x, tile.y])
      return true
    },
    cancelWalk: control('cancelWalk', cancelWalk),
    use: control('use', use),
    cluck: control('cluck', cluck),
    park: control('park', park),
    step: control('step', step),
  }
})()
