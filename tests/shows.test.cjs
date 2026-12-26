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

test('an existing sponsored show can finish with a flavor pairing and only pays its show tip once', () => {
  const state = estate()
  const { farm, grow, actions, shows } = play(state)
  actions.sponsor(0, 18000)
  for (const { n } of shows.progress().picks) actions.harvest(grow(n), true)
  actions.harvest(grow(3), true)
  const resumed = play(structuredClone(state))
  const cash = farm.cash, ids = [farm.port.store[0].id, farm.port.store[3].id]
  resumed.actions.serve('show0', ids, 1)
  assert.equal(resumed.farm.cash, cash + 550 + 1200)
  assert.deepEqual(resumed.shows.kites(), [1])
  assert.throws(() => resumed.actions.serve('show0', ids, 1), /unverified/)
})

test('local and guest menus have a perfect dish and at least two flavor techniques with ordinary fruit', () => {
  const { shows } = play(estate())
  function tryMenu(order) {
    const techniques = new Set()
    let best = 0
    for (let a = 0; a < 5; a++) {
      for (let b = 0; b < 5; b++) {
        const pair = [
          { id: 1, n: a, region: order.host, v: 100 },
          { id: 2, n: b, region: order.guest ?? order.host, v: 150 },
        ]
        for (const style of [-1, 0, 1]) {
          const price = shows.dish(pair, style, order)
          if (price > 250 + 100) techniques.add(style)
          best = Math.max(best, price)
        }
      }
    }
    assert.equal(best, 250 + 2400, JSON.stringify(order))
    assert.ok(techniques.size >= 2, JSON.stringify(order))
  }
  for (let turn = 0; turn < 16; turn++) {
    const host = turn % 4
    for (const guest of [0, 1, 2, 3]) {
      for (const target of [3, 4, 5]) tryMenu({ host, guest: guest === host ? null : guest, turn, target })
    }
  }
})

test('returning hosts offer two higher-tip techniques using ordinary fruit beyond the picking list', () => {
  const { shows, farm } = play(estate())
  const kites = Array(8).fill(0)
  farm.port.events = { kites, run: null, harvests: 0, orders: 0, flying: [-1,-1,-1,-1] }
  for (let i = 0; i < 32; i++, kites.push(0)) {
    const show = shows.show()
    const techniques = new Set(), pairs = new Set()
    const { host, guest, picks } = show
    const listed = fruit => picks.some(q => q.n === fruit.n && q.region === fruit.region)
    for (const region of guest == null ? [0,1,2,3] : [guest]) {
      for (let a = 0; a < 5; a++) {
        for (let b = region === host ? a + 1 : 0; b < 5; b++) {
          const items = [{ n: a, id: 1, region: host, v: 120 }, { n: b, id: 2, region, v: 150 }]
          for (const style of [-1, 0, 1]) {
            const payout = shows.dish(items, style, show)
            if (payout <= 270 + 2400) continue
            assert.equal(payout, 270 + 3600)
            assert.ok(!items.every(listed))
            assert.ok(shows.dish(items, style, show, false) >= 270 + 1200, 'a chef dish must match all three flavors')
            assert.equal(shows.dish(items.toReversed(), style, show), payout)
            techniques.add(style)
            pairs.add(a + '/' + region + '/' + b)
          }
        }
      }
    }
    assert.equal(techniques.size, 2, 'show ' + (show.turn + 1))
    assert.ok(pairs.size >= 2, 'show ' + (show.turn + 1))
  }
})

