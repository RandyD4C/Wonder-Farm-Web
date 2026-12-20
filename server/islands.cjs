const { randomBytes } = require('node:crypto')
const { FieldValue } = require('firebase-admin/firestore')
const { fingerprint } = require('../bazaar.cjs')
const { ApiError } = require('./profile.cjs')
const { createGame, applyMove, membersChanged } = require('./island-game.cjs')
const { liveRef, presence, watch } = require('./island-live.cjs')

const capacity = 4
const validId = value => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value)

function profile(player) {
  const { name, avatar } = JSON.parse(player.get('profile'))
  return { id: player.id, name, avatar }
}

function friends(a, b) {
  return a.get('contacts')[b.id] === 'friends' && b.get('contacts')?.[a.id] === 'friends'
}

function encode(game) {
  // Firestore doesn't accept nested arrays such as the co-op game boards.
  const data = JSON.stringify(game)
  if (Buffer.byteLength(data) > 900000) throw new ApiError('limit', 413)
  return data
}

function islandFor(doc, id) {
  const state = doc.data()
  if (!state?.members.some(member => member.id === id)) throw new ApiError('not_member', 403)

  const { version, members, game } = state
  const owner = members[0].id
  return {
    island: { id: doc.id, owner, version, members, game: JSON.parse(game) },
    invited: owner === id ? state.invited : [],
  }
}

// Update the small document watched by clients in the same transaction as
// the durable state. Movement never needs to rewrite the game board.
function update(tx, ref, fields, departing) {
  const version = FieldValue.increment(1)
  const live = { version }
  if (fields.members) live.members = fields.members.map(member => member.id)
  if (departing) {
    live['presence.' + departing] = FieldValue.delete()
    live.cursor = FieldValue.increment(1)
  }

  tx.update(ref, { ...fields, version })
  tx.update(liveRef(ref), live)
}

