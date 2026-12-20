const { randomInt } = require('node:crypto')
const { ApiError } = require('./profile.cjs')
const { fishing: finishOldTrip } = require('./island-party.cjs')
const { shoals } = require('../src/fifth/catalog.js')
const rules = require('../src/fifth/fishing-rules.js')

function current(condition) {
  if (!condition) throw new ApiError('changed', 409)
}

function start(game, now) {
  const round = (game.fishing?.round || 0) + 1
  const fish = (round - 1) % shoals.length
  const records = rules.records(game)

  return {
    round, fish, phase: 'survey', leg: 0, since: now,
    seed: randomInt(1, 1000000),
    lane: 2, depth: 1, readings: [], sync: 0, records,
  }
}

function takeStation(trip, role, id) {
  if (role) trip[role] = id
  trip.first ??= id
  if (trip.first !== id) trip.joint = true
}

function search(trip, move, id, now) {
  if (move.action === 'steer' || move.action === 'lower') {
    const horizontal = move.action === 'steer'
    const field = horizontal ? 'lane' : 'depth'
    const limit = horizontal ? rules.columns : rules.rows
    // Each station can move independently from the same snapshot.
    current(move.from === trip[field])
    if (!Number.isInteger(move.to) || move.to === move.from || move.to < 0 || move.to >= limit) {
      throw new ApiError()
    }

    trip[field] = move.to
    takeStation(trip, horizontal ? 'helm' : 'rod', id)
    return
  }

  const cell = rules.cell(trip)
  current(move.cell === cell)
  if (trip.phase === 'survey') {
    if (move.action !== 'ping') throw new ApiError()
    current(!trip.readings.some(ping => ping.cell === cell))
    const distance = rules.distance(cell, trip.seed % (rules.columns * rules.rows))
    trip.readings.push({ cell, distance })
    takeStation(trip, null, id)
    if (distance > 0) return

    trip.phase = 'chase'
  } else {
    if (move.action !== 'hook' || !Number.isSafeInteger(move.at)) throw new ApiError()
    // A short grace period admits an in-flight tap near the edge of a bite.
    current(move.at >= trip.since && move.at >= now - 1000 && move.at <= now + 150)
    current(rules.swim(trip, Math.min(now, move.at)).ready)
    takeStation(trip, 'rod', id)
    trip.leg++
    if (trip.leg === rules.waters[trip.fish].hooks) {
      trip.phase = 'fight'
      trip.leg = 0
      trip.cleared = {}
      trip.starts = {}
    }
  }

  trip.start = cell
  trip.since = now
}

function fight(trip, move, id, now) {
  const { role, inputs } = move
  if (!['helm', 'rod'].includes(role)) throw new ApiError()
  current(!trip.cleared[role])
  const wave = rules.wave(trip)
  const attempt = trip.starts[role]
  if (move.action === 'ready') {
    current(!attempt || attempt.id === id || now >= attempt.at + wave.duration * rules.tickMs)
    const partner = trip.starts[role === 'helm' ? 'rod' : 'helm']
    const at = partner?.at > now + 700 ? partner.at : now + 2200
    trip.starts[role] = { id, at }
    return
  }

  if (move.action !== 'burst') throw new ApiError()
  current(attempt && attempt.id === id && attempt.at === move.at)
  current(now - attempt.at >= wave.duration * rules.tickMs)
  if (!rules.validTape(wave, role, inputs) || !rules.run(wave, role, inputs).won) throw new ApiError()

  takeStation(trip, role, id)
  trip.cleared[role] = attempt
  const { helm, rod } = trip.cleared
  if (!helm || !rod) return

  // Both wins last indefinitely. Synchronizing is optional and adds weight.
  if (helm.id !== rod.id && Math.abs(helm.at - rod.at) <= 4000) trip.sync++
  trip.leg++
  trip.cleared = {}
  trip.starts = {}
  trip.since = now
  if (trip.leg === rules.waters[trip.fish].waves) {
    trip.phase = 'reef'
    trip.leg = 0
    trip.turn = 0
    trip.board = rules.reef(trip)
  }
}

function land(game, trip, move, id, now) {
  if (move.action !== 'slide' || typeof move.direction !== 'string') throw new ApiError()
  current(move.turn === trip.turn)
  const next = rules.slide(trip.board, move.direction)
  if (!next) throw new ApiError()

  trip.turn++
  trip.board = next
  const horizontal = move.direction === 'left' || move.direction === 'right'
  takeStation(trip, horizontal ? 'helm' : 'rod', id)
  if (!rules.landed(next)) return

  if (trip.fish >= 2 && trip.leg === 0) {
    trip.leg++
    trip.board = rules.reef(trip)
    return
  }

  const base = shoals[trip.fish].weight + (trip.joint ? 2 : 0)
  trip.weight = base + (randomInt(1, 100) + trip.sync * 25) / 100
  trip.reward = (trip.joint ? 2 : 1) + Number(game.villagers.pip?.hearts === 3)
  trip.phase = 'landed'
  trip.since = now
  trip.best = trip.weight > (trip.records[trip.fish] || 0)
  if (trip.best) trip.records[trip.fish] = trip.weight
  game.chest.iceLotus += trip.reward
  game.chest.timber++
  return 'fishing'
}

function fishing(game, move, id, now) {
  const trip = game.fishing
  current(move.round === (trip?.round ?? 0))
  if (move.action === 'depart') {
    current(!trip || trip.weight)
    game.fishing = start(game, now)
    return
  }

  // Finish pre-expedition rounds using the same controls they began with.
  if (!trip?.phase) return finishOldTrip(game, move, id)

  current(trip.phase === move.phase && trip.leg === move.leg && !trip.weight)
  if (trip.phase === 'survey' || trip.phase === 'chase') return search(trip, move, id, now)
  if (trip.phase === 'fight') return fight(trip, move, id, now)
  return land(game, trip, move, id, now)
}

module.exports = { fishing }
