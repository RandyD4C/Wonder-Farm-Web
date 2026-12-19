const assert = require('node:assert/strict')
const { randomBytes } = require('node:crypto')
const { integration: test, start: startApi, saveCommand, token } = require('./firebase.cjs')

const order = (op, args = {}) => ({ op, rid: randomBytes(16).toString('hex'), ...args })
const crop = { n: 0, k: 1, region: 0, mass: 3.28, v: 984 }
const listing = (good = crop, price = 123) => order('post', { good, price })
const profile = name => ({
  name, avatar: 3, album: [1, 0, 0, 0], best: null, cardId: 'c987654321abc',
  visit: ['_'.repeat(64), [], 'bunny', 'moon'],
})

async function start(t) {
  const { request, close } = await startApi(t)

  async function joinFarm(key, name) {
    const info = profile(name)
    await request(key, saveCommand(info, 0, { info }))
    return request(key, { action: 'read' })
  }

  async function trade(key, target = { op: 'browse' }, status = 200) {
    if (typeof target?.rid === 'string' && /^[a-f0-9]{32}$/.test(target.rid)) {
      const { id, version, progress } = await request(key, { action: 'load' })
      if (progress.pendingTrade?.target.rid !== target.rid) {
        progress.pendingTrade = { me: id, target }
        await request(key, saveCommand(progress.info, version, progress))
      }
    }

    return request(key, { action: 'exchange', target }, status)
  }

  return { close, joinFarm, trade, read: key => request(key, { action: 'read' }) }
}

test('the exchange uses existing accounts, reveals only public seller details and checks permissions', async t => {
  const { trade, joinFarm } = await start(t)
  const a = await token(), b = await token()
  assert.deepEqual(await trade(a, undefined, 404), { error: 'unknown_player' })
  const seller = (await joinFarm(a, '栗子')).me.id
  const viewer = (await joinFarm(b, '桃子')).me.id
  assert.deepEqual(await trade(a), { me: seller, offers: [], mine: [], purchases: [], receipt: null })
  const result = await trade(a, listing())
  const { id } = result.receipt
  assert.ok(id > 0)
  assert.deepEqual(result.mine, [{ ...result.offers[0], status: 'open' }])
  const browse = await trade(b)
  assert.equal(browse.me, viewer)
  assert.deepEqual(browse.mine, [])
  assert.deepEqual(browse.offers, [{ id, seller, name: '栗子', avatar: 3, price: 123, good: crop,
    created: result.offers[0].created }])
  assert.ok(Number.isSafeInteger(browse.offers[0].created))
  for (const [who, op, args, error] of [
    [b, 'claim', { id }, 'forbidden'], [b, 'cancel', { id }, 'forbidden'],
    [a, 'claim', { id }, 'gone'], [a, 'buy', { id, price: 123 }, 'self'],
    [b, 'buy', { id, price: 124 }, 'price'],
  ]) {
    const action = order(op, args)
    const updated = await trade(who, action)
    assert.deepEqual(updated.receipt, { rid: action.rid, ok: false, error })
    assert.deepEqual(updated.offers, browse.offers)
  }
  const cancel = order('cancel', { id })
  const cancelled = await trade(a, cancel)
  assert.deepEqual(cancelled.receipt, { rid: cancel.rid, ok: true, good: crop, id })
  assert.equal(cancelled.mine[0].status, 'cancelled')
  assert.deepEqual((await trade(a, cancel)).receipt, cancelled.receipt)
  assert.equal((await trade(a, order('cancel', { id }))).receipt.error, 'gone')
  assert.equal((await trade(b, order('buy', { id, price: 123 }))).receipt.error, 'gone')
  assert.equal((await trade(b)).offers.length, 0)
})

