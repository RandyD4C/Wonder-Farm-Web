const { randomInt } = require('node:crypto')
const { ApiError } = require('./profile.cjs')
const { heistRelay, townCombat } = require('./game.cjs')
const { playOceanQuest } = require('./island-ocean.cjs')
const support = require('../src/fifth/support.js')

function pickSupply(choices) {
  return choices[randomInt(choices.length)]
}

function check(condition) {
  if (!condition) throw new ApiError('invalid')
}

// Moves depend on the exact routes, combat turn or chart the player saw.
// A turn elsewhere on the island should never invalidate that snapshot.
function checkRevision(state, move) {
  check(Number.isSafeInteger(move.revision) && move.revision >= 0)
  if (move.revision !== (state?.revision ?? 0)) throw new ApiError('changed', 409)
}

function playHeist(games, move, id) {
  const { place, action } = move
  check(place === 'bakery' || place === 'ranch')
  const job = games.heist?.[place] || { level: 1, routes: [], status: 'ready' }
  checkRevision(job, move)
  const next = { ...job, revision: move.revision + 1 }

  if (action === 'advance') {
    check(job.status === 'won')
    // Keep the finished film available even after a friend starts the next job.
    next.last = { level: job.level, routes: job.routes, stars: job.stars }
    next.level++
    next.routes = []
    next.status = 'ready'
    delete next.stars
  } else if (action === 'undo' || action === 'retry') {
    check(job.status !== 'won' && job.routes.length)
    next.routes = action === 'undo' ? job.routes.slice(0, -1) : []
    next.status = 'ready'
  } else {
    check(action === 'record' && job.status === 'ready')
    const turn = { id, route: move.route }
    next.routes = [...job.routes, turn]
    const run = heistRelay.replay(place, job.level, next.routes)
    check(run)
    turn.reason = run.reason
    next.status = run.phase === 'next' ? 'ready' : run.phase
    if (run.phase === 'won') next.stars = run.stars
  }

  games.heist ??= {}
  games.heist[place] = next
  return next.status === 'won' ? { win: 'heist', place, level: next.level, stars: next.stars } : null
}

function startDefense(previous, hero, id, members) {
  check(!previous || previous.status !== 'ready')
  check(typeof hero === 'string' && Object.hasOwn(townCombat.heroes, hero))
  const owners = [id, ...members.map(member => member.id).filter(code => code !== id)]
  if (owners.length === 1) owners.push(id)

  const defaults = ['farmer', 'beekeeper', 'chicken', 'knight'].filter(key => key !== hero)
  const squad = [hero, ...defaults].slice(0, owners.length)
  const old = previous?.battle.enemies.map(enemy => enemy.id)
  const aliens = townCombat.rollLineup(old).slice(-squad.length)
  return {
    owners,
    level: previous ? previous.level + Number(previous.status === 'won') : 1,
    battle: townCombat.create(squad, aliens),
    supplies: support.refill([], [], pickSupply),
    status: 'ready',
    revision: (previous?.revision || 0) + 1,
    events: [],
  }
}

function chooseHero(battle, hero) {
  const { round, team, turn } = battle
  if (team[turn].id === hero) return
  check(round === 1 && typeof hero === 'string' && Object.hasOwn(townCombat.heroes, hero))
  const other = team.findIndex(unit => unit.id === hero)
  // Players take their first turns before any aliens attack. Suggestions for
  // unplayed roles can trade places, but a hero already in play is locked.
  if (other !== -1) {
    check(other > turn)
    team[other] = team[turn]
  }

  team[turn] = { id: hero, hp: townCombat.heroes[hero].hp, cooldown: 0, mark: 0 }
}

function combatEvent(battle, action, target) {
  const actor = townCombat.active(battle).id
  const units = [...battle.team, ...battle.enemies]
  const before = units.map(unit => unit.hp)
  const result = townCombat.act(battle, action, target)
  check(result)

  const delta = {}
  units.forEach((unit, index) => {
    if (unit.hp !== before[index]) delta[unit.id] = unit.hp - before[index]
  })
  return { actor, ...result, delta }
}

