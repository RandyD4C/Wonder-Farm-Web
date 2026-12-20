// Validate the public listing format in addition to the private inventory check.
const { createHash, randomInt } = require('node:crypto')
const { FieldValue } = require('firebase-admin/firestore')

const { mult: quality, cropValue, harvestCoins, jarCoins, maxCookingBonus } = require('./src/core/initial.js')
// Ripe and stored crops keep their prices across both economy updates.
const legacyQuality = [1, 3, 10, 50, 200, 1000]
const weatherCounts = [0, 1, 2, 3, 4]
const mutations = [1.25, 1.4, 1.6, 1.8, 2, 2.5]
const recipe = [[0, 2], [1, 4], [3, 5], [10, 11]]
const integer = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max
const priceOK = v => integer(v, 1, 99999999)
const only = (obj, keys) => Object.keys(obj).every(key => keys.includes(key))
function cropPrices(n, k, mass, count, factor) {
  const raw = cropValue(n, quality[k], mass, count, factor)
  return [harvestCoins(raw), Math.round(raw), Math.round(cropValue(n, legacyQuality[k], mass, count, factor))]
}

// Use the same rounding steps as growth, ranch yields and the workshop. Old
// and new jars lack ingredient metadata, so allow both ordinary and mutated fruit.
const values = new Map([
  [10, new Set()], [11, new Set()], [12, new Set([42])],
  [13, new Set([80])], [14, new Set([172])], [15, new Set()],
])
for (let level = 0; level <= 5; level++) {
  const milk = Math.round(150 * (1 + level * 0.1))
  values.get(10).add(Math.round(65 * (1 + level * 0.1)))
  values.get(11).add(milk)
  values.get(15).add(milk + 145)
}
function ingredientValues(n) {
  if (!values.has(n)) {
    const costs = new Set()
    for (let k = 0; k < quality.length; k++) {
      const size = k === 1 ? 4 : 1
      for (let w = 65 * size; w <= 155 * size; w++) {
        for (const count of weatherCounts) {
          for (const factor of [1, ...mutations]) {
            for (const price of cropPrices(n, k, w / 100, count, factor)) costs.add(price)
          }
        }
      }
    }
    values.set(n, costs)
  }
  return values.get(n)
}
function possibleJar(n, v, special) {
  const [a, b] = recipe[n - 6].map(ingredientValues)
  for (const heated of special === undefined ? [false, true] : [special]) {
    const factor = heated ? 1.2 : 1
    const jar = Math.round(v / factor)
    if (Math.round(jar * factor) !== v) continue
    // Older batches added 50% without a ceiling. New batches can mix vintages.
    const original = Math.round(jar / 1.5)
    const capped = jar - maxCookingBonus
    if (Math.round(original * 1.5) === jar) {
      for (const first of a) if (b.has(original - first)) return true
    }
    if (jarCoins(capped) === jar) {
      for (const first of a) if (b.has(capped - first)) return true
    }
  }
  return false
}

function cleanGood(good) {
  if (!good || typeof good !== 'object' || Array.isArray(good)) return null
  const { n, v, k, region, mass, mods, mutation, special } = good
  if (!integer(n, 0, 15) || !priceOK(v)) return null
  if (n >= 10) {
    if (!only(good, ['n', 'v']) || !values.get(n).has(v)) return null
    return { n, v }
  }
  if (n >= 6) {
    if (!only(good, ['n', 'v', 'special']) || (special !== undefined && typeof special !== 'boolean') ||
        !possibleJar(n, v, special)) return null
    return special === undefined ? { n, v } : { n, v, special }
  }
  if (!only(good, ['n', 'v', 'region', 'mass', 'k', 'mods', 'mutation']) || !integer(k, 0, 5) ||
      !integer(region, 0, 3) || !Number.isFinite(mass) || mass < 0.01 || mass > 6.2 ||
      Math.round(mass * 100) / 100 !== mass) return null
  const crop = { n, v, k, region, mass }
  if (mutation !== undefined) {
    // Mutations postdate legacy saves. New listings always include explicit weather effects.
    const size = k === 1 ? 4 : 1
    if (!integer(mutation, 0, mutations.length - 1) || mods === undefined ||
        mass < 0.65 * size || mass > 1.55 * size) return null
    crop.mutation = mutation
  }
  if (mods === undefined) {
    if (cropPrices(n, k, mass, 0).includes(v)) return crop
    // Legacy warehouse saves only kept weather prefixes in a display name.
    return weatherCounts.some(count => v === Math.round(cropValue(n, legacyQuality[k], mass, count))) ? crop : null
  }
  if (!Array.isArray(mods) || mods.length > 4 || !mods.every(m => integer(m, 2, 5)) ||
      new Set(mods).size !== mods.length) return null
  if (!cropPrices(n, k, mass, mods.length, mutations[mutation]).includes(v)) return null
  return { ...crop, mods }
}

