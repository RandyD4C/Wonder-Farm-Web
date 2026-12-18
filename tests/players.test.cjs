const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { once } = require('node:events')
const vm = require('node:vm')
const { createFarmServer } = require('../server.cjs')
const script = new vm.Script(['town/heist-progress', 'social/visit', 'social/players'].map((name) =>
  readFileSync(join(__dirname, '../src/' + name + '.js'), 'utf8')).join('\n') + '\n;farmPlayers')

// Use separate storage per browser and the same crop records as the harvest handler.
function browser({ mass = 0, album = 0, heist, storage = new Map(), server, embedded = null } = {}) {
  const records = mass ? [{ w: mass, n: 2, k: 1, region: 1, v: 100 }] : []
  const requests = []
  const farm = { records, plots: [], cash: 12345678, heist }
  let time = Date.now()
  const players = script.runInNewContext({
    Date: class extends Date { static now() { return ++time } },
    crypto, TextEncoder, TextDecoder, AbortController, btoa, atob, setTimeout, clearTimeout,
    key: 'farm-test', location: { protocol: 'http:' }, embedded, staleBook: false,
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
    },
    s: farm, owned: (i) => i < 6, bookState: { revision: 0 }, olderJournal: () => false,
    save: () => storage.set('farm-test', JSON.stringify(farm)),
    labelOf: (cn) => cn, $: () => ({}),
    islandNames: [0, 1, 2, 3], regionCount: (n) => n === 0 ? album : 0,
    fetch: (route, options) => {
      requests.push(options)
      if (!server) throw Error('No backend')
      return fetch('http://127.0.0.1:' + server.address().port + '/' + route, options)
    },
  })
  return { players, requests, storage, records }
}

test('cards persist, reject malformed data, replace older scores and share ranks', () => {
  const local = browser({ mass: 3.28, album: 8 })
  const friend = browser({ mass: 3.28, album: 6 })
  const other = browser({ mass: 1.2, album: 12 })
  const p = local.players
  const old = friend.players.card()
  p.importCard(p.decode(old))
  friend.players.personalize('小满🍊', 4)
  p.importCard(p.decode(friend.players.card()))
  assert.throws(() => p.importCard(p.decode(old)), /outdated/)
  assert.throws(() => p.decode(p.card()), /self/)
  assert.throws(() => p.personalize('<name>', 0), /name/)
  assert.throws(() => p.personalize('\u200b', 0), /name/)
  const raw = JSON.parse(Buffer.from(old.slice(4), 'base64url').toString())
  for (const [index, value] of [[0, [raw[0]]], [2, 6], [3, [621, 0, 1, 0]], [4, [37, 0, 0, 0]]]) {
    const fields = raw.with(index, value)
    assert.throws(() => p.decode('WF1.' + Buffer.from(JSON.stringify(fields)).toString('base64url')), /card/)
  }
  p.importCard(p.decode(other.players.card()))
  assert.deepEqual(Array.from(p.scores('weight').rows, (x) => x.rank), [1, 1, 3])
  assert.equal(p.scores('album').place, 2)
  const reloaded = browser({ storage: local.storage }).players
  assert.equal(reloaded.me().id, p.me().id)
  assert.equal(reloaded.friends().length, 2)
  assert.equal(reloaded.friends()[1].name, '小满🍊')
  assert.equal(local.requests.length, 0)
})

test('scorecards rank the two heists separately and pre-heist cards still work', () => {
  const host = browser({ heist: { bakery: 7, ranch: 1 } })
  const friend = browser({ heist: { bakery: 7, ranch: 24 } })
  const legacy = browser({ mass: 4.5 })
  const p = host.players
  const code = friend.players.card()
  p.importCard(p.decode(code))
  p.importCard(p.decode(legacy.players.card()))
  assert.equal(p.scores('bakery').place, 1)
  assert.equal(p.scores('ranch').place, 2)
  assert.equal(p.scores('ranch').rows.length, 2)
  assert.equal(p.scores('weight').rows[0].p.id, legacy.players.me().id)
  const reloaded = browser({ storage: host.storage }).players
  assert.equal(reloaded.scores('ranch').rows[0].p.id, friend.players.me().id)
  assert.ok(!p.decode(code).visit)
  const invalid = JSON.parse(Buffer.from(code.slice(4), 'base64url').toString())
  invalid[8] = { bakery: -1, ranch: 1.5 }
  assert.throws(() => p.decode('WF1.' + Buffer.from(JSON.stringify(invalid)).toString('base64url')), /card/)
})

