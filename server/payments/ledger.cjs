const { FieldValue } = require('firebase-admin/firestore')
const { ApiError } = require('../profile.cjs')
const { grant } = require('./catalog.cjs')

function validateReceipt(order, result) {
  if (result.status === 'paid' || result.status === 'reversed') {
    if (typeof result.transaction !== 'string' || !/^[\w-]{1,255}$/.test(result.transaction)) {
      throw new ApiError('payment_mismatch', 409)
    }
    if (order.recurring && !Number.isSafeInteger(result.paidUntil)) throw new ApiError('payment_mismatch', 409)
  }

  if (!order.recurring || result.status === 'cancelled') return
  if (!result.subscription || (order.subscription && order.subscription !== result.subscription) ||
      !['active', 'past_due', 'stopped'].includes(result.renewal)) {
    throw new ApiError('payment_mismatch', 409)
  }
}

function openLedger(db, paymentFarm, live) {
  const prefix = live ? 'payment' : 'test'
  const orders = db.collection(prefix + 'Orders')
  const checkouts = db.collection(prefix + 'Checkouts')
  const receipts = db.collection(prefix + 'Receipts')
  const reviews = db.collection(prefix + 'Reviews')

  // Charge IDs, never event IDs, guard the grant. A notification and a
  // return may have different IDs for the same underlying payment.
  async function deliver(tx, order, result, update, changes) {
    const ref = receipts.doc(order.provider + '_' + result.transaction)
    const review = reviews.doc(ref.id)
    const [previous, flagged] = await tx.getAll(ref, review)
    if (previous.exists) {
      if (previous.get('order') !== order.id) throw new ApiError('duplicate_payment', 409)
      return
    }

    const receipt = {
      order: order.id, uid: order.uid, product: order.product,
      sen: order.sen, currency: 'MYR', at: Date.now(),
    }
    if (result.invoice) receipt.invoice = result.invoice
    if (order.recurring) receipt.paidUntil = result.paidUntil

    // A delayed invoice must never roll back or stack on top of newer time.
    if (!order.paidUntil || result.paidUntil > order.paidUntil) {
      const farm = await paymentFarm(tx, order.uid)
      const reversed = flagged.exists || result.status === 'reversed'
      const first = reversed ? null : grant(farm, order, live, result.paidUntil)
      if (first === null) {
        update.status = 'review'
        if (reversed) changes.holds = FieldValue.arrayUnion(ref.id)
        const reason = flagged.get('reason') || result.reason || 'unavailable_product'
        tx.set(review, { order: order.id, uid: order.uid, reason, at: receipt.at }, { merge: true })
      } else {
        await farm.commit()
        update.status = 'paid'
        update.first = first
        if (order.recurring) update.paidUntil = result.paidUntil
      }
    }
    tx.create(ref, receipt)
  }

  // The account lock, subscription, receipt, public farm and private verifier
  // commit together. No provider requests run inside a retrying transaction.
  async function settle(order, result) {
    validateReceipt(order, result)
    const ref = orders.doc(order.id)
    const account = checkouts.doc(order.uid)
    return db.runTransaction(async tx => {
      const [document, lock] = await tx.getAll(ref, account)
      const current = document.data()
      const initial = current.status === 'open'
      if (!initial && (!current.recurring || current.status === 'cancelled' || result.status === 'cancelled')) {
        return current
      }
      // A later approval lookup may omit the payer's country while a
      // capture is in flight. Neither that nor a stale cancel can release it.
      if (current.capturing && (result.status === 'ineligible' ||
          (!order.capturing && result.status === 'cancelled'))) {
        return { ...current, status: 'pending' }
      }
      if (current.external !== order.external) throw new ApiError('conflict', 409)
      if (initial && lock.get('id') !== current.id) throw new ApiError('conflict', 409)
      if (!initial && lock.get('club')?.id !== current.id) return current

      const update = {}
      const changes = {}
      if (initial) {
        update.status = result.status
        if (current.capturing) update.capturing = false
        update.finished = Date.now()
        update.url = null
        changes.id = null
      }

      if (result.status === 'paid' || result.status === 'reversed') {
        await deliver(tx, current, result, update, changes)
      }
      if (current.recurring && result.status !== 'cancelled') {
        const stale = current.renewal !== order.renewal || (current.paidUntil || 0) > (order.paidUntil || 0)
        update.subscription = result.subscription
        update.renewal = stale || current.renewal === 'stopped' ? current.renewal : result.renewal
        if (result.renewal === 'stopped') update.renewal = 'stopped'
        changes.club = {
          id: current.id, provider: current.provider, sen: current.sen,
          paidUntil: update.paidUntil || current.paidUntil || 0,
          renewal: update.renewal,
        }
      }

      tx.update(ref, update)
      tx.update(account, changes)
      return { ...current, ...update }
    })
  }

  // A reversal can arrive before the original success notification. Key the
  // review by transaction so either delivery order prevents a later grant.
  async function flag(provider, { review, event, reason }) {
    if (!/^[\w-]{1,255}$/.test(review) || !event) throw new ApiError()
    const key = provider + '_' + review
    await db.runTransaction(async tx => {
      const ref = reviews.doc(key)
      const [record, receipt] = await tx.getAll(ref, receipts.doc(key))
      if (record.get('events')?.includes(event)) return

      const details = { events: FieldValue.arrayUnion(event), reason, at: Date.now() }
      if (receipt.exists) {
        const order = (await tx.get(orders.doc(receipt.get('order')))).data()
        details.order = order.id
        details.uid = order.uid
        tx.set(checkouts.doc(order.uid), { holds: FieldValue.arrayUnion(key) }, { merge: true })
      }
      tx.set(ref, details, { merge: true })
    })
  }

  async function hasReceipt(order, { sale, invoice }) {
    if (sale) {
      const receipt = await receipts.doc(order.provider + '_' + sale).get()
      return receipt.get('order') === order.id
    }
    const found = await receipts.where('invoice', '==', invoice).limit(1).get()
    return found.docs[0]?.get('order') === order.id
  }

  return { orders, checkouts, settle, flag, hasReceipt }
}

module.exports = { openLedger }
