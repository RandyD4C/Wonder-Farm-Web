const assert = require('node:assert/strict')
const { randomBytes } = require('node:crypto')
const { readFileSync } = require('node:fs')
const vm = require('node:vm')
const { integration, start, register, saveCommand, project } = require('./firebase.cjs')
const { home } = require('../src/fifth/geometry.js')
const { firebase } = require('../server/firebase.cjs')

const rid = () => randomBytes(16).toString('hex')

async function player(api, name) {
  const user = await register()
  const profile = {
    name, avatar: 2, album: [0, 0, 0, 0], best: null,
    cardId: 'c123456abcdef', visit: ['_'.repeat(64), [], 'bunny', 'moon'],
  }
  const save = saveCommand(profile, 0, { farmer: { cards: ['private-card'] } })
  const { id } = await api.request(user.idToken, save)
  return { ...user, id, profile }
}

async function befriend(api, a, b) {
  await api.request(a.idToken, { action: 'request', target: b.id })
  await api.request(b.idToken, { action: 'accept', target: a.id })
}

function post(api, user, body, headers) {
  return fetch(api.base + '/api/island', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + user.idToken, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  })
}

async function island(api, user, action, fields = {}, status = 200) {
  const command = { action, ...fields }
  if (!['read', 'watch', 'presence'].includes(action)) command.rid ??= rid()
  const response = await post(api, user, command)
  const result = await response.json()
  assert.equal(response.status, status, JSON.stringify(result))
  return result
}

integration('island requests require a signed-in player and a current mutual invitation', async t => {
  const api = await start(t)
  const owner = await player(api, 'Oak')
  const friend = await player(api, 'Fern')
  const stranger = await player(api, 'Iris')
  assert.equal((await post(api, { idToken: '' }, { action: 'read' })).status, 401)
  assert.equal((await post(api, owner, { action: 'read' }, { Origin: 'https://other.test' })).status, 403)
  assert.equal((await post(api, owner, { action: 'create' })).status, 400)
  assert.equal((await post(api, owner, { action: 'play', move: 'x'.repeat(96 * 1024) })).status, 413)

  const created = await island(api, owner, 'create')
  const islandId = created.island.id
  const invite = { islandId, target: friend.id }
  await api.request(owner.idToken, { action: 'request', target: friend.id })
  await island(api, owner, 'invite', invite, 403)
  await api.request(friend.idToken, { action: 'accept', target: owner.id })
  const sent = await island(api, owner, 'invite', invite)
  assert.deepEqual(sent.invited, [friend.id])
  assert.deepEqual(sent.friends, [{ id: friend.id, name: 'Fern', avatar: 2 }])
  const pending = await island(api, friend, 'read')
  assert.equal(pending.island, null)
  assert.deepEqual(pending.invites, [{ id: islandId, name: 'Oak', avatar: 2 }])
  assert.equal((await api.request(friend.idToken, { action: 'status' })).islandInvites, 1)
  await island(api, stranger, 'accept', { islandId, uid: friend.localId, me: friend.id }, 404)
  await island(api, friend, 'watch', { islandId, version: 0 }, 403)
  await island(api, friend, 'presence', { islandId, visit: rid(), enter: true, ...home(1) }, 403)

  await island(api, owner, 'revoke', invite)
  await island(api, friend, 'accept', { islandId }, 404)
  await island(api, owner, 'invite', invite)
  await island(api, friend, 'decline', { islandId })
  assert.deepEqual((await island(api, owner, 'read')).invited, [])
  await island(api, owner, 'invite', invite)
  await api.request(friend.idToken, { action: 'remove', target: owner.id })
  assert.equal((await api.request(friend.idToken, { action: 'read' })).islandInvites, 0)
  assert.deepEqual((await island(api, owner, 'read')).invited, [])
  await befriend(api, owner, friend)
  await island(api, friend, 'accept', { islandId }, 404)
})

