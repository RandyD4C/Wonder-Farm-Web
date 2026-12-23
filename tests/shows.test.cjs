const { test } = require('node:test')
const assert = require('node:assert/strict')
const { baseline, verify } = require('../server/authority.cjs')
const { game } = require('../server/game.cjs')
const { fields } = require('../server/fields.cjs')
const { goods } = require('../server/goods.cjs')
const { timing } = require('../server/timing.cjs')

const now = Date.UTC(2026, 11, 22, 8)
const profile = { name: 'Lin', avatar: 1, best: null, album: [0, 0, 0, 0] }
function play(state) {
  const rules = game(state)
  const { farm } = state
  const time = timing(state, now)
  const actions = { ...goods(state, rules, time), ...fields(state, rules, time) }
  function grow(n, region = 0) {
    const i = rules.fieldsIn(region).find(i => !farm.plots[i])
    farm.plots[i] = { ...rules.plant(n), region, g: 1, kind: 0, value: rules.crops[n][3] }
    return i
  }
  return { farm, actions, grow, rules, shows: rules.islandShows }
}

function estate() {
  const state = baseline(null, null, now)
  const { farm } = state
  farm.land = 64
  farm.zones.fill(true)
  farm.plots.fill(null)
  farm.port.contracts[4] = 40
  farm.port.festivalSteps = 36
  farm.cash = 500000
  game(state).manor.sync()
  return state
}

test('a voluntary picking order ignores other crops and counts both stored and sold harvests once', () => {
  const state = baseline(null, null, now)
  const { actions, farm, grow, shows } = play(state)
  farm.plots.fill(null)
  const cash = farm.cash
  assert.throws(() => actions.pickOrder(1), /unverified/)
  actions.pickOrder(0)
  assert.throws(() => actions.pickOrder(0), /unverified/)
  const [first, second, third] = shows.progress().picks
  actions.harvest(grow(second.n), true)
  assert.equal(shows.progress().picked, 0)
  actions.harvest(grow(first.n), false)
  assert.ok(farm.cash > cash)
  actions.harvest(grow(third.n), true)
  const resumed = play(structuredClone(state))
  assert.equal(resumed.shows.progress().picked, 1)
  resumed.actions.harvest(resumed.grow(second.n), true)
  resumed.actions.harvest(resumed.grow(third.n), true)
  assert.equal(resumed.shows.progress(), null)
  assert.equal(resumed.farm.port.stamps, 2)
  assert.equal(resumed.farm.port.store.length, 4)
  resumed.actions.pickOrder(0)
  assert.notDeepEqual(resumed.shows.progress().picks, [first, second, third])
  resumed.actions.cancelPicking()
  assert.equal(resumed.farm.port.stamps, 2)
})

test('a sponsor pays a checked price once after all gates and keeps unfinished work on reload', () => {
  const state = estate()
  const { farm, actions, shows, grow } = play(state)
  farm.port.festivalSteps = 35
  assert.throws(() => actions.sponsor(0, 18000), /unverified/)
  farm.port.festivalSteps = 36
  farm.cash = 17999
  assert.throws(() => actions.sponsor(0, 18000), /unverified/)
  farm.cash++
  assert.throws(() => actions.sponsor(0, 0), /unverified/)
  assert.throws(() => actions.sponsor(1, 18000), /unverified/)
  actions.sponsor(0, 18000)
  assert.equal(farm.cash, 0)
  assert.throws(() => actions.sponsor(0, 18000), /unverified/)
  assert.throws(() => actions.cancelPicking(), /unverified/)
  assert.throws(() => actions.pickOrder(0), /unverified/)
  const { picks } = shows.progress()
  actions.harvest(grow(picks[0].n, 1), true)
  assert.equal(shows.progress().picked, 0)
  for (const { n, region } of picks) actions.harvest(grow(n, region), true)
  const copy = play(structuredClone(state))
  assert.equal(copy.shows.progress().picked, picks.length)
  assert.equal(copy.shows.kites().length, 0)
  assert.throws(() => copy.actions.flyKite(0, 0), /unverified/)
})

