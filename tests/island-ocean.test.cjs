const test = require('node:test')
const assert = require('node:assert/strict')
const { createGame, applyMove } = require('../server/island-game.cjs')
const ocean = require('../src/fifth/ocean-rules.js')

function crew() {
  const members = [
    { id: 'A', name: 'Hazel', avatar: 0 },
    { id: 'B', name: 'Pip', avatar: 1 },
  ]
  let now = Date.UTC(2026, 11, 19)
  const game = createGame('A', now)

  function play(action, fields = {}, id = 'A', elapsed = 0) {
    now += elapsed
    const revision = game.adventures.ocean?.revision ?? 0
    applyMove(game, { type: 'adventure', kind: 'ocean', revision, action, ...fields }, id, members, now)
  }

  function glide(role, direction, to, id, options) {
    play('glide', { role, direction, to, ...options }, id)
  }

  return {
    game, members, play, glide,
    get ship() { return game.adventures.ocean },
  }
}

test('a navigator brakes the boat, including when simultaneous moves change the landing spot', () => {
  const trip = crew()
  trip.play('launch')
  const first = trip.ship.revision
  trip.glide('ray', 'up', 41, 'B')
  trip.glide('boat', 'down', 36, 'A', { revision: first })
  assert.equal(trip.ship.position.pearl, true)
  assert.equal(trip.ship.position.ray, 41)
  assert.throws(() => trip.glide('boat', 'up', 0, 'A', { revision: first }), /changed/)
  trip.play('undo')
  assert.equal(trip.ship.position.pearl, false)
  trip.glide('ray', 'up', 32, 'B')
  const crossing = trip.ship.revision
  trip.glide('ray', 'up', 23, 'B')
  assert.throws(() => trip.glide('boat', 'right', 26, 'A', { revision: crossing }), /changed/)
  assert.throws(() => trip.glide('boat', 'right', 19, 'A', { power: true }), /changed/)
  trip.glide('boat', 'right', 22, 'A')
  trip.glide('ray', 'up', 14, 'B')
  trip.glide('ray', 'up', 5, 'B')
  trip.glide('ray', 'right', 6, 'B')
  assert.equal(trip.ship.phase, 'signal')
  assert.throws(() => trip.play('continue', { island: 3 }), /invalid/)
})

test('cover is explicit and new crew can take over from an absent navigator', () => {
  const trip = crew()
  trip.play('launch')
  assert.throws(() => trip.glide('ray', 'up', 41, 'A'), /invalid/)
  trip.glide('ray', 'up', 41, 'A', { cover: 'B' })
  assert.equal(trip.ship.roles.ray, 'B')
  trip.members[1] = { id: 'C', name: 'Leaf', avatar: 2 }
  assert.throws(() => trip.glide('ray', 'up', 32, 'B'), /invalid/)
  trip.glide('ray', 'up', 32, 'C', { cover: 'B' })
  assert.equal(trip.ship.roles.ray, 'C')
  trip.play('reset')
  assert.equal(trip.ship.position.ray, 50)
  assert.throws(() => trip.play('launch'), /invalid/)
})

test('a third lookout can signal a stop without invalidating an in-flight glide', () => {
  const trip = crew()
  trip.members.push({ id: 'C', name: 'Leaf', avatar: 2 })
  trip.play('launch')
  const revision = trip.ship.revision
  trip.play('mark', { cell: 23 }, 'C')
  trip.glide('ray', 'up', 41, 'B', { revision })
  assert.equal(trip.ship.mark.id, 'C')
  assert.equal(trip.ship.mark.cell, 23)
  assert.throws(() => trip.play('mark', { cell: -1 }, 'C'), /invalid/)
  trip.play('reset')
  assert.equal(trip.ship.mark, undefined)
})

function dock(trip, seekPearl) {
  const { island, bay, level, position, roles } = trip.ship
  const board = ocean.chart(island, bay, level)
  const route = ocean.route(board, position, seekPearl)
  for (const move of route) trip.play('glide', move, roles[move.role])
  assert.equal(trip.ship.phase, 'signal')
}

