const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const script = new vm.Script(readFileSync(join(__dirname, '../client/sync.js'), 'utf8')
  .replace('export async function', 'async function') + '\nopenFarm')

function session() {
  const saved = new Map()
  const requests = []
  let remote = {
    version: 0, progress: null, clock: Date.now(), offset: 0, rolls: {}, wallet: { cash: 160, gems: 0 },
  }
  let fail = false
  const open = script.runInNewContext({
    localStorage: {
      getItem: key => saved.get(key) || null,
      setItem: (key, value) => saved.set(key, value),
      removeItem: key => saved.delete(key),
    },
    crypto, AbortSignal, performance, queueMicrotask,
    setTimeout() {}, clearTimeout() {},
    window: { addEventListener() {} }, document: { hidden: false },
    async fetch(url, { body }) {
      const command = JSON.parse(body)
      if (command.action === 'save') {
        requests.push(command)
        if (fail === 'rejected') return { ok: false, json: () => ({ error: 'unverified' }) }
        if (fail === 'pending') return { ok: false, status: 425, json: () => ({ error: 'pending' }) }
        if (fail === 'large') return { ok: false, status: 413, json: () => ({ error: 'limit' }) }
        if (fail === 'before') throw Error('offline')
        remote = {
          ...remote, writeId: command.writeId, progress: command.progress, version: remote.version + 1,
          wallet: { cash: command.progress.cash, gems: command.progress.market?.gems ?? 0 },
        }
        if (fail === 'after') throw Error('offline')
      }
      return { ok: true, json: () => remote }
    },
  })
  return {
    open: () => open({ uid: 'owner', getIdToken: () => 'token' }, 'test'),
    requests, saved,
    interrupt(when) { fail = when },
  }
}

test('pending coins remain unavailable until the successful response, even through a retry', async () => {
  const local = session()
  const farm = await local.open()
  farm.record('harvest', 5, false)
  farm.stage({ cash: 1390 }, {})
  local.interrupt('before')
  await assert.rejects(farm.flush(), /offline/)
  assert.equal(farm.approving, true)
  assert.equal(farm.wallet.cash, 160)
  local.interrupt(false)
  await farm.flush()
  assert.equal(farm.wallet.cash, 1390)
  assert.equal(farm.approving, false)
  assert.equal(local.requests[0].writeId, local.requests[1].writeId)
})

test('a permanent rejection preserves the approved balance and stops automatic retries', async () => {
  const local = session()
  const farm = await local.open()
  farm.stage({ cash: 200, market: { gems: 300 } }, {})
  local.interrupt('rejected')
  await assert.rejects(farm.flush(), /unverified/)
  assert.equal(farm.wallet.gems, 0)
  assert.equal(farm.wallet.cash, 160)
  assert.equal(farm.rejection, 'unverified')
  await assert.rejects(farm.flush(), /changed/)
  assert.equal(local.requests.length, 1)
})

test('a delayed collection waits for the server timer and retries the exact same sale', async () => {
  const local = session()
  const farm = await local.open()
  farm.record('take', 0, true)
  farm.stage({ cash: 225 }, {})
  local.interrupt('pending')
  await assert.rejects(farm.flush(), /pending/)
  assert.equal(farm.state, 'pending')
  assert.equal(farm.wallet.cash, 160)
  local.interrupt(false)
  await farm.flush()
  assert.deepEqual(local.requests[1], local.requests[0])
  assert.equal(farm.wallet.cash, 225)
  assert.equal(farm.state, 'saved')
})

test('a timed round waits for its start to be confirmed without pausing ordinary autosaves', async () => {
  const local = session()
  const farm = await local.open()
  farm.record('launch')
  farm.stage({ cash: 160 }, {})
  assert.equal(farm.paused, true)
  await farm.flush()
  assert.equal(farm.paused, false)
  farm.record('grow')
  farm.stage({ cash: 160 }, {})
  assert.equal(farm.paused, false)
  local.interrupt('before')
  await assert.rejects(farm.flush(), /offline/)
  assert.equal(farm.paused, true)
  local.interrupt(false)
  await farm.flush()
  assert.equal(farm.paused, false)
})

test('an oversized save can be recovered locally without retrying it forever', async () => {
  const local = session()
  const farm = await local.open()
  farm.stage({ cash: 160 }, {})
  local.interrupt('large')
  await assert.rejects(farm.flush(), /too_large/)
  assert.equal(farm.state, 'conflict')
  assert.equal(local.saved.size, 1)
  await assert.rejects(farm.flush(), /changed/)
  assert.equal(local.requests.length, 1)
})

test('the first automatic save after reopening keeps an unacknowledged request intact', async () => {
  const local = session()
  const first = await local.open()
  first.record('reward', 'daily')
  first.stage({ cash: 280 }, {})
  local.interrupt('before')
  await assert.rejects(first.flush(), /offline/)
  first.close()
  local.interrupt(false)
  const reopened = await local.open()
  reopened.record('grow')
  reopened.stage({ cash: 280 }, {})
  await reopened.flush()
  assert.deepEqual(local.requests[1], local.requests[0])
  assert.equal(local.requests[2].version, 1)
  assert.deepEqual(local.requests[2].actions.map(event => event[1]), ['grow'])
})

for (const failure of ['before', 'after']) {
  test('an interrupted save ' + failure + ' commit recovers each action once after reload', async () => {
    const local = session()
    const first = await local.open()
    first.record('harvest', 5, false)
    first.stage({ cash: 1390 }, {})
    local.interrupt(failure)
    await assert.rejects(first.flush(), /offline/)
    first.record('water', 6)
    first.stage({ cash: 1390 }, {})
    local.interrupt(false)
    const next = await local.open()
    await next.flush()
    const retry = local.requests.slice(1)
    const types = retry.flatMap(request => request.actions.map(event => event[1]))
    assert.deepEqual(types, failure === 'before' ? ['harvest', 'water'] : ['water'])
    assert.equal(retry[0].version, failure === 'before' ? 0 : 1)
    assert.equal(local.saved.size, 0)
    assert.equal(next.state, 'saved')
  })
}
