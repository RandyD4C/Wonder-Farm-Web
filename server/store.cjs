const { createHash, randomBytes } = require('node:crypto')
const { promisify, isDeepStrictEqual } = require('node:util')
const { gzip, gunzip } = require('node:zlib')
const { ApiError } = require('./profile.cjs')
const { baseline, verify } = require('./authority.cjs')
const { openBazaar, fingerprint, validTarget } = require('../bazaar.cjs')
const { openIslands } = require('./islands.cjs')
const { sharedSprings, pendingHelp, helpSpring } = require('./springs.cjs')

const compress = promisify(gzip)
const decompress = promisify(gunzip)
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const boards = ['weight', 'album', 'bakery', 'ranch']

async function pack(value) {
  const data = await compress(JSON.stringify(value))
  if (data.length > 1000000) throw new ApiError('limit', 413)
  return data
}

async function unpack(data) {
  return JSON.parse(await decompress(data))
}

function confirmation(state) {
  return {
    rolls: state.rolls,
    wallet: { cash: state.farm.cash, gems: state.farm.market.gems },
  }
}

function publicPlayer(doc) {
  const { cardId, visit, ...profile } = JSON.parse(doc.get('profile'))
  return { id: doc.id, ...profile }
}

function islandInvites(player) {
  return Object.keys(player.get('islandInvites') || {}).length
}

function scoreFields(profile) {
  return {
    profile: JSON.stringify(profile),
    nickname: profile.name.toLowerCase(),
    weight: Math.round((profile.best?.w || 0) * 100),
    album: profile.album.reduce((sum, n) => sum + n, 0),
    bakery: profile.heist?.bakery || 0,
    ranch: profile.heist?.ranch || 0,
  }
}

