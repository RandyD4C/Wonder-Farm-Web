const { createHash } = require('node:crypto')
const { ApiError } = require('./profile.cjs')

const day = 86400000
const malaysia = 8 * 3600000
const receiptFields = ['order', 'uid', 'product', 'currency', 'sen', 'at', 'paidUntil']

function player(uid) {
  if (!uid) return null
  const code = createHash('sha256').update('wonder-farm:revenue:').update(uid).digest('hex')
  return 'WF-' + code.slice(0, 10).toUpperCase()
}

function receiptRow(doc) {
  const { order, uid, product, currency, sen, at, paidUntil } = doc.data()
  if (currency !== 'MYR' || !Number.isSafeInteger(sen) || sen <= 0) throw new ApiError('invalid_receipt', 503)
  // A renewal reuses the order ID, but has its own provider transaction key.
  const provider = doc.id.split('_', 1)[0]
  return { id: doc.id, order, player: player(uid), product, provider, at, sen, paidUntil }
}

function readRevenue(db, sandbox, now = Date.now()) {
  const prefix = sandbox ? 'test' : 'payment'
  // Include the current Kuala Lumpur calendar day and 59 preceding days.
  const since = (Math.floor((now + malaysia) / day) - 59) * day - malaysia
  const receiptStore = db.collection(prefix + 'Receipts')

  // Read the receipt, order, Club snapshot and any reviews at one revision.
  // Refuse an incomplete report rather than displaying partial totals.
  return db.runTransaction(async tx => {
    async function rows(query, limit = 5000) {
      const result = await tx.get(query.limit(limit + 1))
      if (result.size > limit) throw new ApiError('report_too_large', 503)
      return result.docs
    }

    function recent(collection, field) {
      return collection.where(field, '>=', since).where(field, '<=', now).orderBy(field, 'desc')
    }

    const receipts = (await rows(recent(receiptStore, 'at').select(...receiptFields))).map(receiptRow)
    const billed = new Set(receipts.map(row => row.order))
    const orderDocs = await rows(recent(db.collection(prefix + 'Orders'), 'created')
      .select('uid', 'product', 'provider', 'created', 'sen', 'status', 'capturing'))
    const orders = []
    for (const doc of orderDocs) {
      const { uid, product, provider, created, sen, status, capturing } = doc.data()
      if (status === 'paid' || billed.has(doc.id)) continue
      orders.push({
        id: doc.id, player: player(uid), product, provider, at: created, sen,
        status: status === 'open' && capturing ? 'pending' : status,
      })
    }

    // Only accounts with a Club agreement have an indexed club.id.
    const clubs = await rows(db.collection(prefix + 'Checkouts').orderBy('club.id')
      .select('club.id', 'club.provider', 'club.sen', 'club.paidUntil', 'club.renewal'))
    const subscriptions = clubs.map(doc => {
      const { id, provider, sen, paidUntil, renewal } = doc.get('club')
      return { id, player: player(doc.id), provider, sen, paidUntil, renewal }
    })

    const reviewDocs = await rows(recent(db.collection(prefix + 'Reviews'), 'at')
      .select('order', 'uid', 'reason', 'at'), 1000)
    const byId = new Map(receipts.map(row => [row.id, row]))
    // Reviews can precede a payment or refer to a charge outside this period.
    // Resolve missing charges in one batch without adding older sales to gross.
    const missing = reviewDocs.filter(doc => !byId.has(doc.id)).map(doc => receiptStore.doc(doc.id))
    if (missing.length) {
      const prior = await tx.getAll(...missing, { fieldMask: receiptFields })
      for (const doc of prior) if (doc.exists) byId.set(doc.id, receiptRow(doc))
    }
    const reviews = reviewDocs.map(doc => {
      const { order, uid, reason, at } = doc.data()
      const charge = byId.get(doc.id)
      // A review has no reliable refund amount or resolution state in this ledger.
      return {
        id: doc.id, order: charge?.order ?? order ?? null, player: charge?.player ?? player(uid),
        reason, at, provider: doc.id.split('_', 1)[0],
        sen: charge?.sen ?? null, product: charge?.product ?? null,
      }
    })
    return { mode: sandbox ? 'sandbox' : 'live', now, since, receipts, orders, subscriptions, reviews }
  }, { readOnly: true })
}

module.exports = { readRevenue }
