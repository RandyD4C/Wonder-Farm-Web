const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const source = path => readFileSync(join(__dirname, '..', path), 'utf8')
const checkoutUI = new vm.Script(source('src/market/checkout.js') + '\n;farmCheckout')
const sync = new vm.Script(source('client/sync.js').replace('export async function', 'async function') + '\n;openFarm')
const id = 'a1'.repeat(16)
const order = { id, provider: 'paypal', product: 'gems60', sen: 600, status: 'pending' }

function screen(checkout, english = false, farm = { checkout, flush: async () => {} }) {
  const dialog = new EventTarget()
  const timers = new Map()
  const paths = []
  const managed = []
  const status = {}
  const buttons = []
  const panel = { append(button) { button.isConnected = true; buttons.push(button) } }
  const body = { querySelector: selector => ({ '.checkout': panel, '[role="status"]': status })[selector] }
  function modal(title, html) {
    for (const button of buttons.splice(0)) button.isConnected = false
    Object.assign(dialog, { open: true, title, html })
  }
  function closeModal() {
    dialog.open = false
    dialog.dispatchEvent(new Event('close'))
  }
  const app = checkoutUI.runInNewContext({
    farmCloud: farm, cloudFarm: farm, canStore: true, olderJournal: () => farm.state === 'conflict',
    modal, closeModal, $: key => ({ modal: dialog, body })[key],
    document: { createElement: () => ({ dataset: {} }) },
    location: { replace: path => paths.push(path), reload: () => paths.push('/') },
    market: { page: tab => assert.equal(tab, 'topup') },
    clubPanel: { open: page => managed.push(page) },
    labelOf: (zh, en) => english ? en : zh, num: String,
    gemPacks: [{ id: 'gems60', base: 60, gift: 0 }],
    farmClub: { offers: { member: [] }, name: () => 'Farm Club' },
    setTimeout(fn, delay) { timers.set(fn, delay); return fn },
    clearTimeout(fn) { timers.delete(fn) },
  })
  app.landing()
  function next() {
    assert.equal(timers.size, 1)
    const [fn] = timers.keys()
    timers.delete(fn)
    return fn()
  }
  return { app, dialog, buttons, status, timers, paths, managed, next, closeModal, modal, farm }
}

test('a pending Club order survives a cleared lock, then reloads the verified farm and success receipt once', async () => {
  const location = new URL('https://example.test/?checkout=' + id + '&subscription_id=private')
  const checks = []
  const paidUntil = Date.now() + 30 * 86400000
  let paid = false
  const open = sync.runInNewContext({
    AbortSignal, URL, location, clearTimeout, history: { replaceState(state, title, url) { location.href = url } },
    localStorage: { getItem: () => null }, window: { addEventListener() {} }, document: { hidden: false },
    async fetch(route, { body }) {
      if (route === '/api/payments') {
        checks.push(JSON.parse(body))
        return { ok: true, json: () => ({
          ...order, product: 'member', recurring: true, sen: 1290, status: paid ? 'paid' : 'pending',
          club: { id, renewal: 'active', paidUntil: paid ? paidUntil : 0 },
        }) }
      }
      assert.equal(route, '/api/farm')
      return { ok: true, json: () => ({
        version: paid ? 2 : 1, clock: Date.now(), rolls: {}, wallet: { cash: 160, gems: 0 },
        progress: { club: { month: paid ? { paidUntil } : null } },
      }) }
    },
  })
  const boot = () => open({ uid: 'player', getIdToken: () => 'token' }, 'demo', { sandbox: true })
  const farm = await boot()
  const pending = screen(farm.checkout, false, farm)
  assert.equal(farm.checkout.result, null)
  assert.match(pending.status.textContent, /自动查询/)
  await pending.next()
  assert.deepEqual(pending.paths, [])
  paid = true
  await pending.next()
  assert.equal(farm.progress.club.month, null)
  assert.deepEqual(pending.paths, ['/?checkout=' + id])
  assert.equal(pending.timers.size, 0)

  location.href = new URL(pending.paths[0], location)
  const updated = await boot()
  const receipt = screen(updated.checkout, false, updated)
  assert.equal(location.search, '')
  assert.deepEqual(checks, Array(4).fill({ action: 'check', id }))
  assert.equal(updated.progress.club.month.paidUntil, paidUntil)
  assert.equal(receipt.dialog.title, '测试购买成功')
  assert.match(receipt.dialog.html, /Farm Club · RM 12.90 · PayPal/)
  assert.equal(receipt.timers.size, 0)
  assert.equal(updated.checkout.result, null)
})