test('show 17 honors the old perfect dish, pays one challenge tip and replays a pre-update serving', () => {
  const state = estate()
  const { farm, grow, actions, shows } = play(state)
  farm.port.events = { kites: Array(16).fill(0), run: null, harvests: 0, orders: 0, flying: [12,13,14,15] }
  actions.sponsor(16, shows.show().price)
  for (const q of shows.progress().picks) actions.harvest(grow(q.n), true)
  for (const n of [0, 2, 3]) actions.harvest(grow(n), true)
  const cash = farm.cash, order = shows.special()
  function finish(a, b, style, tip, chef) {
    const resumed = play(structuredClone(state))
    const fruit = [a, b].map(n => resumed.farm.port.store.find(q => q.n === n))
    const ids = fruit.map(q => q.id)
    const args = [order.ticket, ids, style, null]
    if (chef) args.push(true)
    resumed.actions.serve(...args)
    assert.equal(resumed.farm.cash, cash + fruit[0].v + fruit[1].v + tip)
    assert.equal(resumed.shows.kites().at(-1), style)
    assert.equal(resumed.shows.progress(), null)
    assert.throws(() => resumed.actions.serve(...args), /unverified/)
    const record = { ...profile, album: [5,0,0,0], best: { n: 4, w: 1, k: 0, r: 0 } }
    verify(structuredClone(state), { profile: record, progress: resumed.farm, actions: [[now, 'serve', ...args]] }, now)
  }
  finish(4, 1, 1, 2400, true)
  finish(0, 2, 1, 100, true)
  finish(1, 3, 1, 3600, true)
  finish(2, 4, 0, 3600, true)
  finish(2, 4, 0, 2400, false)
  finish(2, 3, 0, 1200, false)
})

function returningFarm() {
  const state = estate()
  state.farm.port.events = {
    kites: Array.from({ length: 16 }, (_, i) => i % 3 - 1), run: null,
    harvests: 0, orders: 0, flying: [12, 13, 14, 15],
  }
  return state
}

test('the first correct pick reveals a stable guest request, including when sold, with no penalty for skipping it', () => {
  const state = returningFarm()
  const { actions, grow, shows, farm, rules } = play(state)
  assert.equal(rules.farmMastery.request(), null)
  actions.sponsor(16, 18000, ['plan'])
  actions.harvest(grow(3), true)
  actions.harvest(grow(1), true)
  assert.equal(rules.farmMastery.request(), null)
  actions.harvest(grow(4), false)
  const request = rules.farmMastery.request()
  assert.equal(request.goal, 'floral')
  assert.equal(request.fruit, 'tart')
  assert.deepEqual(play(structuredClone(state)).rules.farmMastery.request(), request)
  for (const n of [4, 1, 1]) actions.harvest(grow(n), false)
  assert.deepEqual(rules.farmMastery.request(), request)
  const cash = farm.cash, [grapes, berry] = farm.port.store
  actions.serve('show16', [berry.id, grapes.id], 1, null, true)
  assert.equal(farm.cash, cash + berry.v + grapes.v + 3600)
  assert.equal(shows.kites().length, 17)
  assert.equal(rules.farmMastery.request(), null)
  assert.equal(rules.farmMastery.stats().stars, 0)
})

test('each guest can be served from either main flavor or from their requested extra fruit', () => {
  const { rules } = play(returningFarm())
  const { request, follow, toppings } = rules.farmMastery
  const notes = [...new Set(toppings.flat())]
  function canFinish(order, start, length, path = []) {
    const note = follow(order, start, path)
    if (!note || path.length === length) return note === order.goal
    return toppings.some((_, i) => canFinish(order, start, length, [...path, i]))
  }
  const run = { ...rules.islandShows.show(), sponsored: true, picked: 1, style: null }
  for (let sample = 65; sample <= 155; sample++) {
    const order = request({ ...run, sample })
    for (const start of notes) {
      assert.ok(canFinish(order, start, 3), 'pantry from ' + start + ' to ' + order.goal)
    }
    assert.ok(canFinish(order, order.fruit, 2), 'orchard from ' + order.fruit + ' to ' + order.goal)
  }
})

test('every opening can be adapted without restarting or simply adding a topping to a finished serving', () => {
  const { rules, farm } = play(returningFarm())
  const { toppings, request, follow, change } = rules.farmMastery
  const run = { ...rules.islandShows.show(), sponsored: true, picked: 1, style: null }
  function paths(start, length, steps = []) {
    if (steps.length === length) return [steps]
    return toppings.flatMap((pair, i) => {
      if (steps.includes(i) || !pair.includes(start)) return []
      return paths(pair.find(n => n !== start), length, [...steps, i])
    })
  }
  for (const start of new Set(toppings.flat())) {
    for (const orchard of [true, false]) {
      const sequences = paths(start, orchard ? 3 : 4)
      for (let sample = 65; sample <= 155; sample++) {
        const original = request({ ...run, sample })
        if (orchard && start !== original.fruit) continue
        const firsts = new Set(sequences.map(path => path[0]))
        firsts.delete(original.absent)
        for (const first of firsts) {
          for (const loop of [true, false]) {
            farm.port.events.lastGuest = { topping: sample % toppings.length, loop }
            const guest = change(original, start, first, orchard)
            const solutions = sequences.filter(path => path[0] === first &&
              (guest.required == null || path.includes(guest.required)) && follow(guest, start, path) === guest.goal)
            assert.ok(solutions.length, 'a first move must never strand the cook')
            assert.ok(solutions.every(path => follow(original, start, path.slice(0, -1)) !== original.goal))
          }
        }
      }
    }
  }
})

