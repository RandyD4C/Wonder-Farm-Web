const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const scripts = ['heist-grid', 'heist-levels', 'heist-ranch', 'heist'].map(name =>
  readFileSync(join(__dirname, '../src/town/' + name + '.js'), 'utf8'))
const game = vm.runInNewContext(scripts.join('\n') + '\n;heistGame')
const progress = new vm.Script(['core/adventures', 'town/heist-progress'].map(name =>
  readFileSync(join(__dirname, '../src/' + name + '.js'), 'utf8')).join('\n') + '\n;heistProgress')
const { baseline, verify } = require('../server/authority.cjs')

function verifyWin(h) {
  const now = Date.now()
  const actions = []
  const s = { cash: 160, records: [], plots: [], bag: [3, 2, 1, 0, 0, 0] }
  const ranks = progress.runInNewContext({
    s, staleBook: false, olderJournal: () => false, bookState: { revision: 0 }, save() {},
    farmCloud: { record: (...args) => actions.push([now, ...args]) },
    journeyRewards: { today: () => {
      const d = new Date(now)
      return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()
    } },
  })
  assert.ok(ranks.win(h))
  const profile = { name: 'Robin', avatar: 0, album: [0, 0, 0, 0], best: null, heist: s.heist }
  const command = structuredClone({ progress: s, profile, actions })
  const start = () => baseline(null, null, now - 180000)
  const actual = start()
  assert.deepEqual(verify(actual, command, now).heist, command.profile.heist)
  assert.equal(actual.farm.manor.xp, 60)
  assert.equal(actual.farm.bag[5], 1)
  assert.equal(ranks.win(h), false, 'reopening the same victory is not a rematch')
  assert.equal(s.bag[5], 1)
  assert.throws(() => verify(baseline(null, null, now), command, now), /unverified/)
  const skipped = structuredClone(command)
  skipped.actions[0][3] = 3
  skipped.profile.heist[h.place] = 3
  assert.throws(() => verify(start(), skipped, now), /unverified/)
  const truncated = structuredClone(command)
  truncated.actions[0][4].at(-1).pop()
  assert.throws(() => verify(start(), truncated, now), /unverified/)
}

test('each job unlocks cleared levels and its next challenge, and a replay never replaces a best', () => {
  const s = { heist: { bakery: 27, ranch: 0 } }
  const saves = []
  const ranks = progress.runInNewContext({
    s, staleBook: false, olderJournal: () => false, bookState: { revision: 0 },
    save: () => saves.push({ ...s.heist }),
  })
  for (let n = 1; n <= 28; n++) assert.ok(ranks.canPlay('bakery', n))
  for (const n of [0, -1, 2.5, 29, Infinity]) assert.ok(!ranks.canPlay('bakery', n))
  assert.ok(ranks.canPlay('ranch', 1))
  assert.ok(!ranks.canPlay('ranch', 2))
  ranks.update({ bakery: 3 })
  assert.deepEqual(saves, [])
  assert.equal(s.heist.bakery, 27)
  ranks.update({ ranch: 1 })
  assert.deepEqual(saves, [{ bakery: 27, ranch: 1 }])
  assert.ok(ranks.canPlay('ranch', 2))
  assert.ok(!ranks.canPlay('ranch', 3))
})

function walk(h, tile) {
  game.go(h, tile)
  for (let i = 0; i < 250 && (h.path.length || h.player.left) && h.phase === 'play'; i++) game.step(h)
}

function wait(h, seconds) {
  for (let i = 0; i < seconds * game.hz; i++) game.step(h)
}

test('releasing a direction stops between tiles, including in a helper recording', () => {
  for (const place of ['bakery', 'ranch']) {
    const h = game.start(1, place)
    const start = h.player.x
    game.step(h, { x: 1, y: 0 })
    const stop = h.player.x
    assert.ok(stop > start && stop < start + 1)
    wait(h, .5)
    assert.equal(h.player.x, stop)
    game.park(h)
    game.next(h)
    assert.equal(game.echoes(h, game.hz)[0].x, stop)
  }
})

