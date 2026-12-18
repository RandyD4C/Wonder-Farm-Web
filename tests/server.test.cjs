const test = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const { randomBytes } = require('node:crypto')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { createFarmServer } = require('../server.cjs')

const token = () => randomBytes(32).toString('hex')
const profile = (name, weight = 0, album = [0, 0, 0, 0]) => ({
  name, avatar: 2, album, best: weight ? { w: weight, n: 1, r: 3, k: 1 } : null,
})

async function start(t, file = ':memory:') {
  const server = createFarmServer(file)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  async function close() {
    if (!server.listening) return
    server.close()
    await once(server, 'close')
  }
  t.after(close)
  const base = 'http://127.0.0.1:' + server.address().port
  const post = (key, body, headers = {}) => fetch(base + '/api/farm', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
  async function command(key, action, data, error) {
    const result = await post(key, action === 'sync' ? { action, profile: data } : { action, target: data })
    const body = await result.json()
    if (error) {
      assert.ok(!result.ok)
      assert.deepEqual(body, { error })
    } else {
      assert.equal(result.status, 200, JSON.stringify(body))
      assert.ok(!JSON.stringify(body).includes(key))
    }
    return body
  }
  return { base, post, command, close }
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
  assert.deepEqual(await (await fetch(base + '/api/farm')).json(), { version: 1 })
  const key = token()
  const valid = { action: 'sync', profile: profile('🎃') }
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
  const a = token(), b = token(), c = token()
  const player = (name, bakery, ranch) => ({ ...profile(name), heist: { bakery, ranch } })
  const first = await command(a, 'sync', player('Poppy', 48, 2))
  assert.equal(first.bakeryRank, 1)
  await command(b, 'sync', player('Sage', 48, 7))
  const third = await command(c, 'sync', player('Olive', 45, 0))
  assert.equal(third.bakeryRank, 3)
  assert.equal(third.ranchRank, null)
  assert.equal(third.ranch.length, 2)
  assert.equal(third.ranch[0].name, 'Sage')
  const update = await command(a, 'sync', player('Poppy', 1, 4))
  assert.deepEqual(update.me.heist, { bakery: 48, ranch: 4 })
  assert.equal(update.bakeryRank, 1)
  assert.equal(update.ranchRank, 2)
  const legacy = await command(a, 'sync', profile('New name', 4))
  assert.deepEqual(legacy.me.heist, update.me.heist)
  assert.equal(legacy.weightRank, 1)
})

test('ties share a rank, player scores update and ranks extend beyond the first 50', async (t) => {
  const { command } = await start(t)
  const a = token(), b = token(), c = token()
  const one = await command(a, 'sync', profile('小小', 6.2, [36, 20, 8, 1]))
  await command(b, 'sync', profile('二号', 6.2, [36, 36, 36, 36]))
  const three = await command(c, 'sync', profile('三号', 1.01, [36, 20, 8, 1]))
  assert.equal(three.weightRank, 3)
  assert.equal(three.albumRank, 2)
  assert.equal(three.album[0].name, '二号')
  const changed = await command(a, 'sync', profile('新名', 6.2, [36, 20, 8, 1]))
  assert.equal(changed.weightRank, 1)
  assert.equal(changed.albumRank, 2)
  assert.equal(changed.me.id, one.me.id)
  assert.equal(changed.total, 3)
  for (let i = 0; i < 50; i++) {
    await command(token(), 'sync', profile('Farm ' + i, 3.2, [36, 36, 0, 0]))
  }
  const result = await command(c, 'read')
  assert.equal(result.weight.length, 50)
  assert.equal(result.album.length, 50)
  assert.equal(result.weightRank, 53)
  assert.equal(result.albumRank, 52)
  assert.equal(result.total, 53)
})

test('only recipients can accept, and contacts survive restart, removal and account deletion', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'wonder-farm-'))
  const file = join(dir, 'farm.sqlite')
  const initial = await start(t, file)
  let restarted
  t.after(async () => {
    await restarted?.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const a = token(), b = token(), c = token()
  const first = (await initial.command(a, 'sync', profile('一', 2))).me
  const second = (await initial.command(b, 'sync', profile('二', 3))).me
  await initial.command(c, 'sync', profile('三', 4))
  await initial.command(a, 'request', first.id, 'self')
  const invite = await initial.command(a, 'request', second.id)
  assert.deepEqual(invite.outgoing, [second])
  assert.deepEqual((await initial.command(b, 'read')).incoming, [first])
  await initial.command(b, 'request', first.id, 'exists')
  await initial.command(a, 'accept', second.id, 'not_found')
  await initial.command(c, 'accept', first.id, 'not_found')
  assert.deepEqual((await initial.command(b, 'accept', first.id)).friends, [first])
  await initial.close()

  restarted = await start(t, file)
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
  assert.equal((await command(b, 'leave')).me, null)
  await command(b, 'read', null, 'unknown_player')
  await command(a, 'request', second.id, 'not_found')
  const after = await command(a, 'read')
  assert.deepEqual(after.friends, [])
  assert.deepEqual((await command(c, 'read')).outgoing, [])
  assert.equal(after.total, 2)
  assert.equal(after.weightRank, 2)
})