test('both second servings keep the chef tip and award mastery only on completion, with fresh fruit charged once', () => {
  const state = returningFarm()
  const { actions, grow, farm } = play(state)
  actions.sponsor(16, 18000, [])
  for (const n of [1, 3, 1]) actions.harvest(grow(n), true)
  const [berry, grapes, extra] = farm.port.store
  const ids = [berry.id, grapes.id]
  const pantry = { lead: 0, steps: [0, 1, 5] }
  const fromGrapes = { lead: 1, steps: [4, 3, 5] }
  const fresh = { lead: 2, extra: extra.id, steps: [3, 5] }
  const serve = plate => actions.serve('show16', ids, 1, null, true, plate)
  assert.throws(() => serve(pantry), /unverified/)
  actions.harvest(grow(4), false)
  const before = structuredClone(farm)
  for (const attempt of [
    { ...pantry, steps: [3, 5] }, { ...pantry, steps: [3, 3, 4] }, { ...pantry, steps: [3, 1, 2] },
    { ...pantry, lead: 1 }, { ...pantry, steps: [3, 5, 2] }, { ...fresh, extra: berry.id },
    { ...fresh, extra: 99999 }, { ...fresh, lead: 0 }, { ...fresh, steps: [3, 1] },
  ]) assert.throws(() => serve(attempt), /unverified/)
  assert.deepEqual(farm, before)
  // Same main dish and finish. Starting on the requested Tart note
  // earns the second star even without spending the spare Berry.
  for (const [choice, marks] of [[fromGrapes, 1], [pantry, 2], [fresh, 2]]) {
    const copy = structuredClone(state), session = play(copy)
    session.actions.serve('show16', ids, 1, null, true, choice)
    assert.equal(session.farm.cash, before.cash + berry.v + grapes.v + 3600 + (choice.extra ? extra.v : 0))
    assert.deepEqual(session.farm.port.store.map(q => q.id), choice.extra ? [] : [extra.id])
    assert.equal(session.rules.farmMastery.stats().stars, 0)
    assert.equal(session.rules.farmMastery.request(), null)
    const resumed = play(structuredClone(copy))
    for (const n of [4, 1, 1]) resumed.actions.harvest(resumed.grow(n), false)
    const { stars, pantry: splits, fresh: orchard, earned } = resumed.rules.farmMastery.stats()
    assert.equal(stars, marks)
    assert.equal(splits, choice.extra ? 0 : 1)
    assert.equal(orchard, choice.extra ? 1 : 0)
    assert.equal(earned.includes('infusion'), marks === 2)
    assert.equal(resumed.farm.port.stamps, before.port.stamps + marks)
    assert.throws(() => resumed.actions.serve('show16', ids, 1, null, true, choice), /unverified/)
  }
})

