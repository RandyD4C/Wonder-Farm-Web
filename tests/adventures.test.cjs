const { test } = require('node:test')
const assert = require('node:assert/strict')
const { baseline, verify } = require('../server/authority.cjs')
const { game } = require('../server/game.cjs')

const start = Date.UTC(2026, 11, 20, 15, 58)
function fairWin(rules, course = 0) {
  const fair = rules.pastureFair
  assert.ok(fair.start(course, 0))
  const { cards } = fair.state.round
  for (const face of new Set(cards)) {
    fair.flip(cards.indexOf(face))
    fair.flip(cards.lastIndexOf(face))
  }
  assert.equal(fair.state.result.won, true)
  rules.manor.sync()
}

test('the first clear of a new meadow still pays after three repeat bonuses across activities', () => {
  const state = baseline(null, null, start, -480)
  const rules = game(state)
  const farm = state.farm, initialFeed = farm.barn.feed
  fairWin(rules)
  assert.equal(farm.manor.xp, 60)
  assert.equal(farm.bag[5], 1)
  rules.createFishery(farm)
  const hunt = rules.createExpedition(farm, () => 0)
  hunt.visit(0)
  hunt.dig(0)
  rules.manor.sync()
  assert.equal(farm.bag[5], 2)
  const xp = farm.manor.xp
  fairWin(rules)
  fairWin(rules)
  hunt.visit(0, true)
  hunt.dig(0)
  rules.manor.sync()
  assert.equal(farm.bag[3], 1)
  assert.equal(farm.manor.xp, xp + 36)
  const restored = game(state)
  fairWin(restored)
  assert.equal(farm.manor.xp, xp + 36)
  assert.equal(farm.barn.feed, initialFeed + 4)
  fairWin(restored, 1)
  assert.equal(farm.bag[5], 3)
  assert.equal(farm.manor.xp, xp + 96)
  state.last += 120000 // Midnight at the farm, still the same UTC day.
  fairWin(restored)
  assert.equal(farm.manor.xp, xp + 108)
  assert.equal(farm.barn.feed, initialFeed + 6)
})

test('a claimed adventure reward needs the matching verified win', () => {
  const state = baseline(null, null, start)
  const progress = structuredClone(state.farm)
  const profile = { name: 'Mochi', avatar: 3, best: null, album: [0, 0, 0, 0] }
  progress.adventures = { clears: 1, repeats: 0, day: 20261220, paid: 0 }
  assert.throws(() => verify(state, { progress, profile }, start), /unverified/)
})

test('a Sling clear requires all nine real launches and deliveries, not a submitted score', () => {
  const initial = baseline(null, null, start)
  const state = structuredClone(initial)
  const { slingGame: sling, manor, adventureLoot } = game(state)
  const run = sling.seeded(52)
  for (let i = 0; i < 9; i++) {
    if (run.phase === 'choose') sling.choose(run, run.choices[0])
    sling.launch(run, 112, -130)
    const f = run.flight
    while (!f.done) {
      if (f.x > f.board.baskets[0].x) sling.drop(f)
      sling.step(f)
    }
    sling.bank(run)
  }
  assert.ok(run.delivered >= 3)
  adventureLoot.grant(state.farm, 'sling')
  manor.sync()
  const profile = { name: 'Mochi', avatar: 3, best: null, album: [0, 0, 0, 0] }
  const when = start + 90000
  const send = (inputs, at = when) => verify(structuredClone(initial), {
    progress: state.farm, profile, actions: [[at, 'sling', run.seed, run.powers, inputs]],
  }, at)
  assert.throws(() => send(run.flights.slice(1)), /unverified/)
  assert.throws(() => send(run.flights, start + 1000), /unverified/)
  assert.throws(() => send(Array(9).fill([64, -12])), /unverified/)
  assert.throws(() => send([[112,-130,0], ...run.flights.slice(1)]), /unverified/)
  send(run.flights)
})
