const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const {
  integration: test, start: startApi, register, token, saveCommand, legacy, project, firestoreHost,
} = require('./firebase.cjs')

const profile = (name, weight = 0, album = [0, 0, 0, 0]) => ({
  name, avatar: 2, album, best: weight ? { w: weight, n: 1, r: 3, k: 1 } : null,
})

async function start(t) {
  const api = await startApi(t)
  const versions = new Map()
  async function command(key, action, data, error) {
    if (action === 'legacy') {
      const saved = await legacy(key, data)
      versions.set(key, saved.version)
      return api.request(key, { action: 'read' })
    }
    const body = action === 'sync'
      ? saveCommand(data, versions.get(key), versions.has(key) ? (await api.request(key, { action: 'load' })).progress : {})
      : { action, target: data }
    const response = await api.post(key, body)
    const result = await response.json()
    if (error) {
      assert.ok(!response.ok)
      assert.deepEqual(result, { error })
      return
    }

    assert.equal(response.status, 200, JSON.stringify(result))
    if (action !== 'sync') return result
    versions.set(key, result.version)
    return api.request(key, { action: 'read' })
  }

  return { ...api, command }
}

test('only serves the game and accepts bounded, same-origin JSON requests', async (t) => {
  const { base, post, command } = await start(t)
  for (const route of ['/', '/index.html', '/styles/base.css', '/src/main.js?v=1']) {
    const result = await fetch(base + route)
    assert.equal(result.status, 200)
    await result.text()
  }
  for (const route of ['/server.cjs', '/.git/config', '/tests/server.test.cjs', '/src/%2e%2e%2fserver.cjs', '/src/farm.sqlite']) {
    assert.equal((await fetch(base + route)).status, 404)
  }
  assert.equal((await (await fetch(base + '/api/config')).json()).projectId, project)
  assert.equal((await fetch(base + '/api/farm')).status, 405)
  const key = await token()
  const valid = saveCommand(profile('🎃'))
  assert.equal((await post('0'.repeat(64), valid)).status, 401)
  assert.equal((await post('', valid)).status, 401)
  assert.equal((await post(key, valid, { Origin: 'https://other.example' })).status, 403)
  assert.equal((await post(key, valid, { 'Content-Type': 'text/plain' })).status, 400)
  assert.equal((await post(key, 'x'.repeat(2049))).status, 413)
  assert.equal((await post(key, '{')).status, 400)
  for (const invalid of [
    { name: '   ' }, { name: '1234567890123' }, { name: '\u202EHello' }, { name: '<img>' },
    { avatar: -1 }, { album: [0, 0, 0, 37] }, { album: [1] }, { album: [0, 0, 0.1, 1] },
    { best: { w: 6.21, n: 0, k: 0, r: 0 } }, { best: { w: 1.011, n: 0, k: 0, r: 0 } },
    { best: { w: 1, n: 6, k: 0, r: 0 } }, { best: 'bad' },
    { frame: 'unknown' }, { visit: { arbitrary: 'data' } }, { visit: ['_'.repeat(65), [], '', ''] },
    { heist: { bakery: 2.5, ranch: 1 } }, { heist: { bakery: -1, ranch: 1 } },
    { heist: { bakery: 1, ranch: Number.MAX_SAFE_INTEGER + 1 } }, { heist: null },
    { visit: ['_'.repeat(64), [[12, 750]], '', ''] }, { visit: ['_'.repeat(64), [[0, 111], [0, 120]], '', ''] },
    { visit: ['_'.repeat(64), [], '<img>', ''] }, { visit: ['_'.repeat(64), [], '', 'unknown'] },
  ]) await command(key, 'sync', { ...valid.profile, ...invalid }, 'invalid')
  await command(key, 'read', null, 'unknown_player')
  const first = await command(key, 'sync', { ...valid.profile, privateSave: 'secret' })
  assert.match(first.me.id, /^[A-HJ-NP-Z2-9]{8}$/)
  assert.deepEqual(first.me, { id: first.me.id, ...valid.profile })
  assert.equal(first.weightRank, null)
  assert.equal(first.albumRank, null)
  assert.deepEqual(first.weight, [])
  assert.deepEqual(first.album, [])
})

test('heist boards preserve personal bests independently across stale or older clients', async (t) => {
  const { command } = await start(t)
  const a = await token(), b = await token(), c = await token()
  const player = (name, bakery, ranch) => ({ ...profile(name), heist: { bakery, ranch } })
  const first = await command(a, 'legacy', player('Poppy', 48, 2))
  assert.equal(first.bakeryRank, 1)
  await command(b, 'legacy', player('Sage', 48, 7))
  const third = await command(c, 'legacy', player('Olive', 45, 0))
  assert.equal(third.bakeryRank, 3)
  assert.equal(third.ranchRank, null)
  assert.equal(third.ranch.length, 2)
  assert.equal(third.ranch[0].name, 'Sage')
  await command(a, 'sync', player('Poppy', 1, 4), 'unverified')
  const renamed = await command(a, 'sync', player('New name', 48, 2))
  assert.deepEqual(renamed.me.heist, { bakery: 48, ranch: 2 })
  assert.equal(renamed.bakeryRank, 1)
  assert.equal(renamed.ranchRank, 2)
})

