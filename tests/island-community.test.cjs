const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createGame, applyMove, membersChanged } = require('../server/island-game.cjs')
const { seasonAt, fair } = require('../src/fifth/catalog.js')

const owner = { id: 'A', name: 'Matt', avatar: 0 }
const pal = { id: 'B', name: 'Claire', avatar: 3 }
const guest = { id: 'C', name: 'Henry', avatar: 1 }
const spring = Date.UTC(2026, 10, 1)
const fortnight = 14 * 86400000

function village() {
  const members = [{ ...owner }, { ...pal }]
  const game = createGame(owner.id, spring)
  membersChanged(game, members)
  const play = (move, player = owner, now = spring) => applyMove(game, move, player.id, members, now)
  const party = (step, player, now = spring) => {
    const { round } = seasonAt(now)
    play({ type: 'festival', step, round }, player, now)
  }
  return { game, members, play, party }
}

test('a spring picnic can resume weeks later and breeds flowers when two pals contribute', () => {
  const { game, play, party } = village()
  const flowers = { type: 'decorate', piece: 'frostbloom', previous: null, index: 0 }
  assert.throws(() => play(flowers), /changed/)
  assert.throws(() => party(1, pal), /changed/)
  party(0, owner)
  assert.throws(() => party(0, pal), /changed/)
  assert.throws(() => party(1, pal), /supplies/)
  const summer = spring + fortnight
  assert.throws(() => play({ type: 'festival', round: 0, step: 1 }, pal, summer), /changed/)
  assert.equal(fair(game, summer).event.steps.length, 0)
  const next = spring + 4 * fortnight
  game.chest.iceLotus = 1
  party(1, pal, next)
  party(2, owner, next)
  const timber = game.chest.timber
  party(3, owner, next)
  assert.equal(game.chest.timber, timber + 3)
  assert.throws(() => party(3, pal, next), /changed/)
  play(flowers, pal, next)
  assert.equal(game.decor[0], 'frostbloom')
  assert.equal(fair(game, next + 4 * fortnight).event.steps.length, 0)
  assert.equal(game.album[0].people.length, 2)
})

test('watermelons compete only during summer and the best entry survives a smaller harvest', () => {
  const { game, play } = village()
  const start = spring + fortnight
  function harvest(sownAt) {
    play({ type: 'sow', index: 0, crop: 'melon' }, owner, sownAt)
    play({ type: 'harvest', index: 0, sownAt }, pal, sownAt + 30000)
    return game.lastHarvest.weight
  }

  harvest(spring)
  assert.equal(game.festivals.summer, undefined)
  const first = harvest(start)
  const second = harvest(start + 40000)
  assert.equal(game.festivals.summer.contest[pal.id], Math.max(first, second))
  assert.equal(fair(game, start + 4 * fortnight).event.contest, undefined)
  membersChanged(game, [owner])
  assert.equal(game.festivals.summer.contest[pal.id], undefined)
})

test('a fully prepared autumn feast can be served once when the season returns', () => {
  const { game, party } = village()
  const end = spring + 3 * fortnight
  party(0, owner, end - 4)
  party(1, pal, end - 3)
  party(2, owner, end - 2)
  assert.throws(() => party(3, pal, end), /changed/)
  const nextAutumn = end + 3 * fortnight
  party(3, pal, nextAutumn)
  assert.throws(() => party(3, owner, nextAutumn + 1), /changed/)
  assert.equal(game.chest.pumpkin, 0)
  assert.equal(game.chest.starfruit, 1)
  assert.equal(game.album[0].event, 'autumn')
  assert.equal(game.album[0].at, nextAutumn)
})

test('a winter gift is delivered to the other player and can be unwrapped exactly once after winter', () => {
  const { game, play, party } = village()
  const winter = spring + 3 * fortnight
  const round = seasonAt(winter).round
  const wrap = { type: 'wrap', item: 'moonPeach', round }
  const unwrap = { type: 'unwrap', round }
  assert.throws(() => play(wrap, owner), /changed/)
  play(wrap, owner, winter)
  assert.throws(() => play(wrap, owner, winter), /changed/)
  assert.throws(() => play({ ...wrap, item: 'timber' }, pal, winter), /invalid/)
  play({ ...wrap, item: 'galaxyLily' }, pal, winter)
  assert.throws(() => play(unwrap, pal, winter), /changed/)
  game.chest.snowPear = 1
  game.chest.lanternFruit = 1
  for (let step = 0; step < 4; step++) party(step, owner, winter)
  assert.equal(game.chest.moonPeach, 0)
  assert.equal(game.winterGifts[pal.id].from.name, owner.name)
  play(unwrap, pal, winter + fortnight)
  assert.throws(() => play(unwrap, pal, winter + fortnight), /changed/)
  assert.equal(game.chest.moonPeach, 1)
  membersChanged(game, [owner])
  assert.equal(game.chest.moonPeach, 1)
  assert.equal(game.winterGifts[pal.id], undefined)
  play(unwrap, owner, winter + fortnight)
  assert.equal(game.chest.galaxyLily, 1)
})

