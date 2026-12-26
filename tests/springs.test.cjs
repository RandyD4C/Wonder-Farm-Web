const { test } = require('node:test')
const assert = require('node:assert/strict')
const { baseline, verify } = require('../server/authority.cjs')
const { game, springChannels } = require('../server/game.cjs')
const { goods } = require('../server/goods.cjs')

const now = Date.UTC(2026, 11, 25)
const profile = { name: 'Brook', avatar: 1, best: null, album: [0, 0, 0, 0] }
// Solve from the exposed tiles as a player would. Match the top and left
// edges of each square and discard any closed loop detached from the rest.
function connect(start) {
  const size = Math.sqrt(start.length), cells = []
  function reachesAll() {
    const reached = new Set([0])
    for (const i of reached) {
      for (const [bit, offset] of [[1, -size], [2, 1], [4, size], [8, -1]]) {
        if (cells[i] & bit) reached.add(i + offset)
      }
    }
    return reached.size === start.length
  }
  function place(i) {
    if (i === start.length) return reachesAll()
    const top = i >= size && !!(cells[i-size] & 4)
    const left = i % size !== 0 && !!(cells[i-1] & 2)
    const tried = new Set()
    for (let tile = parseInt(start[i], 16); !tried.has(tile); tile = (tile >> 1) | ((tile & 1) << 3)) {
      tried.add(tile)
      if (!!(tile & 1) !== top || !!(tile & 8) !== left) continue
      if (i % size === size-1 && (tile & 2)) continue
      if (i + size >= start.length && (tile & 4)) continue
      cells[i] = tile
      if (place(i+1)) return true
    }
    return false
  }
  if (!place(0)) throw Error('No route through ' + start)
  return cells.map(tile => tile.toString(16)).join('')
}

function established(crowns = 1) {
  const state = baseline(null, null, now)
  const { farm } = state
  farm.land = 64
  farm.zones.fill(true)
  farm.plots.fill(null)
  farm.port.contracts[4] = 40
  farm.port.festivalSteps = 36
  farm.cash = 1000000
  const events = farm.port.events = { kites: [], starShows: {} }
  for (const theme of ['prism', 'phoenix', 'echo'].slice(0, crowns)) {
    for (const style of [1, -1, 0]) {
      events.starShows[events.kites.length] = { theme, price: 4 }
      events.kites.push(style)
    }
  }
  game(state).manor.sync()
  return state
}

test('completed crowns unlock paid sites on old farms, without spending mastery, stars or coins on preview', () => {
  const early = established()
  early.farm.port.events.kites.pop()
  const price = game(early).springs.sites[0].fee
  assert.throws(() => goods(early, game(early)).fundSpring(0, price), /unverified/)
  const state = established()
  const old = structuredClone(state.farm.port.events)
  const { springs } = game(state)
  const actions = goods(state, game(state))
  assert.equal(state.farm.cash, 1000000)
  assert.equal(springs.open(0), true)
  assert.equal(springs.open(3), false)
  assert.throws(() => actions.fundSpring(3, springs.sites[3].fee), /unverified/)
  assert.throws(() => actions.fundSpring(0, price - 1), /unverified/)
  assert.throws(() => actions.restoreChannel(0, '6a87ac381'), /unverified/)
  state.farm.cash = price - 1
  assert.throws(() => actions.fundSpring(0, price), /unverified/)
  state.farm.cash += 10
  actions.fundSpring(0, price)
  assert.equal(state.farm.cash, 9)
  assert.deepEqual(state.farm.port.events, old)
})

test('a Pal plays the host’s network, with different tile shapes from their own project', () => {
  function build(start) {
    const state = established()
    state.farm.start = start
    const { springs } = game(state)
    goods(state, game(state)).fundSpring(0, springs.sites[0].fee)
    return state.farm.port.springs[0].channels
  }
  const shapes = board => Array.from(board, tile => parseInt(tile, 16).toString(2).replaceAll('0', '').length)
  const first = build(now), second = build(now + 60000)
  for (const side of [0, 1]) assert.notDeepEqual(shapes(first[side]), shapes(second[side]))
})

test('a failed connection, reload or duplicate action never buys the same site again', () => {
  const state = established()
  const price = game(state).springs.sites[0].fee
  const actions = goods(state, game(state))
  actions.fundSpring(0, price)
  const { channels } = state.farm.port.springs[0]
  const connected = channels.map(connect)
  for (const bad of ['fffffffff', channels[0], connected[0] + '0', null, {}, [connected[0]]]) {
    assert.throws(() => actions.restoreChannel(0, bad), /unverified/)
  }
  actions.restoreChannel(1, connected[1])
  const after = structuredClone(state)
  const rules = game(after), resumed = goods(after, rules)
  assert.equal(rules.springs.stage(0), 1)
  assert.throws(() => resumed.restoreChannel(1, connected[1]), /unverified/)
  assert.throws(() => resumed.fundSpring(0, price), /unverified/)
  resumed.restoreChannel(0, connected[0])
  assert.equal(rules.springs.stage(0), 2)
  assert.throws(() => resumed.fundSpring(0, price), /unverified/)
  assert.equal(after.farm.cash, 1000000 - price)
})

