const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createGame, applyMove, membersChanged } = require('../server/island-game.cjs')
const geometry = require('../src/fifth/geometry.js')

const host = { id: 'A1111111', name: 'Alex', avatar: 0 }
const guest = { id: 'B2222222', name: 'Mei', avatar: 4 }
const members = [host, guest]
const start = Date.UTC(2026, 11, 19)

function visit() {
  const game = createGame(host.id, start)
  membersChanged(game, members, start)
  const play = (move, player = host, elapsed = 0) => {
    applyMove(game, move, player.id, members, start + elapsed)
  }
  return { game, play }
}

test('a friend can water and harvest a crop after the grower leaves, exactly once', () => {
  const { game, play } = visit()
  const initial = game.chest.berry
  play({ type: 'sow', index: 0, crop: 'berry' })
  const originalTime = game.plots[0].readyAt
  play({ type: 'water', index: 0, sownAt: start }, guest, 1000)
  assert.ok(game.plots[0].readyAt < originalTime)
  const harvest = { type: 'harvest', index: 0, sownAt: start }
  assert.throws(() => play(harvest, guest, 2000), /changed/)
  play(harvest, guest, 86400000)
  assert.ok(game.chest.berry > initial)
  const stored = game.chest.berry
  play({ type: 'sow', index: 0, crop: 'berry' }, guest, 86400001)
  assert.throws(() => play(harvest, host, 99999999), /changed/)
  assert.equal(game.chest.berry, stored)
  assert.equal(game.plots[0].by, guest.id)
})

test('a house needs a second grower and a unique combination, with no double spending', () => {
  const { game, play } = visit()
  const supply = { ...game.chest }
  const plant = { type: 'plantLot', index: 0, crop: 'pumpkin' }
  const build = { type: 'build', index: 0, item: 'wheat', plantedAt: start }
  play(plant)
  assert.throws(() => play(build), /need_friend/)
  assert.throws(() => play({ ...build, item: 'starfruit' }, guest), /changed/)
  play(build, guest)
  assert.equal(game.lots[0].building, 'pumpkinBakery')
  assert.throws(() => play(build, guest), /changed/)
  play({ ...plant, index: 1 })
  assert.throws(() => play({ ...build, index: 1 }, guest), /changed/)
  play({ ...build, index: 1, item: 'milk' }, guest)
  assert.equal(game.lots[1].building, 'pumpkinCreamery')
  assert.equal(game.chest.wheat, supply.wheat - 1)
  assert.equal(game.chest.milk, supply.milk - 1)
  assert.equal(game.chest.pumpkin, supply.pumpkin - 2)
  assert.throws(() => play({ ...plant, index: 2 }), /changed/)
})

test('a stale decor tool cannot overwrite another player’s work', () => {
  const { game, play } = visit()
  const initial = game.chest.timber
  const change = { type: 'decorate', index: geometry.cells[0].index, previous: null, piece: 'flowers' }
  play(change)
  assert.throws(() => play({ ...change, piece: 'lamp' }, guest), /changed/)
  assert.throws(() => play({ ...change, index: -1 }), /invalid/)
  play({ ...change, previous: 'flowers', piece: 'lamp' }, guest)
  assert.equal(game.chest.timber, initial - 1)
  play({ ...change, previous: 'lamp', piece: null })
  assert.equal(game.chest.timber, initial)
})

test('gift wrapping reserves an item until the recipient opens it or leaves', () => {
  const { game, play } = visit()
  const initial = game.chest.berry
  const gift = { type: 'gift', item: 'berry', target: guest.id }
  const open = { type: 'openGift', target: host.id, at: start }
  play(gift)
  assert.equal(game.chest.berry, initial - 1)
  assert.throws(() => play(gift), /changed/)
  assert.throws(() => play(open), /invalid/)
  play(open, guest)
  assert.throws(() => play(open, guest), /changed/)
  assert.equal(game.chest.berry, initial)
  play(gift, host, 100)
  membersChanged(game, [host], start + 150)
  assert.equal(game.chest.berry, initial)
  assert.equal(game.gifts.length, 0)
})