test('all eight directions cover the same distance in open space', () => {
  for (const x of [-1, 0, 1]) {
    for (const y of [-1, 0, 1]) {
      if (!x && !y) continue
      const h = game.start(1, 'ranch')
      for (let i = 0; i < 6; i++) game.step(h, { x, y })
      const dx = h.player.x - h.map.spawn.x, dy = h.player.y - h.map.spawn.y
      assert.equal(Math.sign(dx), x)
      assert.equal(Math.sign(dy), y)
      assert.ok(Math.abs(Math.hypot(dx, dy) - 1) < 1e-8)
    }
  }
})

test('steering interrupts a tap mid-step and a new tap can walk from the exact stop', () => {
  const h = game.start()
  game.go(h, h.map.plate)
  game.step(h)
  const { x, y } = h.player
  game.step(h, { x: -1, y: 0 })
  assert.ok(h.player.x < x)
  assert.equal(h.player.y, y)
  const stop = h.player.x
  wait(h, .5)
  assert.equal(h.player.x, stop)
  assert.equal(h.player.y, y)
  walk(h, h.map.plate)
  assert.equal(game.action(h), 'stay')
})

test('pushing diagonally against the locked kitchen slides along it without opening it', () => {
  const h = game.start()
  h.dog.stun = 3 * game.hz
  for (let i = 0; i < 30; i++) game.step(h, { x: 1, y: 0 })
  const edge = h.player.x
  assert.ok(edge >= 6 && edge < 6.5)
  assert.ok(!h.open)
  for (let i = 0; i < 10; i++) game.step(h, { x: 1, y: -1 })
  assert.equal(h.player.x, edge)
  assert.ok(h.player.y < h.map.gate - 1)
  assert.ok(!h.open)
})

test('a level is reproducible across runs and still playable far beyond the original maps', () => {
  for (const place of ['bakery', 'ranch']) {
    for (const level of [1, 2, 8, 27, 101, 1001, 9000007]) {
      const h = game.start(level, place)
      const initial = structuredClone(h.map)
      const plate = h.map.plate || h.map.plates[0]
      walk(h, plate)
      wait(h, 1)
      assert.equal(h.phase, 'play', place + ' ' + level)
      assert.equal(game.action(h), 'stay', place + ' ' + level)
      game.use(h)
      game.next(h)
      assert.deepEqual(structuredClone(h.map), initial)
      assert.deepEqual(structuredClone(game.start(level, place).map), initial)
      const { level: current, ...layout } = initial
      const { level: later, ...next } = structuredClone(game.start(level + 1, place).map)
      assert.notDeepEqual(next, layout)
    }
  }
})

test('a chicken left on the plate repeats its walk, holds the gate and can be undone', () => {
  const h = game.start()
  wait(h, 25)
  assert.equal(h.phase, 'ready')
  assert.ok(!game.go(h, h.map.pie))
  walk(h, h.map.plate)
  assert.ok(h.open)
  game.use(h)
  game.next(h)
  assert.ok(!h.open)
  game.cluck(h)
  game.step(h)
  assert.ok(!h.open)
  wait(h, 2)
  assert.ok(h.open)
  game.park(h)
  game.undo(h)
  assert.equal(h.records.length, 1)
  game.undo(h)
  assert.equal(h.records.length, 0)
  assert.ok(!game.go(h, h.map.pie))
})

test('each chicken gets thirty seconds and undo gives back the fifth attempt', () => {
  const h = game.start()
  for (let i = 0; i < 5; i++) {
    walk(h, h.map.plate)
    while (h.phase === 'play' && h.tick < 30 * game.hz - 1) game.step(h)
    assert.equal(h.phase, 'play')
    game.step(h)
    assert.equal(h.reason, 'timeout')
    if (i < 4) game.next(h)
  }
  assert.equal(h.phase, 'lost')
  game.undo(h)
  assert.equal(h.phase, 'ready')
  assert.equal(h.records.length, 4)
})

test('a cluck lures the dog again on the next attempt, even after a capture', () => {
  const h = game.start()
  game.cluck(h)
  wait(h, 4)
  assert.equal(h.reason, 'dog')
  game.next(h)
  walk(h, h.map.plate)
  wait(h, 2)
  assert.equal(h.phase, 'play')
  assert.ok(h.dog.stun > 0)
})

