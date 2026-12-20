const test = require('node:test')
const assert = require('node:assert/strict')
const { heistGame, heistRelay, townCombat } = require('../server/game.cjs')
const { ApiError } = require('../server/profile.cjs')
const { playAdventure } = require('../server/island-adventures.cjs')

const crew = [{ id: 'A' }, { id: 'B' }]
const changed = error => error instanceof ApiError && error.status === 409

function send(game, id, move, members = crew) {
  return playAdventure(game, { type: 'adventure', ...move }, id, members, 100000)
}

function walk(run, tile) {
  assert.ok(heistGame.go(run, tile))
  while (run.phase === 'play' && (run.path.length || run.player.left)) heistGame.step(run)
}

function wait(run, seconds) {
  for (let i = 0; i < seconds * heistGame.hz; i++) heistGame.step(run)
}

test('a helper, a decoy and a thief share one bakery film, even after the next job starts', () => {
  const game = { adventures: {} }
  const run = heistGame.start()
  const move = { kind: 'heist', place: 'bakery', action: 'record', revision: 0 }
  walk(run, run.map.plate)
  heistGame.use(run)
  move.route = heistRelay.encode(run.inputs)
  assert.equal(send(game, 'A', move), null)
  assert.throws(() => send(game, 'B', move), changed)

  heistGame.next(run)
  heistGame.cluck(run)
  wait(run, 2)
  move.route = heistRelay.encode(run.inputs)
  move.revision++
  assert.equal(send(game, 'A', move), null)

  heistGame.next(run)
  walk(run, { x: 2, y: 4 })
  wait(run, 1)
  walk(run, run.map.milk)
  heistGame.use(run)
  walk(run, run.map.pie)
  heistGame.use(run)
  wait(run, .5)
  walk(run, run.map.exit)
  move.route = heistRelay.encode(run.inputs)
  move.revision++
  assert.deepEqual(send(game, 'B', move), { win: 'heist', place: 'bakery', level: 1, stars: 3 })
  assert.throws(() => send(game, 'B', move), changed)
  move.revision++
  assert.throws(() => send(game, 'B', move), /invalid/)
  send(game, 'A', { ...move, action: 'advance' })

  const { last, level } = game.adventures.heist.bakery
  assert.equal(level, 2)
  assert.deepEqual(last.routes.map(route => route.id), ['A', 'A', 'B'])
  const film = heistRelay.replay('bakery', last.level, last.routes)
  assert.ok(film.frames.some(frame => frame.baker.slipped))
  assert.ok(film.frames.at(-1).player.pie)
  assert.equal(film.phase, 'won')
})

test('both ranch switch runners repeat their routes while a third friend frees the herd', () => {
  const game = { adventures: {} }
  const move = { kind: 'heist', place: 'ranch', action: 'record', revision: 0 }
  const team = [...crew, { id: 'C' }]
  const run = heistGame.start(1, 'ranch')
  for (const [index, plate] of run.map.plates.entries()) {
    walk(run, plate)
    heistGame.use(run)
    move.route = heistRelay.encode(run.inputs)
    send(game, team[index].id, move, team)
    move.revision++
    heistGame.next(run)
  }

  let result
  for (let turn = 3; turn <= 5; turn++) {
    for (const pen of run.map.pens) {
      if (run.phase !== 'ready' && run.phase !== 'play') break
      walk(run, pen)
      if (heistGame.action(run) === 'release') {
        heistGame.use(run)
        heistGame.step(run)
      }

      wait(run, .2)
      heistGame.cluck(run)
      wait(run, .3)
    }

    if (run.phase === 'play') walk(run, run.map.exit)
    wait(run, 30)
    move.route = heistRelay.encode(run.inputs)
    result = send(game, 'C', move, team)
    move.revision++
    if (result) break
    heistGame.next(run)
  }

  assert.equal(result?.win, 'heist')
  const film = heistRelay.replay('ranch', 1, game.adventures.heist.ranch.routes)
  assert.equal(film.frames.at(-1).rescued, 3)
})

test('invalid, unfinished and superseded turns cannot alter a shared route', () => {
  const game = { adventures: {} }
  const move = { kind: 'heist', place: 'bakery', action: 'record', revision: 0 }
  const run = heistGame.start()
  heistGame.step(run, { x: 1, y: -1 })
  heistGame.park(run)
  move.route = heistRelay.encode(run.inputs)

  assert.throws(() => send(game, 'C', move), /invalid/)
  for (const route of [undefined, [], '', 'gff', 'win', '4p', 'c', move.route + 'p', 'c'.repeat(4000)]) {
    assert.throws(() => send(game, 'A', { ...move, route }), /invalid/)
  }

  assert.deepEqual(game.adventures, {})
  for (let i = 0; i < 5; i++) {
    send(game, 'A', move)
    move.revision++
  }

  assert.equal(game.adventures.heist.bakery.status, 'lost')
  assert.throws(() => send(game, 'B', move), /invalid/)
  send(game, 'B', { ...move, action: 'undo' })
  assert.throws(() => send(game, 'A', move), changed)
  assert.equal(game.adventures.heist.bakery.routes.length, 4)
  send(game, 'A', { ...move, revision: 0, place: 'ranch' })
  send(game, 'B', { ...move, revision: 6, action: 'retry' })
  assert.equal(game.adventures.heist.bakery.routes.length, 0)
  assert.equal(game.adventures.heist.ranch.routes.length, 1)
})