integration('parallel invitations cannot join two islands or overfill the last spot', async t => {
  const api = await start(t)
  const [a, b, c, d, e, f] = await Promise.all(['Oak', 'Fern', 'Iris', 'Sky', 'Lake', 'Lily']
    .map(name => player(api, name)))
  const first = (await island(api, a, 'create')).island.id
  const second = (await island(api, b, 'create')).island.id
  for (const [host, islandId] of [[a, first], [b, second]]) {
    await befriend(api, host, c)
    await island(api, host, 'invite', { islandId, target: c.id })
  }

  const attempts = await Promise.all([first, second].map(islandId =>
    post(api, c, { action: 'accept', islandId, rid: rid() })))
  assert.deepEqual(attempts.map(response => response.status).sort(), [200, 409])
  const joined = await island(api, c, 'read')
  const islandId = joined.island.id
  const [owner, other] = islandId === first ? [a, b] : [b, a]
  assert.deepEqual(joined.invites, [])
  assert.deepEqual((await island(api, other, 'read')).invited, [])
  await island(api, c, 'create', {}, 409)
  await island(api, c, 'kick', { islandId, target: owner.id }, 403)
  await island(api, c, 'invite', { islandId, target: d.id }, 403)

  for (const guest of [d, e, f]) {
    await befriend(api, owner, guest)
    await island(api, owner, 'invite', { islandId, target: guest.id })
  }

  await island(api, d, 'accept', { islandId })
  const racing = await Promise.all([e, f].map(guest =>
    post(api, guest, { action: 'accept', islandId, rid: rid() })))
  assert.equal(racing.filter(response => response.ok).length, 1)
  const remaining = racing[0].ok ? f : e
  assert.equal((await api.request(remaining.idToken, { action: 'status' })).islandInvites, 0)
  const full = await island(api, owner, 'read')
  assert.equal(full.island.members.length, 4)
  assert.deepEqual(full.invited, [])
  await island(api, owner, 'invite', { islandId, target: remaining.id }, 409)

  await island(api, owner, 'leave', { islandId, last: false })
  const transferred = await island(api, c, 'read')
  assert.equal(transferred.island.owner, c.id)
  assert.equal(transferred.island.game.started, full.island.game.started)
  await island(api, c, 'kick', { islandId, target: d.id })
  assert.equal((await island(api, d, 'read')).island, null)
})

integration('a lost reply and concurrent devices commit a move once, without updating either farm', async t => {
  const api = await start(t)
  const owner = await player(api, 'Oak')
  const friend = await player(api, 'Fern')
  await befriend(api, owner, friend)
  const creation = { rid: rid() }
  const islandId = (await island(api, owner, 'create', creation)).island.id
  await island(api, owner, 'invite', { islandId, target: friend.id })
  const joined = await island(api, friend, 'accept', { islandId })
  for (const marker of [owner.localId, friend.localId, 'private-card', 'cardId', 'visit', 'cash']) {
    assert.ok(!JSON.stringify(joined).includes(marker))
  }

  const open = new vm.Script(readFileSync(require.resolve('../client/sync.js'), 'utf8')
    .replace('export async function', 'async function') + '\nopenFarm')
  let interrupted = false
  const device = await open.runInNewContext({
    crypto, AbortSignal, document: { hidden: false },
    window: { addEventListener() {} }, localStorage: { getItem: () => null },
    async fetch(url, args) {
      const response = await fetch(api.base + url, args)
      if (url === '/api/island' && response.ok && !interrupted) {
        interrupted = true
        await response.text()
        throw new TypeError('connection lost')
      }
      return response
    },
  })({ uid: friend.localId, getIdToken: () => friend.idToken }, project)

  const planted = await device.island({ action: 'play', islandId, move: { type: 'sow', index: 0, crop: 'wheat' } })
  assert.equal(planted.island.version, joined.island.version + 1)
  assert.equal(planted.island.game.plots[0].by, friend.id)
  const play = { islandId, rid: rid(), move: { type: 'away', activity: 'fish' } }
  const other = await start(t)
  const moves = await Promise.all([api, other].map(server => island(server, owner, 'play', play)))
  assert.equal(moves[0].island.version, planted.island.version + 1)
  assert.deepEqual(moves[0].island, moves[1].island)
  await island(api, owner, 'play', { ...play, move: { type: 'away', activity: 'sleep' } }, 409)

  for (const account of [owner, friend]) {
    const farm = await api.request(account.idToken, { action: 'load' })
    assert.equal(farm.version, 1)
    assert.deepEqual(farm.wallet, { cash: 160, gems: 0 })
  }

  await island(api, owner, 'leave', { islandId, last: false })
  await island(api, friend, 'leave', { islandId, last: true })
  const replacement = await island(api, owner, 'create')
  assert.notEqual(replacement.island.id, islandId)
  await island(api, owner, 'play', play, 403)
  await island(api, owner, 'leave', { islandId, last: true }, 403)
  const replay = await island(api, owner, 'create', creation)
  assert.equal(replay.island.id, replacement.island.id)
})

