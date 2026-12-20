const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createGame, applyMove } = require('../server/island-game.cjs')

const alex = { id: 'A', name: 'Alex', avatar: 0 }
const mei = { id: 'M', name: 'Mei', avatar: 2 }
const members = [alex, mei]

test('opening the bakery and helping Chestnut unlock a better shared supper', () => {
  const game = createGame(alex.id, 0)
  const play = (player, move, now = 0) => applyMove(game, move, player.id, members, now)
  const order = { type: 'kitchen', action: 'order', recipe: 'pumpkinBakery', round: 0 }
  const help = { type: 'befriend', resident: 'chestnut', hearts: 0 }
  assert.throws(() => play(alex, order), /changed/)
  assert.throws(() => play(mei, help), /changed/)

  play(alex, { type: 'plantLot', index: 1, crop: 'pumpkin' })
  play(mei, { type: 'build', index: 1, item: 'wheat', plantedAt: 0 })
  play(mei, help)
  assert.equal(game.villagers.chestnut.moved, true)
  assert.equal(game.album.find(photo => photo.event === 'chestnut').people[1].name, mei.name)
  assert.throws(() => play(alex, help), /changed/)
  play(alex, { ...help, hearts: 1 })
  play(mei, { ...help, hearts: 2 })
  assert.equal(game.villagers.chestnut.hearts, 3)
  assert.equal(game.chest.wheat, 0)

  play(alex, order)
  assert.throws(() => play(mei, order), /changed/)
  assert.equal(game.chest.pumpkin, 0)
  const cook = (player, action, index, time) =>
    play(player, { type: 'kitchen', action, index, round: 1 }, time)
  assert.throws(() => cook(mei, 'cook', 0, 0), /changed/)
  for (let index = 0; index < 3; index++) {
    cook(alex, 'prep', index, index)
    cook(mei, 'cook', index, 5 + index)
  }

  assert.throws(() => cook(alex, 'serve', 2, 3006), /changed/)
  cook(alex, 'serve', 1, 3007)
  cook(mei, 'serve', 0, 3008)
  assert.throws(() => cook(mei, 'ring', null, 3009), /changed/)
  cook(alex, 'serve', 2, 86400000)
  const before = game.chest.milk
  cook(mei, 'ring', null, 86400001)
  assert.equal(game.chest.milk, before + 3)
  assert.throws(() => cook(alex, 'ring', null, 86400002), /changed/)
  assert.throws(() => play(alex, { ...order, round: 1 }, 86400002), /supplies/)
  play(mei, { ...order, recipe: 'soup', round: 1 }, 86400003)
  assert.throws(() => cook(mei, 'serve', 0, 86400004), /changed/)
  assert.equal(game.album.find(photo => photo.event === 'kitchen').recipe, order.recipe)
})

test('steering and line controls can be shared without replaying a leg or losing early helpers', () => {
  const game = createGame(alex.id, 0)
  const cast = { type: 'fishing', action: 'cast', round: 0 }
  applyMove(game, cast, alex.id, members, 0)
  const trip = game.fishing

  function move(player, action, leg, from, step) {
    applyMove(game, { type: 'fishing', round: 1, leg, action, from, step }, player.id, members, 1)
  }

  assert.throws(() => move(alex, 'reel', 0), /changed/)
  assert.throws(() => move(alex, 'steer', 0, 2, 2), /invalid/)
  for (const [leg, target] of trip.targets.entries()) {
    const initial = trip.lane
    const captain = leg === 0 ? alex : mei
    while (trip.lane !== target.lane) {
      move(captain, 'steer', leg, trip.lane, Math.sign(target.lane - trip.lane))
    }
    assert.throws(() => move(mei, 'steer', leg, initial, 1), /changed/)
    while (trip.tension !== target.tension) {
      move(mei, 'line', leg, trip.tension, Math.sign(target.tension - trip.tension))
    }
    move(mei, 'reel', leg)
    assert.throws(() => move(alex, 'reel', leg), /changed/)
  }

  assert.equal(game.chest.iceLotus, 2)
  assert.equal(game.villagers.pip.moved, false)
  applyMove(game, { type: 'befriend', resident: 'pip', hearts: 0 }, mei.id, members, 2)
  assert.equal(game.chest.iceLotus, 1)
  assert.equal(game.villagers.pip.moved, true)
  assert.throws(() => applyMove(game, cast, alex.id, members, 3), /changed/)
  applyMove(game, { ...cast, round: 1 }, alex.id, members, 4)
  assert.notEqual(game.fishing.fish, trip.fish)
  assert.equal(game.album.find(memory => memory.event === 'fishing0').weight, trip.weight)
})
