const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createGame, applyMove } = require('../server/island-game.cjs')
const { playOuting } = require('../server/island-outings.cjs')
const { begin, turn, progress, stages, par } = require('../src/fifth/outing-rules.js')

function outing(kind) {
  const game = { outings: {} }
  const members = [{ id: 'Oak' }, { id: 'Iris' }]

  function play(action, id, revision = game.outings[kind]?.revision || 0) {
    const move = typeof action === 'number' ? { action: 'rope', cow: action } : { action }
    return playOuting(game, { type: 'outing', kind, revision, ...move }, id, members)
  }

  return { game, play, members }
}

test('one player whistles the herd and another ropes each cow into a clear pen', () => {
  const { game, play, members } = outing('herd')
  assert.throws(() => play(0, 'Iris'), /invalid/)
  assert.throws(() => play('left', 'stranger'), /invalid/)
  play('left', 'Oak')
  assert.deepEqual(game.outings.herd.cows, [20, 16, 22])
  assert.throws(() => play(0, 'Iris', 0), /changed/)
  assert.equal(play(0, 'Iris'), null)
  assert.equal(game.outings.herd.cows[0], 0)
  assert.throws(() => play(0, 'Oak'), /invalid/)
  assert.throws(() => play('next', 'Oak'), /invalid/)

  play('right', 'Oak')
  play(1, 'Iris')
  members.pop()
  play('right', 'Oak')
  assert.deepEqual(play(2, 'Oak'), { win: 'herd' })
  assert.deepEqual(game.outings.herd.cows, [0, 2, 4])
  assert.throws(() => play(2, 'Oak'), /invalid/)
  assert.equal(play('next', 'Oak'), null)
  assert.equal(game.outings.herd.round, 2)
  assert.throws(() => play('up', 'Oak', 0), /changed/)
})

test('a pilot loads one fruit and the crew aligns the matching cart, including in a crosswind', () => {
  const { game, play } = outing('sky')
  play('catch', 'Iris')
  assert.throws(() => play('catch', 'Iris'), /invalid/)
  assert.throws(() => play('drop', 'Oak'), /invalid/)
  play('rollLeft', 'Oak')
  assert.throws(() => play('rollLeft', 'Oak'), /invalid/)
  assert.equal(play('drop', 'Oak'), null)
  assert.deepEqual(game.outings.sky.fruit, [4, 0, null])
  assert.equal(game.outings.sky.cargo, null)
  for (const move of ['left', 'left', 'catch', 'right']) play(move, 'Iris')
  play('drop', 'Oak')
  for (const move of ['right', 'right', 'right', 'catch', 'left', 'left']) play(move, 'Iris')
  play('rollRight', 'Oak')
  play('rollRight', 'Oak')
  assert.deepEqual(play('drop', 'Oak'), { win: 'sky' })
  assert.throws(() => play('drop', 'Oak'), /invalid/)

  play('next', 'Iris')
  play('catch', 'Iris')
  play('left', 'Iris')
  assert.throws(() => play('drop', 'Oak'), /invalid/)
  play('rollRight', 'Oak')
  play('drop', 'Oak')
  assert.equal(game.outings.sky.fruit[0], null)
})

test('simultaneous air and ground inputs commute but a drop requires the current aim', () => {
  for (const first of ['air', 'ground']) {
    const { game, play } = outing('sky')
    const air = () => play('catch', 'Iris', 0)
    const ground = () => play('rollLeft', 'Oak', 0)
    if (first === 'air') {
      air()
      ground()
    } else {
      ground()
      air()
    }

    assert.equal(game.outings.sky.train, 0)
    assert.equal(game.outings.sky.cargo, 2)
    assert.throws(() => play('drop', 'Oak', 1), /changed/)
    assert.throws(() => play('right', 'Iris', 0), /changed/)
    play('drop', 'Oak', 2)
    assert.equal(game.outings.sky.fruit[2], null)
  }
})

test('the delivery result records the earned Luna bonus and a repeated drop cannot pay twice', () => {
  const members = [{ id: 'Oak', name: 'Oak', avatar: 2 }]
  const game = createGame('Oak', 0)
  game.villagers.luna = { moved: true, hearts: 3 }
  const before = { ...game.chest }
  const route = [
    'catch', 'right', 'drop', 'right', 'catch', 'left', 'left', 'left',
    'left', 'rollLeft', 'drop', 'catch', 'right', 'drop',
  ]
  function play(action, revision) {
    const move = { type: 'outing', kind: 'sky', action, revision }
    applyMove(game, move, 'Oak', members, revision + 1)
  }

  route.forEach(play)
  assert.throws(() => play('drop', route.length - 1), /changed/)
  assert.equal(game.chest.moonPeach - before.moonPeach, 2)
  const earned = {}
  for (const item of Object.keys(before)) {
    if (game.chest[item] !== before[item]) earned[item] = game.chest[item] - before[item]
  }

  assert.deepEqual(game.outings.sky.loot, earned)
})