function validTarget(target) {
  const { op, id, good, price } = target
  if (op === 'post') {
    return only(target, ['op', 'rid', 'good', 'price']) && priceOK(price) && !!cleanGood(good)
  }
  if (!['buy', 'cancel', 'claim'].includes(op) || !integer(id, 1, Number.MAX_SAFE_INTEGER)) return false
  if (op === 'buy') return only(target, ['op', 'rid', 'id', 'price']) && priceOK(price)
  return only(target, ['op', 'rid', 'id'])
}

// Key order may change after a client reload. Never persist arbitrary input.
function fingerprint(target) {
  const intent = JSON.stringify(target, (_, v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return v
    return Object.fromEntries(Object.keys(v).sort().map(key => [key, v[key]]))
  })
  return createHash('sha256').update(intent).digest('hex')
}

function openBazaar(db, ApiError) {
  const players = db.collection('players')
  const lots = db.collection('lots')

  async function settle(tx, me, target) {
    const { op, id, price } = target
    const now = Date.now()
    if (!validTarget(target)) return { error: 'invalid' }
    if (op === 'post') {
      const good = cleanGood(target.good)
      const seller = players.doc(me)
      if ((await tx.get(seller)).get('open') >= 10) return { error: 'limit' }

      // Preserve the game's numeric listing IDs without a global counter.
      let newId
      do {
        newId = randomInt(1, 2 ** 48)
      } while ((await tx.get(lots.doc(String(newId)))).exists)

      tx.create(lots.doc(String(newId)), {
        seller: me, status: 'open', price, good, created: now, updated: now,
      })
      tx.update(seller, { open: FieldValue.increment(1) })
      return { id: newId }
    }

    const ref = lots.doc(String(id))
    const row = (await tx.get(ref)).data()
    if (!row) return { error: 'gone' }
    const seller = players.doc(row.seller)

    if (op === 'buy') {
      if (row.seller === me) return { error: 'self' }
      if (row.status !== 'open') return { error: 'gone' }
      if (row.price !== price) return { error: 'price' }

      tx.update(ref, { buyer: me, updated: now, status: 'sold' })
      tx.update(seller, { open: FieldValue.increment(-1), sold: FieldValue.increment(1) })
      return { id, good: row.good }
    }

    if (row.seller !== me) return { error: 'forbidden' }
    if (op === 'cancel') {
      if (row.status !== 'open') return { error: 'gone' }

      tx.update(ref, { updated: now, status: 'cancelled' })
      tx.update(seller, { open: FieldValue.increment(-1) })
      return { id, good: row.good }
    }

    if (row.status !== 'sold') return { error: 'gone' }

    tx.update(ref, { status: 'claimed', updated: now })
    tx.update(seller, { sold: FieldValue.increment(-1) })
    return { id, coins: row.price }
  }

  async function transact(farm, me, target) {
    const rid = target?.rid
    if (typeof rid !== 'string' || !/^[0-9a-f]{32}$/.test(rid)) throw new ApiError()

    const intent = fingerprint(target)
    const ref = players.doc(me).collection('receipts').doc(rid)
    return db.runTransaction(async tx => {
      const prior = (await tx.get(ref)).data()
      if (prior) {
        if (intent !== prior.intent) throw new ApiError('rid_conflict', 409)
        return prior.receipt
      }

      const pending = (await tx.get(farm)).get('pending')
      if (pending?.intent !== intent) throw new ApiError('changed', 409)

      const outcome = await settle(tx, me, target)
      const receipt = { rid, ok: !outcome.error, ...outcome }
      tx.create(ref, { intent, receipt })
      return receipt
    })
  }

  async function execute(farm, me, target) {
    let receipt = null
    if (target?.op === 'browse') {
      if (!only(target, ['op'])) throw new ApiError()
    } else {
      receipt = await transact(farm, me, target)
    }

    const sellerLots = lots.where('seller', '==', me)
    const [offers, active, history, purchases] = await Promise.all([
      lots.where('status', '==', 'open').orderBy('created', 'desc').limit(200).get(),
      sellerLots.where('status', 'in', ['open', 'sold']).orderBy('updated', 'desc').get(),
      sellerLots.where('status', 'in', ['cancelled', 'claimed']).orderBy('updated', 'desc').limit(30).get(),
      lots.where('buyer', '==', me).orderBy('updated', 'desc').limit(30).get(),
    ])

    const mine = [...active.docs, ...history.docs]
    const sellers = new Set([...offers.docs, ...mine, ...purchases.docs].map(doc => doc.get('seller')))
    const profiles = new Map()
    if (sellers.size) {
      const refs = Array.from(sellers, id => players.doc(id))
      const docs = await db.getAll(...refs, { fieldMask: ['profile'] })
      for (const doc of docs) profiles.set(doc.id, JSON.parse(doc.get('profile')))
    }

    function item(doc) {
      const { seller, price, good, created } = doc.data()
      const { name, avatar } = profiles.get(seller)
      return { id: Number(doc.id), seller, name, avatar, price, good, created }
    }

    return {
      me, receipt, offers: offers.docs.map(item),
      mine: mine.map(doc => ({ ...item(doc), status: doc.get('status') })),
      purchases: purchases.docs.map(item),
    }
  }

  return { execute }
}

module.exports = { openBazaar, fingerprint, validTarget }
