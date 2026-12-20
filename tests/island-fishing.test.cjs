const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createGame, applyMove } = require('../server/island-game.cjs')
const rules = require('../src/fifth/fishing-rules.js')

const members = [{ id: 'H', name: 'Hazel', avatar: 0 }, { id: 'P', name: 'Pip', avatar: 1 }]

function crew() {
  const game = createGame('H', 0)
  let now = 1000
  const trip = () => game.fishing
  const signature = () => {
    const { round = 0, phase, leg } = trip() || {}
    return { type: 'fishing', round, phase, leg }
  }
  const send = (id, action, args = {}) => applyMove(game, { ...signature(), action, ...args }, id, members, now)

  function aim(cell) {
    const lane = cell % 5
    const depth = Math.floor(cell / 5)
    const state = structuredClone(trip())
    if (lane !== state.lane) send('H', 'steer', { from: state.lane, to: lane })
    if (depth !== state.depth) send('P', 'lower', { from: state.depth, to: depth })
  }

  function hook() {
    send('H', 'depart')
    while (trip().phase === 'survey') {
      const cell = rules.candidates(trip().readings)[0]
      assert.ok(Number.isInteger(cell))
      aim(cell)
      send('P', 'ping', { cell })
    }

    while (trip().phase === 'chase') {
      const cell = rules.swim(trip(), now).target
      aim(cell)
      assert.throws(() => send('P', 'hook', { cell, at: now }), /changed/)
      now += 1400
      send('P', 'hook', { cell, at: now })
    }
  }

  return { game, send, trip, hook, advance(ms) { now += ms } }
}

// Drive both controls like a player. Steer one lane at a time and make
// hold/release decisions every quarter second using the visible gauge.
function steer(wave) {
  const inputs = []
  let lane = 2
  for (const [i, target] of wave.lanes.entries()) {
    let tick = i * wave.ticks + 6
    while (lane !== target) {
      const delta = Math.sign(target - lane)
      lane += delta
      inputs.push([tick, delta])
      tick += 4
    }

    lane += wave.currents[i]
  }

  return inputs
}

function reel(wave) {
  const inputs = []
  let holding = false
  for (let i = 0; i < wave.duration; i += 5) {
    const { tension, target } = rules.run(wave, 'rod', inputs, i)
    if (holding === (tension < target)) continue
    holding = !holding
    inputs.push([i, Number(holding)])
  }

  return inputs
}

test('sonar, timed bites and paired station runs lead to all four catches and one reward per landing', () => {
  const { game, send, trip, hook, advance } = crew()
  for (let fish = 0; fish < 4; fish++) {
    hook()
    assert.equal(trip().fish, fish)
    assert.equal(trip().phase, 'fight')
    while (trip().phase === 'fight') {
      const wave = rules.wave(trip())
      send('H', 'ready', { role: 'helm' })
      send('P', 'ready', { role: 'rod' })
      const helm = { role: 'helm', at: trip().starts.helm.at, inputs: steer(wave) }
      const rod = { role: 'rod', at: trip().starts.rod.at, inputs: reel(wave) }
      advance(3000 + wave.duration * rules.tickMs)
      send('P', 'burst', rod)
      assert.throws(() => send('P', 'burst', rod), /changed/)
      send('H', 'burst', helm)
    }

    assert.equal(trip().phase, 'reef')
    assert.equal(trip().sync, rules.waters[fish].waves)
    const lotus = game.chest.iceLotus
    const timber = game.chest.timber
    let finalMove
    while (trip().phase === 'reef') {
      assert.ok(trip().turn < 64)
      const direction = rules.hint(trip().board)
      finalMove = { direction, turn: trip().turn }
      const actor = ['left', 'right'].includes(direction) ? 'H' : 'P'
      send(actor, 'slide', finalMove)
    }

    assert.equal(trip().phase, 'landed')
    assert.throws(() => send('H', 'slide', finalMove), /changed/)
    assert.equal(game.chest.iceLotus, lotus + (fish === 0 ? 2 : 3))
    assert.equal(game.chest.timber, timber + 1)
    assert.ok(game.villagers.pip)
    game.villagers.pip.hearts = 3
    assert.equal(game.album.find(entry => entry.event === 'fishing' + fish).weight, trip().weight)
    assert.equal(Object.keys(trip().records).length, fish + 1)
  }
})

test('a returning crew keeps its earlier album catches when setting out for a new species', () => {
  const { game, send, trip } = crew()
  game.album.push(
    { event: 'record', crop: 'pumpkin', weight: 120 },
    { event: 'fishing0', fish: 0, weight: 9.7 },
    { event: 'fishing1', fish: 1, weight: 7.15 },
  )
  game.fishing = { round: 2, fish: 1, weight: 7.9, leg: 3 }
  send('P', 'depart')
  assert.equal(trip().fish, 2)
  assert.deepEqual(trip().records, { 0: 9.7, 1: 7.9 })
  assert.equal(game.chest.iceLotus, 0)
})

test('a missed or forged run cannot take credit, and an absent friend can be covered after reconnect', () => {
  const { game, send, trip, hook, advance } = crew()
  hook()
  const wave = rules.wave(trip())
  send('H', 'ready', { role: 'helm' })
  send('P', 'ready', { role: 'rod' })
  const helm = { role: 'helm', at: trip().starts.helm.at, inputs: steer(wave) }
  const rod = { role: 'rod', at: trip().starts.rod.at, inputs: reel(wave) }
  assert.throws(() => send('H', 'burst', helm), /changed/)
  assert.throws(() => send('H', 'ready', { role: 'rod' }), /changed/)
  advance(3000 + wave.duration * rules.tickMs)
  assert.throws(() => send('P', 'burst', helm), /changed/)
  assert.throws(() => send('P', 'burst', { ...rod, inputs: [[0, 1]] }), /invalid/)
  assert.throws(() => send('H', 'burst', { ...helm, inputs: [[4, 3]] }), /invalid/)
  assert.throws(() => send('H', 'burst', { ...helm, inputs: [[3, 1], [3, 1]] }), /invalid/)
  send('H', 'burst', helm)
  advance(86400000)
  game.fishing = JSON.parse(JSON.stringify(trip()))
  send('H', 'ready', { role: 'rod' })
  assert.throws(() => send('P', 'burst', rod), /changed/)
  advance(3000 + wave.duration * rules.tickMs)
  send('H', 'burst', { ...rod, at: trip().starts.rod.at })
  assert.equal(trip().leg, 1)
  assert.equal(trip().sync, 0)
  assert.equal(game.chest.iceLotus, 0)
})

test('a hint can recover every landing board even after a detour or a move by a partner', () => {
  for (let fish = 0; fish < 4; fish++) {
    for (const seed of [1, 2]) {
      const board = rules.reef({ seed, fish, leg: 0 })
      for (const direction of ['left', 'right', 'up', 'down']) {
        let state = rules.slide(board, direction) || board
        for (let i = 0; i < 32 && !rules.landed(state); i++) {
          state = rules.slide(state, rules.hint(state))
          assert.ok(state)
        }

        assert.equal(state.floats.length, 0)
        assert.equal(state.position, board.goal)
      }
    }
  }
})
