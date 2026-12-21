const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { firebase } = require('./server/firebase.cjs')
const { ApiError } = require('./server/profile.cjs')
const { openStore } = require('./server/store.cjs')
const { readRevenue } = require('./server/revenue.cjs')
const { openPayments } = require('./server/payments/orders.cjs')
const { controls } = require('./server/payments/controls.cjs')
const { productionProviders, paymentOptions } = require('./server/payments/config.cjs')

const root = fs.realpathSync(__dirname)

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(data))
}

async function readBody(req, maxBody) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) throw new ApiError()
  if (Number(req.headers['content-length']) > maxBody) throw new ApiError('limit', 413)
  const chunks = []
  let size = 0
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > maxBody) throw new ApiError('limit', 413)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

async function readCommand(req, maxBody) {
  const body = await readBody(req, maxBody)
  let command
  try {
    command = JSON.parse(body.toString('utf8'))
  } catch {
    throw new ApiError()
  }
  if (typeof command?.action !== 'string') throw new ApiError()
  return command
}

async function serveGame(req, res, route) {
  const file = route === '/' ? 'index.html' : route.slice(1)
  const match = /^(?:(?:index|admin)\.html|manifest\.webmanifest|dist\/(?:account|admin)\.js)$/.test(file)
    || /^src\/art\/(?:battle(?:-portrait)?\.webp|icon-(?:180|192|512|maskable)\.png)$/.test(file)
    || /^(?:src\/(?:[\w-]+\/)*[\w-]+\.js|styles\/[\w-]+\.css)$/.test(file)
  if (!match || !['GET', 'HEAD'].includes(req.method)) throw new ApiError('not_found', 404)
  const full = path.join(root, file)
  const canonical = await fs.promises.realpath(full).catch(() => null)
  if (canonical !== full) throw new ApiError('not_found', 404)
  const data = await fs.promises.readFile(full)
  const types = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.webmanifest': 'application/manifest+json',
  }
  const type = types[path.extname(file)]
  res.writeHead(200, {
    'Content-Type': type.startsWith('text/') ? type + '; charset=utf-8' : type,
    'Content-Length': data.length,
    'Cache-Control': 'no-cache',
  })
  res.end(req.method === 'HEAD' ? undefined : data)
}

function localCheckout(req) {
  const port = req.socket.localPort
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
  return local && ['127.0.0.1:' + port, 'localhost:' + port, '[::1]:' + port].includes(req.headers.host)
}

