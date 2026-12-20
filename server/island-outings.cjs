const { ApiError } = require('./profile.cjs')
const { begin, progress, turn, rhythm, par, stages, prizes, completeTrail } = require('../src/fifth/outing-rules.js')

// The balloon and train can move in the same instant. Dropping a fruit
// depends on both positions and always needs the exact view the crew saw.
function independentFlightMove(state, move, id) {
  if (move.kind !== 'sky' || move.revision !== state.revision - 1) return false
  const air = ['left', 'right', 'catch']
  const ground = ['rollLeft', 'rollRight', 'reverse']
  if (air.includes(state.lastAction)) return state.pilot !== id && ground.includes(move.action)
  if (ground.includes(state.lastAction)) return state.crew !== id && air.includes(move.action)
  return false
}

function playOuting(game, move, id, members, now = Date.now()) {
  if (move?.type !== 'outing' || !['herd', 'sky'].includes(move.kind) ||
      !Number.isSafeInteger(move.revision) || move.revision < 0 ||
      !members.some(member => member.id === id)) throw new ApiError()

  const { kind, revision } = move
  const state = game.outings?.[kind] ?? begin(kind)
  if (revision !== state.revision && !independentFlightMove(state, move, id)) {
    throw new ApiError('changed', 409)
  }

  const next = turn(state, kind, move, id)
  if (!next) throw new ApiError()

  next.beatAt = now
  if (kind === 'sky') next.lastAction = move.action
  if (progress(next) > progress(state)) {
    const partner = kind === 'herd' ? state.rider : state.pilot
    if (partner && partner !== id) next.assists = (state.assists || 0) + 1
    if (Number.isSafeInteger(move.at) && state.beatAt != null) {
      const tap = Math.max(now - 400, Math.min(now, move.at))
      if (rhythm(state, tap).perfect) next.perfect = (state.perfect || 0) + 1
    }
  }

  game.outings ??= {}
  game.outings[kind] = next
  if (progress(next) !== 3) return null

  // The shared win screen should still show exactly what was earned if
  // the team's friendship with Luna changes before a player returns.
  next.loot = kind === 'herd'
    ? { milk: 3, timber: 1 }
    : { lanternFruit: 1, moonPeach: game.villagers?.luna?.hearts === 3 ? 2 : 1, timber: 1 }
  next.stars = 1 + Number(next.turns <= par(kind, next.round)) + Number(next.perfect >= 2)
  const index = (next.round - 1) % stages
  next.records = [...(next.records || [])]
  const previous = next.records[index] || 0
  next.records[index] = Math.max(previous, next.stars)
  if (completeTrail(next.records)) {
    game[prizes[kind]] = true
    if (previous < 3 && next.records.every(stars => stars === 3)) {
      game.celebrateUntil = Math.max(game.celebrateUntil || 0, now + 90000)
    }
  }

  if (next.assists >= 2) next.loot.timber++
  if (next.stars === 3) next.loot.starfruit = 1
  return { win: kind }
}

module.exports = { playOuting }
