// Optional single-origin game server. Run with Node 24 or later, without npm installs.
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { createHash, randomBytes } = require('node:crypto')
const { DatabaseSync } = require('node:sqlite')
const { openBazaar } = require('./bazaar.cjs')
const visits = require('./src/social/visit.js')

const root = fs.realpathSync(__dirname)
// Keep scores outside the website and Git checkout, even if the site is later served statically.
const defaultFile = path.join(path.dirname(root), '.' + path.basename(root) + '-data', 'farm.sqlite')
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const maxBody = 2048

class ApiError extends Error {
  constructor(message = 'invalid', status = 400) {
    super(message)
    this.status = status
  }
}

function cleanProfile(data, previousHeist) {
  const validInt = (n, max) => Number.isInteger(n) && n >= 0 && n <= max
  if (typeof data?.name !== 'string') throw new ApiError()
  const name = data.name.trim().normalize('NFC')
  const { avatar, album, best } = data
  if (
    !name || [...name].length > 12 || /[\p{Cc}\p{Cs}\p{Bidi_Control}<>]/u.test(name) ||
    /^[\s\p{Cf}]+$/u.test(name) || !validInt(avatar, 5) ||
    !Array.isArray(album) || album.length !== 4 || !album.every((n) => validInt(n, 36))
  ) throw new ApiError()

  // Only these fields ever leave the browser for a leaderboard profile.
  const profile = { name, avatar, album, best: null }
  if (data.heist !== undefined || previousHeist) {
    profile.heist = {}
    for (const job of ['bakery', 'ranch']) {
      const cleared = data.heist === undefined ? 0 : data.heist?.[job]
      if (!validInt(cleared, Number.MAX_SAFE_INTEGER)) throw new ApiError()
      profile.heist[job] = Math.max(cleared, previousHeist?.[job] || 0)
    }
  }
  if (data.frame !== undefined) {
    if (!visits.validFrame(data.frame)) throw new ApiError()
    profile.frame = data.frame
  }
  if (data.visit !== undefined) {
    if (!visits.valid(data.visit)) throw new ApiError()
    profile.visit = data.visit
  }
  if (typeof data.cardId === 'string' && /^c[a-f0-9]{12}$/.test(data.cardId)) profile.cardId = data.cardId
  if (best !== null) {
    const { w, n, k, r } = best ?? {}
    if (
      !Number.isFinite(w) || w < 0 || w > 6.2 || Math.round(w * 100) / 100 !== w ||
      !validInt(n, 5) || !validInt(k, 5) || !validInt(r, 3)
    ) throw new ApiError()
    profile.best = { w, n, k, r }
  }
  return profile
}