test('adapting a serving changes the finish without sacrificing the original tip or paying twice', () => {
  const state = returningFarm()
  const { actions, farm, grow } = play(state)
  actions.sponsor(16, 18000, ['plan'])
  for (const n of [1, 3, 1, 4]) actions.harvest(grow(n), true)
  const [berry, grapes, spare] = farm.port.store, cash = farm.cash, stamps = farm.port.stamps
  // The original ends at Rose cream. The guest changes direction after
  // Lemon curd, through Mint cream and Mint & lime back to Tart.
  const orchard = { lead: 2, extra: spare.id }
  const original = { ...orchard, steps: [3, 5] }
  const adapted = { ...orchard, steps: [3, 1, 0], adapt: true }
  const serve = (a, plate) => a.serve('show16', [berry.id, grapes.id], 1, null, true, plate)
  const baseline = structuredClone(farm)
  assert.throws(() => serve(actions, { ...original, adapt: true }), /unverified/)
  assert.throws(() => serve(actions, { ...adapted, steps: [3, 5, 2] }), /unverified/)
  assert.throws(() => serve(actions, { ...adapted, steps: [3, 5, 4] }), /unverified/)
  assert.deepEqual(farm, baseline)
  for (const [plate, reward] of [[original, 2], [adapted, 3]]) {
    const copy = structuredClone(state), cooking = play(copy)
    serve(cooking.actions, plate)
    assert.equal(cooking.farm.cash, cash + berry.v + grapes.v + spare.v + 3600)
    assert.equal(cooking.farm.port.stamps, stamps)
    assert.equal(cooking.farm.port.store.length, 1)
    const after = play(structuredClone(copy))
    for (const n of [4, 1, 1]) after.actions.harvest(after.grow(n), false)
    const stats = after.rules.farmMastery.stats()
    assert.equal(stats.stars, reward)
    assert.equal(stats.fresh, 1)
    assert.equal(stats.pantry, 0)
    assert.equal(after.farm.port.stamps, stamps + reward)
    assert.throws(() => serve(after.actions, plate), /unverified/)
    if (plate.adapt) {
      // The first guest requested Mint cream. The next one would
      // otherwise single out Mint cream again, this time to skip it.
      after.actions.sponsor(17, 26000, [])
      const orange = after.grow(0, 1)
      after.farm.plots[orange].w = .66
      after.actions.harvest(orange, true)
      const { request, change } = after.rules.farmMastery
      const next = request()
      const guest = change(next, next.fruit, 5, true)
      assert.notEqual(guest.required ?? guest.absent, 1)
      assert.notEqual(guest.goal, next.fruit, 'avoid a second return to the starting flavor')
    }
  }
})

test('past techniques open mastery without a migration, and rotating hosts and serving styles earn more slots', () => {
  const state = returningFarm(), { rules, farm, actions } = play(state)
  const { stats } = rules.farmMastery
  const events = farm.port.events
  assert.deepEqual(stats().earned, ['plan'])
  assert.equal(stats().stamps.size, 12)
  assert.throws(() => actions.sponsor(16, 18000, ['infusion']), /unverified/)
  events.servings = [2, 4]
  events.kites.fill(1)
  assert.equal(stats().slots, 1)
  assert.deepEqual(stats().earned, ['plan'])
  events.kites.splice(0, 4, -1, 0, 1, -1)
  assert.equal(stats().slots, 1)
  events.kites[6] = 0
  assert.equal(stats().slots, 2)
  const cash = farm.cash
  for (const set of [['plan', 'infusion', 'courier'], ['plan', 'plan'], ['free'], 'plan', null]) {
    assert.throws(() => actions.sponsor(16, 18000, set), /unverified/)
  }
  events.kites = returningFarm().farm.port.events.kites
  events.servings = [0, 15]
  assert.equal(stats().slots, 1, 'one serving route alone cannot earn extra slots')
  events.servings = [4, 8]
  assert.equal(stats().slots, 3)
  actions.sponsor(16, 18000, ['courier', 'plan', 'infusion'])
  assert.equal(farm.cash, cash - 18000)
})

function masteredFarm() {
  const state = returningFarm()
  state.farm.port.events.kites = Array.from({ length: 24 }, (_, i) => i % 3 - 1)
  state.farm.port.events.servings = [8, 8]
  return state
}

test('only stars above the three-slot milestone pay for an entry, including on existing saves', () => {
  const state = masteredFarm()
  const { farm, actions, rules } = play(state)
  const all = ['plan', 'infusion', 'courier']
  const enter = () => actions.sponsor(24, 4, all, 'echo')
  const events = farm.port.events
  events.servings = [6, 8]
  assert.throws(enter, /unverified/)
  events.servings = [2, 13]
  assert.throws(enter, /unverified/)
  events.servings = [8, 8]
  assert.throws(() => actions.sponsor(24, 3, all, 'echo'), /unverified/)
  assert.throws(() => actions.sponsor(24, 4, all, 'unknown'), /unverified/)
  assert.equal(events.run, null)
  farm.cash = 0
  enter()
  assert.throws(enter, /unverified/)
  assert.equal(rules.starShows.balance(), 0)
  const resumed = play(structuredClone(state))
  assert.equal(resumed.farm.cash, 0)
  assert.equal(resumed.shows.progress().theme, 'echo')
  assert.equal(resumed.rules.farmMastery.stats().stars, 24)
  assert.equal(resumed.rules.farmMastery.stats().slots, 3)
  assert.equal(resumed.rules.starShows.balance(), 0)
  assert.throws(() => resumed.actions.flyKite(0, 24), /unverified/)
})