test('all four sites can be restored solo and the cloud rejects a refunded fee or invented channel', () => {
  const state = established(3)
  const original = structuredClone(state), actions = []
  const rules = game(state)
  const turns = goods(state, rules)
  function act(name, ...args) {
    turns[name](...args)
    rules.manor.sync()
    actions.push([now, name, ...args])
  }
  for (const [region, site] of rules.springs.sites.entries()) {
    act('fundSpring', region, site.fee)
    for (const id of [region * 2, region * 2 + 1]) {
      const start = state.farm.port.springs[region].channels[id % 2]
      assert.equal(springChannels.solved(id, start, start), false)
      act('restoreChannel', id, connect(start))
    }
    assert.equal(rules.springs.stage(region), 2)
  }
  const progress = state.farm
  verify(structuredClone(original), { profile, progress, actions }, now)
  assert.throws(() => verify(structuredClone(original), { profile, progress, actions: actions.slice(0, -1) }, now), /unverified/)
  const refunded = { ...progress, cash: original.farm.cash }
  assert.throws(() => verify(structuredClone(original), { profile, progress: refunded, actions }, now), /unverified/)
})

const { integration, start, token, legacy, saveCommand } = require('./firebase.cjs')

integration('a mutual Pal can finish an open channel once, without access to the owner’s farm or wallet', async t => {
  const { request, post } = await start(t)
  const [host, pal, other] = await Promise.all([token(), token(), token()])
  const owner = await legacy(host, profile, established().farm)
  const lin = await request(pal, saveCommand({ ...profile, name: 'Lin' }))
  const ivy = await request(other, saveCommand({ ...profile, name: 'Ivy' }))
  const { clock, progress } = await request(host, { action: 'load' })
  const original = baseline(progress, profile, clock)
  const help = { action: 'helpSpring', target: { owner: owner.id, id: 0, board: '6a87ac381' } }
  await request(pal, help, 403)
  await request(host, { action: 'request', target: lin.id })
  await request(pal, help, 403)
  await request(pal, { action: 'accept', target: owner.id })
  await request(pal, help, 409) // Unfunded.

  const rules = game(original)
  rules.manor.sync()
  const fee = rules.springs.sites[0].fee
  const actions = goods(original, rules)
  actions.fundSpring(0, fee)
  const save = (version, ...event) => request(host, {
    ...saveCommand(profile, version, original.farm), actions: [[clock, ...event]],
  })
  await save(1, 'fundSpring', 0, fee)
  const listing = await request(pal, { action: 'read' })
  const { channels } = listing.friends[0].springs[0]
  const connected = channels.map(connect)
  help.target.board = connected[0]
  await request(other, help, 403)
  await request(pal, { action: 'helpSpring', target: { ...help.target, board: channels[0] } }, 400)
  await request(host, { action: 'request', target: ivy.id })
  await request(other, { action: 'accept', target: owner.id })
  const race = await Promise.all([post(pal, help), post(other, help)])
  assert.deepEqual(race.map(r => r.status).sort(), [200, 409])
  const [sender, second] = race[0].ok ? [pal, other] : [other, pal]
  const winner = sender === pal ? 'Lin' : 'Ivy'
  await request(sender, help)
  const crew = await request(host, { action: 'springCrew' })
  assert.equal(crew[0].name, winner)
  assert.equal((await request(host, { action: 'status' })).springHelp, 1)
  const view = await request(second, { action: 'read' })
  assert.equal(view.friends[0].springs[0].pending, 1)
  assert.ok(!JSON.stringify(view).includes(connected[0]))
  assert.equal((await request(host, { action: 'load' })).version, 2)
  actions.restoreChannel(0, crew[0].board)
  await save(2, 'restoreChannel', 0, crew[0].board)
  assert.equal((await request(host, { action: 'status' })).springHelp ?? 0, 0)
  const saved = await request(host, { action: 'load' })
  assert.equal(saved.progress.cash, 1000000 - fee)
  assert.equal(saved.progress.port.springs[0].done, 1)
  assert.equal((await request(sender, { action: 'load' })).progress.cash, 160)
  const after = await request(sender, { action: 'read' })
  assert.equal(after.friends[0].springs[0].mine, 1)
  assert.equal(after.friends[0].springs[0].done, 1)
  await request(sender, { action: 'remove', target: owner.id })
  await request(sender, { action: 'helpSpring', target: { owner: owner.id, id: 1, board: connected[1] } }, 403)
})