function playDefense(games, move, id, members) {
  checkRevision(games.ufo, move)
  if (move.action === 'start') {
    games.ufo = startDefense(games.ufo, move.hero, id, members)
    return null
  }

  check(games.ufo?.status === 'ready')
  const next = structuredClone(games.ufo)
  const { battle, owners } = next
  const owner = owners[battle.turn]
  if (move.action === 'support') {
    check(id !== owner && next.supplies)
    if (next.boost) throw new ApiError('changed', 409)
    const taken = support.cluster(next.supplies, move.index)
    check(taken.length >= 2)
    const item = next.supplies[move.index]
    next.boost = { by: id, item, power: support.power(item, taken.length) }
    next.supplies = support.refill(next.supplies, taken, pickSupply)
    // The attack already selected by the active player remains valid.
    // A subsequent turn advances the revision and closes this support slot.
    games.ufo = next
    return null
  }

  check(move.action === 'turn')
  check(owner === id || move.cover === owner)
  check(move.attack === 'basic' || move.attack === 'skill')
  check(Number.isInteger(move.target) && battle.enemies[move.target]?.hp > 0)
  if (!members.some(member => member.id === owner)) {
    owners[battle.turn] = members.find(member => !owners.includes(member.id))?.id || id
  }

  chooseHero(battle, move.hero)
  next.by = id
  const boost = next.boost
  if (boost?.item === 'pumpkin') battle.enemies[move.target].mark += boost.power
  next.events = [combatEvent(battle, move.attack, move.target)]
  if (boost) {
    for (const unit of battle.team) {
      if (!unit.hp) continue
      if (boost.item === 'berry') unit.hp = Math.min(townCombat.heroes[unit.id].hp, unit.hp + boost.power)
      if (boost.item === 'iceLotus') unit.cooldown = Math.max(0, unit.cooldown - boost.power)
    }
    delete next.boost
  }
  while (townCombat.active(battle) && battle.turn >= battle.team.length) {
    next.events.push(combatEvent(battle))
  }

  const result = townCombat.outcome(battle)
  if (result) next.status = result === 'win' ? 'won' : 'lost'
  next.revision++
  games.ufo = next
  return next.status === 'won' ? { win: 'ufo', level: next.level } : null
}

function routesFrom(voyage) {
  // Port is 0. The three islands lie one day's sailing apart. Roll each
  // forecast once on departure so changing a plan can't reroll the weather.
  const from = voyage.legs.at(-1)?.to ?? 0
  const ports = voyage.relics.length === 3 ? [0] : [1, 2, 3].filter(to => !voyage.relics.includes(to - 1))
  return ports.map(to => {
    const food = Math.abs(to - from)
    return { to, food, sheltered: food + 2, damage: randomInt(1, 3) }
  })
}

function canSail(ship, route) {
  return ship.food >= route.sheltered || (ship.food >= route.food && ship.hull > route.damage)
}

function playOcean(games, move, id) {
  checkRevision(games.ocean, move)
  const previous = games.ocean
  if (move.action === 'start') {
    check(!previous || previous.status !== 'ready')
    const ship = {
      level: previous ? previous.level + Number(previous.status === 'won') : 1,
      revision: move.revision + 1, status: 'ready', food: 8, hull: 4,
      relics: [], legs: [], plan: null,
    }
    ship.choices = routesFrom(ship)
    games.ocean = ship
    return null
  }

  check(previous?.status === 'ready')
  const ship = structuredClone(previous)
  const last = ship.legs.at(-1)
  if (move.action === 'chart') {
    const route = ship.choices.find(choice => choice.to === move.to)
    check(route && canSail(ship, route) && ship.plan?.to !== move.to)
    ship.plan = { to: move.to, by: id }
  } else if (move.action === 'sail') {
    check(ship.plan && (move.path === 'direct' || move.path === 'sheltered'))
    const { to, by } = ship.plan
    const route = ship.choices.find(choice => choice.to === to)
    const direct = move.path === 'direct'
    const cost = direct ? route.food : route.sheltered
    const damage = direct ? route.damage : 0
    check(ship.food >= cost && ship.hull > damage)

    const bonus = to !== 0 && by !== id ? 1 : 0
    ship.food += bonus - cost
    ship.hull -= damage
    ship.legs.push({ from: last?.to ?? 0, to, navigator: by, captain: id, path: move.path, bonus })
    ship.choices = []
    ship.plan = null
    if (to === 0) ship.status = 'won'
    else ship.relics.push(to - 1)
  } else {
    check(move.action === 'gather' && last?.to && !last.supply)
    check(move.supply === 'food' || move.supply === 'hull')
    ship[move.supply]++
    last.supply = move.supply
    last.gatheredBy = id
    ship.choices = routesFrom(ship)
    if (!ship.choices.some(choice => canSail(ship, choice))) ship.status = 'lost'
  }

  ship.revision++
  games.ocean = ship
  return ship.status === 'won' ? { win: 'ocean', level: ship.level } : null
}

function playAdventure(game, move, id, members, now) {
  check(move?.type === 'adventure' && members.some(member => member.id === id))
  if (move.kind === 'heist') return playHeist(game.adventures, move, id)
  if (move.kind === 'ufo') return playDefense(game.adventures, move, id, members)
  if (move.kind === 'ocean') {
    if (move.action === 'launch' || game.adventures.ocean?.cleared !== undefined) {
      return playOceanQuest(game, move, id, members, now)
    }

    // Crews already at sea can finish their original chart before upgrading.
    return playOcean(game.adventures, move, id)
  }
  throw new ApiError('invalid')
}

module.exports = { playAdventure }