integration('concurrent departures cannot erase the island without a last-member confirmation', async t => {
  const api = await start(t)
  const owner = await player(api, 'Oak')
  const friend = await player(api, 'Fern')
  await befriend(api, owner, friend)
  const { island: created } = await island(api, owner, 'create')
  const islandId = created.id
  await island(api, owner, 'invite', { islandId, target: friend.id })
  await island(api, friend, 'accept', { islandId })

  const players = [owner, friend]
  const replies = await Promise.all(players.map(member =>
    post(api, member, { action: 'leave', islandId, last: false, rid: rid() })))
  assert.deepEqual(replies.map(response => response.status).sort(), [200, 409])
  const remaining = players[replies.findIndex(response => !response.ok)]
  await island(api, remaining, 'leave', { islandId }, 400)
  const preserved = await island(api, remaining, 'read')
  assert.equal(preserved.island.owner, remaining.id)
  assert.equal(preserved.island.game.started, created.game.started)
  const confirmed = await island(api, remaining, 'leave', { islandId, last: true })
  assert.equal(confirmed.island, null)
})

integration('secret gifts stay wrapped on every channel and open once after reconnecting', async t => {
  const api = await start(t)
  const host = await player(api, 'Oak')
  const friend = await player(api, 'Fern')
  await befriend(api, host, friend)
  const islandId = (await island(api, host, 'create')).island.id
  await island(api, host, 'invite', { islandId, target: friend.id })
  const { island: joined } = await island(api, friend, 'accept', { islandId })

  // Load an island from a previous winter so this test runs in every season.
  const game = joined.game
  const round = -1
  game.winterGifts = {
    [host.id]: { round, from: { name: 'Fern', avatar: 2 }, item: 'moonPeach' },
    [friend.id]: { round, from: { name: 'Oak', avatar: 2 }, item: 'starfruit' },
  }
  const { db, config } = firebase()
  assert.equal(config.projectId, project)
  await db.collection('islands').doc(islandId).update({ game: JSON.stringify(game) })

  const read = await island(api, friend, 'read')
  const play = await island(api, host, 'play', { islandId, move: { type: 'away', activity: 'guitar' } })
  const watch = await island(api, friend, 'watch', { islandId, version: joined.version })
  for (const reply of [read, play, watch]) {
    assert.equal(reply.island.game.winterGifts, undefined)
    assert.deepEqual(reply.island.game.present, { round })
  }

  const open = { islandId, rid: rid(), move: { type: 'unwrap', round } }
  await island(api, friend, 'play', open)
  const retry = await island(api, friend, 'play', open)
  assert.equal(retry.island.game.present.from.name, 'Oak')
  assert.equal(retry.island.game.chest.starfruit, 1)
  const remaining = await island(api, host, 'read')
  assert.deepEqual(remaining.island.game.present, { round })
  assert.equal(remaining.island.game.chest.moonPeach, 0)
})

