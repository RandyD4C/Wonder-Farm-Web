const { ApiError } = require('./profile.cjs')
const ocean = require('../src/fifth/ocean-rules.js')

function check(condition) {
  if (!condition) throw new ApiError()
}

function current(condition) {
  if (!condition) throw new ApiError('changed', 409)
}

function enterBay(ship) {
  const board = ocean.chart(ship.island, ship.bay, ship.level)
  ship.phase = 'sail'
  ship.position = {
    boat: board.boat,
    ray: board.ray,
    pearl: false,
    tide: false,
    anchor: ship.relics.includes(1),
    leap: ship.relics.includes(2),
  }
  ship.history = []
  ship.answered = 0
  ship.missed = 0
  ship.calledAt = null
  ship.paired = true
  delete ship.mark
}

function seats(members, captain) {
  const first = Math.max(0, members.findIndex(member => member.id === captain))
  return {
    boat: members[first].id,
    ray: members[(first + 1) % members.length].id,
  }
}

function launch(previous, revision, id, members) {
  check(previous?.status !== 'ready')
  const ship = {
    level: previous ? previous.level + Number(previous.status === 'won') : 1,
    revision: revision + 1,
    status: 'ready',
    roles: seats(members, id),
    island: 0,
    bay: 0,
    relics: [],
    cleared: 0,
    moves: 0,
    pearls: 0,
    duets: 0,
    best: previous?.best || null,
  }
  enterBay(ship)
  return ship
}

function takeRole(ship, role, move, id, members) {
  const assigned = ship.roles[role]
  check(assigned === id || assigned === move.cover)
  if (!members.some(member => member.id === assigned)) ship.roles[role] = id
}

function glide(ship, move, id, members) {
  check(ship.phase === 'sail')
  const { role, direction, power } = move
  check(role === 'boat' || role === 'ray')
  check(ocean.directions.includes(direction) && (power === undefined || typeof power === 'boolean'))
  takeRole(ship, role, move, id, members)

  const board = ocean.chart(ship.island, ship.bay, ship.level)
  const next = ocean.glide(board, ship.position, role, direction, power)
  // A concurrent manta move may change the end of the captain's course.
  // Never sail farther or stop earlier than the player saw.
  current(next && next[role] === move.to)
  ship.history = ship.history.slice(-23)
  ship.history.push(ship.position)
  ship.position = next
  ship.moves++
  ship.slide = { id, role, direction, power: !!power }
  if (ocean.docked(board, next)) {
    ship.phase = 'signal'
    delete ship.mark
  }
}

function finishBay(ship) {
  if (ship.position.pearl) ship.pearls++
  if (ship.paired) ship.duets++
  ship.cleared++
  ship.history = []
  ship.phase = 'camp'
  if (ship.bay === ocean.bays(ship.island) - 1 && ship.island < 3) {
    ship.relics.push(ship.island)
  }

  if (ship.cleared === ocean.length) {
    ship.status = 'won'
    const score = ship.pearls + ship.duets
    if (!ship.best || score > ship.best.score || (score === ship.best.score && ship.moves < ship.best.moves)) {
      ship.best = { score, moves: ship.moves }
    }
  }
}

function duet(ship, move, id, members, now) {
  check(ship.phase === 'signal')
  const { sender, receiver, opens, closes, beats } = ocean.signal(ship)
  if (move.action === 'call') {
    takeRole(ship, sender, move, id, members)
    if (ship.calledAt != null) {
      current(now > closes)
      ship.missed++
    }

    ship.calledAt = now
    ship.caller = id
    return
  }

  takeRole(ship, receiver, move, id, members)
  current(ship.calledAt != null)
  ship.calledAt = null
  if (now < opens || now > closes) {
    ship.missed++
    return
  }

  ship.answered++
  ship.missed = 0
  if (ship.caller === id) ship.paired = false
  if (ship.answered === beats) finishBay(ship)
}

function nextBay(ship, move, members) {
  check(ship.phase === 'camp' && ocean.passageOptions(ship).includes(move.island))
  if (ship.island === move.island) ship.bay++
  else {
    ship.island = move.island
    ship.bay = 0
    ship.roles = seats(members, ship.roles.ray)
  }

  enterBay(ship)
}

function playOceanQuest(game, move, id, members, now) {
  const previous = game.adventures.ocean
  const { action, revision } = move
  check(Number.isSafeInteger(revision) && revision >= 0)

  // Opposite roles can move at the same instant if both destinations still
  // match. Bells, checkpoints and history changes require an exact revision.
  const parallel = action === 'glide' && previous?.phase === 'sail' &&
    previous.slide && previous.slide.id !== id && previous.slide.role !== move.role &&
    revision === previous.revision - 1
  current(revision === (previous?.revision ?? 0) || parallel)
  if (action === 'launch') {
    game.adventures.ocean = launch(previous, revision, id, members)
    return null
  }

  check(previous?.status === 'ready')
  if (action === 'mark') {
    // A lookout's ping updates the island but never invalidates a glide.
    check(previous.phase === 'sail')
    check(Number.isInteger(move.cell) && move.cell >= 0 && move.cell < ocean.width * ocean.height)
    previous.mark = { id, cell: move.cell, at: now }
    return null
  }

  const ship = structuredClone(previous)
  delete ship.slide
  if (action === 'glide') glide(ship, move, id, members)
  else if (action === 'undo') {
    check(ship.history.length && (ship.phase === 'sail' || ship.answered === 0))
    current(ship.calledAt == null || now > ocean.signal(ship).closes)
    ship.position = ship.history.pop()
    ship.phase = 'sail'
    ship.calledAt = null
  } else if (action === 'reset') {
    check(ship.phase === 'sail' && ship.history.length)
    enterBay(ship)
  } else if (action === 'call' || action === 'echo') duet(ship, move, id, members, now)
  else if (action === 'continue') nextBay(ship, move, members)
  else throw new ApiError()

  ship.revision++
  game.adventures.ocean = ship
  if (ship.status !== 'won') return null

  if (ship.pearls >= ocean.bonusGoal) game.chest.moonPeach++
  if (ship.duets >= ocean.bonusGoal) game.chest.iceLotus++
  return { win: 'ocean', level: ship.level }
}

module.exports = { playOceanQuest }
