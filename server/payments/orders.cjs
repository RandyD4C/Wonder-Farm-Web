const { randomBytes } = require('node:crypto')
const { ApiError } = require('../profile.cjs')
const { quote } = require('./catalog.cjs')
const { openLedger } = require('./ledger.cjs')
const { controls } = require('./controls.cjs')

const orderId = /^[0-9a-f]{32}$/

function summary(order) {
  if (!order) return { status: 'none' }
  const { id, product, provider, status, first, sen } = order
  const result = { id, product, provider, status, sen }
  if (status === 'open') result.url = order.url
  if (status === 'paid') result.first = first
  if (order.recurring) result.recurring = true
  return result
}

function openPayments(db, paymentFarm, providers, live = false, billing = controls(db, providers, live)) {
  const { orders, checkouts, settle, flag, hasReceipt } = openLedger(db, paymentFarm, live)

  async function read(uid, id) {
    if (!id) return
    if (typeof id !== 'string' || !orderId.test(id)) throw new ApiError()
    const order = (await orders.doc(id).get()).data()
    if (!order || order.uid !== uid) throw new ApiError('not_found', 404)
    return order
  }

  // Reserve one checkout per farm. A subscription needs a distinct command
  // so an old client can never turn a one-time purchase into recurring billing.
  async function reserve(uid, { action, product, provider }, origin) {
    if (typeof provider !== 'string' || !Object.hasOwn(providers, provider)) throw new ApiError('invalid_provider')
    const service = providers[provider]
    const recurring = action === 'subscribe'
    if (service.paused || (live && product === 'gift') ||
        (recurring && (product !== 'member' || !service.cancelRenewal)) ||
        (!recurring && product === 'member' && (live || service.cancelRenewal))) {
      throw new ApiError('unavailable_product', 409)
    }

    const active = checkouts.doc(uid)
    return db.runTransaction(async tx => {
      // A concurrent rollout edit must invalidate this reservation transaction.
      if (provider === 'paypal' && !await billing.permits(tx, uid, product)) {
        throw new ApiError('unavailable_product', 409)
      }
      const lock = await tx.get(active)
      if (lock.get('holds')?.length) throw new ApiError('payment_review', 409)
      if (lock.get('id')) {
        const current = (await tx.get(orders.doc(lock.get('id')))).data()
        if (current.product !== product || current.provider !== provider || Boolean(current.recurring) !== recurring) {
          throw new ApiError('in_progress', 409)
        }
        return current
      }

      const club = lock.get('club')
      if (product === 'member' && club && club.renewal !== 'stopped') throw new ApiError('unavailable_product', 409)

      const { state } = await paymentFarm(tx, uid)
      const id = randomBytes(16).toString('hex')
      const created = Date.now()
      state.last = Math.max(state.last, created)
      const price = quote(state, product)
      const order = { id, uid, product, provider, origin, created, status: 'open', recurring, ...price }
      tx.create(orders.doc(id), order)
      tx.set(active, { id }, { merge: true })
      return order
    })
  }

  // A lost response retries with the same provider idempotency key (the order ID).
  async function connect(order) {
    const provider = providers[order.provider]
    if (!provider || provider.paused) return { ...order, status: 'unavailable' }
    // A previously reserved order without a checkout URL can create a new
    // provider session during recovery. Respect subsequent policy changes.
    if (order.provider === 'paypal' && !await db.runTransaction(
      tx => billing.permits(tx, order.uid, order.product), { readOnly: true },
    )) return { ...order, status: 'unavailable' }

    let session
    try {
      session = await provider.create(order)
    } catch (error) {
      if (error.message === 'season_ending') return settle(order, { status: 'season_ending' })
      // No link was returned to the browser. Keep the reservation retryable.
      return { ...order, status: 'unavailable' }
    }

    const ref = orders.doc(order.id)
    return db.runTransaction(async tx => {
      const current = (await tx.get(ref)).data()
      if (current.status !== 'open' || current.external) return current
      tx.update(ref, session)
      return { ...current, ...session }
    })
  }

  // Reserve PayPal capture before sending money through the orders API.
  // A competing cancellation must either win before capture, or wait for it.
  async function beginCapture(order) {
    const ref = orders.doc(order.id)
    return db.runTransaction(async tx => {
      const current = (await tx.get(ref)).data()
      if (current.status !== 'open') return false
      if (current.captureDeclined) throw new ApiError('pending', 503)
      if (current.capturing) return true
      if (current.expires && Date.now() >= current.expires) return false
      tx.update(ref, { capturing: true })
      return true
    })
  }

  // Keep evidence of a definitive processor rejection if the follow-up
  // order read fails. A later check must only inspect that payment.
  async function recordDecline(order) {
    const ref = orders.doc(order.id)
    await db.runTransaction(async tx => {
      const current = (await tx.get(ref)).data()
      if (current.status === 'open' && current.capturing && current.external === order.external) {
        tx.update(ref, { captureDeclined: true })
      }
    })
  }

  async function reconcile(order, cancel = false) {
    if (order.status === 'pending' && order.recurring) return refresh(order)
    if (order.status !== 'open') return order
    if (!order.external && cancel) return settle(order, { status: 'cancelled' })
    if (!order.external) return connect(order)

    const provider = providers[order.provider]
    if (!provider) throw new ApiError('unavailable', 503)
    const result = await provider.inspect(order, cancel, () => beginCapture(order), () => recordDecline(order))
    if (result.status === 'pending' && order.recurring && result.subscription) {
      // A billing agreement may already be active before its first receipt.
      // Allow cancellation immediately, without granting any access.
      return settle(order, result)
    }
    if (['open', 'pending', 'unavailable'].includes(result.status)) return { ...order, status: result.status }
    if (!['paid', 'reversed', 'cancelled', 'ineligible', 'declined'].includes(result.status)) throw new ApiError('unavailable', 503)
    return settle(order, result)
  }

  async function refresh(order) {
    const provider = providers[order.provider]
    if (!provider?.membership) throw new ApiError('unavailable', 503)
    const result = await provider.membership(order)
    if (result.status === 'cancelled') {
      return settle(order, { status: 'pending', subscription: order.subscription, renewal: 'stopped' })
    }
    return settle(order, result)
  }

  async function stop(order) {
    if (!order?.recurring || !order.subscription || order.status === 'open') throw new ApiError('not_found', 404)
    if (order.renewal === 'stopped') return
    const provider = providers[order.provider]
    if (!provider?.cancelRenewal) throw new ApiError('unavailable', 503)
    await provider.cancelRenewal(order)
    await settle(order, { status: 'pending', subscription: order.subscription, renewal: 'stopped' })
  }

  async function execute(uid, command, origin) {
    const { action, id } = command
    const starting = action === 'start' || action === 'subscribe'
    const fields = starting ? ['action', 'product', 'provider'] : ['action', 'id']
    if (Object.keys(command).some(key => !fields.includes(key))) throw new ApiError()
    if (starting) {
      const order = await reserve(uid, command, origin)
      // The original PayPal approval link is no longer a safe retry path.
      if (order.capturing) return summary({ ...order, status: 'pending' })
      return summary(order.external ? order : await connect(order))
    }

    if (!['check', 'cancel', 'cancelRenewal'].includes(action)) throw new ApiError()
    if ((action !== 'check' || Object.hasOwn(command, 'id')) && !id) throw new ApiError()
    const account = checkouts.doc(uid)
    const current = (await account.get()).data()
    const order = await read(uid, id ?? current?.id)
    let result
    if (action === 'cancelRenewal') {
      if (current?.club?.id !== id) throw new ApiError('not_found', 404)
      await stop(order)
    } else if (order) {
      result = await reconcile(order, action === 'cancel')
    } else if (current?.club && current.club.renewal !== 'stopped' && current.club.paidUntil <= Date.now()) {
      // Recover a missed renewal when the player returns after the paid period.
      try {
        await refresh(await read(uid, current.club.id))
      } catch {
        // Keep the management controls accessible during a provider outage.
        result = { status: 'unavailable' }
      }
    }

    const response = summary(result)
    const details = order || current?.club ? (await account.get()).data() : current
    if (details?.holds?.length) response.onHold = true
    const club = details?.club
    if (club && (club.renewal !== 'stopped' || club.paidUntil > Date.now())) response.club = club
    return response
  }

  // Signed notifications identify a reservation, never its entitlement.
  // Re-read the merchant API using the same checks as a browser return.
  async function notify(provider, event) {
    if (event.review) return flag(provider, event)

    let order
    if (typeof event.id === 'string' && orderId.test(event.id)) {
      order = (await orders.doc(event.id).get()).data()
    } else if (event.external || event.subscription) {
      const field = event.subscription ? 'subscription' : 'external'
      const found = await orders.where(field, '==', event[field]).limit(1).get()
      order = found.docs[0]?.data()
    }

    if (!order || order.provider !== provider || !order.external) return
    if (event.external && event.external !== order.external) return
    if (event.subscription && (!order.recurring || (order.subscription && order.subscription !== event.subscription))) return

    if (order.status === 'open' || order.status === 'pending') {
      const result = await reconcile(order, event.cancel)
      // PayPal may only send our custom_id on a capture notification.
      const checkoutEvent = event.external || (provider === 'paypal' && !order.recurring && event.id)
      if (checkoutEvent && ['open', 'pending', 'unavailable'].includes(result.status)) {
        throw new ApiError('pending', 503)
      }
    } else if (order.recurring && order.subscription && event.subscription) {
      await refresh(order)
    }

    // Payment APIs can briefly lag their notifications. Acknowledge a paid
    // cycle only after the matching invoice or sale has a durable receipt.
    if ((event.sale || event.invoice) && !await hasReceipt(order, event)) throw new ApiError('pending', 503)
  }

  return { execute, notify }
}

module.exports = { openPayments }
