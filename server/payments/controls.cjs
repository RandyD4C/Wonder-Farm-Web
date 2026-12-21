const { ApiError } = require('../profile.cjs')
const { paymentOptions } = require('./config.cjs')

const sellable = ['gems60', 'gems200', 'gems360', 'gems880', 'pass', 'member']
const playerId = /^[A-HJ-NP-Z2-9]{8}$/
const audiences = ['closed', 'allowlist', 'all']
const contact = /^[a-z0-9][a-z0-9._+%-]{0,63}@[a-z0-9][a-z0-9.-]*\.[a-z]{2,63}$/i

function validList(list, max, valid) {
  return Array.isArray(list) && list.length <= max && new Set(list).size === list.length &&
    list.every(value => typeof value === 'string' && valid(value))
}

function valid(policy) {
  return policy && Number.isSafeInteger(policy.version) && policy.version >= 0 &&
    audiences.includes(policy.audience) &&
    validList(policy.players, 100, id => playerId.test(id)) &&
    validList(policy.products, sellable.length, id => sellable.includes(id)) &&
    typeof policy.supportEmail === 'string' && policy.supportEmail.length <= 254 &&
    (!policy.supportEmail || contact.test(policy.supportEmail))
}

function exact(command, fields) {
  if (Object.keys(command).length !== fields.length || fields.some(key => !Object.hasOwn(command, key))) {
    throw new ApiError()
  }
}