test('UFO defense respects hero ownership, a single covered turn and enemy retaliation', () => {
  const game = { adventures: {} }
  const start = { kind: 'ufo', action: 'start', revision: 0, hero: 'chicken' }
  send(game, 'A', start)
  const original = structuredClone(game.adventures.ufo.battle)
  const shot = { kind: 'ufo', action: 'turn', revision: 1, hero: 'chicken', attack: 'skill', target: 0 }
  assert.throws(() => send(game, 'B', shot), /invalid/)
  assert.throws(() => send(game, 'A', { ...shot, target: 2 }), /invalid/)
  assert.throws(() => send(game, 'A', { ...start, revision: 1 }), /invalid/)
  send(game, 'A', shot)
  const after = game.adventures.ufo
  assert.equal(after.battle.enemies[0].hp, original.enemies[0].hp - 32)
  assert.equal(after.battle.enemies[1].hp, original.enemies[1].hp)
  assert.equal(after.owners[after.battle.turn], 'B')

  const cover = { ...shot, revision: 2, cover: 'B' }
  assert.throws(() => send(game, 'A', cover), /invalid/, 'cannot steal a hero already used')
  send(game, 'A', { ...cover, hero: 'knight' })
  const { battle, owners, events } = game.adventures.ufo
  assert.equal(battle.round, 2)
  assert.equal(battle.team[1].id, 'knight')
  assert.equal(owners[1], 'B')
  assert.ok(events.some(event => event.actor === battle.enemies[1].id))
  assert.ok(battle.team.some(hero => hero.hp < townCombat.heroes[hero.id].hp))
  assert.throws(() => send(game, 'B', { ...cover, hero: 'farmer' }), changed)
  const next = { ...shot, revision: 3, target: 1 }
  assert.throws(() => send(game, 'A', next), /invalid/, 'skill is cooling down')
  assert.throws(() => send(game, 'A', { ...next, hero: 'dragon' }), /invalid/)
  send(game, 'A', { ...next, attack: 'basic' })
  assert.equal(game.adventures.ufo.owners[game.adventures.ufo.battle.turn], 'B')
})

test('a pal can clear one connected group while a defender chooses an attack', () => {
  const game = { adventures: {} }
  send(game, 'A', { kind: 'ufo', action: 'start', revision: 0, hero: 'farmer' })
  const supplies = [
    'pumpkin', 'berry', 'iceLotus', 'berry', 'pumpkin',
    'pumpkin', 'pumpkin', 'berry', 'iceLotus', 'berry',
    'iceLotus', 'pumpkin', 'berry', 'berry', 'iceLotus',
  ]
  game.adventures.ufo.supplies = supplies
  const hp = game.adventures.ufo.battle.enemies[0].hp
  const boost = { kind: 'ufo', action: 'support', index: 0, revision: 1 }
  assert.throws(() => send(game, 'A', boost), /invalid/, 'the active player cannot support themselves')
  assert.throws(() => send(game, 'B', { ...boost, index: 4 }), /invalid/, 'separate rows do not wrap')
  assert.throws(() => send(game, 'B', { ...boost, index: '0' }), /invalid/)
  send(game, 'B', boost)
  assert.equal(game.adventures.ufo.supplies[11], 'berry', 'the top berry falls into the emptied column')
  assert.throws(() => send(game, 'B', boost), changed)
  send(game, 'A', { kind: 'ufo', action: 'turn', hero: 'farmer', attack: 'basic', target: 0, revision: 1 })
  const raid = game.adventures.ufo
  assert.equal(raid.battle.enemies[0].hp, hp - 26)
  assert.equal(raid.battle.enemies[0].mark, 1)
  assert.equal(raid.boost, undefined)
  assert.throws(() => send(game, 'B', boost), changed)
})

test('a waiting defender can heal allies or recharge their skills without spending their turn', () => {
  for (const item of ['berry', 'iceLotus']) {
    const game = { adventures: {} }
    send(game, 'A', { kind: 'ufo', action: 'start', revision: 0, hero: 'farmer' })
    const initial = game.adventures.ufo
    initial.supplies = Array(15).fill(item)
    initial.battle.team[0].hp = 20
    send(game, 'B', { kind: 'ufo', action: 'support', index: 12, revision: 1 })
    send(game, 'A', { kind: 'ufo', action: 'turn', hero: 'farmer', attack: 'skill', target: 0, revision: 1 })
    const { battle, owners } = game.adventures.ufo
    assert.equal(owners[battle.turn], 'B')
    assert.equal(battle.team[0].hp, item === 'berry' ? 65 : 20)
    assert.equal(battle.team[0].cooldown, item === 'berry' ? 2 : 0)
  }
})