test('a failed return check keeps only the internal ID for manual retry, without a cancel action', async () => {
  const location = new URL('https://example.test/?checkout=' + id + '&token=private&PayerID=buyer')
  const open = sync.runInNewContext({
    AbortSignal, URL, location, clearTimeout, history: { replaceState(state, title, url) { location.href = url } },
    localStorage: { getItem: () => null }, window: { addEventListener() {} }, document: { hidden: false },
    async fetch(route) {
      if (route === '/api/payments') throw Error('offline')
      return { ok: true, json: () => ({ version: 2, clock: Date.now(), rolls: {}, wallet: { cash: 160, gems: 60 } }) }
    },
  })
  const farm = await open({ uid: 'player', getIdToken: () => 'token' }, 'demo', { sandbox: false })
  assert.equal(location.search, '')
  const ui = screen(farm.checkout, true, farm)
  assert.equal(ui.dialog.title, 'Checkout unavailable')
  assert.equal(ui.buttons.length, 1)
  await ui.buttons[0].onclick()
  assert.deepEqual(ui.paths, ['/?checkout=' + id])
})

test('checks are bounded, recover from a network error and never follow a different receipt', async () => {
  let calls = 0
  const ui = screen({ result: order, async request() {
    if (++calls === 1) throw Error('offline')
    if (calls === 2) return { ...order, id: 'different', status: 'paid' }
    return order
  } }, true)
  assert.match(ui.status.textContent, /Checking automatically/)
  let elapsed = 0
  while (ui.timers.size && calls < 10) {
    elapsed += ui.timers.values().next().value
    await ui.next()
  }
  assert.equal(calls, 8)
  assert.equal(elapsed, 60000)
  assert.deepEqual(ui.paths, [])
  assert.match(ui.status.textContent, /Check payment/)
  assert.equal(ui.buttons[0].disabled, false)
  await ui.buttons[0].onclick()
  assert.deepEqual(ui.paths, ['/?checkout=' + id])
})

test('closing a pending receipt cancels its timer and managing Club ignores late confirmation', async () => {
  const closed = screen({ result: order })
  closed.closeModal()
  assert.equal(closed.timers.size, 0)
  assert.equal(closed.app.waiting(), false)

  const reply = Promise.withResolvers()
  let checks = 0
  const ui = screen({ result: order, club: { id, renewal: 'active' }, request() {
    checks++
    return reply.promise
  } })
  const inFlight = ui.next()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(checks, 1)
  assert.equal(ui.buttons[0].disabled, true)
  assert.equal(ui.timers.size, 0)
  ui.buttons[1].onclick()
  assert.deepEqual(ui.managed, ['member'])
  reply.resolve({ ...order, status: 'paid' })
  await inFlight
  assert.deepEqual(ui.paths, [])
  assert.equal(ui.timers.size, 0)
})

test('a replaced dialog or a cloud conflict cannot redirect the player after confirmation', async () => {
  for (const interrupt of [ui => ui.modal('Other', ''), ui => { ui.farm.state = 'conflict' }]) {
    const ui = screen({ result: order, async request() {
      interrupt(ui)
      return { ...order, status: 'paid' }
    } })
    await ui.next()
    assert.deepEqual(ui.paths, [])
    assert.equal(ui.timers.size, 0)
    assert.equal(ui.app.waiting(), false)
  }
})

test('only pending orders with an ID start automatic checks', () => {
  for (const result of [{ status: 'pending' }, ...['open', 'unavailable', 'declined', 'paid', 'review', 'cancelled']
    .map(status => ({ ...order, status }))]) {
    const ui = screen({ result })
    assert.equal(ui.app.waiting(), false)
    assert.equal(ui.timers.size, 0)
  }
})