test('a rejected write leaves both the wallet and all four boards intact, including after a restart', async t => {
  const api = await start(t)
  const key = await token()
  const info = profile('Mint')
  const initial = await api.request(key, { action: 'load', offset: -480 })
  const forged = saveCommand(info, 0, { cash: 5000 })
  await api.request(key, forged, 422)
  const loaded = await api.request(key, { action: 'load', offset: 420 })
  assert.equal(loaded.version, 0)
  assert.equal(loaded.offset, -480)
  assert.deepEqual(loaded.rolls, initial.rolls)

  const best = { w: 3.28, n: 0, k: 1, r: 0 }
  const harvest = saveCommand({ ...info, best, album: [1, 0, 0, 0] }, 0, {
    cash: 1390, book: { '0-1': 1 },
    records: [{ w: 3.28, n: 0, k: 1, region: 0, name: '日焰巨型西瓜', v: 1230, mutation: 0 }],
  })
  harvest.actions = [[loaded.clock, 'harvest', 5, false]]
  const result = await api.request(key, harvest)
  await api.close()
  const { request } = await start(t)
  assert.deepEqual(await request(key, harvest), result)
  const changed = structuredClone(harvest)
  changed.progress.cash = 1480
  await request(key, changed, 409)
  for (const change of [
    c => { c.progress.cash++ },
    c => { c.progress.market = { gems: 1 } },
    c => { c.profile.best.w = 6.2 },
    c => { c.profile.album[0] = 36 },
    c => { c.profile.heist = { bakery: 70, ranch: 10 } },
    c => { c.actions = harvest.actions },
  ]) {
    const next = saveCommand(structuredClone(harvest.profile), 1, structuredClone(harvest.progress))
    change(next)
    await request(key, next, 422)
  }

  const after = await request(key, { action: 'load' })
  assert.deepEqual(after.wallet, { cash: 1390, gems: 0 })
  assert.equal(after.version, 1)
  const boards = await request(key, { action: 'read' })
  assert.deepEqual(boards.weight[0].best, best)
  assert.deepEqual(boards.album[0].album, [1, 0, 0, 0])
  assert.deepEqual(boards.ranch, [])
  assert.deepEqual(boards.bakery, [])
})

test('two devices claiming the same reward concurrently receive just one credit', async t => {
  const { post, request } = await start(t)
  const { idToken, localId } = await register()
  const initial = await request(idToken, { action: 'load' })
  const claims = ['Phone', 'Desktop'].map(name => ({
    ...saveCommand(profile(name), initial.version, { cash: 280 }),
    actions: [[initial.clock, 'reward', 'daily']],
  }))
  const results = await Promise.all(claims.map(body => post(idToken, body)))
  assert.deepEqual(results.map(response => response.status).sort(), [200, 409])

  const winner = results.findIndex(response => response.ok)
  const receipt = await results[winner].json()
  assert.deepEqual(await request(idToken, claims[winner]), receipt)
  const restored = await request(idToken, { action: 'load' })
  assert.equal(restored.version, 1)
  assert.equal(restored.wallet.cash, 280)
  assert.equal(restored.writeId, claims[winner].writeId)

  // Even the signed-in owner may only update the verifier through the API.
  const base = 'http://' + firestoreHost + '/v1/projects/' + project + '/databases/(default)/documents'
  const url = base + '/farms/' + localId + '/private/authority'
  for (const method of ['GET', 'PATCH']) {
    const response = await fetch(url, {
      method, headers: { Authorization: 'Bearer ' + idToken, 'Content-Type': 'application/json' },
      body: method === 'PATCH' ? JSON.stringify({ fields: { version: { integerValue: '0' } } }) : undefined,
    })
    assert.equal(response.status, 403)
  }
})

test('ties share a rank, player scores update and ranks extend beyond the first 50', async (t) => {
  const { command, request } = await start(t)
  const a = await token(), b = await token(), c = await token()
  const one = await command(a, 'legacy', profile('小小', 6.2, [36, 20, 8, 1]))
  await command(b, 'legacy', profile('二号', 6.2, [36, 36, 36, 36]))
  const three = await command(c, 'legacy', profile('三号', 1.01, [36, 20, 8, 1]))
  assert.equal(three.weightRank, 3)
  assert.equal(three.albumRank, 2)
  assert.equal(three.album[0].name, '二号')
  const changed = await command(a, 'sync', profile('新名', 6.2, [36, 20, 8, 1]))
  assert.equal(changed.weightRank, 1)
  assert.equal(changed.albumRank, 2)
  assert.equal(changed.me.id, one.me.id)
  for (let i = 0; i < 50; i++) {
    await legacy(await token(), profile('Farm ' + i, 3.2, [36, 36, 0, 0]))
  }
  const result = await command(c, 'read')
  assert.equal(result.weight.length, 50)
  assert.equal(result.album.length, 50)
  assert.equal(result.weightRank, 53)
  assert.equal(result.albumRank, 52)
  assert.equal(result.weight[0].best.w, 6.2)
})

