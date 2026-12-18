// One simulation tick is one frame of a chicken's recording.
const heistGame = (() => {
  const { hz, at, distance, actor, floor, path, walk, move, visible, pursue, capture, verticalFirst } = heistGrid
  const limit = 30 * hz

  function reset(h) {
    const m = h.map
    Object.assign(h, {
      phase: 'ready', tick: 0, player: actor(m.spawn || m.exit, 1),
      frames: [], path: [], open: false, reason: '', noise: 0,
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
    h.records.push({ frames: h.frames, stay: reason === 'stay' })
    h.phase = h.records.length === 5 ? 'lost' : 'next'
  }
  function park(h) {
    // Inputs can arrive between frames. Include the last action in the recording.
    if (h.release >= 0 || h.spill || h.noise === hz) step(h)
    if (h.phase === 'play' && h.frames.length) finish(h, 'stay')
  }
  function go(h, tile) {
    if (!['ready', 'play'].includes(h.phase)) return false
    const helper = h.map.plate && h.records.some(rec => rec.stay && distance(rec.frames.at(-1).player, h.map.plate) < .5)
    // Take the entrance aisle on the way to the switch, away from the gate dog.
    const toSwitch = h.map.plate && distance(h.map.plate, tile) === 0
    const route = path(h.map, h.player, tile, h.open || helper, toSwitch ? verticalFirst : undefined)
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
      else if (rec.stay) birds.push({ ...rec.frames.at(-1).player, left: 0, shout: false, spill: false, release: -1 })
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
    h.open = birds.some(b => distance(b, m.plate) < .5) || Math.abs(p.x - 7) < .9
    if (birds.some(b => b.spill)) h.spilled = true
    const caught = patrol(h, 'dog', birds) || patrol(h, 'baker', birds)
    h.frames.push({ player: { ...p }, dog: { ...h.dog }, baker: { ...h.baker }, open: h.open, spilled: h.spilled })
    return p.pie && distance(p, m.exit) < .5 ? 'escape' : caught
  }

  function step(h, direction) {
    if (h.phase === 'ready' && direction) h.phase = 'play'
    if (h.phase !== 'play') return
    const p = h.player, m = h.map, past = echoes(h, h.tick)
    if (direction) h.path = []
    if (!p.left) {
      const dest = direction ? at(p.x + direction.x, p.y + direction.y) : h.path[0]
      if (dest && floor(m, dest.x, dest.y, h.open)) {
        h.path.shift()
        p.hidden = false
        walk(p, dest, 6)
      }
    }
    move(p)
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

  return { hz, limit, start, next, undo, go, action, use, cluck, park, step, echoes }
})()