test('two connections can only sell a lot once and retries survive restarting both servers', async t => {
  const first = await start(t)
  const second = await start(t)
  const a = await token(), b = await token(), c = await token()
  await first.joinFarm(a, '卖家')
  await first.joinFarm(b, '买家1')
  await second.joinFarm(c, '买家2')
  const post = listing()
  const posted = await first.trade(a, post)
  const id = posted.receipt.id
  const again = await second.trade(a, { rid: post.rid, price: 123, op: 'post', good: crop })
  assert.deepEqual(again.receipt, posted.receipt)
  assert.equal(again.offers.length, 1)
  assert.deepEqual(await first.trade(a, { ...post, price: 124 }, 409), { error: 'rid_conflict' })
  const early = order('claim', { id })
  assert.equal((await first.trade(a, early)).receipt.error, 'gone')
  const buyers = [b, c]
  const actions = buyers.map(() => order('buy', { id, price: 123 }))
  const responses = await Promise.all([first.trade(b, actions[0]), second.trade(c, actions[1])])
  assert.equal(responses.filter(r => r.receipt.ok).length, 1)
  const winner = responses.findIndex(r => r.receipt.ok), loser = 1 - winner
  assert.deepEqual(responses[winner].receipt, { rid: actions[winner].rid, ok: true, id, good: crop })
  assert.equal(responses[loser].receipt.error, 'gone')
  assert.deepEqual(responses[loser].purchases, [])
  await first.close()
  await second.close()
  const restarted = await start(t)
  const { trade } = restarted
  assert.equal((await trade(a)).mine[0].status, 'sold')
  assert.equal((await restarted.read(a)).marketDue, 1)
  assert.equal((await restarted.read(buyers[winner])).marketDue, 0)
  assert.equal((await trade(a, early)).receipt.error, 'gone')
  assert.equal((await trade(a, order('cancel', { id }))).receipt.error, 'gone')
  assert.deepEqual((await trade(a, post)).receipt, posted.receipt)
  assert.deepEqual((await trade(a)).offers, [])
  for (let i = 0; i < 2; i++) {
    assert.deepEqual((await trade(buyers[i], actions[i])).receipt, responses[i].receipt)
  }
  const collect = order('claim', { id })
  const result = await trade(a, collect)
  assert.deepEqual(result.receipt, { rid: collect.rid, ok: true, id, coins: 123 })
  assert.equal(result.mine[0].status, 'claimed')
  assert.equal((await restarted.read(a)).marketDue, 0)
  assert.deepEqual((await trade(a, collect)).receipt, result.receipt)
  assert.equal((await trade(a, order('claim', { id }))).receipt.error, 'gone')
  const history = (await trade(buyers[winner])).purchases
  assert.equal(history.length, 1)
  assert.equal(history[0].seller, posted.me)
  assert.equal(history[0].name, '卖家')
  assert.deepEqual(history[0].good, crop)
})

test('a full stall refuses new listings, with that refusal retained after a slot opens', async t => {
  const { joinFarm, trade } = await start(t)
  const player = await token()
  await joinFarm(player, '卖家')
  const egg = { n: 10, v: 65 }
  for (let i = 0; i < 10; i++) {
    const result = await trade(player, listing(egg, i + 1))
    assert.equal(result.receipt.ok, true)
    assert.equal(result.offers.length, i + 1)
  }
  const extra = listing(egg)
  const full = await trade(player, extra)
  assert.deepEqual(full.receipt, { rid: extra.rid, ok: false, error: 'limit' })
  await trade(player, order('cancel', { id: full.mine[0].id }))
  assert.deepEqual((await trade(player, extra)).receipt, full.receipt)
  assert.equal((await trade(player, listing(egg, 99999999))).offers.length, 10)
})

test('all farm, workshop, ranch and town goods can round trip, including weather and special jars', async t => {
  const { joinFarm, trade } = await start(t)
  const a = await token(), b = await token()
  await joinFarm(a, 'A')
  await joinFarm(b, 'B')
  for (const good of [
    { n: 0, v: 100, mass: 1, region: 0, k: 0 },
    { n: 1, v: 225, mass: 1, region: 1, k: 0, mods: [2] },
    { n: 2, v: 2600, mass: 1, region: 2, k: 2 },
    { n: 3, v: 45000, mass: 1, region: 3, k: 3, mods: [3, 4] },
    { n: 4, v: 186000, mass: 1, region: 0, k: 4 },
    { n: 5, v: 4092000, mass: 1.55, region: 0, k: 5, mods: [2, 3, 4, 5] },
    { n: 6, v: 540 }, { n: 7, v: 1155 }, { n: 8, v: 2394, special: true },
    { n: 9, v: 388, special: true }, { n: 10, v: 98 }, { n: 11, v: 150 },
    { n: 12, v: 42 }, { n: 13, v: 80 }, { n: 14, v: 172 }, { n: 15, v: 370 },
  ]) {
    const posted = await trade(a, listing(good))
    assert.equal(posted.receipt.ok, true, JSON.stringify(good))
    const id = posted.receipt.id
    const bought = await trade(b, order('buy', { id, price: 123 }))
    assert.deepEqual(bought.receipt.good, good)
  }
  const rows = (await trade(a)).mine
  assert.equal(rows.length, 16)
  for (const row of rows) {
    assert.equal((await trade(a, order('claim', { id: row.id }))).receipt.coins, 123)
  }
})