function openStore(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 3000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS players (
      id TEXT PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL,
      profile TEXT NOT NULL, weight INTEGER NOT NULL, unlocked INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS by_weight ON players(weight DESC, id);
    CREATE INDEX IF NOT EXISTS by_album ON players(unlocked DESC, id);
    CREATE INDEX IF NOT EXISTS by_bakery ON players(json_extract(profile, '$.heist.bakery') DESC, id);
    CREATE INDEX IF NOT EXISTS by_ranch ON players(json_extract(profile, '$.heist.ranch') DESC, id);
    CREATE TABLE IF NOT EXISTS links (
      sender TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      recipient TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      accepted INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (sender, recipient), CHECK (sender != recipient)
    );
    CREATE INDEX IF NOT EXISTS by_recipient ON links(recipient);
  `)

  const bazaar = openBazaar(db, ApiError)
  const find = db.prepare('SELECT id, profile, weight, unlocked FROM players WHERE token_hash = ?')
  const exists = db.prepare('SELECT 1 FROM players WHERE id = ?')
  const save = db.prepare(`
    INSERT INTO players(id, token_hash, profile, weight, unlocked) VALUES(?, ?, ?, ?, ?)
    ON CONFLICT(token_hash) DO UPDATE SET
      profile=excluded.profile, weight=excluded.weight, unlocked=excluded.unlocked
  `)
  const drop = db.prepare('DELETE FROM players WHERE id = ?')
  const total = db.prepare('SELECT COUNT(*) AS count FROM players')
  const contacts = db.prepare(`
    SELECT p.id, p.profile, l.sender, l.accepted FROM links l JOIN players p
    ON p.id = CASE WHEN l.sender = ? THEN l.recipient ELSE l.sender END
    WHERE l.sender = ? OR l.recipient = ? ORDER BY l.rowid DESC
  `)
  const count = db.prepare('SELECT COUNT(*) AS n FROM links WHERE sender = ? OR recipient = ?')
  const pair = 'WHERE (sender = ? AND recipient = ?) OR (sender = ? AND recipient = ?)'
  const linked = db.prepare('SELECT 1 FROM links ' + pair)
  const invite = db.prepare('INSERT INTO links (sender, recipient) VALUES (?, ?)')
  const accept = db.prepare('UPDATE links SET accepted=1 WHERE sender=? AND recipient=? AND accepted=0')
  const remove = db.prepare('DELETE FROM links ' + pair)

  // Keep weights as centi-kilograms to avoid floating-point differences in ties.
  const board = (column) => ({
    top: db.prepare(`SELECT id, profile FROM players WHERE ${column}>0 ORDER BY ${column} DESC, id LIMIT 50`),
    rank: db.prepare(`SELECT COUNT(*)+1 AS rank FROM players WHERE ${column}>?`),
  })
  const weights = board('weight')
  const albums = board('unlocked')
  const heists = {
    bakery: board("json_extract(profile, '$.heist.bakery')"),
    ranch: board("json_extract(profile, '$.heist.ranch')"),
  }
  const publicPlayer = (row) => {
    const { cardId, visit, ...publicInfo } = JSON.parse(row.profile)
    return { id: row.id, ...publicInfo }
  }

  function snapshot(me) {
    const result = {
      me: me ? publicPlayer(me) : null,
      friends: [], incoming: [], outgoing: [],
      weight: weights.top.all().map(publicPlayer),
      album: albums.top.all().map(publicPlayer),
      total: total.get().count,
      weightRank: me?.weight ? weights.rank.get(me.weight).rank : null,
      albumRank: me?.unlocked ? albums.rank.get(me.unlocked).rank : null,
    }
    for (const [job, scores] of Object.entries(heists)) {
      const cleared = result.me?.heist?.[job]
      result[job] = scores.top.all().map(publicPlayer)
      result[job + 'Rank'] = cleared ? scores.rank.get(cleared).rank : null
    }
    if (me) {
      result.marketDue = bazaar.due(me.id)
      for (const row of contacts.all(me.id, me.id, me.id)) {
        const list = row.accepted ? 'friends' : row.sender === me.id ? 'outgoing' : 'incoming'
        // Only mutual friends receive the optional garden snapshot.
        const player = row.accepted ? { id: row.id, ...JSON.parse(row.profile) } : publicPlayer(row)
        result[list].push(player)
      }
    }
    return result
  }

  function changeLink(action, id, target) {
    if (typeof target !== 'string' || !/^[A-HJ-NP-Z2-9]{8}$/.test(target)) throw new ApiError()
    if (target === id) throw new ApiError('self')
    if (action === 'request') {
      if (!exists.get(target)) throw new ApiError('not_found', 404)
      if (linked.get(id, target, target, id)) throw new ApiError('exists', 409)
      if (count.get(id, id).n >= 100 || count.get(target, target).n >= 100) {
        throw new ApiError('limit', 409)
      }
      invite.run(id, target)
    } else if (action === 'accept') {
      if (!accept.run(target, id).changes) throw new ApiError('not_found', 404)
    } else if (action === 'remove') {
      if (!remove.run(id, target, target, id).changes) throw new ApiError('not_found', 404)
    } else throw new ApiError()
  }

  function apply(hash, { action, profile, target }) {
    const me = find.get(hash)
    if (action === 'sync') {
      const clean = cleanProfile(profile, me && JSON.parse(me.profile).heist)
      const data = JSON.stringify(clean)
      if (me?.profile === data) return me
      let id = me?.id
      while (!id || (!me && exists.get(id))) {
        id = Array.from(randomBytes(8), (v) => alphabet[v % alphabet.length]).join('')
      }
      const weight = Math.round((clean.best?.w || 0) * 100)
      const unlocked = clean.album.reduce((sum, n) => sum + n, 0)
      save.run(id, hash, data, weight, unlocked)
      return find.get(hash)
    }
    if (!me) throw new ApiError('unknown_player', 404)
    if (action === 'leave') {
      bazaar.beforeLeave(me.id)
      drop.run(me.id)
      return null
    }
    if (action !== 'read') changeLink(action, me.id, target)
    return me
  }

  return {
    close: () => db.close(),
    execute(hash, command) {
      const exchange = command.action === 'exchange'
      const readOnly = command.action === 'read' || (exchange && command.target?.op === 'browse')
      // Serialize mutations across processes, including both sides of a sale.
      db.exec(readOnly ? 'BEGIN' : 'BEGIN IMMEDIATE')
      try {
        const result = exchange
          ? bazaar.execute(find.get(hash)?.id, command.target)
          : snapshot(apply(hash, command))
        db.exec('COMMIT')
        return result
      } catch (err) {
        db.exec('ROLLBACK')
        throw err
      }
    },
  }
}

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(data))
}

async function readCommand(req) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) throw new ApiError()
  if (Number(req.headers['content-length']) > maxBody) throw new ApiError('limit', 413)
  const chunks = []
  let size = 0
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > maxBody) throw new ApiError('limit', 413)
    chunks.push(chunk)
  }
  let command
  try {
    command = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new ApiError()
  }
  if (typeof command?.action !== 'string') throw new ApiError()
  return command
}

async function serveGame(req, res, route) {
  const file = route === '/' ? 'index.html' : route.slice(1)
  const match = /^(?:index\.html|src\/art\/battle(?:-portrait)?\.webp|src\/(?:[\w-]+\/)*[\w-]+\.js|styles\/[\w-]+\.css)$/.test(file)
  if (!match || !['GET', 'HEAD'].includes(req.method)) throw new ApiError('not_found', 404)
  const full = path.join(root, file)
  const canonical = await fs.promises.realpath(full).catch(() => null)
  if (canonical !== full) throw new ApiError('not_found', 404)
  const data = await fs.promises.readFile(full)
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp' }
  const type = types[path.extname(file)]
  res.writeHead(200, {
    'Content-Type': type.startsWith('text/') ? type + '; charset=utf-8' : type,
    'Content-Length': data.length,
    'Cache-Control': 'no-cache',
  })
  res.end(req.method === 'HEAD' ? undefined : data)
}

function createFarmServer(file = process.env.FARM_DB || defaultFile) {
  const store = openStore(file)
  const requests = new Map()
  let reset = Date.now() + 60000
  const server = http.createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Referrer-Policy', 'no-referrer')
    try {
      const route = req.url.split('?')[0]
      if (route !== '/api/farm') return await serveGame(req, res, route)
      const { origin, host, authorization } = req.headers
      if (origin && origin !== 'http://' + host && origin !== 'https://' + host) {
        throw new ApiError('invalid', 403)
      }
      if (['cross-site', 'same-site'].includes(req.headers['sec-fetch-site'])) throw new ApiError('invalid', 403)
      if (req.method === 'GET') return json(res, 200, { version: 1 })
      if (req.method !== 'POST') throw new ApiError('invalid', 405)
      if (Date.now() >= reset) {
        requests.clear()
        reset = Date.now() + 60000
      }
      const ip = req.socket.remoteAddress
      const used = (requests.get(ip) || 0) + 1
      requests.set(ip, used)
      if (used > 600) throw new ApiError('limit', 429)

      const token = /^Bearer ([0-9a-f]{64})$/.exec(authorization || '')
      if (!token) throw new ApiError('invalid', 401)
      const hash = createHash('sha256').update(token[1]).digest('hex')
      json(res, 200, store.execute(hash, await readCommand(req)))
    } catch (err) {
      req.resume()
      if (err instanceof ApiError) return json(res, err.status, { error: err.message })
      console.error('Farm service error', err.code || err.name)
      json(res, 503, { error: 'unavailable' })
    }
  })
  server.once('close', store.close)
  return server
}

if (require.main === module) {
  const host = process.env.HOST || '127.0.0.1'
  const port = Number(process.env.PORT || 8000)
  const server = createFarmServer()
  server.listen(port, host, () => {
    console.log(`Wonder Farm · http://${host}:${server.address().port}`)
  })
}

module.exports = { createFarmServer }