test('Keep at a Star show saves the lead fruit intact without paying its resale twice, and Adapt trades it for a star', () => {
  const state = masteredFarm()
  const { actions, farm, grow } = play(state)
  actions.sponsor(24, 4, [], 'echo')
  for (const n of [1, 2, 3, 2, 1, 4, 0]) actions.harvest(grow(n), true)
  const [, pumpkin, , , , peach, melon] = farm.port.store
  const cash = farm.cash, pair = [pumpkin.id, peach.id]
  for (const [plate, retained, stars] of [
    [{ lead: 0, steps: [3, 0, 2] }, pumpkin, 1],
    [{ lead: 2, steps: [1, 5], extra: melon.id }, melon, 2],
    [{ lead: 2, steps: [1, 3, 0], extra: melon.id, adapt: true }, null, 3],
  ]) {
    const session = play(structuredClone(state))
    session.actions.serve('show24', pair, 0, null, true, plate)
    const paid = peach.v + (retained === pumpkin ? 0 : pumpkin.v) + (plate.adapt ? melon.v : 0)
    assert.equal(session.farm.cash, cash + 3600 + paid)
    const stock = session.farm.port.store
    assert.equal(stock.some(q => q.id === peach.id), false)
    if (retained) assert.deepEqual(stock.find(q => q.id === retained.id), retained)
    else assert.equal(stock.some(q => q.id === melon.id), false)
    assert.equal(session.rules.starShows.balance(), stars)
    assert.equal(session.rules.starShows.ribbons('echo').size, 1)
    assert.equal(session.rules.starShows.ribbons('prism').size, 0)
  }
})

test('a Star show replay rejects a refunded entry, a different kite or an extra adaptation', () => {
  const state = masteredFarm()
  const { actions, rules, farm, grow } = play(state)
  const field = [1, 2, 3, 2, 1, 4, 0].map(n => grow(n))
  const initial = structuredClone(state), log = []
  function record(action, ...args) {
    actions[action](...args)
    rules.manor.sync()
    log.push([now, action, ...args])
  }
  record('sponsor', 24, 4, [], 'echo')
  for (const plot of field) record('harvest', plot, true)
  const [, pumpkin, , , , peach, melon] = farm.port.store
  record('serve', 'show24', [pumpkin.id, peach.id], 0, null, true,
    { lead: 2, steps: [1, 3, 0], extra: melon.id, adapt: true })
  const farmer = { ...profile, album: [5, 0, 0, 0], best: { n: 4, w: 1, k: 0, r: 0 } }
  const replay = progress => verify(structuredClone(initial), { profile: farmer, progress, actions: log }, now)
  replay(farm)
  for (const edit of [
    e => { e.starShows[24].price = 0 },
    e => { e.starShows[24].theme = 'prism' },
    e => { e.adaptations++ },
  ]) {
    const copy = structuredClone(farm)
    edit(copy.port.events)
    assert.throws(() => replay(copy), /unverified/)
  }
})

test('a different opening pick changes the mirror, and repeat entries keep each earned kite', () => {
  const state = masteredFarm()
  state.farm.port.events.servings = [4, 12]
  state.farm.port.events.pantryMatches = 1
  const { actions, grow, shows } = play(state)
  actions.sponsor(24, 4, [], 'echo')
  actions.harvest(grow(0), true)
  actions.harvest(grow(3, 1), true)
  assert.equal(shows.progress().picked, 0)
  actions.harvest(grow(3), true)
  const resumed = play(structuredClone(state))
  assert.deepEqual(resumed.shows.progress().picks.map(p => p.n), [3, 1, 2, 1, 3])
  for (const n of [1, 2, 1, 3]) resumed.actions.harvest(resumed.grow(n), true)
  const [, , , berry, pumpkin] = resumed.farm.port.store
  resumed.actions.serve('show24', [berry.id, pumpkin.id], 0)
  assert.equal(resumed.shows.flying(0), 24)
  assert.throws(() => resumed.actions.sponsor(25, 4, ['plan'], 'echo'), /unverified/)
  resumed.actions.sponsor(25, 5, ['plan'], 'echo')
  assert.equal(resumed.rules.starShows.balance(), 0)
  assert.deepEqual([...resumed.rules.starShows.ribbons('echo')], [0])
  resumed.actions.flyKite(2, 24)
  assert.equal(resumed.shows.flying(2), 24)
  assert.equal(resumed.rules.starShows.edition(24), 'echo')
  assert.equal(resumed.shows.kites()[24], 0)
  assert.equal(resumed.shows.kites().length, 25)
})