test('mutated crops keep their value and effects through sale, withdrawal and jam making', async t => {
  const { joinFarm, trade } = await start(t)
  const a = await token(), b = await token()
  await joinFarm(a, 'A')
  await joinFarm(b, 'B')
  const fruit = { n: 0, region: 0, k: 0, mass: 1, mods: [] }
  for (const good of [
    ...[125, 140, 160, 180, 200, 250].map((v, mutation) => ({ ...fruit, mutation, v })),
    { ...crop, mods: [2], mutation: 0, v: 1845 },
    // Round only the final product, after both weather and mutation.
    { ...fruit, n: 1, mass: 1.03, mods: [3], mutation: 1, v: 324 },
    { n: 5, k: 5, region: 3, mass: 1.55, mods: [2, 3, 4, 5], mutation: 5, v: 10230000 },
    // Cosmic grapes and starfruit at max mass, four effects and Starfall, then perfect heat.
    { n: 8, special: true, v: 27830250 },
  ]) {
    const result = await trade(a, listing(good))
    assert.equal(result.receipt.ok, true, JSON.stringify(good))
    assert.deepEqual(result.offers[0].good, good)
    const bought = await trade(b, order('buy', { id: result.receipt.id, price: 123 }))
    assert.deepEqual(bought.receipt.good, good)
    const relisted = await trade(b, listing(bought.receipt.good))
    const withdrawn = await trade(b, order('cancel', { id: relisted.receipt.id }))
    assert.deepEqual(withdrawn.receipt.good, good)
  }
  for (const good of [
    ...[null, false, -1, 0.5, 6, '0'].map(mutation => ({ ...fruit, mutation, v: 125 })),
    { ...fruit, mutation: 0, v: 100 }, { ...fruit, mutation: 0, v: 250 },
    { ...fruit, mutation: 0, mods: undefined, v: 125 },
    { ...fruit, mutation: 0, mods: [3], v: 125 },
    { ...fruit, mutation: 0, mass: 4, v: 500 },
    { ...fruit, mutation: 0, k: 1, v: 375 },
    { n: 10, v: 65, mutation: 0 }, { n: 6, v: 540, mutation: 5 },
  ]) {
    assert.equal((await trade(a, listing(good))).receipt.error, 'invalid', JSON.stringify(good))
  }
  assert.deepEqual((await trade(a)).offers, [])
})

test('untrusted metadata, impossible values, bogus prices and malformed requests are rejected', async t => {
  const { joinFarm, trade } = await start(t)
  const key = await token()
  await joinFarm(key, 'A')
  for (const good of [
    null, {}, [], { ...crop, name: '<svg>' }, { ...crop, id: 4 }, { ...crop, region: 4 },
    { ...crop, n: -1 }, { ...crop, k: 6 }, { ...crop, v: 0 }, { ...crop, v: 99999 },
    { ...crop, mass: '3.28' }, { ...crop, mass: 3.28001 }, { ...crop, mass: 6.21 },
    { ...crop, mods: [2, 2], v: 1968 }, { ...crop, mods: [1], v: 1476 },
    { ...crop, mods: [6] }, { ...crop, mods: 'rain' }, { ...crop, mods: [3] },
    { n: 10, v: 10000 }, { n: 12, v: 43 }, { n: 12, v: 42, k: 0 }, { n: 16, v: 1 },
    { n: 6, v: 1 }, { n: 8, v: 90000000 }, { n: 9, v: 388, special: 'yes' },
    { n: 9, v: 323, special: false, name: 'x' }, { n: 3, v: 450 },
  ]) {
    assert.equal((await trade(key, listing(good))).receipt.error, 'invalid', JSON.stringify(good))
  }
  for (const price of [null, '42', -3, 0, 1.2, 100000000]) {
    assert.equal((await trade(key, listing(crop, price))).receipt.error, 'invalid')
  }
  for (const target of [
    { op: 'post' }, { op: 'buy', rid: 1 }, { op: 'browse', rid: 'mistake' }, null,
  ]) assert.deepEqual(await trade(key, target, 400), { error: 'invalid' })
  for (const target of [
    order('cancel', { id: '2' }), order('claim', { id: -4 }), order('buy', { id: 1 }),
    order('buy', { id: 1, price: 4, buyer: 'fake' }), order('drop'),
  ]) assert.equal((await trade(key, target)).receipt.error, 'invalid')
  assert.deepEqual((await trade(key)).offers, [])
})

test('a new device can only finish a trade against its account’s saved reservation', async t => {
  const { request } = await startApi(t)
  const key = await token()
  const info = profile('Berry')
  const first = await request(key, saveCommand(info))
  const target = listing()
  const command = { action: 'exchange', target }
  assert.deepEqual(await request(key, command, 409), { error: 'changed' })

  const pendingTrade = { me: first.id, target }
  const hold = await request(key, saveCommand(info, first.version, { pendingTrade }))
  assert.deepEqual(await request(key, saveCommand(info, hold.version), 409), { error: 'exchange_open' })
  const { receipt } = await request(key, command)
  const device = await startApi(t)
  const current = await device.request(key, { action: 'load' })
  assert.deepEqual(current.progress.pendingTrade, pendingTrade)
  const retry = await device.request(key, command)
  assert.deepEqual(retry.receipt, receipt)
  assert.equal(retry.mine.length, 1)
  await device.request(key, saveCommand(info, hold.version))
  assert.ok(!(await request(key, { action: 'load' })).progress.pendingTrade)
})