test('a partner can time a lasso after a break, and timing credit cannot be replayed', () => {
  const members = [{ id: 'Oak' }, { id: 'Iris' }]
  const game = createGame('Oak', 0)
  const whistle = { type: 'outing', kind: 'herd', action: 'left', revision: 0 }
  const catchCow = { type: 'outing', kind: 'herd', action: 'rope', revision: 1, cow: 0, at: 61000 }
  applyMove(game, whistle, 'Oak', members, 0)
  applyMove(game, catchCow, 'Iris', members, 61125)
  assert.equal(game.outings.herd.assists, 1)
  assert.equal(game.outings.herd.perfect, 1)
  assert.throws(() => applyMove(game, catchCow, 'Iris', members, 61130), /changed/)
  applyMove(game, { ...whistle, action: 'right', revision: 2 }, 'Oak', members, 64000)
  applyMove(game, { ...catchCow, revision: 3, cow: 1, at: 65000 }, 'Iris', members, 66000)
  assert.equal(game.outings.herd.perfect, 1, 'expired input cannot turn an off-beat catch into a perfect one')
  applyMove(game, { ...whistle, action: 'right', revision: 4 }, 'Oak', members, 67000)
  applyMove(game, { ...catchCow, revision: 5, cow: 2, at: 68000 }, 'Iris', members, 68060)
  assert.equal(game.outings.herd.stars, 3)
  assert.equal(game.chest.starfruit, 1)
  assert.equal(game.chest.timber, 6)
  applyMove(game, { ...whistle, revision: 6, action: 'next' }, 'Iris', members, 70000)
  assert.equal(game.outings.herd.records[0], 3)
  assert.equal(game.outings.herd.assists, 0)
})

test('a crew can fill a gap in an older trail, place the prize and retry just the missing stars', () => {
  const members = [{ id: 'Oak' }, { id: 'Iris' }]
  const game = createGame('Oak', 0)
  const place = { type: 'decorate', piece: 'cowHedge', index: 0, previous: null }
  assert.throws(() => applyMove(game, place, 'Iris', members, 0), /changed/)

  // Earlier versions did not record stars. This group first earned them
  // in pasture two, then returned to pasture one at the end of the loop.
  const records = [null, ...Array(11).fill(3)]
  game.outings.herd = begin('herd', 13, 100, records)
  let now = 0

  function play(action, cow, delay) {
    now += delay
    const { revision } = game.outings.herd
    const move = { type: 'outing', kind: 'herd', revision, action, cow, at: now }
    applyMove(game, move, action === 'rope' ? 'Iris' : 'Oak', members, now)
  }

  function finish(delay) {
    for (const [index, direction] of ['left', 'right', 'right'].entries()) {
      play(direction, undefined, 100)
      play('rope', index, delay)
    }
  }

  assert.throws(() => play('retry', undefined, 100), /invalid/)
  finish(100)
  assert.equal(game.outings.herd.stars, 2)
  assert.ok(!game.celebrateUntil)
  applyMove(game, place, 'Iris', members, now)
  assert.throws(() => applyMove(game, { ...place, index: 1, piece: 'fishKite' }, 'Oak', members, now), /changed/)

  play('retry', undefined, 100)
  finish(1000)
  assert.deepEqual(game.outings.herd.records, Array(12).fill(3))
  assert.ok(game.celebrateUntil > now)
  assert.equal(game.decor[0], 'cowHedge')
  assert.throws(() => play('retry', undefined, 100), /invalid/)
})

// There is no reset requirement or time limit. Every position the players
// can reach must still allow a win, even after an unintended teammate move.
test('all pasture and delivery layouts can be finished from every reachable position', () => {
  function check(kind, round) {
    const moves = kind === 'sky'
      ? ['left', 'right', 'rollLeft', 'rollRight', 'catch', 'drop', 'reverse'].map(action => ({ action }))
      : [
          ...['up', 'down', 'left', 'right'].map(action => ({ action })),
          ...[0, 1, 2].map(cow => ({ action: 'rope', cow })),
          ...[0, 1, 2].map(cow => ({ action: 'hold', cow })),
        ]
    const position = state => kind === 'herd'
      ? [...state.cows, state.held].join('/')
      : [state.balloon, state.train, state.cargo, ...state.fruit, !!state.reverse].join('/')

    const start = begin(kind, round)
    const queue = [start]
    const predecessors = new Map([[position(start), []]])
    const solvable = new Set()
    let shortest = Infinity
    for (const state of queue) {
      const origin = position(state)
      if (progress(state) === 3) {
        solvable.add(origin)
        shortest = Math.min(shortest, state.turns)
        continue
      }

      for (const move of moves) {
        const next = turn(state, kind, move, 'Oak')
        if (!next) continue
        const target = position(next)
        if (!predecessors.has(target)) {
          predecessors.set(target, [])
          queue.push(next)
        }

        predecessors.get(target).push(origin)
      }
    }

    for (const target of solvable) {
      for (const previous of predecessors.get(target)) solvable.add(previous)
    }

    assert.ok(shortest <= par(kind, round), kind + ' round ' + round + ' needs an achievable target')
    assert.equal(solvable.size, predecessors.size, kind + ' round ' + round)
  }

  for (let round = 1; round <= stages; round++) {
    check('herd', round)
    check('sky', round)
  }
})
