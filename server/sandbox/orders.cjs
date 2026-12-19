const { randomBytes } = require('node:crypto')
const { ApiError } = require('../profile.cjs')
const { game } = require('../game.cjs')

function quote(rules, product) {
  const club = rules.farmClub
  if (typeof product === 'string' && Object.hasOwn(club.offers, product)) {
    if (!club.eligible(product)) throw new ApiError('unavailable_product', 409)
    const [, name, price] = club.offers[product]
    const season = product === 'pass' ? club.state.season.number : null
    return { sen: Number(price.replace('.', '')), gems: product === 'gift' ? 100 : 0, name, season }
  }

  const pack = rules.gemPacks.find(item => item.id === product)
  if (!pack) throw new ApiError('invalid_product')
  const gems = pack.base + pack.gift
  return { sen: pack.price * 100, gems, name: gems + ' gems' }
}

function grant({ state, progress }, order) {
  state.last = Math.max(state.last, Date.now())
  const rules = game(state)
  const wallet = state.farm.market
  wallet.wear = { ...progress.market?.wear }
  const club = rules.farmClub
  if (Object.hasOwn(club.offers, order.product)) {
    if (!club.eligible(order.product) || (order.season && club.state.season.number !== order.season)) {
      return null
    }
    // Keep the player's current equipment when awarding unrelated perks.
    club.state.wear = { ...progress.club?.wear }
    club.grant(order.product)
    progress.club = club.state
  }

  const first = !wallet.owned.includes('chick')
  if (first) wallet.owned.push('chick')

  rules.recordGems(wallet, order.gems, 'sandbox', order.product)
  Object.assign(wallet.records[0], { provider: order.provider, sen: order.sen })
  progress.market = wallet
  progress.journal.revision++
  return first
}

function summary(order) {
  const { id, product, provider, status, first, sen } = order
  const result = { id, product, provider, status, sen }
  if (status === 'open') result.url = order.url
  if (status === 'paid') result.first = first
  return result
}

function openPayments(db, paymentFarm, providers) {
  const orders = db.collection('testOrders')
  const checkouts = db.collection('testCheckouts')
  const receipts = db.collection('testReceipts')

  async function read(uid, id) {
    if (!id) return
    if (typeof id !== 'string' || !/^[0-9a-f]{32}$/.test(id)) throw new ApiError()
    const order = (await orders.doc(id).get()).data()
    if (!order || order.uid !== uid) throw new ApiError('not_found', 404)
    return order
  }

  // One unfinished checkout per farm. Never open two payment pages for the
  // same gift or pass, even if two devices press the button together.
  async function reserve(uid, product, provider, origin) {
    if (typeof provider !== 'string' || !Object.hasOwn(providers, provider)) throw new ApiError('invalid_provider')
    const active = checkouts.doc(uid)
    return db.runTransaction(async tx => {
      const lock = await tx.get(active)
      if (lock.exists) {
        const current = (await tx.get(orders.doc(lock.get('id')))).data()
        if (current.product !== product || current.provider !== provider) throw new ApiError('in_progress', 409)
        return current
      }

      const { state } = await paymentFarm(tx, uid)
      const id = randomBytes(16).toString('hex')
      const created = Date.now()
      state.last = Math.max(state.last, created)
      const price = quote(game(state), product)
      const order = { id, uid, product, provider, origin, created, status: 'open', ...price }
      tx.create(orders.doc(id), order)
      tx.create(active, { id })
      return order
    })
  }

  // The provider call is outside the Firestore transaction. A lost response
  // retries with the same provider idempotency key (the order ID).
  async function connect(order) {
    let session
    try {
      session = await providers[order.provider].create(order)
    } catch {
      // No link was returned to the browser. Keep the reservation retryable
      // and give its owner a way to abandon it even with invalid credentials.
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

  async function finish(order, result) {
    const ref = orders.doc(order.id)
    const active = checkouts.doc(order.uid)
    return db.runTransaction(async tx => {
      const current = (await tx.get(ref)).data()
      if (current.status !== 'open') return current
      if (current.external !== order.external) throw new ApiError('conflict', 409)
      if ((await tx.get(active)).get('id') !== current.id) throw new ApiError('conflict', 409)
      const update = { status: result.status, finished: Date.now(), url: null }
      if (result.status === 'paid') {
        const receipt = receipts.doc(order.provider + '_' + result.transaction)
        if ((await tx.get(receipt)).exists) throw new ApiError('duplicate_payment', 409)
        const farm = await paymentFarm(tx, order.uid)
        update.first = grant(farm, current)
        if (update.first === null) update.status = 'review'
        else await farm.commit()
        tx.create(receipt, { order: current.id })
      }
      tx.update(ref, update)
      tx.delete(active)
      return { ...current, ...update }
    })
  }

  async function reconcile(order, cancel = false) {
    if (order.status !== 'open') return order
    if (!order.external && cancel) return finish(order, { status: 'cancelled' })
    if (!providers[order.provider]) throw new ApiError('unavailable', 503)
    if (!order.external) return connect(order)

    const result = await providers[order.provider].inspect(order, cancel)
    if (['open', 'pending', 'unavailable'].includes(result.status)) return { ...order, status: result.status }
    if (!['paid', 'cancelled'].includes(result.status)) throw new ApiError('unavailable', 503)
    if (result.status === 'paid' && !result.transaction) throw new ApiError('payment_mismatch', 409)
    return finish(order, result)
  }

  async function execute(uid, command, origin) {
    const { action, product, provider, id } = command
    const fields = action === 'start' ? ['action', 'product', 'provider'] : ['action', 'id']
    if (Object.keys(command).some(key => !fields.includes(key))) throw new ApiError()
    if (action === 'start') {
      const order = await reserve(uid, product, provider, origin)
      return summary(order.external ? order : await connect(order))
    }
    if (action !== 'check' && action !== 'cancel') throw new ApiError()
    if ((action === 'cancel' || Object.hasOwn(command, 'id')) && !id) throw new ApiError()
    const order = await read(uid, id ?? (await checkouts.doc(uid).get()).get('id'))
    if (!order) return { status: 'none' }
    return summary(await reconcile(order, action === 'cancel'))
  }

  // An authenticated notification only identifies an order. Re-read the
  // session and its PaymentIntent using the same checks as the browser return.
  async function notifyStripe({ id, external }) {
    if (typeof id !== 'string' || !/^[0-9a-f]{32}$/.test(id)) return
    const order = (await orders.doc(id).get()).data()
    if (order?.provider === 'stripe' && order.external && order.external === external) {
      await reconcile(order)
    }
  }

  return { execute, notifyStripe }
}

module.exports = { openPayments }
