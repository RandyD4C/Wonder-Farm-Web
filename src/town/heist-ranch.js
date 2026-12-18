const ranchHeist = (() => {
  const { hz, at, actor, walk, move, distance, path, visible, pursue, capture } = heistGrid
  const earshot = 4.25

  function reset(h) {
    h.release = -1
    h.held = [false, false]
    h.rescued = 0
    h.cows = h.map.pens.map(({ x }, i) => ({
      ...actor(at(x, 1), i === 2 ? -1 : 1), free: false, charging: false, leader: 0, escaped: false,
    }))
    h.dogs = h.map.patrols.map((loop, i) => ({ ...actor(loop[0], i ? -1 : 1), post: 1 }))
  }
  function nearPen(h) {
    return h.map.pens.findIndex((pen, i) => !h.cows[i].free && distance(h.player, pen) < 1.1)
  }
  function inRange(bird, cow) {
    return cow.free && !cow.escaped && distance(bird, cow) <= earshot
  }
  function posted(h, tile) {
    return h.records.some(r => r.stay && distance(r.frames.at(-1).player, tile) < .5)
  }
  function destination(h, tile) {
    const m = h.map
    if (tile.y <= 2) return m.pens.find(p => Math.abs(tile.x - p.x) <= 1) || tile
    if (tile.y >= 9 && Math.abs(tile.x - m.exit.x) <= 1) return m.exit
    return tile
  }

  function herd(h, cow, birds) {
    // Newer calls can take over a herd. An old recording cannot steal it back.
    for (const b of birds) {
      if (b.shout && b.id >= cow.leader && inRange(b, cow)) cow.leader = b.id
    }
    const leader = birds.find(b => b.id === cow.leader)
    if (!leader) cow.leader = 0
    const exit = h.map.exit
    const leaving = leader && h.open && distance(leader, exit) < 1
    if (!cow.left) {
      if (cow.charging && cow.y >= 6) cow.charging = false
      if (cow.charging) walk(cow, at(cow.x, cow.y + 1), 4)
      else if (leaving && distance(cow, exit) === 0) walk(cow, at(exit.x, exit.y + 1), 6)
      else if (leader && (leaving || distance(cow, leader) > 1.15)) {
        const next = path(h.map, cow, leaving ? exit : at(leader.tx, leader.ty))[0]
        // Queue at narrow gaps instead of drawing the herd on a single tile.
        if (next && !h.cows.some(c => !c.escaped && c.tx === next.x && c.ty === next.y)) {
          walk(cow, next, 6)
        }
      }
    }
    move(cow)
    if (cow.y > exit.y && !cow.left) {
      cow.escaped = true
      cow.outAt = h.tick
      h.rescued++
    }
  }

  function patrol(h, guard, index, birds) {
    if (guard.stun) {
      guard.stun--
      if (!guard.stun) delete guard.tumbled
      return false
    }
    const loop = h.map.patrols[index]
    if (distance(guard, loop[guard.post]) === 0) guard.post = (guard.post + 1) % loop.length
    const seen = birds.filter(b => visible(guard, b, h.tick))
    // Take opposite corners on equally short routes so the pair can flank a chicken.
    pursue(h, guard, seen, loop[guard.post], 2.7, 9, index ? heistGrid.verticalFirst : undefined)
    if (h.cows.some(c => c.free && !c.escaped && (c.charging || c.left) && distance(guard, c) < .9)) {
      guard.stun = 3 * hz
      guard.tumbled = h.tick
      guard.until = 0
      return false
    }
    return capture(h, guard, seen)
  }

  function step(h, birds) {
    h.player.release = h.release
    h.release = -1
    h.held = h.map.plates.map(tile => birds.some(b => distance(b, tile) < .5))
    for (const b of birds) {
      const cow = h.cows[b.release]
      if (cow && !cow.free) {
        cow.free = cow.charging = true
        cow.openAt = h.tick
      }
    }
    h.open = h.held.every(Boolean) && h.cows.every(cow => cow.free)
    for (const cow of h.cows) {
      if (cow.free && !cow.escaped) herd(h, cow, birds)
    }
    const caught = h.dogs.some((dog, i) => patrol(h, dog, i, birds))
    h.frames.push({
      player: { ...h.player }, cows: h.cows.map(c => ({ ...c })), dogs: h.dogs.map(d => ({ ...d })),
      held: h.held, open: h.open, rescued: h.rescued,
    })
    if (h.rescued === h.cows.length) return 'escape'
    if (caught) return 'dog'
  }

  return { reset, nearPen, step, inRange, earshot, posted, destination }
})()
