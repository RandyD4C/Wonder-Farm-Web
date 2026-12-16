const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const sources = ['state', 'scene', 'construction', 'combat', 'invasion'].map((name) =>
  readFileSync(join(__dirname, '../src/town', name + '.js'), 'utf8'),
)
const script = new vm.Script([...sources, '({ invasion, tReady })'].join('\n;'))

function town(s, clock = Date) {
  return script.runInNewContext({
    s,
    Date: clock,
    location: { hash: '#town' },
    performance,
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