integration('watches follow positions, profile and game changes across servers and close on removal', async t => {
  const api = await start(t)
  const other = await start(t)
  const owner = await player(api, 'Oak')
  const friend = await player(api, 'Fern')
  await befriend(api, owner, friend)
  const islandId = (await island(api, owner, 'create')).island.id
  await island(api, owner, 'invite', { islandId, target: friend.id })
  const { island: joined } = await island(api, friend, 'accept', { islandId })
  const version = joined.version
  const initial = await island(other, friend, 'watch', { islandId, version })
  assert.deepEqual(initial.presence, [])
  const visit = rid()
  const entry = { islandId, visit, enter: true, ...home(0) }
  await island(api, owner, 'presence', { ...entry, x: -1, y: 2 }, 400)
  await island(api, owner, 'presence', { ...entry, emote: 6 }, 400)
  await island(api, owner, 'presence', { ...entry, playing: 'leave' }, 400)
  await island(api, owner, 'presence', { ...entry, with: owner.id }, 400)
  await island(api, owner, 'presence', { ...entry, with: 'not-a-member' }, 400)

  const waiting = island(other, friend, 'watch', { islandId, version, cursor: initial.cursor })
  const sent = await island(api, owner, 'presence', { ...entry, emote: 0, playing: 'kitchen', with: friend.id })
  const moved = await waiting
  assert.equal(moved.island, undefined)
  assert.deepEqual(moved.presence, [{
    id: owner.id, ...home(0), playing: 'kitchen', with: friend.id, emote: 0, emoteAt: sent.now, at: sent.now,
  }])

  await island(api, owner, 'presence', { islandId, visit, ...home(2) })
  const heartbeat = await island(other, friend, 'watch', { islandId, version, cursor: moved.cursor })
  assert.equal(heartbeat.presence[0].emoteAt, sent.now)
  assert.equal(heartbeat.presence[0].x, home(2).x)
  assert.equal(heartbeat.presence[0].with, undefined)
  assert.equal(heartbeat.presence[0].playing, undefined)
  await island(api, owner, 'presence', { islandId, visit, offline: true })
  const offline = await island(other, friend, 'watch', { islandId, version, cursor: heartbeat.cursor })
  assert.deepEqual(offline.presence, [])

  const cursor = offline.cursor
  const changed = island(other, friend, 'watch', { islandId, version, cursor })
  const saved = await island(api, owner, 'play', { islandId, move: { type: 'away', activity: 'bake' } })
  assert.deepEqual((await changed).island, saved.island)
  await api.request(owner.idToken, saveCommand({ ...owner.profile, name: 'Ash' }, 1))
  const renamed = await island(other, friend, 'watch', { islandId, version: saved.island.version, cursor })
  assert.deepEqual(renamed.island.members[0], { id: owner.id, name: 'Ash', avatar: 2 })

  await island(api, owner, 'presence', { ...entry, visit: rid(), ...home(2), with: friend.id })
  await island(other, owner, 'presence', { islandId, visit, offline: true })
  await island(other, owner, 'presence', { islandId, visit, ...home(0) })
  const together = await island(other, friend, 'watch', { islandId, version: renamed.version, cursor })
  assert.equal(together.presence[0].with, friend.id)
  assert.equal(together.presence[0].x, home(2).x)
  const current = { islandId, version: together.version, cursor: together.cursor }
  const active = island(other, friend, 'watch', current, 403)
  await island(api, owner, 'kick', { islandId, target: friend.id })
  assert.equal((await active).error, 'not_member')
  const alone = await island(other, owner, 'watch', current)
  assert.equal(alone.presence[0].with, undefined)
  await island(other, friend, 'play', { islandId, move: { type: 'away', activity: 'bake' } }, 403)
})