test('a tap across the gate can start the next attempt while a helper is still walking to the plate', () => {
  const h = game.start()
  h.map.dog = { x: 6, y: 9 }
  walk(h, h.map.plate)
  game.use(h)
  game.next(h)
  assert.ok(game.go(h, h.map.pie))
  wait(h, 1.5)
  assert.ok(h.open)
  assert.ok(h.player.x > 7)
})

test('the dog recovers from a parked decoy and can leave it behind', () => {
  const h = game.start()
  walk(h, h.map.plate)
  game.cluck(h)
  game.use(h)
  game.next(h)
  walk(h, h.map.hide[0])
  game.use(h)
  wait(h, 3)
  assert.ok(h.dog.stun > 0)
  wait(h, 4)
  assert.equal(h.dog.stun, 0)
  assert.ok(Math.hypot(h.dog.x - h.map.plate.x, h.dog.y - h.map.plate.y) > 1)
})

function raidBakery(helpers) {
  const h = game.start()
  // A touch on the decorative border is a failed route, not a game move.
  assert.equal(game.go(h, { x: 0, y: 0 }), false)
  for (let i = 0; i < helpers; i++) postHelper(h, h.map.plate)
  game.cluck(h)
  wait(h, 2)
  game.next(h)
  walk(h, { x: 2, y: 4 })
  wait(h, 1)
  walk(h, h.map.milk)
  game.use(h)
  walk(h, h.map.pie)
  game.use(h)
  wait(h, .5)
  assert.ok(h.baker.slipped && h.baker.stun > 0)
  walk(h, h.map.exit)
  return h
}

test('a helper, a decoy and spilled milk let the thief take the pie past the baker and escape', () => {
  const h = raidBakery(1)
  assert.equal(h.phase, 'won')
  verifyWin(h)
  assert.ok(h.frames.at(-1).player.pie)
  assert.ok(!h.frames[0].player.pie, 'the replay starts empty-handed')
})

test('the winning chicken counts toward stars, but a rematch cannot lower a best rating', () => {
  const s = { heist: { bakery: 12, ranch: 1 }, bag: [0,0,0,0,0,0] }
  let saved, writes = 0
  const book = () => progress.runInNewContext({
    s: saved || s, staleBook: false, olderJournal: () => false, bookState: { revision: 0 },
    journeyRewards: { today: () => 20261220 },
    save: () => { saved = structuredClone(s); writes++ },
  })
  const scores = book()
  assert.equal(scores.bestStars('bakery', 1), 0)
  for (const [helpers, expected] of [[3, 1], [2, 2], [1, 3]]) {
    const h = raidBakery(helpers)
    assert.equal(h.stars, expected)
    scores.win(h)
    assert.equal(book().bestStars('bakery', 1), expected)
  }
  scores.win(raidBakery(2))
  scores.win(raidBakery(1))
  assert.equal(writes, 3)
  assert.equal(book().bestStars('bakery', 1), 3)
  assert.equal(book().bestStars('bakery', 2), 0)
  assert.equal(book().bestStars('ranch', 1), 0)
  assert.deepEqual(saved.heist, { bakery: 12, ranch: 1 })
})

function postHelper(h, plate) {
  walk(h, plate)
  game.use(h)
  assert.equal(h.reason, 'stay')
  game.next(h)
}

test('ranch switches are held only while occupied and undo removes a helper', () => {
  const h = game.start(1, 'ranch')
  const [left, right] = h.map.plates
  postHelper(h, left)
  walk(h, right)
  wait(h, .3)
  assert.ok(h.held.every(Boolean))
  walk(h, h.map.spawn)
  assert.ok(h.held[0] && !h.held[1])
  game.park(h)
  game.undo(h)
  game.undo(h)
  walk(h, right)
  wait(h, .3)
  assert.ok(!h.held[0] && h.held[1])
})

