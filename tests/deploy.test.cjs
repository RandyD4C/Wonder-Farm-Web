const assert = require('node:assert/strict')
const { once } = require('node:events')
const fs = require('node:fs')
const path = require('node:path')
const { test } = require('node:test')

function release(t, target) {
  const { prepareRelease } = require('../scripts/release.cjs')
  const files = prepareRelease(target)
  t.after(() => files.remove())
  return files.path
}

test('a misspelled dry-run flag stops before publishing', async () => {
  const { main } = require('../scripts/deploy.cjs')
  const unexpectedCall = () => assert.fail('Unexpected cloud access')
  await assert.rejects(main(['web', '--dryrun'], unexpectedCall), /--dry-run/)
})

test('a web update ships the playable game without server files, saves or credentials', (t) => {
  const dir = release(t, 'web')
  const site = path.join(dir, 'public')
  const read = file => fs.readFileSync(path.join(site, file))

  assert.equal(fs.existsSync(path.join(dir, 'api')), false)
  assert.ok(fs.existsSync(path.join(site, 'index.html')), 'Missing game page')
  assert.deepEqual(read('index.html'), fs.readFileSync('index.html'))
  assert.deepEqual(read('admin.html'), fs.readFileSync('admin.html'))
  assert.ok(read('dist/admin.js').length > 0)
  assert.deepEqual(read('src/admin/dashboard.js'), fs.readFileSync('src/admin/dashboard.js'))
  assert.ok(read('dist/account.js').length > 0)
  assert.deepEqual(read('src/art/battle-portrait.webp'), fs.readFileSync('src/art/battle-portrait.webp'))

  for (const file of fs.readdirSync(site, { recursive: true })) {
    assert.doesNotMatch(file, /(^|[\\/])\.|\.cjs$|\.json$|\.sqlite$|\.log$|node_modules/)
  }
})

test('a server update starts independently of the website and checks the public origin behind a proxy', async (t) => {
  const dir = release(t, 'server')
  assert.equal(fs.existsSync(path.join(dir, 'public')), false)
  const api = path.join(dir, 'api')
  assert.equal(fs.existsSync(path.join(api, 'index.html')), false)
  assert.equal(fs.existsSync(path.join(api, 'Dockerfile')), true)
  assert.equal(fs.existsSync(path.join(api, '.env.payments')), false)
  assert.equal(fs.existsSync(path.join(api, 'server/sandbox')), false)

  const origin = 'https://wonder-farm.web.app'
  t.mock.property(process, 'env', {
    ...process.env,
    GAME_ORIGIN: origin,
    FIREBASE_PROJECT_ID: 'demo-wonder-farm-test',
    FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
    FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
  })

  const { createFarmServer } = require(path.join(api, 'server.cjs'))
  const server = createFarmServer({ stripe: { notification: assert.fail } })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())

  const host = 'http://127.0.0.1:' + server.address().port
  assert.equal((await (await fetch(host + '/api/config')).json()).payments, undefined)
  for (const route of ['/api/payments', '/api/payments/stripe', '/api/webhooks/stripe', '/api/webhooks/paypal']) {
    assert.equal((await fetch(host + route, { method: 'POST' })).status, 404)
  }

  for (const route of ['/api/farm', '/api/save', '/api/island']) {
    const post = sender => fetch(host + route, { method: 'POST', headers: { Origin: sender } })
    assert.equal((await post(origin)).status, 401)
    assert.equal((await post(host)).status, 403)
    assert.equal((await post('https://other.example')).status, 403)
  }
})

// Keep both cloud CLIs outside the test process. Only the remote operations
// are simulated, including the case where a new revision rejects the game.
function cloud(t, { rejectOrigin = false, missingBuilder = false } = {}) {
  const uploads = []
  const service = 'https://test-service.run.app'
  const site = 'https://wonder-farm.web.app'

  function run(command, args) {
    assert.ok(args.includes('--project=wonder-farm'))
    if (args.includes('hosting:sites:list')) {
      return JSON.stringify({ result: { sites: [{ defaultUrl: site }] } })
    }

    if (args.includes('services') && args.includes('list')) {
      return ['run', 'cloudbuild', 'artifactregistry', 'iam'].map(name => name + '.googleapis.com').join('\n')
    }

    if (args.includes('service-accounts') && args.includes('list')) {
      const accounts = ['wonder-farm-api@wonder-farm.iam.gserviceaccount.com']
      if (!missingBuilder) accounts.push('wonder-farm-build@wonder-farm.iam.gserviceaccount.com')
      return accounts.join('\n')
    }

    if (args.includes('describe')) return service
    if (args.includes('deploy') && args.includes('run')) {
      const source = args.find(value => value.startsWith('--source=')).slice('--source='.length)
      assert.ok(fs.existsSync(path.join(source, 'server.cjs')))
      uploads.push('server')
      return
    }

    if (args.includes('deploy') && args.includes('--only=hosting')) {
      const dir = args.find(value => value.startsWith('--public=')).slice('--public='.length)
      assert.ok(fs.existsSync(path.join(dir, 'dist/account.js')))
      uploads.push('web')
      return
    }

    assert.fail('Unexpected cloud operation with ' + command)
  }

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const { origin, pathname } = new URL(url)
    assert.ok([site, service].includes(origin))
    if (pathname === '/api/config') return Response.json({ projectId: 'wonder-farm' })
    if (['/api/farm', '/api/save', '/api/island'].includes(pathname)) {
      assert.equal(options.method, 'POST')
      assert.equal(options.headers.Origin, site)
      return Response.json({ error: 'unauthorized' }, { status: rejectOrigin ? 403 : 401 })
    }

    if (pathname === '/') return new Response(fs.readFileSync('index.html'))
    if (pathname === '/dist/account.js') return new Response(fs.readFileSync('dist/account.js'))
    assert.fail('Unexpected verification URL ' + url)
  })

  return { run, uploads }
}

test('publishes only the selected targets, with the API first for a full update', async (t) => {
  const { publish } = require('../scripts/deploy.cjs')
  const dir = release(t, 'all')
  const { run, uploads } = cloud(t)
  await publish('web', dir, run)
  assert.deepEqual(uploads, ['web'])

  uploads.length = 0
  await publish('server', dir, run)
  assert.deepEqual(uploads, ['server'])

  uploads.length = 0
  await publish('all', dir, run)
  assert.deepEqual(uploads, ['server', 'web'])
})

test('a failed Cloud Run check stops a combined release before the website changes', async (t) => {
  const { publish } = require('../scripts/deploy.cjs')
  const { run, uploads } = cloud(t, { rejectOrigin: true })
  await assert.rejects(publish('all', release(t, 'all'), run), /403/)
  assert.deepEqual(uploads, ['server'])
})

test('an incomplete one-time setup names the missing builder and prevents both uploads', async (t) => {
  const { publish } = require('../scripts/deploy.cjs')
  const { run, uploads } = cloud(t, { missingBuilder: true })
  await assert.rejects(publish('all', release(t, 'all'), run), /wonder-farm-build/)
  assert.deepEqual(uploads, [])
})
