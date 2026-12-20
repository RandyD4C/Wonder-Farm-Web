const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const sources = ['state', 'scene', 'animation', 'construction', 'combat', 'invasion'].map((name) =>
  readFileSync(join(__dirname, '../src/town', name + '.js'), 'utf8'),
)
const rewards = readFileSync(join(__dirname, '../src/core/adventures.js'), 'utf8')
const script = new vm.Script([rewards, ...sources, '({ invasion, tReady, townParade })'].join('\n;'))

function town(s, clock = Date, farmClub, random = Math.random) {
  s.bag ??= Array(6).fill(0)
  return script.runInNewContext({
    journeyRewards: { today: () => 20261220 },
    s,
    farmClub,
    Date: clock,
    Math: Object.assign(Object.create(Math), { random }),
    location: { hash: '#town' },
    performance,
    motionPreference: { matches: false },
    mod: (x, n) => ((x % n) + n) % n,
    bookState: { revision: 0 },
    staleBook: false,
    olderJournal: () => false,
    chime() {},
    refresh() {},
    save() {},
  })
}

test('a missed UFO pauses production until a paid rebuild, including across a save', () => {
  let now = 5000
  const clock = { now: () => now }
  const grid = Array(144).fill(null)
  grid[41] = { k: 'mill', run: { start: 1000, end: 11000, v: 80 } }
  grid[52] = { k: 'hall' }
  grid[65] = { k: 'wheat' }
  grid[89] = { k: 'station' }
  const game = { town: { grid }, cash: 100 }
  const { invasion } = town(game, clock)
  invasion.advance(40000)
  invasion.advance(29000)
  const copy = JSON.parse(JSON.stringify(game))
  const { invasion: resumed, tReady } = town(copy, clock)
  resumed.advance(999)
  assert.equal(copy.town.grid[41].k, 'mill')
  resumed.advance(1)
  assert.deepEqual([...resumed.ruins()], [41])
  assert.ok(!tReady(copy.town.grid[41]))
  resumed.rebuild(41)
  assert.equal(copy.cash, 100)
  assert.equal(copy.town.grid[41].k, 'ruin')
  now += 90000
  copy.cash = 200
  resumed.rebuild(41)
  resumed.rebuild(41)
  assert.equal(copy.cash, 95)
  assert.equal(copy.town.grid[41].k, 'mill')
  assert.ok(!tReady(copy.town.grid[41]))
  now += 6000
  assert.ok(tReady(copy.town.grid[41]))
  assert.equal(copy.town.grid[41].run.v, 80)
})

test('a recruit stays unlocked without replacing the saved squad or charging twice', () => {
  const game = { cash: 3000 }
  const { invasion } = town(game)
  invasion.deploy(['farmer'])
  invasion.recruit('beekeeper')
  const copy = JSON.parse(JSON.stringify(game))
  const { invasion: resumed } = town(copy)
  resumed.recruit('beekeeper')
  assert.equal(copy.cash, 1800)
  assert.deepEqual([...resumed.state.squad], ['farmer'])
  resumed.advance(40000)
  resumed.deploy(['beekeeper', 'farmer'])
  assert.equal(resumed.state.battle.team[0].id, 'beekeeper')
})

test('an existing town keeps its lineup and can field the new free defenders without spending coins', () => {
  const defense = {
    remaining: 1000,
    unlocked: ['villager', 'farmer', 'cow', 'chicken', 'astronomer'],
    squad: ['astronomer', 'cow'],
  }
  const game = { town: { defense }, cash: 0 }
  const { invasion } = town(game)
  invasion.advance(1000)
  invasion.recruit('knight')
  invasion.deploy(['knight'])
  assert.ok(invasion.state.alert)
  assert.deepEqual(invasion.state.squad, ['astronomer', 'cow'])
  const squad = ['sheep', 'cat', 'archer', 'baker']
  invasion.deploy(squad)
  assert.deepEqual(Array.from(invasion.state.battle.team, (unit) => unit.id), squad)
  assert.equal(game.cash, 0)
})

test('pedestrians run for cover, stay inside through battle and return when the report closes', () => {
  const { invasion, townParade } = town({ cash: 0 })
  let time = 0
  function street() {
    const actors = []
    townParade(actors, time)
    time += 0.05
    return actors.filter((actor) => !actor.car)
  }
  const walkers = street()
  assert.ok(walkers.length)
  invasion.practice()
  assert.ok(street().some((person) => person.running))
  while (time < 3) street()
  assert.equal(street().length, 0)
  invasion.deploy(invasion.state.squad)
  assert.equal(street().length, 0)
  invasion.finish()
  assert.equal(street().length, 0)
  invasion.state.report = null
  while (time < 6) street()
  assert.equal(street().length, walkers.length)
})

test('a second practice while residents are still coming out shows a fresh rush for shelter', () => {
  const { invasion, townParade } = town({ cash: 0 })
  let t = 0
  function pedestrians() {
    const actors = []
    townParade(actors, t)
    t += 0.05
    return actors.filter((actor) => !actor.car)
  }
  const count = pedestrians().length
  invasion.practice()
  while (t < 3) pedestrians()
  invasion.finish()
  pedestrians()
  invasion.state.report = null
  pedestrians()
  invasion.practice()
  const runners = pedestrians()
  assert.equal(runners.length, count)
  assert.ok(runners.every((actor) => actor.running))
  while (t < 4.5) pedestrians()
  assert.ok(pedestrians().some((actor) => actor.running))
  while (t < 6.5) pedestrians()
  assert.equal(pedestrians().length, 0)
})

