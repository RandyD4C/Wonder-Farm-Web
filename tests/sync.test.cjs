const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const script = new vm.Script(readFileSync(join(__dirname, '../client/sync.js'), 'utf8')
  .replace('export async function', 'async function') + '\nopenFarm')

function session(initial) {
  const saved = new Map()
  const requests = []
  let remote = initial ?? {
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

test('a pre-validation farm response requires a server update and leaves unsynced progress untouched', async () => {
  const local = session({ id: 'FERN', version: 14, writeId: 'previous', progress: { cash: 160 } })
  const pending = JSON.stringify({ version: 14, latest: { writeId: 'pending', progress: { cash: 280 } } })
  local.saved.set('wonder-farm:test:owner:pending', pending)

  await assert.rejects(local.open(), /incompatible_server/)
  assert.equal(local.saved.get('wonder-farm:test:owner:pending'), pending)
  assert.equal(local.requests.length, 0)
})

test('a checkout return opens the updated farm and keeps provider details out of the game API and URL', async () => {
  const id = 'b4'.repeat(16)
  const location = new URL('http://127.0.0.1:8000/?checkout=' + id + '&token=order&PayerID=buyer#farm')
  let gems = 20
  const open = script.runInNewContext({
    AbortSignal, URL, location,
    history: { replaceState(state, title, url) { location.href = url.href } },
    window: { addEventListener() {} }, document: { hidden: false },
    localStorage: { getItem: () => null },
    async fetch(url, { headers, body }) {
      assert.equal(headers.Authorization, 'Bearer owner')
      const command = JSON.parse(body)
      if (url === '/api/payments') {
        assert.deepEqual(command, { action: 'check', id })
        gems += 60
        return { ok: true, json: () => ({ id, status: 'paid' }) }
      }

      assert.equal(url, '/api/farm')
      assert.equal(command.action, 'load')
      return { ok: true, json: () => ({
        version: 2, clock: Date.now(), rolls: {}, wallet: { cash: 160, gems }, progress: { market: { gems } },
      }) }
    },
  })

  const farm = await open({ uid: 'test', getIdToken: () => 'owner' }, 'demo-test', ['paypal'])
  assert.equal(location.href, 'http://127.0.0.1:8000/#farm')
  assert.equal(farm.checkout.result.status, 'paid')
  assert.equal(farm.wallet.gems, 80)
  assert.equal(farm.progress.market.gems, 80)
})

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

test('a PayPal subscription return is private and a paused store still lets the account manage renewal', async () => {
  const id = 'f1'.repeat(16)
  const location = new URL('https://wonder-farm.web.app/?checkout=' + id + '&ba_token=secret&subscription_id=I-test&token=opaque#farm')
  const club = { id, provider: 'paypal', renewal: 'active', paidUntil: Date.now() + 86400000, sen: 1290 }
  const calls = []
  const open = script.runInNewContext({
    AbortSignal, URL, location,
    history: { replaceState(state, title, url) { location.href = url.href } },
    window: { addEventListener() {} }, document: { hidden: false },
    localStorage: { getItem: () => null },
    async fetch(url, { body }) {
      calls.push([url, JSON.parse(body)])
      if (url === '/api/payments') return { ok: true, json: () => ({ status: 'paid', club, onHold: true }) }
      return { ok: true, json: () => ({
        version: 2, clock: Date.now(), rolls: {}, wallet: { cash: 160, gems: 20 }, progress: {},
      }) }
    },
  })
  const farm = await open({ uid: 'test', getIdToken: () => 'owner' }, 'wonder-farm', {
    methods: [], subscriptions: [], sandbox: false,
  })
  assert.equal(location.href, 'https://wonder-farm.web.app/#farm')
  assert.deepEqual(calls[0], ['/api/payments', { action: 'check', id }])
  assert.equal(farm.checkout.club.renewal, 'active')
  assert.equal(farm.checkout.onHold, true)
  assert.equal(farm.checkout.sandbox, false)
  await farm.checkout.request({ action: 'cancelRenewal', id })
  assert.deepEqual(calls.at(-1), ['/api/payments', { action: 'cancelRenewal', id }])
})