function createFarmServer(localProviders) {
  const { auth, db, config } = firebase()
  const gameOrigin = process.env.GAME_ORIGIN
  const store = openStore(db)
  const local = host => /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)
  const sandbox = !gameOrigin && local(config.emulator) && local(process.env.FIRESTORE_EMULATOR_HOST)
  let providers = productionProviders(config, process.env)
  if (sandbox) {
    if (localProviders) providers = localProviders
    else if (process.argv.includes('--dev')) providers = require('./server/sandbox/providers.cjs').localProviders()
  }
  const billing = controls(db, providers, !sandbox)
  const payments = Object.keys(providers).length ? openPayments(db, store.paymentFarm, providers, !sandbox, billing) : null
  const revenueAdmins = new Set((process.env.REVENUE_ADMIN_UIDS || '').split(',').map(id => id.trim()).filter(Boolean))
  const editors = new Set((process.env.BILLING_ADMIN_UIDS || '').split(',').map(id => id.trim()).filter(Boolean))

  const requests = new Map()
  let reset = Date.now() + 60000
  const server = http.createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Referrer-Policy', 'no-referrer')
    try {
      const route = req.url.split('?')[0]
      const enabled = payments && (!sandbox || localCheckout(req))
      const checkout = enabled && route === '/api/payments'
      const webhook = sandbox && route === '/api/payments/stripe'
        ? 'stripe'
        : /^\/api\/webhooks\/(stripe|paypal)$/.exec(route)?.[1]

      if (enabled && webhook && providers[webhook]?.notification) {
        if (req.method !== 'POST') throw new ApiError('invalid', 405)
        const body = await readBody(req, 256 * 1024)
        const signature = webhook === 'stripe' ? req.headers['stripe-signature'] : req.headers
        const event = await providers[webhook].notification(body, signature)
        if (event) await payments.notify(webhook, event)
        return json(res, 200, { received: true })
      }

      if (route === '/api/config' && req.method === 'GET') {
        // PayPal availability is account-specific. An old client or a failed
        // login must not advertise restricted products from a public response.
        const { paypal, ...other } = providers
        return json(res, 200, enabled ? { ...config, payments: paymentOptions(other, !sandbox) } : config)
      }
      const island = route === '/api/island'
      const revenue = route === '/api/admin/revenue'
      const management = route === '/api/admin/billing'
      const admin = management || revenue
      const help = route === '/api/payment-help'
      if (route !== '/api/farm' && route !== '/api/save' && !island && !checkout && !admin && !help) {
        return await serveGame(req, res, route)
      }

      const { origin, host, authorization } = req.headers
      // Firebase Hosting can forward the request with Cloud Run's internal Host.
      const wrongOrigin = gameOrigin
        ? origin !== gameOrigin
        : origin !== 'http://' + host && origin !== 'https://' + host
      if (origin && wrongOrigin) throw new ApiError('invalid', 403)

      if (['cross-site', 'same-site'].includes(req.headers['sec-fetch-site'])) throw new ApiError('invalid', 403)
      if (req.method !== 'POST') throw new ApiError('invalid', 405)
      const token = /^Bearer (\S+)$/.exec(authorization || '')
      if (!token) throw new ApiError('unauthorized', 401)
      if ((admin || help) && config.emulator && !(sandbox && localCheckout(req))) throw new ApiError('forbidden', 403)

      let user
      try {
        // For financial reports also reject revoked tokens and disabled accounts.
        user = await auth.verifyIdToken(token[1], admin)
      } catch {
        throw new ApiError('unauthorized', 401)
      }
      if (admin && !revenueAdmins.has(user.uid)) throw new ApiError('forbidden', 403)

      // Four players' movements can wake a watch several times a second.
      // Keep those requests out of the player's private save allowance.
      if (Date.now() >= reset) {
        requests.clear()
        reset = Date.now() + 60000
      }
      const key = (revenue ? 'revenue:' : management ? 'billing:' : help ? 'help:' : island ? 'island:' : 'farm:') + user.uid
      const used = (requests.get(key) || 0) + 1
      requests.set(key, used)
      if (used > (revenue ? 6 : management || help ? 30 : island ? 1800 : 600)) throw new ApiError('limit', 429)

      const saving = route === '/api/save'
      const maxBody = saving ? 4 * 1024 * 1024 : island ? 96 * 1024 : management ? 4096 : 2048
      const command = await readCommand(req, maxBody)
      if (management) return json(res, 200, await billing.admin(user.uid, editors.has(user.uid), command))
      if (help) return json(res, 200, await billing.help(user.uid, command))
      if ((command.action === 'save') !== saving) throw new ApiError()

      if (revenue) {
        if (command.action !== 'overview' || Object.keys(command).length !== 1) throw new ApiError()
        return json(res, 200, await readRevenue(db, sandbox))
      }

      if (island) {
        if (res.destroyed) return
        const controller = new AbortController()
        res.once('close', () => controller.abort())
        const result = await store.island(user.uid, command, controller.signal)
        if (!res.destroyed) json(res, 200, result)
        return
      }

      if (checkout) {
        const result = await payments.execute(user.uid, command, gameOrigin || 'http://' + host)
        if (providers.paypal && ['check', 'cancel'].includes(command.action)) {
          result.options = await billing.choices(user.uid)
        }
        return json(res, 200, result)
      }

      json(res, 200, await store.execute(user.uid, command))
    } catch (err) {
      req.resume()
      if (res.destroyed) return
      if (err instanceof ApiError) return json(res, err.status, { error: err.message })
      console.error('Farm service error', err.code || err.name)
      json(res, 503, { error: 'unavailable' })
    }
  })
  return server
}

if (require.main === module) {
  const host = process.env.HOST || '127.0.0.1'
  const port = Number(process.env.PORT || 8000)
  const server = createFarmServer()
  server.listen(port, host, () => {
    console.log(`Wonder Farm · http://${host}:${server.address().port}`)
  })
  if (process.argv.includes('--dev') && process.stdin.isTTY) {
    // Let emulators:exec export the data after the server exits. Sending
    // Ctrl+C to every process at once can interrupt the export on Windows.
    const { createInterface } = require('node:readline')
    const terminal = createInterface({ input: process.stdin, output: process.stdout })
    console.log('Press Enter to save emulator data and stop.')
    terminal.once('SIGINT', () => terminal.close())
    terminal.once('line', () => terminal.close())
    terminal.once('close', () => server.close())
  }
}

module.exports = { createFarmServer }