test('a completed defense pays once and protects the entire town', () => {
  const game = { cash: 45 }
  const { invasion } = town(game)
  invasion.advance(40000)
  invasion.deploy(['villager'])
  for (const enemy of invasion.state.battle.enemies) enemy.hp = 0
  invasion.finish()
  const copy = JSON.parse(JSON.stringify(game))
  const { invasion: resumed } = town(copy)
  resumed.finish()
  assert.equal(copy.cash, 495)
  assert.equal(resumed.ruins().length, 0)
})

test('only surviving winners celebrate, while the saved squad keeps its fallen defenders', () => {
  const { invasion } = town({ cash: 0 })
  const squad = ['baker', 'sheep', 'cat']
  invasion.advance(40000)
  invasion.deploy(squad)
  const { battle } = invasion.state
  battle.team[0].hp = 1
  battle.team[1].hp = 0
  for (const enemy of battle.enemies) enemy.hp = 0
  assert.deepEqual([...invasion.finish()], ['baker', 'cat'])
  assert.deepEqual([...invasion.state.squad], squad)

  invasion.state.report = null
  invasion.practice()
  invasion.deploy(['villager'])
  const [first, second, third, leader] = invasion.state.battle.enemies
  first.hp = third.hp = 0
  assert.deepEqual([...invasion.finish()], [second.id, leader.id])
})

test('practice and real UFOs bring different crews with one leader, fixed from arrival through reload', () => {
  const leaders = ['captain', 'regent', 'titan']
  let game = { cash: 0 }
  let previous = []
  // Force a repeat draw, then sample the opposite end of the pool.
  for (const roll of [0, 0, 0.999]) {
    const { invasion } = town(game, Date, null, () => roll)
    if (previous.length) invasion.advance(invasion.state.remaining)
    else invasion.practice()
    const crew = invasion.state.lineup
    assert.ok(crew, 'The player can see the approaching crew before deploying')
    assert.equal(crew.length, 4)
    assert.equal(new Set(crew).size, 4)
    assert.equal(crew.filter((id) => leaders.includes(id)).length, 1)
    assert.ok(crew.some((id) => !previous.includes(id)))
    previous = [...crew]
    game = JSON.parse(JSON.stringify(game))
    const { invasion: resumed } = town(game, Date, null, () => 0.5)
    resumed.deploy(['cow'])
    assert.deepEqual(Array.from(resumed.state.battle.enemies, (unit) => unit.id), previous)
    resumed.finish()
    resumed.state.report = null
  }
})

test('a practice win across a save preserves the original squad, wait and rewards for the next real raid', () => {
  const game = { cash: 45 }
  let xp = 0
  const pass = { gain(points) { xp += points } }
  const { invasion } = town(game, Date, pass)
  invasion.deploy(['cow', 'chicken'])
  invasion.advance(12000)
  const wait = invasion.state.remaining
  invasion.practice()
  invasion.deploy(['farmer'])
  const copy = JSON.parse(JSON.stringify(game))
  const { invasion: resumed } = town(copy, Date, pass)
  const { state } = resumed
  assert.deepEqual(state.battle.team.map((unit) => unit.id), ['farmer'])
  for (const enemy of state.battle.enemies) enemy.hp = 0
  resumed.finish()
  assert.equal(state.report.result, 'win')
  assert.equal(copy.cash, 45)
  assert.equal(copy.bag[5], 0)
  assert.equal(xp, 0)
  assert.deepEqual(state.squad, ['cow', 'chicken'])

  state.report = null
  resumed.advance(wait - 1)
  assert.equal(state.alert, false)
  resumed.advance(1)
  assert.equal(state.alert, true)
  assert.equal(resumed.practice(), false)
  resumed.deploy(state.squad)
  for (const enemy of state.battle.enemies) enemy.hp = 0
  resumed.finish()
  assert.equal(copy.cash, 495)
  assert.equal(copy.bag[5], 1)
  assert.equal(xp, 60)
})

test('practice timeout and retreat spare the town, but the next unanswered real UFO damages it', () => {
  for (const retreat of [false, true]) {
    const game = { cash: 100 }
    const { invasion } = town(game)
    const wait = invasion.state.remaining
    invasion.practice(['cow'])
    invasion.advance(29000)
    const copy = JSON.parse(JSON.stringify(game))
    const { invasion: resumed } = town(copy)
    resumed.advance(999)
    assert.equal(resumed.state.alert, true)
    if (retreat) {
      resumed.deploy(['cow'])
      resumed.finish()
    } else resumed.advance(1)
    assert.equal(resumed.state.report.result, retreat ? 'loss' : 'missed')
    assert.equal(resumed.ruins().length, 0)
    assert.equal(copy.cash, 100)

    resumed.state.report = null
    resumed.advance(wait)
    resumed.advance(30000)
    assert.ok(resumed.ruins().length > 0)
  }
})