test('early, expired and replayed notes never complete a duet, and a lost connection can resume', () => {
  const trip = crew()
  trip.play('launch')
  dock(trip, false)
  trip.play('call')
  trip.play('echo', {}, 'B', 150)
  assert.equal(trip.ship.cleared, 0)
  trip.play('call')
  assert.throws(() => trip.play('call'), /changed/)
  assert.throws(() => trip.play('undo'), /changed/)
  trip.play('echo', {}, 'B', 6000)
  assert.equal(trip.ship.phase, 'signal')
  trip.play('call', {}, 'A', 86400000)
  const revision = trip.ship.revision
  trip.play('echo', { cover: 'B' }, 'A', 2000)
  assert.equal(trip.ship.cleared, 1)
  assert.equal(trip.ship.duets, 0)
  assert.throws(() => trip.play('echo', { revision }, 'B'), /changed/)
  assert.throws(() => trip.play('undo'), /invalid/)
  trip.play('continue', { island: 0 })
  assert.equal(trip.ship.bay, 1)
})

test('the captain follows currents and shell gates, and the two relic powers work once per crossing', () => {
  const stream = ocean.chart(1, 1, 1)
  assert.deepEqual(ocean.course(stream, stream, 'boat', 'right'), [28, 29, 30, 31, 32, 33, 34, 25, 16, 7])
  const board = ocean.chart(1, 0, 1)
  const start = { boat: 18, ray: 49, anchor: true, leap: true }
  assert.deepEqual(ocean.course(board, start, 'boat', 'right'), [19, 20, 21, 22])
  const anchored = ocean.glide(board, start, 'boat', 'right', true)
  assert.equal(anchored.boat, 19)
  assert.equal(ocean.glide(board, anchored, 'boat', 'right', true), null)
  const diver = { ...start, ray: 27 }
  assert.equal(ocean.glide(board, diver, 'ray', 'up', true), null)

  const channel = ocean.chart(2, 0, 1)
  const approach = { ...start, ray: 2 }
  assert.equal(ocean.glide(channel, approach, 'ray', 'right'), null)
  const jumped = ocean.glide(channel, approach, 'ray', 'right', true)
  assert.equal(jumped.ray, 4)
  assert.equal(ocean.glide(channel, jumped, 'ray', 'left', true), null)
  assert.equal(ocean.glide(channel, approach, 'boat', 'right').boat, 20)
  assert.equal(ocean.glide(channel, { ...approach, ray: 11 }, 'boat', 'right').boat, 25)
})

test('both island orders and mirrored replay have a path to every pearl and a single guardian payout', () => {
  const trip = crew()
  for (const chapters of [[0, 1, 2, 3], [0, 2, 1, 3]]) {
    trip.play('launch')
    const before = { ...trip.game.chest }
    for (const island of chapters) {
      while (true) {
        dock(trip, true)
        while (trip.ship.phase === 'signal') {
          const { roles, answered } = trip.ship
          trip.play('call', {}, roles[answered % 2 ? 'ray' : 'boat'])
          trip.play('echo', {}, roles[answered % 2 ? 'boat' : 'ray'], 2400)
        }

        if (trip.ship.status === 'won') break
        assert.deepEqual(trip.game.chest, before)
        const next = trip.ship.bay + 1 < ocean.bays(island) ? island : chapters[chapters.indexOf(island) + 1]
        trip.play('continue', { island: next })
        if (next !== island) break
      }
    }

    assert.equal(trip.ship.cleared, 15)
    assert.equal(trip.ship.pearls, 15)
    assert.equal(trip.ship.duets, 15)
    assert.deepEqual(trip.ship.relics, chapters.slice(0, 3))
    assert.throws(() => trip.play('echo', {}, 'B'), /invalid/)
    assert.equal(trip.game.chest.iceLotus, before.iceLotus + 1)
    assert.equal(trip.game.chest.moonPeach, before.moonPeach + 1)
    assert.equal(trip.game.chest.timber, before.timber + 3)
    assert.equal(trip.game.chest.starfruit, before.starfruit + 1)
  }
})

test('an active chart from before the expedition upgrade cannot be overwritten', () => {
  const trip = crew()
  trip.play('start')
  trip.play('chart', { to: 1 })
  assert.throws(() => trip.play('launch'), /invalid/)
  trip.play('sail', { path: 'sheltered' }, 'B')
  assert.deepEqual(trip.ship.relics, [0])
})
