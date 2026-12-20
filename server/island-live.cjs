const { FieldValue } = require('firebase-admin/firestore')
const { walkable } = require('../src/fifth/geometry.js')
const { together, adventures } = require('../src/fifth/catalog.js')
const { ApiError } = require('./profile.cjs')

const onlineFor = 50000
const waitFor = 22000

function liveRef(island) {
  return island.collection('live').doc('presence')
}

async function presence(db, island, id, command) {
  const { x, y, emote, playing, with: companion, offline = false, visit, enter = false } = command
  if (typeof visit !== 'string' || !/^[a-f0-9]{32}$/.test(visit)) throw new ApiError()
  if (typeof enter !== 'boolean' || (enter && offline)) throw new ApiError()
  if (typeof offline !== 'boolean' || (!offline && !walkable(x, y))) throw new ApiError()
  if (emote !== undefined && (!Number.isInteger(emote) || emote < 0 || emote > 5)) throw new ApiError()
  if (playing !== undefined && !together.includes(playing) && !adventures.includes(playing)) {
    throw new ApiError()
  }

  return db.runTransaction(async tx => {
    const ref = liveRef(island)
    const key = 'presence.' + id
    const [doc] = await tx.getAll(ref, { fieldMask: ['members', key] })
    const members = doc.get('members')
    if (!members?.includes(id)) throw new ApiError('not_member', 403)
    if (companion !== undefined && (companion === id || !members.includes(companion))) {
      throw new ApiError()
    }

    const now = Date.now()
    // An old tab must not close or move a more recent visit.
    const current = doc.get(key)
    if (!enter && current?.visit !== visit) return { now }
    const fields = { cursor: FieldValue.increment(1) }
    if (offline) {
      fields[key] = FieldValue.delete()
    } else {
      const point = { visit, at: now, x, y }
      if (playing) point.playing = playing
      if (companion) point.with = companion
      if (emote !== undefined) {
        point.emote = emote
        point.emoteAt = now
      } else if (!enter && current.emoteAt !== undefined) {
        point.emote = current.emote
        point.emoteAt = current.emoteAt
      }
      fields[key] = point
    }

    tx.update(ref, fields)
    return { now }
  })
}

function watch(ref, id, { version, cursor }, signal) {
  if (!Number.isSafeInteger(version) || version < 0 ||
      (cursor !== undefined && (!Number.isSafeInteger(cursor) || cursor < 0))) throw new ApiError()

  signal?.throwIfAborted()
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + waitFor
    let state
    let timer

    function finish(error) {
      clearTimeout(timer)
      unsubscribe()
      signal?.removeEventListener('abort', abort)
      if (error) return reject(error)
      if (!state) return reject(new ApiError('unavailable', 503))

      const now = Date.now()
      const presence = []
      for (const [code, point] of Object.entries(state.presence)) {
        if (point.at + onlineFor <= now) continue
        delete point.visit
        // A companion can leave the island between two heartbeats.
        if (point.with && !state.members.includes(point.with)) delete point.with
        presence.push({ id: code, ...point })
      }

      resolve({ version: state.version, cursor: state.cursor, presence, now })
    }

    function abort() {
      finish(signal.reason)
    }

    // Membership, game version and positions come from a single snapshot.
    // A kick therefore invalidates the listener in the same commit.
    const unsubscribe = ref.onSnapshot(doc => {
      state = doc.data()
      if (!state?.members.includes(id)) return finish(new ApiError('not_member', 403))
      if (state.version !== version || state.cursor !== cursor) return finish()

      // A crashed client cannot send an offline event. Wake the observer at
      // the next expiry even when no other player moves.
      const now = Date.now()
      let delay = deadline - now
      for (const point of Object.values(state.presence)) {
        const remaining = point.at + onlineFor - now
        if (remaining > 0) delay = Math.min(delay, remaining)
      }

      clearTimeout(timer)
      timer = setTimeout(finish, delay)
    }, finish)

    timer = setTimeout(finish, waitFor)
    signal?.addEventListener('abort', abort, { once: true })
  })
}

module.exports = { liveRef, presence, watch }