function openIslands(db) {
  const players = db.collection('players')
  const islands = db.collection('islands')
  const watches = new Map()
  const writes = new Map()

  async function read(id) {
    return db.runTransaction(async tx => {
      const me = await tx.get(players.doc(id))
      const pending = me.get('islandInvites') || {}
      const hosts = new Set(Object.values(pending))
      const islandId = me.get('island')
      const refs = Object.entries(me.get('contacts'))
        .filter(([code, status]) => status === 'friends' && (islandId || hosts.has(code)))
        .map(([code]) => players.doc(code))

      const others = refs.length
        ? await tx.getAll(...refs, { fieldMask: ['contacts', 'profile', 'island'] })
        : []
      const contacts = others.filter(other => friends(me, other))
      const invites = []
      for (const [invitation, owner] of Object.entries(pending)) {
        const host = contacts.find(other => other.id === owner && other.get('island') === invitation)
        if (host) {
          const { name, avatar } = profile(host)
          invites.push({ id: invitation, name, avatar })
        }
      }

      const state = islandId
        ? islandFor(await tx.get(islands.doc(islandId)), id)
        : { island: null, invited: [] }

      return { me: id, ...state, friends: contacts.map(profile), invites, now: Date.now() }
    }, { readOnly: true })
  }

  // Invitations have two sides. The recipient's index drives their badge,
  // and the island's list lets the owner revoke outstanding invitations.
  function removeInvite(tx, player, islandId) {
    tx.update(player, { ['islandInvites.' + islandId]: FieldValue.delete() })
  }

  function cancelInvite(tx, player, owner) {
    const islandId = owner.get('island')
    if (islandId && player.get('islandInvites')?.[islandId] === owner.id) {
      removeInvite(tx, player.ref, islandId)
      update(tx, islands.doc(islandId), { invited: FieldValue.arrayRemove(player.id) })
    }
  }

  async function updateProfile(tx, islandId, id, previous, next) {
    const { name, avatar } = next
    if (name === previous.name && avatar === previous.avatar) return

    const ref = islands.doc(islandId)
    const [doc] = await tx.getAll(ref, { fieldMask: ['members'] })
    const members = doc.get('members').map(member => member.id === id ? { id, name, avatar } : member)
    update(tx, ref, { members })
  }

  function join(tx, player, islandId) {
    // Joining or founding one island makes every other invitation obsolete.
    for (const other of Object.keys(player.get('islandInvites') || {})) {
      if (other !== islandId) {
        update(tx, islands.doc(other), { invited: FieldValue.arrayRemove(player.id) })
      }
    }

    tx.update(player.ref, { island: islandId, islandInvites: {} })
  }

  function create(tx, me) {
    if (me.get('island')) throw new ApiError('already_joined', 409)

    const ref = islands.doc(randomBytes(16).toString('hex'))
    const game = encode(createGame(me.id, Date.now()))
    tx.create(ref, { version: 1, members: [profile(me)], invited: [], game })
    tx.create(liveRef(ref), { version: 1, members: [me.id], cursor: 0, presence: {} })
    join(tx, me, ref.id)
  }

  async function answer(tx, action, me, doc) {
    if (me.get('island')) throw new ApiError('already_joined', 409)

    const host = me.get('islandInvites')?.[doc.id]
    const state = doc.data()
    if (!host || state?.members[0].id !== host || !state.invited.includes(me.id)) {
      throw new ApiError('not_found', 404)
    }

    if (action === 'decline') {
      removeInvite(tx, me.ref, doc.id)
      update(tx, doc.ref, { invited: FieldValue.arrayRemove(me.id) })
      return
    }

    const owner = await tx.get(players.doc(host))
    if (!friends(me, owner)) throw new ApiError('not_friends', 403)
    if (state.members.length >= capacity) throw new ApiError('full', 409)

    const members = [...state.members, profile(me)]
    const invited = state.invited.filter(code => code !== me.id)
    if (members.length === capacity) {
      for (const code of invited) removeInvite(tx, players.doc(code), doc.id)
      invited.length = 0
    }

    const game = JSON.parse(state.game)
    membersChanged(game, members, Date.now())
    join(tx, me, doc.id)
    update(tx, doc.ref, { members, invited, game: encode(game) })
  }

  async function manage(tx, command, me, doc) {
    const { action, target } = command
    const { island, invited } = islandFor(doc, me.id)
    const { owner, game } = island
    if (action !== 'leave' && owner !== me.id) throw new ApiError('not_owner', 403)

    // Two people may confirm leaving at the same time. Never turn an
    // ordinary departure into deletion without the last-player warning.
    if (action === 'leave' && command.last !== (island.members.length === 1)) {
      throw new ApiError('changed', 409)
    }

    if (action === 'invite') {
      if (island.members.length >= capacity) throw new ApiError('full', 409)
      if (invited.includes(target)) throw new ApiError('exists', 409)

      const other = await tx.get(players.doc(target))
      if (!friends(me, other)) throw new ApiError('not_friends', 403)
      if (other.get('island')) throw new ApiError('already_joined', 409)

      tx.update(other.ref, { ['islandInvites.' + doc.id]: me.id })
      update(tx, doc.ref, { invited: [...invited, target] })
      return
    }

    if (action === 'revoke') {
      if (!invited.includes(target)) throw new ApiError('not_found', 404)
      removeInvite(tx, players.doc(target), doc.id)
      update(tx, doc.ref, { invited: FieldValue.arrayRemove(target) })
      return
    }

    const departing = action === 'leave' ? me.id : target
    const members = island.members.filter(member => member.id !== departing)
    if (members.length === island.members.length) throw new ApiError('not_found', 404)

    tx.update(players.doc(departing), { island: FieldValue.delete() })
    if (departing === owner) {
      for (const code of invited) removeInvite(tx, players.doc(code), doc.id)
    }

    if (!members.length) {
      tx.delete(doc.ref)
      tx.delete(liveRef(doc.ref))
      return
    }

    // Member order is join order. Ownership passes to the oldest survivor.
    membersChanged(game, members, Date.now())
    const fields = { members, game: encode(game) }
    if (departing === owner) fields.invited = []
    update(tx, doc.ref, fields, departing)
  }

  async function mutate(id, command) {
    const { action, target, islandId, rid, move } = command
    if (!validId(rid)) throw new ApiError()
    if (action === 'leave' && typeof command.last !== 'boolean') throw new ApiError()
    if (['invite', 'revoke', 'kick'].includes(action)) {
      if (typeof target !== 'string' || !/^[A-HJ-NP-Z2-9]{8}$/.test(target)) throw new ApiError()
      if (target === id) throw new ApiError('self')
    }

    const play = action === 'play'
    if (play && (!move || typeof move !== 'object' || Array.isArray(move))) throw new ApiError()

    let intent
    try {
      intent = fingerprint(command)
    } catch (error) {
      if (error instanceof RangeError) throw new ApiError()
      throw error
    }

    const player = players.doc(id)
    const log = player.collection('private').doc('island')
    const refs = [log]
    if (action !== 'create') refs.push(islands.doc(islandId))
    if (!play) refs.push(player)

    return db.runTransaction(async tx => {
      const docs = await tx.getAll(...refs)
      const [record, doc] = docs
      const me = docs.at(-1)
      const { plays = [], changes = [] } = record.data() || {}
      const prior = [...plays, ...changes].find(entry => entry.rid === rid)
      if (prior && prior.intent !== intent) throw new ApiError('rid_conflict', 409)

      // On replay return current, authorized state. An old receipt can never
      // reveal the game to a player who has since left or been removed.
      if (play) {
        const { island, invited } = islandFor(doc, id)
        if (!prior) {
          applyMove(island.game, move, id, island.members, Date.now())
          update(tx, doc.ref, { game: encode(island.game) })
          island.version++
          tx.set(log, { plays: [...plays.slice(-127), { rid, intent }] }, { merge: true })
        }

        return { island, invited, now: Date.now() }
      }

      if (prior) return
      if (action === 'create') create(tx, me)
      else if (action === 'accept' || action === 'decline') await answer(tx, action, me, doc)
      else await manage(tx, command, me, doc)

      // Keep membership receipts independent of high-frequency game moves.
      tx.set(log, { changes: [...changes.slice(-63), { rid, intent }] }, { merge: true })
    })
  }

  async function observe(id, command, signal) {
    // Bound held requests as well as their duration, including during a
    // reconnect when an earlier tab's connection may still be closing.
    const active = watches.get(id) || 0
    if (active >= 4) throw new ApiError('limit', 429)
    watches.set(id, active + 1)
    try {
      const ref = islands.doc(command.islandId)
      const result = await watch(liveRef(ref), id, command, signal)
      if (result.version !== command.version) {
        Object.assign(result, islandFor(await ref.get(), id))
        result.version = result.island.version
      }

      return result
    } finally {
      const left = watches.get(id) - 1
      if (left) watches.set(id, left)
      else watches.delete(id)
    }
  }

  // Both moves and footsteps update the same live document. Avoid making
  // players on one server wait through Firestore lock retries. Transactions
  // still protect every write when another server is also serving this island.
  async function playOrMove(id, command, signal) {
    const { islandId, action } = command
    const run = () => {
      signal?.throwIfAborted()
      if (action === 'presence') return presence(db, islands.doc(islandId), id, command)
      return mutate(id, command)
    }

    const previous = writes.get(islandId)
    const pending = previous ? previous.then(run, run) : run()
    writes.set(islandId, pending)
    try {
      return await pending
    } finally {
      if (writes.get(islandId) === pending) writes.delete(islandId)
    }
  }

  async function dispatch(id, command, signal) {
    const { action, islandId } = command
    if (action === 'read') return read(id)
    if (action !== 'create' && !validId(islandId)) throw new ApiError()

    if (action === 'watch') return observe(id, command, signal)
    if (action === 'presence' || action === 'play') return playOrMove(id, command, signal)
    if (!['create', 'invite', 'revoke', 'accept', 'decline', 'kick', 'leave'].includes(action)) {
      throw new ApiError()
    }

    const result = await mutate(id, command)
    return result || read(id)
  }

  async function execute(id, command, signal) {
    const result = await dispatch(id, command, signal)
    const game = result.island?.game
    if (!game) return result

    // Keep the gift exchange secret in read, play and live responses alike.
    const winter = game.festivals.winter
    if (winter?.wrapped) winter.wrapped = Object.keys(winter.wrapped)
    if (game.winterGifts) {
      const gift = game.winterGifts[id]
      delete game.winterGifts
      if (gift) game.present = gift.opened ? gift : { round: gift.round }
    }
    return result
  }

  return { execute, cancelInvite, updateProfile }
}

module.exports = { openIslands }
