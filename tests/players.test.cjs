const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { buildSync } = require('esbuild')
const vm = require('node:vm')
const { integration, register, start, project, legacy } = require('./firebase.cjs')
const script = new vm.Script(['town/heist-progress', 'social/visit', 'social/players'].map((name) =>
  readFileSync(join(__dirname, '../src/' + name + '.js'), 'utf8')).join('\n') + '\n;farmPlayers')

// Use separate storage per browser and the same crop records as the harvest handler.
function browser({ mass = 0, album = 0, heist, storage = new Map(), cloud } = {}) {
  const records = mass ? [{ w: mass, n: 2, k: 1, region: 1, v: 100 }] : []
  const requests = []
  const farm = cloud?.progress || { records, plots: [], cash: 160, heist, journal: { revision: 0 } }
  let time = Date.now()
  const players = script.runInNewContext({
    Date: class extends Date { static now() { return ++time } },
    crypto, TextEncoder, TextDecoder, AbortController, btoa, atob, setTimeout, clearTimeout,
    key: 'farm-test', farmCloud: cloud, staleBook: false,
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
    },
    s: farm, owned: (i) => i < 6, bookState: { revision: 0 }, olderJournal: () => false,
    save: () => cloud.stage(farm, players.sharedProfile()),
    labelOf: (cn) => cn, $: () => ({}),
    islandNames: [0, 1, 2, 3], regionCount: n => n === 0 ? (cloud ? Object.keys(farm.book ?? {}).length : album) : 0,
    fetch: route => requests.push(route),
  })
  return { players, requests, storage, farm }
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

// Run the real browser save queue in separate device contexts against the Auth
// and Firestore emulators, including the browser's local retry storage.
const sync = new vm.Script(buildSync({
  entryPoints: [join(__dirname, '../client/sync.js')],
  bundle: true, write: false, format: 'iife', globalName: 'sync',
}).outputFiles[0].text + '\n;sync.openFarm')

async function device(api, user, options = {}) {
  const { storage = new Map(), send = fetch } = options
  const open = sync.runInNewContext({
    crypto, queueMicrotask, setTimeout, clearTimeout, AbortSignal, document: { hidden: false },
    window: { addEventListener() {} },
    fetch: (url, args) => send(api.base + url, args),
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key),
    },
  })

  const cloud = await open({ uid: user.localId, getIdToken: () => user.idToken }, project)
  const client = browser({ ...options, cloud })
  function save() {
    cloud.stage(client.farm, client.players.sharedProfile())
    return cloud.flush()
  }
  if (cloud.state !== 'conflict') await save()
  return { ...client, cloud, save }
}

async function rankedDevice(api, mass) {
  const user = await register()
  const best = { w: mass, n: 2, k: 1, r: 1 }
  await legacy(user.idToken, { name: 'Daisy', avatar: 1, album: [0, 0, 0, 0], best }, { cash: 12345678 })
  return device(api, user)
}

integration('a returning player recovers higher heist scores without losing local bests', async t => {
  const api = await start(t)
  const user = await register()
  await legacy(user.idToken, {
    name: 'Fern', avatar: 0, album: [0, 0, 0, 0], best: null, heist: { bakery: 14, ranch: 3 },
  }, { heist: { bakery: 7, ranch: 8 } })
  const first = await device(api, user)
  await first.players.request('read')
  await first.cloud.flush()
  const returning = await device(api, user)
  await returning.players.request('read')
  assert.equal(returning.players.scores('bakery', true).place, 1)
  assert.equal(returning.farm.heist.bakery, 14)
  assert.equal(returning.farm.heist.ranch, 8)
})

integration('online contacts supersede snapshots and offline copies stay disconnected', async t => {
  const api = await start(t)
  const a = await rankedDevice(api, 3.2)
  const b = await rankedDevice(api, 3)
  const p = a.players
  p.importCard(p.decode(b.players.card()))
  await p.request('request', b.players.me().id)
  await b.players.request('accept', p.me().id)
  await p.request('read')
  assert.equal(p.friends().length, 1)
  assert.equal(p.friends()[0].id, b.players.me().id)
  assert.ok(!Object.hasOwn(p.online.weight[0], 'cardId'))
  assert.equal(p.scores('weight', true).place, 1)
  b.cloud.record('harvest', 5, false)
  b.farm.cash += 1230
  b.farm.book['0-1'] = 1
  b.farm.records.unshift({ name: '日焰巨型西瓜', w: 3.28, v: 1230, n: 0, k: 1, region: 0, mutation: 0 })
  await b.save()
  await p.request('read')
  assert.equal(p.scores('weight').place, 2)
  assert.equal(p.scores('weight', true).place, 2)
  const exported = browser()
  await assert.rejects(exported.players.request('read'), /unavailable/)
  assert.equal(exported.requests.length, 0)
})

integration('only shared farms appear on scorecards and accepted friend lists', async t => {
  const api = await start(t)
  const a = await rankedDevice(api, 4.56)
  const owner = a.players
  const friend = (await rankedDevice(api, 3)).players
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
  await owner.request('read')
  await friend.request('read')
  assert.ok(!JSON.stringify(friend.online).includes('12345678'))
  assert.ok(!JSON.stringify(friend.online).includes('visit'))
  await friend.request('request', owner.me().id)
  assert.ok(!friend.online.outgoing[0].visit)
  await owner.request('accept', friend.me().id)
  await friend.request('read')
  assert.equal(friend.friends()[0].visit[1][0][1], 456)
  owner.setVisits(false, [49])
  await owner.request('read')
  await friend.request('read')
  assert.ok(!friend.friends()[0].visit)
  assert.ok(!friend.decode(owner.card()).visit)
})

integration('a lost acknowledgement followed by another action recovers only on the correct account', async t => {
  const api = await start(t)
  const user = await register()
  const storage = new Map()
  let loseResponse = false
  const client = await device(api, user, {
    storage,
    async send(url, args) {
      const response = await fetch(url, args)
      if (loseResponse) {
        client.cloud.record('feedBag')
        client.farm.cash -= 60
        client.cloud.stage(client.farm, client.players.sharedProfile())
        throw Error('connection dropped')
      }
      return response
    },
  })
  loseResponse = true
  client.cloud.record('reward', 'daily')
  client.farm.cash += 120
  await assert.rejects(client.save(), /connection dropped/)
  client.cloud.close()
  const other = await device(api, await register(), { storage })
  assert.equal(other.farm.cash, 160)
  const recovered = await device(api, user, { storage })
  assert.equal(recovered.farm.cash, 220)
  const fresh = await device(api, user)
  assert.equal(fresh.farm.cash, 220)
})

integration('offline changes survive a restart for export without replacing another device’s progress', async t => {
  const api = await start(t)
  const user = await register()
  const storage = new Map()
  const first = await device(api, user, { storage })
  first.cloud.record('feedBag')
  first.farm.cash -= 60
  first.cloud.stage(first.farm, first.players.sharedProfile())
  first.cloud.close()

  const second = await device(api, user)
  second.cloud.record('reward', 'daily')
  second.farm.cash += 120
  await second.save()

  const reopened = await device(api, user, { storage })
  assert.equal(reopened.farm.cash, 100)
  await assert.rejects(reopened.cloud.flush(), /changed/)
  const latest = await api.request(user.idToken, { action: 'load' })
  assert.equal(latest.progress.cash, 280)
})