test('even a perfect four-show circuit cannot replace the three highest sponsorships on its own', () => {
  const state = masteredFarm()
  const events = state.farm.port.events
  events.pantryMatches = 8 // 32 lifetime, 12 available
  events.kites.push(1)
  const { actions, rules, grow } = play(state)
  actions.sponsor(25, 5, [], 'prism')
  assert.equal(rules.starShows.balance(), 7)
  for (const n of [3, 2, 0, 1]) actions.harvest(grow(n, 1), true)
  const [a, b] = state.farm.port.store
  actions.serve('show25', [a.id, b.id], 1)
  actions.sponsor(26, 6, [], 'echo')
  const resumed = play(structuredClone(state))
  assert.equal(resumed.rules.starShows.balance(), 1)
  assert.equal(resumed.rules.farmMastery.stats().stars, 32)
  for (const n of [3, 4, 0, 4, 3]) resumed.actions.harvest(resumed.grow(n, 2), true)
  const [, , pear, peach] = resumed.farm.port.store
  resumed.actions.serve('show26', [pear.id, peach.id], 0)
  assert.throws(() => resumed.actions.sponsor(27, 7, [], 'phoenix'), /unverified/)
  resumed.actions.sponsor(27, 42000, [])
  assert.equal(resumed.rules.starShows.balance(), 1)
})

test('Prism accepts another island’s matching notes in order and still pays for ordinary harvests', () => {
  const { actions, farm, grow, shows } = play(masteredFarm())
  actions.sponsor(24, 4, [], 'prism')
  const before = farm.cash
  actions.harvest(grow(0, 1), false) // Tart, before Rich
  assert.equal(shows.progress().picked, 0)
  for (const [n, region] of [[1, 1], [4, 3], [2, 1], [0, 1]]) actions.harvest(grow(n, region), false)
  assert.equal(shows.progress().picked, 4)
  assert.ok(farm.cash > before)
})

test('the Phoenix harvest only opens its final stops once the chef selects a technique', () => {
  const state = masteredFarm()
  const { actions, grow } = play(state)
  actions.sponsor(24, 4, ['courier'], 'phoenix')
  for (const [n, region] of [[1, 0], [2, 0], [2, 1], [4, 0]]) actions.harvest(grow(n, region), true)
  // At sweetness 5 these three pairs correspond to Chill, Lime mix and Glaze.
  for (const [style, pair, region, count] of [[-1, [1, 2], 0, 3], [0, [0, 1], 1, 2], [1, [0, 3], 2, 1]]) {
    const game = play(structuredClone(state))
    game.actions.serve('show24', pair.map(i => game.farm.port.store[i].id), style)
    const run = game.shows.progress()
    assert.equal(run.picked, 2)
    assert.equal(run.picks.length, count + 2)
    assert.ok(run.picks.slice(2).every(q => q.region === region))
    for (let i = 0; i < count; i++) game.actions.harvest(game.grow((3 + i) % 5, region), false)
    assert.equal(game.shows.progress(), null)
    assert.equal(game.shows.kites()[24], style)
  }
})

test('on the next Phoenix route Glaze keeps you local, while Lime mix now takes the single distant pick', () => {
  const state = masteredFarm()
  state.farm.port.events.pantryMatches = 1
  state.farm.port.events.kites.push(0)
  const { actions, grow, shows } = play(state)
  actions.sponsor(25, 5, [], 'phoenix')
  for (const n of [2, 3, 4]) actions.harvest(grow(n, 1), true)
  const [a, b, c] = state.farm.port.store
  const alternate = play(structuredClone(state))
  alternate.actions.serve('show25', [a.id, c.id], 0)
  assert.deepEqual(alternate.shows.progress().picks.slice(2).map(p => p.region), [3])
  actions.serve('show25', [a.id, b.id], 1)
  assert.deepEqual(shows.progress().picks.slice(2).map(p => p.region), [1, 1, 1])
})

