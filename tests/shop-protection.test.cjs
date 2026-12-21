const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const read = name => readFileSync(join(__dirname, '..', name), 'utf8')
const files = Array.from(read('index.html').matchAll(/src="(src\/market\/\w+\.js)/g), match => match[1])
const shop = new vm.Script(files.filter(name => !name.endsWith('assistant.js')).map(read).join('\n;') +
  '\n;({market, farmCheckout, purchaseCareUI, clubPanel})')

function element() {
  const children = new Map()
  return {
    dataset: {}, isConnected: true, nodes: [],
    querySelector(key) {
      if (key === 'form' && !this.innerHTML?.includes('<form>')) return null
      if (!children.has(key)) children.set(key, element())
      return children.get(key)
    },
    querySelectorAll(key) { return key === 'nav button' ? [element(), element()] : [] },
    addEventListener() {}, setAttribute() {}, focus() {}, showModal() { this.open = true },
    append(node) { this.nodes.push(node) },
    replaceChildren(...children) { this.nodes = children },
    replaceWith(updated) { this.replaced = updated },
  }
}

function render(checkout, paymentHelp, english = false) {
  const cloud = checkout === undefined && !paymentHelp ? null : { checkout, paymentHelp, day: () => 1, wallet: { gems: 0 } }
  const root = element()
  const $ = key => root.querySelector(key)
  const copied = []
  const ui = shop.runInNewContext({
    farmCloud: cloud, cloudFarm: cloud, $, s: { records: [] }, num: String, walletBalance: () => 0,
    gameTime: () => 1, labelOf: (zh, en) => english ? en : zh, window: element(), performance,
    document: { createElement: element }, sceneClock: () => 0, closeModal() {}, diamondArt() {},
    navigator: { clipboard: { writeText: async value => copied.push(value) } },
    modal(name, html) { $('body').innerHTML = html },
  })
  ui.market.page('topup')
  return { ...ui, $, copied, mall: $('mall').innerHTML }
}

test('pack controls use the original SKU and list only its allowed methods', () => {
  const payments = { sandbox: false, methods: ['paypal', 'stripe'], subscriptions: ['paypal'] }
  const { mall, farmCheckout, $, clubPanel } = render({ ...payments, products: { gems200: ['stripe'], pass: [] } })
  assert.match(mall, /data-m="pack:1"/)
  assert.doesNotMatch(mall, /data-m="pack:[023]"|data-m="club:member"/)
  farmCheckout.open('gems60')
  assert.equal($('body').innerHTML, undefined)
  farmCheckout.open('gems200')
  assert.match($('body').innerHTML, /RM 18\.00/)
  const buttons = $('body').querySelector('.checkout').nodes
  assert.deepEqual(buttons.map(b => b.dataset.provider).filter(Boolean), ['stripe'])
  assert.match(buttons.at(-1).textContent, /购买保障/)
  clubPanel.open('pass')
  assert.doesNotMatch($('clubSheet').innerHTML, /data-club="pay"/)
})

test('Club and pass can sell independently of gem packs, while a paused shop keeps cancellation and help', () => {
  const onlyClub = render({ products: { member: ['paypal'] }, methods: [], sandbox: false })
  assert.doesNotMatch(onlyClub.mall, /page:topup/)
  onlyClub.clubPanel.open('member')
  assert.match(onlyClub.$('clubSheet').innerHTML, /data-club="pay"/)
  const onlyPass = render({ products: { pass: ['paypal'] }, sandbox: false })
  assert.doesNotMatch(onlyPass.mall, /page:topup|club:member/)
  onlyPass.clubPanel.open('pass')
  assert.match(onlyPass.$('clubSheet').innerHTML, /data-club="pay"/)
  const paused = render({
    products: {}, sandbox: false, club: { provider: 'paypal', renewal: 'active', paidUntil: 1234, sen: 1290 },
  })
  assert.match(paused.mall, /购买保障/)
  paused.clubPanel.open('member')
  assert.match(paused.$('clubSheet').innerHTML, /data-club="stopRenewal"/)
  assert.doesNotMatch(paused.$('clubSheet').innerHTML, /data-club="pay"/)
  const hold = render({ products: { gems60: ['paypal'] }, onHold: true })
  assert.doesNotMatch(hold.mall, /page:topup/)
  assert.match(hold.mall, /订单审核中/)
})

test('legacy methods still work and offline shops keep local simulated purchases', () => {
  const { farmCheckout } = render({ methods: ['stripe'], subscriptions: ['paypal'], sandbox: false })
  assert.deepEqual(Array.from(farmCheckout.methodsFor('gems60')), ['stripe'])
  assert.deepEqual(Array.from(farmCheckout.methodsFor('member')), ['paypal'])
  assert.equal(farmCheckout.methodsFor('gift').length, 0)
  const offline = render()
  assert.match(offline.mall, /模拟充值/)
  assert.doesNotMatch(offline.mall, /购买保障/)
})

test('support sends only an internal order ID and issue type, including when all billing is off', async () => {
  const calls = []
  const id = 'a5'.repeat(16)
  const order = { id, product: 'gems60', provider: 'paypal', status: 'paid', sen: 600, created: 1234, url: 'private-token' }
  const saved = { reason: 'missing', status: 'open', updated: 1235 }
  const { $, copied, purchaseCareUI, mall } = render(null, async command => {
    calls.push({ ...command })
    if (command.action === 'report') return { ticket: saved }
    return { orders: [order], supportEmail: 'help@example.test' }
  }, true)
  assert.match(mall, /Purchase support/)
  await purchaseCareUI.open(id)
  const dialog = $('purchaseCare')
  const list = dialog.querySelector('[data-list]')
  const card = list.nodes[0]
  assert.equal(card.open, true)
  assert.equal(dialog.querySelector('[data-contact]').nodes.at(-1).href, 'mailto:help@example.test')
  assert.match(dialog.innerHTML, /Purchase and use terms/)
  assert.match(card.innerHTML, /60 gems/)
  assert.doesNotMatch(card.innerHTML, /private-token/)
  await card.querySelector('[data-copy]').onclick()
  assert.deepEqual(copied, [id])
  const form = card.querySelector('form')
  form.elements = { reason: { value: 'missing' } }
  await Promise.all([1, 2].map(() => form.onsubmit({ preventDefault() {} })))
  assert.deepEqual(calls, [{ action: 'orders' }, { action: 'report', id, reason: 'missing' }])
  assert.match(card.replaced.innerHTML, /Request sent/)
  assert.doesNotMatch(card.replaced.innerHTML, /<form>/)
  order.ticket = { ...saved, status: 'answered', reply: '<b>plain text only</b>' }
  await dialog.querySelector('[data-refresh]').onclick()
  assert.doesNotMatch(list.nodes[0].innerHTML, /plain text only/)
  assert.equal(list.nodes[0].querySelector('.careReply p').textContent, order.ticket.reply)
  assert.match(list.nodes[0].innerHTML, /Ask again/)
})
