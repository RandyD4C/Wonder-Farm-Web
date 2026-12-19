const { beforeEach, test } = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const { randomBytes, randomUUID } = require('node:crypto')
const { createFarmServer } = require('../server.cjs')

const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST
const project = 'demo-wonder-farm-test'
const available = process.env.GCLOUD_PROJECT === project &&
  [authHost, firestoreHost].every(host => /^127\.0\.0\.1:\d+$/.test(host))

// Only the disposable npm test project is ever reset. Integration files run
// serially so one suite cannot clear another suite's active transactions.
if (available) {
  beforeEach(async () => {
    const url = 'http://' + firestoreHost + '/emulator/v1/projects/' + project + '/databases/(default)/documents'
    const response = await fetch(url, { method: 'DELETE' })
    assert.ok(response.ok, await response.text())
  })
}

async function register(email = randomUUID() + '@example.com', returning = false) {
  const method = returning ? 'signInWithPassword' : 'signUp'
  const response = await fetch('http://' + authHost + '/identitytoolkit.googleapis.com/v1/accounts:' + method + '?key=demo-key', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'farmEmulator123!', returnSecureToken: true }),
  })
  const data = await response.json()
  assert.equal(response.status, 200, JSON.stringify(data.error))
  return data
}

async function token() {
  return (await register()).idToken
}

function saveCommand(profile, version = 0, progress = {}) {
  return {
    action: 'save', version, writeId: randomBytes(16).toString('hex'), profile,
    progress: { cash: 160, plots: [], records: [], journal: { revision: 1 }, ...progress },
  }
}

async function start(t) {
  const server = createFarmServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  async function close() {
    if (server.listening) await new Promise(resolve => server.close(resolve))
  }
  t.after(close)

  const base = 'http://127.0.0.1:' + server.address().port
  function post(key, body, headers = {}) {
    const route = body?.action === 'save' ? '/api/save' : '/api/farm'
    return fetch(base + route, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  }

  async function request(key, command, status = 200) {
    const response = await post(key, command)
    const result = await response.json()
    assert.equal(response.status, status, JSON.stringify(result))
    assert.ok(!JSON.stringify(result).includes(key))
    return result
  }

  return { base, post, request, close }
}

module.exports = {
  integration: available ? test : test.skip,
  register, token, saveCommand, start, firestoreHost, project,
}
