const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const game = vm.runInNewContext(readFileSync(join(__dirname, '../src/port/sling.js'), 'utf8') + '\n;slingGame')

function finish(f) {
  for (let i = 0; i < 1200 && !f.done; i++) game.step(f)
  assert.ok(f.done, 'every flight must finish')
}

function flight(board, powers = []) {
  return game.flight({ fruit: [], baskets: [], ...board }, powers, 100, -110)
}

test('a dropped pumpkin falls independently and can score after the glider lands', () => {
  const berry = { x: 90, y: 160, kind: 1 }, pumpkin = { x: 130, y: 140, kind: 2 }
  const f = flight({ fruit: [pumpkin, berry], baskets: [
    { x: 245, y: 285, width: 54 }, { x: 260, y: 184, width: 50 },
  ] })
  while (f.x < 240 && !f.down) game.step(f)
  assert.equal(f.cargo.length, 2)
  assert.ok(game.drop(f))
  assert.equal(f.cargo[0], berry)
  assert.ok(!game.drop(f))
  while (!f.down) game.step(f)
  assert.ok(!f.done, 'the falling pumpkin still has a chance to land')
  finish(f)
  assert.ok(f.delivered.includes(pumpkin))
  assert.ok(f.delivered.includes(berry))
  assert.equal(f.points, 600, 'landing plus a successful drop doubles both fruit values')
})

test('weight changes the flight path and releasing the load lifts the glider', () => {
  const fly = kind => flight({ fruit: [{ x: 96, y: 158, kind }] })
  const heavy = fly(2), light = fly(1), freed = fly(2)
  assert.ok(!game.drop(freed))
  for (let i = 0; i < 150; i++) {
    if (i === 70) assert.ok(game.drop(freed))
    for (const f of [heavy, light, freed]) game.step(f)
  }
  assert.ok(heavy.y > light.y)
  assert.ok(freed.y < heavy.y)
  finish(freed)
  assert.equal(freed.points, 0)
})

test('only successful deliveries leave the course and score once', () => {
  const fruit = [{ x: 92, y: 160, kind: 1 }, { x: 144, y: 136, kind: 2 }]
  const route = [{ fruit, baskets: [{ x: 165, y: 255, width: 64 }] }]
  const r = game.start(route)
  game.launch(r, 100, -110)
  const f = r.flight
  while (f.x < 165 && !f.down) game.step(f)
  game.drop(f)
  finish(f)
  game.bank(r)
  assert.ok(r.score > 0)
  const points = r.score
  game.bank(r)
  assert.equal(r.score, points)
  assert.equal(r.board.fruit.length, 1)
  assert.equal(r.board.fruit[0], fruit[0])
  assert.equal(game.start(route).board.fruit.length, 2)
})

test('a magnet pickup can supply the second delivery of a Double Drop flight', () => {
  const board = {
    fruit: [{ x: 96, y: 158, kind: 2 }, { x: 167, y: 109, kind: 1 }],
    baskets: [{ x: 190, y: 254, width: 54 }, { x: 276, y: 255, width: 52 }],
  }
  const standard = flight(board, ['double']), boosted = flight(board, ['double', 'magnet'])
  for (const f of [standard, boosted]) {
    while (f.x < 190 && !f.down) game.step(f)
    assert.ok(game.drop(f))
    while (f.x < 276 && !f.down) game.step(f)
  }
  assert.ok(!game.drop(standard))
  assert.ok(game.drop(boosted))
  finish(boosted)
  assert.equal(boosted.delivered.length, 2)
  assert.equal(boosted.points, 300, 'dropping twice without a loaded landing earns base points')
})

test('a low flight can recover with a mushroom bounce or updraft', () => {
  const plain = flight({})
  const bounce = flight({ mushroom: { x: 265, y: 175 } })
  const breeze = flight({ wind: { x: 152, top: 95, bottom: 225, width: 45 } })
  for (const f of [plain, bounce, breeze]) {
    while (f.x < 330 && !f.down) game.step(f)
  }
  assert.ok(bounce.y < plain.y && bounce.vy < 0)
  assert.ok(breeze.y < plain.y && breeze.vy < plain.vy)
})

test('a run requires three flights per course, two distinct power picks and a clean replay', () => {
  const r = game.start()
  for (let i = 0; i < 3; i++) {
    assert.equal(r.powers.length, i)
    for (let j = 0; j < 3; j++) {
      assert.equal(r.phase, 'aim')
      game.launch(r, 110, -125)
      finish(r.flight)
      game.bank(r)
    }
    if (i === 2) break
    assert.equal(r.phase, 'choose')
    assert.ok(r.choices.every(id => !r.powers.includes(id)))
    game.choose(r, r.choices[0])
  }
  assert.equal(r.phase, 'result')
  const replay = game.start(r.route)
  assert.equal(replay.powers.length, 0)
  assert.equal(replay.score, 0)
})
