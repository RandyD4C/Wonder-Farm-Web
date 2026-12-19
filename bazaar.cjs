// The server owns each listing and its settlement. Browser saves still own the
// wallet and warehouse, so these checks establish plausibility, not provenance.
const { createHash } = require('node:crypto')

const bases = [100, 150, 260, 450, 620, 880]
const quality = [1, 3, 10, 50, 200, 1000]
const weatherCounts = [0, 1, 2, 3, 4]
const mutations = [1.25, 1.4, 1.6, 1.8, 2, 2.5]
const recipe = [[0, 2], [1, 4], [3, 5], [10, 11]]
const integer = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max
const priceOK = v => integer(v, 1, 99999999)
const only = (obj, keys) => Object.keys(obj).every(key => keys.includes(key))
const cropValue = (n, k, mass, count, factor = 1) =>
  Math.round(bases[n] * quality[k] * mass * (1 + count * 0.5) * factor)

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
          costs.add(cropValue(n, k, w / 100, count))
          for (const factor of mutations) costs.add(cropValue(n, k, w / 100, count, factor))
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
    const total = Math.round(Math.round(v / factor) / 1.5)
    if (Math.round(Math.round(total * 1.5) * factor) !== v) continue
    for (const first of a) if (b.has(total - first)) return true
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
    // Legacy warehouse saves only kept weather prefixes in a display name.
    return weatherCounts.some(count => v === cropValue(n, k, mass, count)) ? crop : null
  }
  if (!Array.isArray(mods) || mods.length > 4 || !mods.every(m => integer(m, 2, 5)) ||
      new Set(mods).size !== mods.length || v !== cropValue(n, k, mass, mods.length, mutations[mutation])) return null
  return { ...crop, mods }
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
  db.exec(`
    CREATE TABLE IF NOT EXISTS lots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      seller TEXT REFERENCES players(id) ON DELETE SET NULL,
      buyer TEXT REFERENCES players(id) ON DELETE SET NULL,
      status TEXT NOT NULL CHECK (status IN ('open','sold','claimed','cancelled')),
      good TEXT NOT NULL, price INTEGER NOT NULL CHECK (price BETWEEN 1 AND 99999999),
      created INTEGER NOT NULL, updated INTEGER NOT NULL,
      CHECK (buyer IS NULL OR buyer <> seller),
      CHECK (seller IS NOT NULL OR status IN ('claimed','cancelled'))
    );
    CREATE INDEX IF NOT EXISTS lots_open ON lots(status, id DESC);
    CREATE INDEX IF NOT EXISTS lots_seller ON lots(seller, status, updated DESC);
    CREATE INDEX IF NOT EXISTS lots_buyer ON lots(buyer, updated DESC);
    CREATE TABLE IF NOT EXISTS exchange_receipts (
      player TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      rid TEXT NOT NULL, intent TEXT NOT NULL, receipt TEXT NOT NULL,
      PRIMARY KEY (player, rid)
    ) WITHOUT ROWID;
  `)
  const seen = db.prepare('SELECT intent, receipt FROM exchange_receipts WHERE player=? AND rid=?')
  const remember = db.prepare('INSERT INTO exchange_receipts(player,rid,intent,receipt) VALUES (?,?,?,?)')
  const lookup = db.prepare('SELECT seller,status,good,price FROM lots WHERE id=?')
  const count = db.prepare("SELECT COUNT(*) AS n FROM lots WHERE seller=? AND status='open'")
  const pending = db.prepare("SELECT 1 FROM lots WHERE seller=? AND status IN ('open','sold') LIMIT 1")
  const sold = db.prepare("SELECT COUNT(*) AS n FROM lots WHERE seller=? AND status='sold'")
  const discard = db.prepare(`
    DELETE FROM lots WHERE (seller=? AND buyer IS NULL) OR (buyer=? AND seller IS NULL)
  `)
  const post = db.prepare(`
    INSERT INTO lots(seller,good,price,created,updated,status) VALUES(?,?,?,?,?,'open')
  `)
  const buy = db.prepare("UPDATE lots SET buyer=?,updated=?,status='sold' WHERE id=? AND status='open'")
  const cancel = db.prepare("UPDATE lots SET updated=?,status='cancelled' WHERE id=? AND status='open'")
  const claim = db.prepare("UPDATE lots SET status='claimed' WHERE id=? AND status='sold'")

  // Only the seller's public name and portrait cross account boundaries.
  const select = `
    SELECT l.id, l.seller, l.status, l.good, l.price, l.created, p.profile
    FROM lots l LEFT JOIN players p ON p.id=l.seller
  `
  const offers = db.prepare(select + " WHERE l.status='open' ORDER BY l.id DESC LIMIT 200")
  const active = db.prepare(select + " WHERE l.seller=? AND l.status IN ('open','sold') ORDER BY l.updated DESC,l.id DESC")
  const history = db.prepare(select + " WHERE l.seller=? AND l.status IN ('cancelled','claimed') ORDER BY l.updated DESC,l.id DESC LIMIT 30")
  const purchases = db.prepare(select + ' WHERE l.buyer=? ORDER BY l.updated DESC,l.id DESC LIMIT 30')
  function item(row) {
    const { name, avatar } = row.profile ? JSON.parse(row.profile) : { name: '', avatar: 0 }
    return {
      id: row.id, seller: row.seller, name, avatar,
      price: row.price, good: JSON.parse(row.good), created: row.created,
    }
  }
  function beforeLeave(me) {
    if (pending.get(me)) throw new ApiError('exchange_open', 409)
    // Delete private records. The other party retains an anonymous sale.
    discard.run(me, me)
  }

  function settle(me, target) {
    const { op, id, price } = target
    const now = Date.now()
    if (op === 'post') {
      const good = cleanGood(target.good)
      if (!only(target, ['op', 'rid', 'good', 'price']) || !good || !priceOK(price)) return { error: 'invalid' }
      if (count.get(me).n >= 10) return { error: 'limit' }
      return { id: post.run(me, JSON.stringify(good), price, now, now).lastInsertRowid }
    }
    if (!['buy', 'cancel', 'claim'].includes(op) || !integer(id, 1, Number.MAX_SAFE_INTEGER) ||
        !(op === 'buy' ? only(target, ['op', 'rid', 'id', 'price']) && priceOK(price) :
          only(target, ['op', 'rid', 'id']))) return { error: 'invalid' }
    const row = lookup.get(id)
    if (!row) return { error: 'gone' }
    if (op === 'buy') {
      if (row.seller === me) return { error: 'self' }
      if (row.status !== 'open') return { error: 'gone' }
      if (row.price !== price) return { error: 'price' }
      if (!buy.run(me, now, id).changes) return { error: 'gone' }
      return { id, good: JSON.parse(row.good) }
    }
    if (row.seller !== me) return { error: 'forbidden' }
    if (op === 'cancel') {
      if (!cancel.run(now, id).changes) return { error: 'gone' }
      return { id, good: JSON.parse(row.good) }
    }
    if (!claim.run(id).changes) return { error: 'gone' }
    return { id, coins: row.price }
  }

  // Called inside the server's BEGIN IMMEDIATE. Commit the receipt alongside
  // the listing change, including business failures that trigger a local refund.
  function execute(me, target) {
    if (!me) throw new ApiError('unknown_player', 404)
    let receipt = null
    if (target?.op === 'browse') {
      if (!only(target, ['op'])) throw new ApiError()
    } else {
      const rid = target?.rid
      if (typeof rid !== 'string' || !/^[0-9a-f]{32}$/.test(rid)) throw new ApiError()
      const intent = fingerprint(target)
      const prior = seen.get(me, rid)
      if (prior) {
        if (intent !== prior.intent) throw new ApiError('rid_conflict', 409)
        receipt = JSON.parse(prior.receipt)
      } else {
        const outcome = settle(me, target)
        receipt = { rid, ok: !outcome.error, ...outcome }
        remember.run(me, rid, intent, JSON.stringify(receipt))
      }
    }
    return {
      me, receipt, offers: offers.all().map(item),
      mine: [...active.all(me), ...history.all(me)].map(row => ({ ...item(row), status: row.status })),
      purchases: purchases.all(me).map(item),
    }
  }
  return { execute, beforeLeave, due: me => sold.get(me).n }
}

module.exports = { openBazaar }