test('defenders can replace a departed teammate, win one reward and start a fresh wave', () => {
  const game = { adventures: {} }
  const start = { kind: 'ufo', action: 'start', revision: 0, hero: 'dragon' }
  const members = [crew[0], { id: 'C' }]
  send(game, 'A', start)
  let victory
  for (let i = 0; i < 12 && !victory; i++) {
    const { battle, revision } = game.adventures.ufo
    const target = battle.enemies.findIndex(enemy => enemy.hp)
    const hero = battle.turn ? 'knight' : 'dragon'
    const attack = battle.team[battle.turn].cooldown ? 'basic' : 'skill'
    const move = { kind: 'ufo', action: 'turn', hero, revision, target, attack }
    if (i === 1) {
      assert.throws(() => send(game, 'B', move, members), /invalid/)
      move.cover = 'B'
    }

    victory = send(game, battle.turn ? 'C' : 'A', move, members)
    if (victory) assert.throws(() => send(game, 'A', move, members), changed)
  }

  assert.deepEqual(victory, { win: 'ufo', level: 1 })
  assert.deepEqual(game.adventures.ufo.owners, ['A', 'C'])
  const team = [...crew, ...members.slice(1), { id: 'D' }]
  send(game, 'D', { ...start, revision: game.adventures.ufo.revision }, team)
  assert.equal(game.adventures.ufo.level, 2)
  assert.deepEqual(game.adventures.ufo.owners, ['D', 'A', 'B', 'C'])
  assert.equal(game.adventures.ufo.battle.enemies.length, 4)
})

function voyage() {
  const game = { adventures: {} }
  return {
    get ship() {
      return game.adventures.ocean
    },
    play(action, fields = {}, id = 'A') {
      return send(game, id, { kind: 'ocean', revision: this.ship?.revision ?? 0, action, ...fields })
    },
  }
}

test('a shared chart grants a handoff bonus, each landfall has one cache and only the return trip wins', () => {
  const trip = voyage()
  trip.play('start')
  assert.throws(() => trip.play('sail', { path: 'direct' }), /invalid/)
  assert.throws(() => trip.play('chart', { to: 0 }), /invalid/)
  trip.play('chart', { to: 2 })
  const forecast = structuredClone(trip.ship.choices)
  trip.play('chart', { to: 1 })
  assert.deepEqual(trip.ship.choices, forecast)
  assert.throws(() => trip.play('sail', { path: 'direct', revision: 2 }, 'B'), changed)
  trip.play('sail', { path: 'sheltered' }, 'B')
  assert.equal(trip.ship.food, 6)
  assert.equal(trip.ship.hull, 4)
  assert.throws(() => trip.play('chart', { to: 3 }), /invalid/)
  trip.play('gather', { supply: 'food' })
  assert.throws(() => trip.play('gather', { supply: 'hull' }), /invalid/)
  assert.throws(() => trip.play('chart', { to: 1 }), /invalid/)

  trip.play('chart', { to: 2 })
  trip.play('sail', { path: 'sheltered' })
  trip.play('gather', { supply: 'food' }, 'B')
  trip.play('chart', { to: 3 })
  assert.equal(trip.play('sail', { path: 'direct' }), null)
  assert.deepEqual(trip.ship.relics, [0, 1, 2])
  trip.play('gather', { supply: 'hull' })
  trip.play('chart', { to: 0 })
  assert.deepEqual(trip.play('sail', { path: 'direct' }), { win: 'ocean', level: 1 })
  assert.throws(() => trip.play('sail', { path: 'direct' }), /invalid/)
  assert.equal(trip.ship.food, 1)
  assert.ok(trip.ship.hull > 0)
  trip.play('start')
  assert.equal(trip.ship.level, 2)
  assert.deepEqual(trip.ship.relics, [])
})

test('a crew that spends its food on a long detour can restart at the same level', () => {
  const trip = voyage()
  trip.play('start')
  for (const to of [3, 1, 2]) {
    trip.play('chart', { to })
    if (to === 1) assert.throws(() => trip.play('sail', { path: 'sheltered' }), /invalid/)
    trip.play('sail', { path: to === 3 ? 'sheltered' : 'direct' })
    trip.play('gather', { supply: 'hull' })
  }

  assert.equal(trip.ship.food, 0)
  assert.equal(trip.ship.status, 'lost')
  trip.play('start')
  assert.equal(trip.ship.level, 1)
  assert.equal(trip.ship.food, 8)
  assert.deepEqual(trip.ship.legs, [])
})
