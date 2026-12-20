const { randomInt } = require('node:crypto')
const { ApiError } = require('./profile.cjs')
const { has, dishes, buildings, shoals } = require('../src/fifth/catalog.js')
const { startService, kitchenTurn } = require('./island-kitchen.cjs')
const { reserved } = require('../src/fifth/kitchen-rules.js')

function current(condition) {
  if (!condition) throw new ApiError('changed', 409)
}

// A saved three-plate order can still finish after the kitchen upgrade.
function kitchen(game, move, id, now) {
  const { action, recipe, index } = move
  const order = game.kitchen
  current(move.round === (order?.round ?? 0))

  if (action === 'service' && reserved(order)) {
    current(recipe === order.recipe)
    return startService(game, recipe, move.round + 1, id)
  }

  if (action === 'service' || action === 'order') {
    current(!order || order.finished)
    if (action === 'order') current(order?.course == null)
    if (typeof recipe !== 'string' || !Object.hasOwn(dishes, recipe)) throw new ApiError()
    if (recipe !== 'soup') {
      current(has(game, recipe))
      const item = buildings[recipe][0]
      if (!game.chest[item]) throw new ApiError('supplies', 409)
      game.chest[item]--
    }

    if (action === 'service') return startService(game, recipe, move.round + 1, id)
    game.kitchen = {
      recipe, by: id, round: move.round + 1, plates: [{}, {}, {}],
    }
    return
  }

  current(order && !order.finished)
  if (order.course != null) return kitchenTurn(game, move, id, now)
  if (action === 'ring') {
    current(order.plates.every(plate => plate.served))
    order.finished = now
    order.bell = id
    order.reward = (order.recipe === 'soup' ? 1 : 2) + Number(game.villagers.chestnut?.hearts === 3)
    game.chest.milk += order.reward
    game.chest.timber++
    game.celebrateUntil = now + 60000
    return 'kitchen'
  }

  if (!Number.isInteger(index) || !order.plates[index]) throw new ApiError()
  const plate = order.plates[index]
  if (action === 'prep') {
    current(!plate.prepared)
    plate.prepared = id
  } else if (action === 'cook') {
    current(plate.prepared && !plate.cooked)
    plate.cooked = id
    plate.readyAt = now + 3000
  } else if (action === 'serve') {
    current(plate.readyAt <= now && !plate.served)
    plate.served = id
  } else throw new ApiError()
}

function newShoal(round) {
  const targets = []
  let lane = 2
  let tension = 2
  for (let i = 0; i < 3; i++) {
    // Both crew roles have something to do at every leg.
    lane = (lane + randomInt(1, 5)) % 5
    tension = (tension + randomInt(1, 5)) % 5
    targets.push({ lane, tension })
  }
  return { round, fish: (round - 1) % shoals.length, lane: 2, tension: 2, leg: 0, targets }
}

function fishing(game, move, id) {
  const { action, round, leg } = move
  const trip = game.fishing
  current(round === (trip?.round ?? 0))

  if (action === 'cast') {
    current(!trip || trip.weight)
    game.fishing = newShoal(round + 1)
    return
  }

  current(trip && !trip.weight && trip.leg === leg)
  const target = trip.targets[leg]

  if (action === 'steer' || action === 'line') {
    const field = action === 'steer' ? 'lane' : 'tension'
    current(trip[field] === move.from)
    if (![-1, 1].includes(move.step)) throw new ApiError()
    const value = trip[field] + move.step
    if (value < 0 || value > 4) throw new ApiError()
    trip[field] = value
    trip[action === 'steer' ? 'captain' : 'angler'] = id
    trip.first ??= id
    if (trip.first !== id) trip.joint = true
    return
  }

  if (action !== 'reel') throw new ApiError()
  current(trip.lane === target.lane && trip.tension === target.tension)
  trip.leg++
  if (trip.leg === trip.targets.length) {
    const joint = trip.joint
    trip.weight = shoals[trip.fish].weight + randomInt(1, 100) / 100 + (joint ? 2 : 0)
    trip.reward = (joint ? 2 : 1) + Number(game.villagers.pip?.hearts === 3)
    game.chest.iceLotus += trip.reward
    game.chest.timber++
    return 'fishing'
  }
}

module.exports = { kitchen, fishing }