function openStore(db) {
  const farms = db.collection('farms')
  const players = db.collection('players')
  const bazaar = openBazaar(db, ApiError)
  const islands = openIslands(db)

  // Keep the verifier separate from the downloadable farm. A legacy farm is
  // imported once, from the transaction's stored snapshot, never the request.
  async function readFarm(tx, farm, offset = 0) {
    const proof = farm.collection('private').doc('authority')
    const [doc, saved] = await tx.getAll(farm, proof)
    const current = doc.data()
    const version = current?.version ?? 0
    if (saved.exists) {
      if (saved.get('version') !== version) throw new ApiError('conflict', 409)
      return { current, proof, state: await unpack(saved.get('data')) }
    }

    const previous = current && (await tx.get(players.doc(current.id))).get('profile')
    const progress = current && await unpack(current.progress)
    const state = baseline(progress, previous && JSON.parse(previous), Date.now(), offset)
    return { current, proof, state, fresh: true }
  }

  async function load(farm, offset = 0) {
    if (!Number.isInteger(offset) || offset < -840 || offset > 720) throw new ApiError()
    return db.runTransaction(async tx => {
      const { current, proof, state, fresh } = await readFarm(tx, farm, offset)
      const version = current?.version ?? 0
      if (fresh) tx.create(proof, { version, data: await pack(state) })
      const progress = current ? await unpack(current.progress) : null
      if (progress && (state.farm.heist.bakery || state.farm.heist.ranch)) {
        // A prior client could have a different personal best on each board.
        progress.heist = state.farm.heist
      }
      return {
        id: current?.id, version, writeId: current?.writeId,
        progress,
        clock: Math.max(state.last, Date.now()), offset: state.offset,
        start: state.farm.start, ...confirmation(state),
      }
    })
  }

  async function save(farm, command) {
    const { version, writeId, progress } = command
    if (!Number.isSafeInteger(version) || version < 0 ||
        typeof writeId !== 'string' || !/^[a-f0-9]{32}$/.test(writeId) ||
        !Number.isSafeInteger(progress?.cash) || progress.cash < 0 ||
        !Array.isArray(progress.plots) || !Array.isArray(progress.records) ||
        !Number.isSafeInteger(progress.journal?.revision)) {
      throw new ApiError()
    }

    // Farm grids and visit snapshots contain nested arrays, which Firestore
    // cannot store directly. Only the separate leaderboard fields are indexed.
    const data = await pack(progress)
    const payload = createHash('sha256')
      .update(JSON.stringify([version, command.profile, command.actions ?? [], progress]))
      .digest('hex')

    return db.runTransaction(async tx => {
      const { current, proof, state } = await readFarm(tx, farm)
      if (current?.writeId === writeId) {
        if (current.payload !== payload) throw new ApiError('conflict', 409)
        return { id: current.id, version: current.version, ...confirmation(state) }
      }
      if (version !== (current?.version || 0)) throw new ApiError('conflict', 409)

      let id = current?.id
      if (!id) {
        do {
          id = Array.from(randomBytes(8), byte => alphabet[byte % alphabet.length]).join('')
        } while ((await tx.get(players.doc(id))).exists)
      }

      const player = players.doc(id)
      const previous = current && (await tx.get(player)).data()

      // A market reservation must survive a device switch until the server
      // has recorded the result of this exact request.
      const hold = progress.pendingTrade
      let pending = null
      if (hold) {
        if (hold.me !== id || typeof hold.target?.rid !== 'string' || !/^[a-f0-9]{32}$/.test(hold.target.rid)) {
          throw new ApiError()
        }
        if (!current?.pending && !validTarget(hold.target)) throw new ApiError()
        pending = { rid: hold.target.rid, intent: fingerprint(hold.target) }
      }

      let receipt
      if (current?.pending && current.pending.intent !== pending?.intent) {
        const stored = await tx.get(player.collection('receipts').doc(current.pending.rid))
        if (stored.get('intent') !== current.pending.intent || pending) throw new ApiError('exchange_open', 409)
        receipt = stored.get('receipt')
      }
      if (pending && !current?.pending) {
        const stored = await tx.get(player.collection('receipts').doc(pending.rid))
        if (stored.exists) throw new ApiError('rid_conflict', 409)
      }

      const profile = verify(state, command, Date.now(), receipt)
      const fields = scoreFields(profile)
      // Mirror only verified site flags. Pal help lives separately and
      // cannot advance a farm, change its version or spend its coins.
      const sites = state.farm.port.springs
      if (sites && !isDeepStrictEqual(sites, previous?.springs)) fields.springs = sites
      if (!previous) {
        tx.create(player, { ...fields, contacts: {}, open: 0, sold: 0 })
      } else if (fields.profile !== previous.profile) {
        if (previous.island) {
          await islands.updateProfile(tx, previous.island, id, JSON.parse(previous.profile), profile)
        }

        tx.update(player, fields)
      } else if (fields.springs) {
        tx.update(player, { springs: sites })
      }

      tx.set(proof, { version: version + 1, data: await pack(state) })
      tx.set(farm, { id, version: version + 1, writeId, payload, progress: data, pending })
      return { id, version: version + 1, ...confirmation(state) }
    })
  }

  async function changeLink(action, id, target) {
    if (typeof target !== 'string' || !/^[A-HJ-NP-Z2-9]{8}$/.test(target)) throw new ApiError()
    if (target === id) throw new ApiError('self')

    const me = players.doc(id)
    const other = players.doc(target)
    await db.runTransaction(async tx => {
      const [mine, theirs] = await tx.getAll(me, other)
      if (!theirs.exists) throw new ApiError('not_found', 404)

      const a = mine.get('contacts')
      const b = theirs.get('contacts')
      if (action === 'request') {
        if (a[target]) throw new ApiError('exists', 409)
        if (Object.keys(a).length >= 100 || Object.keys(b).length >= 100) throw new ApiError('limit', 409)
        a[target] = 'outgoing'
        b[id] = 'incoming'
      } else if (action === 'accept') {
        if (a[target] !== 'incoming') throw new ApiError('not_found', 404)
        a[target] = 'friends'
        b[id] = 'friends'
      } else if (action === 'remove') {
        if (!a[target]) throw new ApiError('not_found', 404)
        islands.cancelInvite(tx, mine, theirs)
        islands.cancelInvite(tx, theirs, mine)
        delete a[target]
        delete b[id]
      } else {
        throw new ApiError()
      }

      tx.update(me, { contacts: a })
      tx.update(other, { contacts: b })
    })
  }

  async function search(name) {
    if (typeof name !== 'string') throw new ApiError()
    const nickname = name.trim().normalize('NFC').toLowerCase()
    if (!nickname || [...nickname].length > 24) throw new ApiError()

    const found = await players.where('nickname', '==', nickname).select('profile').limit(25).get()
    const matches = found.docs.map(publicPlayer)
    const code = nickname.replace(/\s/g, '').toUpperCase()
    if (/^[A-HJ-NP-Z2-9]{8}$/.test(code) && !matches.some(player => player.id === code)) {
      const player = await players.doc(code).get()
      if (player.exists) matches.unshift(publicPlayer(player))
    }

    return { matches }
  }

  async function leaderboard(me, field) {
    const score = me.get(field)
    const top = await players.where(field, '>', 0)
      .orderBy(field, 'desc')
      .select('profile', field)
      .limit(50)
      .get()

    let rank = null
    if (score) {
      const place = top.docs.findIndex(doc => doc.get(field) <= score)
      if (place !== -1) {
        rank = place + 1
      } else {
        const higher = await players.where(field, '>', score).count().get()
        rank = higher.data().count + 1
      }
    }

    return { [field]: top.docs.map(publicPlayer), [field + 'Rank']: rank }
  }

  async function snapshot(me) {
    const result = {
      me: publicPlayer(me), friends: [], incoming: [], outgoing: [], marketDue: me.get('sold'),
      islandInvites: islandInvites(me),
    }
    if (me.get('springCrew')) result.springHelp = pendingHelp(me)
    const contacts = me.get('contacts')
    const refs = Object.keys(contacts).map(id => players.doc(id))
    if (refs.length) {
      const others = await db.getAll(...refs)
      for (const doc of others) {
        const group = contacts[doc.id]
        // Recheck the other side before sharing a private visit or card ID.
        if (group === 'friends' && doc.get('contacts')[me.id] !== 'friends') continue
        const card = group === 'friends' ? { id: doc.id, ...JSON.parse(doc.get('profile')) } : publicPlayer(doc)
        if (group === 'friends' && doc.get('springs')) card.springs = sharedSprings(doc, me.id)
        result[group].push(card)
      }
    }

    const rankings = await Promise.all(boards.map(field => leaderboard(me, field)))
    return Object.assign(result, ...rankings)
  }

  async function ownerOf(farm) {
    const [owner] = await db.getAll(farm, { fieldMask: ['id', 'version'] })
    if (!owner.exists) throw new ApiError('unknown_player', 404)
    return owner.data()
  }

  async function island(uid, command, signal) {
    const { id } = await ownerOf(farms.doc(uid))
    return islands.execute(id, command, signal)
  }

  async function execute(uid, command) {
    const farm = farms.doc(uid)
    const { action, target } = command
    if (action === 'load') return load(farm, command.offset)
    if (action === 'save') return save(farm, command)

    const { id, version } = await ownerOf(farm)
    if (action === 'search') return search(target)
    if (action === 'exchange') return bazaar.execute(farm, id, target)
    if (action === 'helpSpring') return helpSpring(db, players, id, target)
    if (action === 'springCrew') return (await players.doc(id).get()).get('springCrew') ?? {}

    if (action !== 'read' && action !== 'status') await changeLink(action, id, target)
    const me = await players.doc(id).get()
    if (action === 'status') {
      const incoming = Object.values(me.get('contacts')).filter(group => group === 'incoming').length
      const result = { version, incoming, marketDue: me.get('sold'), islandInvites: islandInvites(me) }
      if (me.get('springCrew')) result.springHelp = pendingHelp(me)
      return result
    }
    return snapshot(me)
  }

  // A payment changes the same versioned snapshots as a gameplay save. The
  // transaction that records the payment also owns these two writes.
  async function paymentFarm(tx, uid) {
    const ref = farms.doc(uid)
    const { current, proof, state } = await readFarm(tx, ref)
    if (!current) throw new ApiError('unknown_player', 404)
    const progress = await unpack(current.progress)

    async function commit() {
      const version = current.version + 1
      tx.set(proof, { version, data: await pack(state) })
      tx.update(ref, {
        version, progress: await pack(progress),
        writeId: randomBytes(16).toString('hex'), payload: null,
      })
    }

    return { state, progress, commit }
  }

  return { execute, island, paymentFarm }
}

module.exports = { openStore }
