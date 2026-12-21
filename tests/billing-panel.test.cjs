const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const script = ['report', 'billing'].map(name =>
  readFileSync(join(__dirname, '..', 'src', 'admin', name + '.js'), 'utf8')).join('\n;')
const panel = vm.runInNewContext(script + '\n;billingPanel', { structuredClone })

test('operator input normalizes friend codes and rejects malformed or oversized lists', () => {
  assert.deepEqual([...panel.codes('farm7x2a， N8K4H9BC\nFARM7X2A')], ['FARM7X2A', 'N8K4H9BC'])
  assert.equal(panel.codes('  ').length, 0)
  for (const entry of ['01234567', 'ABC-DEF', 'IABCDEF2', 'PLAYER@EXAMPLE.COM', '*']) {
    assert.throws(() => panel.codes(entry), /invalid_code/)
  }
  const ids = Array.from({length: 101}, (_, i) => 'ABCDEF' +
    String.fromCharCode(65 + Math.floor(i / 15)) + 'ABCDEFGHJKLMNPQ'[i % 15])
  assert.throws(() => panel.codes(ids.join(' ')), /too_many_players/)
})

test('local billing preview isolates operator changes and ticket replies from the live service', async () => {
  const send = panel.preview()
  const before = await send({ action: 'get' })
  const saved = await send({
    action: 'save', version: before.version, players: [], products: ['pass'],
    audience: 'closed', supportEmail: '',
  })
  assert.equal(saved.paypal, 'paused')
  assert.equal(saved.history.length, before.history.length + 1)
  await assert.rejects(send({ action: 'save', version: before.version }), /conflict/)
  const ticket = saved.tickets[0]
  const answer = { action: 'reply', id: ticket.id, updated: ticket.updated, reply: 'Received.' }
  assert.equal((await send(answer)).tickets[0].status, 'answered')
  await assert.rejects(send(answer), /conflict/)
  const fresh = await panel.preview()({ action: 'get' })
  assert.equal(fresh.tickets[0].status, 'open')
  assert.equal(fresh.version, before.version)
})