test('the server replays a complete sponsored show and rejects unearned kites or altered progress', () => {
  const state = estate()
  const { farm, actions, grow, rules, shows } = play(state)
  const plots = [grow(0), grow(1), grow(2)]
  const previous = structuredClone(state)
  const log = []
  function perform(name, ...args) {
    actions[name](...args)
    rules.manor.sync()
    log.push([now, name, ...args])
  }
  perform('sponsor', 0, 18000)
  for (const i of plots) perform('harvest', i, true)
  const fruit = farm.port.store
  perform('serve', shows.special().ticket, [fruit[0].id, fruit[2].id], 0)
  assert.equal(shows.flying(0), 0)
  perform('flyKite', 2, 0)
  assert.equal(shows.flying(2), 0)
  const record = { ...profile, album: [3, 0, 0, 0], best: { n: 2, w: 1, k: 0, r: 0 } }
  verify(previous, { profile: record, progress: farm, actions: log }, now)
  for (const cheat of [
    e => e.kites.push(1), e => { e.flying[1] = 4 }, e => { e.harvests++ },
  ]) {
    const copy = structuredClone(farm)
    cheat(copy.port.events)
    assert.throws(() => verify(structuredClone(previous), { profile: record, progress: copy }, now), /unverified/)
  }
})

test('each host can use its harvest for the menu, or cook first, without losing earlier rewards', () => {
  const state = estate()
  const { farm, actions, grow, shows } = play(state)
  const seen = new Set()
  for (let turn = 0; turn < 8; turn++) {
    const { price, host, picks } = shows.show()
    assert.equal(host, turn % 4)
    const sequence = picks.map(q => q.region + '/' + q.n).join('-')
    assert.ok(!seen.has(sequence))
    seen.add(sequence)
    actions.sponsor(turn, price)
    const { ticket, target } = shows.special()
    const pair = [picks[0], picks.at(-1)]
    const style = target - pair.reduce((sum, q) => sum + shows.sweetness(q.n), 0)
    const harvest = () => {
      for (const q of picks) actions.harvest(grow(q.n, q.region), true)
    }
    if (turn % 2) {
      const ids = pair.map(({ n, region }) => {
        const id = farm.port.serial++
        farm.port.store.push({ id, n, region, v: 110 })
        return id
      })
      actions.serve(ticket, ids, style)
      assert.equal(shows.kites().length, turn)
      harvest()
    } else {
      const start = farm.port.store.length
      harvest()
      const ids = [farm.port.store[start].id, farm.port.store.at(-1).id]
      actions.serve(ticket, ids, style)
    }
    assert.equal(shows.progress(), null)
    assert.equal(shows.kites().length, turn + 1)
    assert.equal(shows.flying(host), turn)
  }
  const resumed = play(structuredClone(state))
  resumed.actions.flyKite(3, 0)
  assert.equal(resumed.shows.flying(3), 0)
  resumed.actions.flyKite(3, -1)
  assert.equal(resumed.shows.kites().length, 8)
  assert.equal(resumed.shows.flying(3), -1)
})

test('a return show asks for the guest harvest even with enough matching sweetness at home', () => {
  const state = estate()
  const { farm, actions, grow, shows } = play(state)
  farm.port.events = { harvests: 0, orders: 0, run: null, kites: [0, 1, -1, 0], flying: [0, 1, 2, 3] }
  const { price, turn, picks } = shows.show()
  actions.sponsor(turn, price)
  const { ticket, target } = shows.special()
  // Berry and Peach give the same sweetness as Berry and Cherry.
  for (const n of [1, 4]) actions.harvest(grow(n, 0), true)
  const [berry, peach] = farm.port.store
  assert.throws(() => actions.serve(ticket, [berry.id, peach.id], target - 4), /unverified/)
  assert.equal(farm.port.store.length, 2)
  for (const { n, region } of picks.slice(1)) actions.harvest(grow(n, region), true)
  const cherry = farm.port.store.find(q => q.region === 1 && q.n === 1)
  actions.serve(ticket, [berry.id, cherry.id], target - 4)
  assert.equal(shows.flying(0), 4)
  assert.equal(shows.flying(1), 1)
})