test('photos freeze the old garden and people, and the manual album limit never displaces milestones', () => {
  const { game, members, play } = village()
  members.push({ ...guest })
  const plant = { type: 'sow', index: 2, crop: 'wheat' }
  play(plant)
  const decor = { type: 'decorate', piece: 'bench', previous: null, index: 0 }
  play(decor)
  play({ type: 'photo' }, pal)
  members[1].name = 'Claire II'
  play({ ...decor, previous: 'bench', piece: null })
  play({ type: 'harvest', index: 2, sownAt: spring }, guest, spring + 16000)
  const early = game.photos[0]
  assert.equal(early.decor[0], 'bench')
  assert.equal(early.people[1].name, pal.name)
  assert.equal(early.plots[2].crop, 'wheat')
  assert.equal(early.plots[2].by, undefined)
  assert.equal(game.record.name, guest.name)
  assert.equal(game.album[0].people[1].name, 'Claire II')
  const remove = { type: 'removePhoto', at: early.at, by: early.by }
  assert.throws(() => play(remove, guest), /not_owner/)
  for (let i = 1; i < 12; i++) play({ type: 'photo' }, guest, spring + 16000 + i)
  assert.throws(() => play({ type: 'photo' }, pal, spring + 18000), /changed/)
  members.splice(1, 1)
  membersChanged(game, members)
  play(remove)
  assert.throws(() => play(remove), /changed/)
  assert.equal(game.photos.length, 11)
  assert.equal(game.album[0].people.length, 3)
})

test('spa ripens live fields and café tea boosts three individual harvests with no double charge', () => {
  const { game, play } = village()
  const spa = { type: 'ritual', building: 'spa' }
  const tea = { type: 'ritual', building: 'cafe' }
  assert.throws(() => play(spa), /invalid/)
  game.lots[0] = { building: 'spa' }
  game.lots[1] = { building: 'cafe' }
  game.chest.moonPeach = 2
  game.chest.snowPear = 2
  assert.throws(() => play(spa), /changed/)
  for (let index = 0; index < 4; index++) play({ type: 'sow', index, crop: 'berry' })
  play(spa, pal, spring + 100)
  assert.throws(() => play(spa, owner, spring + 150), /changed/)
  assert.equal(game.chest.snowPear, 1)
  play(tea, owner, spring + 200)
  assert.throws(() => play(tea, pal, spring + 300), /changed/)
  assert.equal(game.chest.moonPeach, 1)
  const initial = game.chest.berry
  for (let index = 0; index < 4; index++) {
    play({ type: 'harvest', index, sownAt: spring }, pal, spring + 400)
  }
  assert.equal(game.chest.berry, initial + 4 * 3 + 3)
  assert.equal(game.tea, 0)
})

test('pals can relay a constellation while stale moves and skipped stars cannot spend a second fruit', () => {
  const { game, play } = village()
  game.chest.starfruit = 2
  game.lots[0] = { building: 'observatory' }
  const first = { type: 'ritual', building: 'observatory', round: 0, step: 0, star: 3 }
  play(first)
  assert.throws(() => play(first, pal), /changed/)
  assert.throws(() => play({ ...first, step: 1, star: 4 }, pal), /invalid/)
  for (const [index, star] of [0, 2, 4, 1].entries()) {
    play({ ...first, step: index + 1, star }, index % 2 ? owner : pal)
  }
  assert.throws(() => play(first, pal), /changed/)
  assert.throws(() => play({ ...first, round: 1 }, pal), /changed/)
  assert.equal(game.chest.galaxyLily, 2)
  assert.equal(game.chest.starfruit, 1)
  play({ ...first, round: 1 }, owner, spring + 91000)
  assert.equal(game.chest.starfruit, 0)
})