test('an enrolled player recovers a higher cleared level without losing progress made offline', async (t) => {
  const server = createFarmServer(':memory:')
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const storage = new Map()
  const original = browser({ server, storage, heist: { bakery: 14, ranch: 3 } })
  await original.players.request('join')
  const local = { bakery: 7, ranch: 8 }
  const returning = browser({ server, storage, heist: local }).players
  await returning.request('refresh')
  assert.equal(returning.scores('bakery', true).place, 1)
  assert.deepEqual(local, { bakery: 14, ranch: 8 })
  assert.deepEqual(JSON.parse(storage.get('farm-test')).heist, local)
  assert.equal(returning.me().heist.bakery, 14)
  assert.equal(returning.online.me.heist.ranch, 8)
})

test('online contacts supersede snapshots and exports stay disconnected', async (t) => {
  const server = createFarmServer(':memory:')
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const a = browser({ mass: 4, server })
  const b = browser({ mass: 3, server })
  const p = a.players
  p.importCard(p.decode(b.players.card()))
  await p.request('join')
  await b.players.request('join')
  await p.request('request', b.players.me().id)
  await b.players.request('accept', p.me().id)
  await p.request('refresh')
  assert.equal(p.friends().length, 1)
  assert.equal(p.friends()[0].id, b.players.me().id)
  assert.ok(!Object.hasOwn(p.online.weight[0], 'cardId'))
  assert.equal(p.scores('weight', true).place, 1)
  b.records[0].w = 5.26
  b.players.harvested()
  await new Promise((resolve) => setTimeout(resolve, 850))
  await b.players.request('read')
  await p.request('refresh')
  assert.equal(p.scores('weight').place, 2)
  assert.equal(p.scores('weight', true).place, 2)
  const exported = browser({ embedded: { records: [] }, server })
  await assert.rejects(exported.players.request('join'), /unavailable/)
  assert.equal(exported.requests.length, 0)
})

test('only shared farms appear on scorecards and accepted friend lists', async (t) => {
  const server = createFarmServer(':memory:')
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const a = browser({ mass: 4.56, server })
  const owner = a.players
  const friend = browser({ mass: 3, server }).players
  assert.equal(owner.sharing(), false)
  const noVisit = owner.card()
  assert.ok(!friend.decode(noVisit).visit)
  owner.setVisits(true, [49])
  const card = owner.card()
  const view = friend.decode(card).visit
  assert.equal(view[0], '_'.repeat(6) + '.'.repeat(58))
  assert.deepEqual(Array.from(view[1][0]), [49, 456])
  assert.equal(card.length < 644, true)
  const raw = JSON.parse(Buffer.from(card.slice(4), 'base64url').toString())
  raw[7][1][0][0] = 144
  assert.throws(() => friend.decode('WF1.' + Buffer.from(JSON.stringify(raw)).toString('base64url')), /card/)
  await owner.request('join')
  await friend.request('join')
  assert.ok(!JSON.stringify(a.requests).includes('12345678'))
  assert.ok(!JSON.stringify(friend.online).includes('visit'))
  await friend.request('request', owner.me().id)
  assert.ok(!friend.online.outgoing[0].visit)
  await owner.request('accept', friend.me().id)
  await friend.request('refresh')
  assert.equal(friend.friends()[0].visit[1][0][1], 456)
  owner.setVisits(false, [49])
  await owner.request('sync')
  await friend.request('refresh')
  assert.ok(!friend.friends()[0].visit)
  assert.ok(!friend.decode(owner.card()).visit)
})