test('a helper opens a pen again on cue, but an uncalled cow will not escape on its own', () => {
  const h = game.start(1, 'ranch')
  walk(h, h.map.pens[1])
  game.use(h)
  game.step(h)
  assert.ok(h.cows[1].charging)
  game.park(h)
  game.next(h)
  walk(h, h.map.plates[0])
  assert.ok(!h.cows[1].free)
  wait(h, 2)
  assert.ok(h.cows[1].free)
  assert.equal(h.cows[1].leader, 0)
  assert.ok(!h.cows[1].escaped)
  assert.ok(h.cows[1].y > h.map.pens[1].y)
})

test('generated ranches give both switch runners time to stop and choose Stay', () => {
  for (let id = 1; id <= 150; id++) {
    for (const side of [0, 1]) {
      const h = game.start(id, 'ranch')
      walk(h, h.map.plates[side])
      wait(h, 1)
      game.use(h)
      assert.equal(h.reason, 'stay', `ranch ${id}, switch ${side}`)
    }
  }
})

test('ringing near a cow recruits it, while a distant bell only draws the dogs', () => {
  const h = game.start(1, 'ranch')
  walk(h, h.map.pens[1])
  game.use(h)
  wait(h, 1)
  game.park(h)
  game.next(h)
  walk(h, h.map.plates[0])
  wait(h, 1)
  game.cluck(h)
  game.step(h)
  assert.equal(h.cows[1].leader, 0)
  assert.ok(h.dogs.some(dog => dog.alert))
  walk(h, h.map.spawn)
  game.cluck(h)
  game.step(h)
  assert.equal(h.cows[1].leader, h.player.id)
})

test('both helpers cannot let one cow slip out before the last pen opens', () => {
  const h = game.start(1, 'ranch')
  for (const plate of h.map.plates) postHelper(h, plate)
  walk(h, h.map.pens[1])
  game.use(h)
  game.cluck(h)
  wait(h, .4)
  walk(h, h.map.exit)
  wait(h, 1)
  assert.ok(h.held.every(Boolean))
  assert.ok(h.cows[1].leader)
  assert.equal(h.rescued, 0)
})

test('a stampede knocks down a dog and the recording can call the cow again', () => {
  const h = game.start(1, 'ranch')
  walk(h, h.map.pens[1])
  game.use(h)
  game.cluck(h)
  while (h.phase === 'play' && !h.dogs.some(d => d.stun)) game.step(h)
  assert.ok(h.dogs.some(d => d.stun && d.tumbled != null))
  game.park(h)
  game.next(h)
  walk(h, h.map.plates[0])
  wait(h, 1)
  assert.equal(h.cows[1].leader, 1)
  walk(h, h.map.spawn)
  game.cluck(h)
  game.step(h)
  assert.equal(h.cows[1].leader, 2)
})

test('rewinding immediately after opening and ringing keeps both actions for the next chicken', () => {
  const h = game.start(1, 'ranch')
  walk(h, h.map.pens[1])
  game.use(h)
  game.cluck(h)
  game.park(h)
  game.next(h)
  walk(h, h.map.plates[0])
  wait(h, .5)
  assert.ok(h.cows[1].free)
  assert.equal(h.cows[1].leader, 1)
})

test('a herd can cross a generated ranch in five turns, with cows leaving one by one', () => {
  for (const level of [1, 2, 3, 4, 5, 6, 18, 112, 1048]) {
    const h = game.start(level, 'ranch')
    for (const plate of h.map.plates) postHelper(h, plate)
    for (let turn = 3; turn <= 5; turn++) {
      for (const pen of h.map.pens) {
        walk(h, pen)
        if (game.action(h) === 'release') {
          game.use(h)
          game.step(h)
        }
        wait(h, .2)
        game.cluck(h)
        wait(h, .3)
      }
      walk(h, h.map.exit)
      wait(h, 30)
      if (h.phase !== 'next') break
      game.next(h)
    }
    assert.equal(h.phase, 'won', 'ranch ' + level)
    if (level === 1) verifyWin(h)
    assert.ok(h.frames.some(f => f.rescued === 1))
    assert.ok(h.frames.some(f => f.rescued === 2))
    const last = h.frames.at(-1)
    assert.equal(last.rescued, 3)
    for (const cow of last.cows) {
      assert.equal(cow.x, h.map.exit.x)
      assert.ok(cow.y > h.map.exit.y)
    }
  }
})
