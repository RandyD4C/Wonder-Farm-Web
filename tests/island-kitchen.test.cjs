const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createGame, applyMove } = require('../server/island-game.cjs')
const { courses, solution } = require('../src/fifth/kitchen-rules.js')

const hazel = { id: 'H', name: 'Hazel', avatar: 0 }
const pip = { id: 'P', name: 'Pip', avatar: 1 }
const crew = [hazel, pip]
const service = { type: 'kitchen', action: 'service', recipe: 'soup', round: 0 }

function kitchen() {
  const game = createGame(hazel.id, 0)
  let clock = 500
  const play = (player, move, time = clock) => {
    clock = time
    applyMove(game, move, player.id, crew, time)
  }
  function move(action, params) {
    const { round, course, sent } = game.kitchen
    return { type: 'kitchen', round, course, sent, action, ...params }
  }

  function connect() {
    const { prep } = game.kitchen
    for (const index of solution(prep)) {
      const crossed = Boolean(prep.mask & (1 << index))
      play(hazel, move('flip', { index, crossed }))
    }
  }

  function cook(index) {
    const { course, pots } = game.kitchen
    const { at, attempts, beat, center } = pots[index]
    const { swing } = courses[course]
    // Hit the next centre on the outward sweep, allowing the other
    // pans to keep cycling while we tend this one.
    let when = at + Math.round(swing * (beat === 0 ? center : 1 - center))
    while (when < clock) when += 2 * swing
    const stir = move('stir', { index, at: when, attempts })
    play(beat ? hazel : pip, stir, when + 175)
    return stir
  }

  return { game, play, move, connect, cook }
}

test('an unlocked special spends one crop once and a second cook cannot replace it', () => {
  const { game, play, move } = kitchen()
  const pie = { ...service, recipe: 'pumpkinBakery' }
  assert.throws(() => play(hazel, pie), /changed/)
  play(hazel, { type: 'plantLot', crop: 'pumpkin', index: 1 })
  play(pip, { type: 'build', item: 'wheat', index: 1, plantedAt: 500 })
  play(hazel, pie)
  assert.equal(game.chest.pumpkin, 0)
  assert.throws(() => play(pip, pie), /changed/)
  assert.throws(() => play(pip, { ...service, round: 1 }), /changed/)
  assert.throws(() => play(pip, move('ring')), /invalid/)
  assert.equal(game.album.some(entry => entry.event === 'kitchen'), false)
})

test('a reserved pie carries over without another pumpkin, unless prep is already underway', () => {
  const { game, play } = kitchen()
  play(hazel, { type: 'plantLot', crop: 'pumpkin', index: 1 })
  play(pip, { type: 'build', item: 'wheat', index: 1, plantedAt: 500 })
  play(hazel, { ...service, action: 'order', recipe: 'pumpkinBakery' })

  const paid = structuredClone(game)
  const resume = { ...service, recipe: 'pumpkinBakery', round: 1 }
  const prep = { type: 'kitchen', action: 'prep', index: 0, round: 1 }
  assert.equal(game.chest.pumpkin, 0)
  assert.throws(() => play(pip, { ...resume, recipe: 'soup' }), /changed/)
  play(pip, resume)
  assert.equal(game.kitchen.recipe, 'pumpkinBakery')
  assert.ok(game.kitchen.prep.input.includes('pumpkin'))
  assert.deepEqual(game.chest, paid.chest)
  assert.throws(() => play(hazel, prep), /changed/)
  assert.throws(() => play(hazel, resume), /changed/)

  applyMove(paid, prep, hazel.id, crew, 1000)
  assert.throws(() => applyMove(paid, resume, pip.id, crew, 1001), /changed/)
  assert.equal(paid.kitchen.plates[0].prepared, hazel.id)
})

test('prep can solve the next tray while a pal cooks without interrupting or replaying a pan', () => {
  const { game, play, move, cook } = kitchen()
  play(hazel, service)
  const first = game.kitchen.prep
  assert.throws(() => play(pip, move('send')), /changed/)
  const flip = move('flip', { index: 0, crossed: false })
  play(hazel, flip)
  assert.throws(() => play(pip, flip), /changed/)
  play(hazel, move('send'))
  assert.deepEqual(game.kitchen.pots.map(pot => pot.item), first.input.slice().reverse())
  assert.throws(() => play(pip, flip), /changed/)

  const stir = cook(0)
  play(hazel, move('flip', { index: 0, crossed: false }))
  assert.throws(() => play(hazel, move('send')), /changed/)
  assert.throws(() => play(pip, stir), /changed/)
  cook(1)
  play(hazel, move('send'))
  assert.throws(() => play(pip, stir), /changed/)
  assert.equal(game.kitchen.handoffs, 2)
  assert.equal(game.kitchen.gold, 2)
  assert.equal(game.kitchen.pots[0].attempts, 0)
})

test('misses are recoverable and an old timestamp cannot claim a gold beat', () => {
  const { game, play, move, connect } = kitchen()
  play(hazel, service)
  connect()
  play(hazel, move('send'))
  const pot = game.kitchen.pots[0]
  const first = move('stir', { index: 0, attempts: 0, at: pot.at })
  play(hazel, first)
  assert.equal(pot.misses, 1)
  assert.throws(() => play(pip, first), /changed/)
  const oldGold = pot.at + Math.round(pot.center * 2400)
  play(pip, { ...first, attempts: 1, at: oldGold }, pot.at + 4800 + 650)
  assert.equal(pot.misses, 2)
  play(hazel, { ...first, attempts: 2, at: oldGold })
  assert.equal(pot.done, true)
  assert.equal(game.kitchen.gold, 0)
  assert.equal(game.kitchen.handoffs, 0)
})

test('four courses survive a reload, reward shared precision once and keep the best score', () => {
  const { game, play, move, connect, cook } = kitchen()
  play(hazel, service)
  const supplies = { ...game.chest }
  const next = move('next', { perk: 'guide' })
  assert.throws(() => play(pip, next), /changed/)
  let last
  let beats = 0
  for (const [index, course] of courses.entries()) {
    if (index) {
      game.kitchen = JSON.parse(JSON.stringify(game.kitchen))
      assert.throws(() => play(pip, move('next', { perk: 'free' })), /invalid/)
      play(pip, move('next', { perk: index % 2 ? 'guide' : 'steady' }))
    }

    for (let tray = 0; tray < course.trays; tray++) {
      connect()
      const target = game.kitchen.prep.target
      play(hazel, move('send'))
      assert.deepEqual(game.kitchen.pots.map(pot => pot.item), target)
      for (let pan = 0; pan < course.lanes; pan++) {
        for (let i = 0; i < course.beats; i++) {
          assert.deepEqual(game.chest, supplies)
          last = cook(pan)
          beats++
        }
      }
    }
  }

  const completed = game.kitchen
  assert.equal(completed.gold, beats)
  assert.equal(completed.handoffs, beats)
  assert.equal(completed.stars, 3)
  assert.equal(game.chest.starfruit, supplies.starfruit + 1)
  assert.equal(game.chest.milk, supplies.milk + 2)
  assert.equal(game.chest.timber, supplies.timber + 3)
  assert.equal(game.album.find(memory => memory.event === 'kitchen').recipe, 'soup')
  assert.throws(() => play(pip, last), /changed/)
  play(hazel, { ...service, round: 1 })
  assert.throws(() => play(pip, last), /changed/)
  assert.equal(game.kitchen.best.soup, completed.score)
})