test('Infusion adapts the finishing note without changing the technique, partner or sweetness', () => {
  const state = returningFarm()
  state.farm.port.events.servings = [0, 1]
  for (const selected of [[], ['infusion']]) {
    const { farm, actions, grow, shows } = play(structuredClone(state))
    actions.sponsor(16, 18000, selected)
    for (const n of [1, 3]) actions.harvest(grow(n), true)
    const [berry, grapes] = farm.port.store
    const cash = farm.cash
    if (!selected.length) {
      assert.throws(() => actions.serve('show16', [berry.id, grapes.id], 0, null, true), /unverified/)
    } else {
      actions.serve('show16', [berry.id, grapes.id], 0, null, true)
      assert.equal(farm.cash, cash + berry.v + grapes.v + 3600)
      for (const n of [4, 4, 1, 1]) actions.harvest(grow(n), false)
      assert.equal(shows.kites().at(-1), 0)
      actions.sponsor(17, shows.show().price, ['plan'])
      assert.equal(shows.special().infusion, false)
    }
  }
})

test('Courier can supply one later pick from ordinary stock without harvesting it twice', () => {
  const state = returningFarm()
  state.farm.port.events.servings = [2, 2]
  const { farm, actions, grow, shows } = play(state)
  for (const n of [4, 1, 4]) actions.harvest(grow(n), true)
  const [peach, berry, rare] = farm.port.store
  rare.k = 3
  actions.sponsor(16, 18000, ['courier'])
  assert.throws(() => actions.courier(16, peach.id), /unverified/)
  actions.harvest(grow(4), false)
  const prior = structuredClone(state)
  assert.throws(() => actions.courier(16, rare.id), /unverified/)
  assert.throws(() => actions.courier(16, berry.id), /unverified/)
  assert.throws(() => actions.courier(17, peach.id), /unverified/)
  actions.courier(16, peach.id)
  assert.equal(shows.progress().picked, 2)
  assert.equal(farm.port.store.length, 2)
  assert.equal(farm.port.harvests, prior.farm.port.harvests)
  assert.equal(farm.cash, prior.farm.cash)
  assert.throws(() => play(structuredClone(state)).actions.courier(16, berry.id), /unverified/)
  const wrong = play(prior)
  wrong.farm.port.events.run.skills = ['infusion']
  assert.throws(() => wrong.actions.courier(16, peach.id), /unverified/)
})

test('the save verifier replays the guest receipt from the harvest and rejects altered rewards or toppings', () => {
  const state = returningFarm()
  const { farm, actions, grow, rules } = play(state)
  const plots = [4, 4, 1, 1, 3].map(n => grow(n))
  const initial = structuredClone(state)
  const log = []
  function perform(action, ...args) {
    actions[action](...args)
    rules.manor.sync()
    log.push([now, action, ...args])
  }
  perform('sponsor', 16, 18000, ['plan'])
  for (const i of plots) perform('harvest', i, true)
  const [, , berry, extra, grapes] = farm.port.store
  perform('serve', 'show16', [berry.id, grapes.id], 1, null, true, { lead: 2, extra: extra.id, steps: [3, 5] })
  const record = { ...profile, album: [3,0,0,0], best: { n: 4, w: 1, k: 0, r: 0 } }
  const replay = (progress, actions) => verify(structuredClone(initial), { profile: record, progress, actions }, now)
  replay(farm, log)
  const tampered = structuredClone(farm)
  tampered.port.events.servings[1]++
  assert.throws(() => replay(tampered, log), /unverified/)
  log.at(-1).at(-1).steps = [0, 1]
  assert.throws(() => replay(farm, log), /unverified/)
})

test('Courier can trade a spare matching flavor for a visit to a different island', () => {
  const state = returningFarm()
  state.farm.port.events.servings = [2, 2]
  const { actions, grow, farm, shows } = play(state)
  actions.harvest(grow(3, 1), true) // Floral Lychee from Citrus
  actions.harvest(grow(0, 1), true) // Tart Orange
  const [lychee, orange] = farm.port.store
  actions.sponsor(16, 18000, ['courier'])
  actions.harvest(grow(4), false)
  assert.throws(() => actions.courier(16, orange.id), /unverified/)
  actions.courier(16, lychee.id)
  assert.equal(shows.progress().picked, 2)
  assert.deepEqual(farm.port.store, [orange])
})