// Billing settings are private. Live purchases fail closed even if Cloud Run
// is switched to live before an operator has set a rollout policy.
function controls(db, providers, live) {
  const prefix = live ? 'payment' : 'test'
  const settings = db.collection(prefix + 'Settings').doc('paypal')
  const history = settings.collection('changes')
  const tickets = db.collection(prefix + 'Tickets')
  const orders = db.collection(prefix + 'Orders')
  const gateway = providers.paypal

  function decode(doc) {
    if (!doc.exists) return {
      version: 0, audience: live ? 'closed' : 'all', players: [],
      products: live ? [] : sellable.slice(), supportEmail: '', updated: 0,
    }
    const data = doc.data()
    if (!valid(data)) throw new ApiError('invalid_policy', 503)
    const { version, audience, players, products, supportEmail, updated } = data
    return { version, audience, players, products, supportEmail, updated }
  }

  async function eligible(tx, policy, uid) {
    if (policy.audience === 'all') return true
    if (policy.audience !== 'allowlist' || !policy.players.length) return false
    // The immutable friend code is issued by openStore.save, never by the client.
    const [farm] = await tx.getAll(db.collection('farms').doc(uid), { fieldMask: ['id'] })
    return farm.exists && policy.players.includes(farm.get('id'))
  }

  async function permits(tx, uid, product) {
    if (!gateway || gateway.paused) return false
    const policy = decode(await tx.get(settings))
    // The one-time gift only exists on the emulator.
    if (!policy.products.includes(product) && (live || product !== 'gift')) return false
    return eligible(tx, policy, uid)
  }

  async function choices(uid) {
    const options = paymentOptions(providers, live)
    let offered = []
    if (gateway && !gateway.paused) {
      offered = await db.runTransaction(async tx => {
        const policy = decode(await tx.get(settings))
        if (!await eligible(tx, policy, uid)) return []
        return live ? policy.products : [...policy.products, 'gift']
      }, { readOnly: true })
    }
    const byProduct = {}
    for (const id of [...sellable, 'gift']) {
      const methods = id === 'member' ? options.subscriptions : options.methods
      byProduct[id] = live && id === 'gift' ? [] :
        methods.filter(method => method !== 'paypal' || offered.includes(id))
    }
    return {
      products: byProduct,
      methods: options.methods.filter(name => Object.values(byProduct).some(list => list.includes(name))),
      subscriptions: byProduct.member,
    }
  }

  async function save(actor, command) {
    exact(command, ['action', 'version', 'audience', 'players', 'products', 'supportEmail'])
    if (!valid(command)) throw new ApiError()
    const { version, audience, players, products, supportEmail } = command
    await db.runTransaction(async tx => {
      const previous = decode(await tx.get(settings))
      if (previous.version !== version) throw new ApiError('conflict', 409)
      if (players.length) {
        const refs = players.map(id => db.collection('players').doc(id))
        const docs = await tx.getAll(...refs, { fieldMask: ['nickname'] })
        if (docs.some(doc => !doc.exists)) throw new ApiError('unknown_player', 409)
      }
      const next = { version: version + 1, audience, players, products, supportEmail, updated: Date.now() }
      tx.set(settings, next)
      tx.create(history.doc(String(next.version)), { ...next, actor })
    })
  }

  function publicTicket(data) {
    const { reason, status, updated, reply } = data
    return { reason, status, updated, reply }
  }

  async function help(uid, command) {
    if (command.action === 'orders') {
      exact(command, ['action'])
      const [config, result] = await Promise.all([
        settings.get(),
        orders.where('uid', '==', uid).orderBy('created', 'desc').limit(30)
          .select('product', 'provider', 'sen', 'created', 'status', 'capturing').get(),
      ])
      const links = result.docs.map(doc => tickets.doc(doc.id))
      const replies = links.length ? await db.getAll(...links) : []
      return {
        supportEmail: decode(config).supportEmail,
        orders: result.docs.map((doc, index) => {
          const { product, provider, sen, created, status, capturing } = doc.data()
          const ticket = replies[index].data()
          return {
            id: doc.id, product, provider, sen, created,
            status: status === 'open' && capturing ? 'pending' : status,
            ...(ticket && { ticket: publicTicket(ticket) }),
          }
        }),
      }
    }
    exact(command, ['action', 'id', 'reason'])
    const { id, reason } = command
    if (command.action !== 'report' || typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id) ||
        !['missing', 'refund', 'subscription', 'other'].includes(reason)) throw new ApiError()
    const ref = tickets.doc(id)
    return db.runTransaction(async tx => {
      const [order, current] = await tx.getAll(orders.doc(id), ref)
      if (!order.exists || order.get('uid') !== uid) throw new ApiError('not_found', 404)
      if (current.get('status') === 'open') return { ticket: publicTicket(current.data()) }
      const { product, provider, sen } = order.data()
      const updated = Math.max(Date.now(), (current.get('updated') || 0) + 1)
      const ticket = { reason, status: 'open', reply: '', updated }
      tx.set(ref, { ...ticket, product, provider, sen })
      tx.create(ref.collection('events').doc(), { reason, at: updated })
      return { ticket }
    })
  }

  async function answer(actor, command) {
    exact(command, ['action', 'id', 'updated', 'reply'])
    const { id, reply, updated } = command
    if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id) || !Number.isSafeInteger(updated) ||
        typeof reply !== 'string' || !reply.trim() || reply.length > 300 ||
        /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(reply)) throw new ApiError()
    const ref = tickets.doc(id)
    await db.runTransaction(async tx => {
      const current = await tx.get(ref)
      if (!current.exists) throw new ApiError('not_found', 404)
      if (current.get('status') !== 'open' || current.get('updated') !== updated) throw new ApiError('conflict', 409)
      const at = Math.max(Date.now(), updated + 1)
      tx.update(ref, { status: 'answered', reply: reply.trim(), updated: at })
      tx.create(ref.collection('events').doc(), { actor, at, reply: reply.trim() })
    })
  }

  async function admin(actor, editable, command) {
    if (command.action === 'get') exact(command, ['action'])
    else if (!editable) throw new ApiError('forbidden', 403)
    else if (command.action === 'save') await save(actor, command)
    else if (command.action === 'reply') await answer(actor, command)
    else throw new ApiError()
    return db.runTransaction(async tx => {
      const policy = decode(await tx.get(settings))
      const changes = await tx.get(history.orderBy('version', 'desc').limit(20))
      const pending = await tx.get(tickets.where('status', '==', 'open').limit(100))
      const recent = await tx.get(tickets.orderBy('updated', 'desc').limit(50))
      const queue = new Map([...pending.docs, ...recent.docs].map(doc => [doc.id, doc.data()]))
      return {
        ...policy, editable, mode: live ? 'live' : 'sandbox',
        paypal: !gateway ? 'off' : gateway.paused ? 'paused' : live ? 'live' : 'sandbox',
        tickets: Array.from(queue, ([id, data]) => ({
          id, product: data.product, provider: data.provider, sen: data.sen, ...publicTicket(data),
        })),
        history: changes.docs.map(doc => {
          const { updated, version, audience, players, products } = doc.data()
          return { at: updated, version, audience, playerCount: players.length, products }
        }),
      }
    }, { readOnly: true })
  }

  return { permits, choices, help, admin }
}

module.exports = { controls }