test('only recipients can accept, and mutual contacts survive server restarts', async t => {
  const initial = await start(t)
  const a = await token(), b = await token(), c = await token()
  const first = (await initial.command(a, 'sync', profile('一'))).me
  const second = (await initial.command(b, 'sync', profile('二'))).me
  await initial.command(c, 'sync', profile('三'))
  await initial.command(a, 'request', first.id, 'self')
  const invite = await initial.command(a, 'request', second.id)
  assert.deepEqual(invite.outgoing, [second])
  assert.deepEqual((await initial.command(b, 'read')).incoming, [first])
  await initial.command(b, 'request', first.id, 'exists')
  await initial.command(a, 'accept', second.id, 'not_found')
  await initial.command(c, 'accept', first.id, 'not_found')
  assert.deepEqual((await initial.command(b, 'accept', first.id)).friends, [first])
  await initial.close()

  const restarted = await start(t)
  const { command } = restarted
  assert.deepEqual((await command(a, 'read')).friends, [second])
  assert.deepEqual((await command(a, 'remove', second.id)).friends, [])
  await command(b, 'request', first.id)
  await command(a, 'remove', second.id)
  assert.deepEqual((await command(b, 'read')).outgoing, [])
  await command(b, 'request', first.id)
  await command(b, 'remove', first.id)
  assert.deepEqual((await command(a, 'read')).incoming, [])
  await command(a, 'request', second.id)
  await command(b, 'accept', first.id)
  await command(c, 'request', second.id)
  assert.deepEqual((await command(b, 'read')).friends, [first])
  assert.deepEqual((await command(c, 'read')).outgoing, [second])
  await command(b, 'remove', first.id)
  assert.deepEqual((await command(a, 'read')).friends, [])
})

test('a second sign-in restores the private farm and keeps a stale device from replacing it', async t => {
  const { request } = await start(t)
  const email = randomUUID() + '@example.com'
  const owner = await register(email)
  const other = await register()
  const a = owner.idToken
  const b = other.idToken
  const privateFarm = {
    cash: 39823, heistStars: { bakery: { 1: 3 }, ranch: {} },
    farmer: { cards: [{ name: 'Private card' }] },
  }
  const info = profile('Orchid', 2.9)
  const first = await legacy(a, info, privateFarm)
  const second = (await register(email, true)).idToken
  const loaded = await request(second, { action: 'load' })
  assert.deepEqual(loaded.progress, first.progress)
  assert.equal(loaded.id, first.id)
  const unrelated = await request(b, { action: 'load', uid: owner.localId })
  assert.equal(unrelated.version, 0)
  assert.equal(unrelated.progress, null)

  const next = saveCommand(info, loaded.version, { ...loaded.progress, cash: 39763 })
  next.actions = [[loaded.clock, 'feedBag']]
  const result = await request(second, next)
  assert.deepEqual(await request(second, next), result)
  const stale = saveCommand(profile('Old name'), first.version)
  assert.deepEqual(await request(a, stale, 409), { error: 'conflict' })
  assert.deepEqual((await request(a, { action: 'load' })).progress, next.progress)

  await request(b, saveCommand(profile('Guest')))
  const board = await request(b, { action: 'read' })
  assert.deepEqual(board.weight, [{ id: first.id, ...next.profile }])
  for (const text of [owner.localId, email, 'Private card', 'heistStars', 'cash']) {
    assert.ok(!JSON.stringify(board).includes(text))
  }

  const doc = 'http://' + firestoreHost + '/v1/projects/' + project + '/databases/(default)/documents/farms/' + owner.localId
  for (const method of ['GET', 'PATCH']) {
    const result = await fetch(doc, {
      method, headers: { Authorization: 'Bearer ' + b, 'Content-Type': 'application/json' },
      body: method === 'PATCH' ? JSON.stringify({ fields: { version: { integerValue: '23' } } }) : undefined,
    })
    assert.equal(result.status, 403)
  }
})

test('nickname matches retain distinct codes and never disclose visits to searchers', async t => {
  const { request } = await start(t)
  const a = await token(), b = await token()
  const publicInfo = profile('Apple Pie')
  const secret = { cardId: 'c123456abcdef', visit: ['_'.repeat(64), [], 'bunny', 'moon'] }
  const one = await request(a, saveCommand({ ...publicInfo, ...secret }))
  const two = await request(b, saveCommand(publicInfo))
  const { matches } = await request(b, { action: 'search', target: 'apple pie' })
  assert.deepEqual(matches.map(p => p.id).sort(), [one.id, two.id].sort())
  const byCode = await request(b, { action: 'search', target: one.id.toLowerCase() })
  assert.deepEqual(byCode.matches, [{ id: one.id, ...publicInfo }])
  assert.ok(!JSON.stringify(matches).includes('visit'))
  assert.ok(!JSON.stringify(matches).includes('cardId'))
})
