function writeId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

// Settle a provider return before reading the farm. The server also checks
// unfinished orders after a closed tab or lost redirect.
async function restoreCheckout(options, request) {
  // Local servers started before the subscription update only expose an
  // array of sandbox payment methods. They cannot accept new subscriptions.
  const checkout = {
    ...(Array.isArray(options) ? { sandbox: true, methods: options, subscriptions: [] } : options),
    request: command => request(command, '/api/payments'),
    help: command => request(command, '/api/payment-help'),
  }
  const url = new URL(location.href)
  const id = url.searchParams.get('checkout')
  const cancel = url.searchParams.get('cancel') === '1'

  if (id) {
    for (const key of ['checkout', 'cancel', 'token', 'PayerID', 'subscription_id', 'ba_token']) {
      url.searchParams.delete(key)
    }
    history.replaceState(history.state, '', url)
  }

  try {
    const action = cancel ? 'cancel' : 'check'
    const { club, onHold, options: access, ...result } = await checkout.request(id ? { action, id } : { action: 'check' })
    if (access) {
      checkout.products = access.products
      checkout.methods = access.methods
      checkout.subscriptions = access.subscriptions
    }
    checkout.club = club
    checkout.onHold = Boolean(onHold)
    checkout.result = result
  } catch (error) {
    checkout.result = { status: error.message === 'not_found' ? 'not_found' : 'unavailable' }
    // The webhook may have cleared the farm's order lock already. Retry the
    // exact receipt without retaining provider parameters or offering cancel.
    if (checkout.result.status === 'unavailable' && /^[0-9a-f]{32}$/.test(id)) checkout.result.retryId = id
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted && checkout.busy) location.reload()
  })
  return checkout
}

// Keep one retryable request and coalesce subsequent saves. A lost response
// must never cause the next change to be sent against the wrong version.
export async function openFarm(user, projectId, payments) {
  const key = 'wonder-farm:' + projectId + ':' + user.uid
  const pendingKey = key + ':pending'
  const checkout = payments ? await restoreCheckout(payments, request) : null
  const initial = await request({ action: 'load', offset: new Date().getTimezoneOffset() })
  if (!initial.wallet || !initial.rolls || !Number.isSafeInteger(initial.clock)) {
    throw Error('incompatible_server')
  }

  const opened = Date.now()
  const events = []
  let currentTime
  function now() {
    // Calls made by a single synchronous game action must agree, including
    // purchases right on the boundary between two seed offers.
    if (currentTime == null) {
      currentTime = initial.clock + Date.now() - opened
      queueMicrotask(() => { currentTime = null })
    }
    return currentTime
  }

  function record(type, ...args) {
    if (type === 'grow' && events.at(-1)?.[1] === 'grow') events.pop()
    events.push([now(), type, ...args])
  }
  let { id, version, progress } = initial
  let queued = null
  let writing = null
  let active = null
  let timer
  let state = 'saved'

  async function request(command, route = command.action === 'save' ? '/api/save' : '/api/farm', signal) {
    const token = await user.getIdToken()
    const body = JSON.stringify(command)
    const watching = route === '/api/island' && command.action === 'watch'
    const timeout = AbortSignal.timeout(route === '/api/payments' || watching ? 30000 : 15000)
    const response = await fetch(route, {
      method: 'POST',
      mode: 'same-origin',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body,
      keepalive: !watching && document.hidden && new Blob([body]).size < 60000,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
    if (response.status === 413) throw Error('too_large')
    const result = await response.json()
    if (!response.ok) throw Error(result.error || 'unavailable')
    return result
  }

  // A previous page may have closed after the server committed its last
  // request. Only restore changes based on that exact revision.
  const pending = JSON.parse(localStorage.getItem(pendingKey))
  if (pending) {
    if (initial.writeId === pending.latest.writeId) {
      localStorage.removeItem(pendingKey)
    } else {
      progress = pending.latest.progress
      const previousCommitted = pending.sent && pending.sent === initial.writeId
      if (pending.latest.writeId === pending.sent) {
        writing = pending.latest
      } else {
        queued = pending.latest
        if (pending.writing && !previousCommitted) writing = pending.writing
      }
      if (pending.version !== version && !previousCommitted) state = 'conflict'
    }
  }

  function status(next) {
    state = next
    session.onStatus?.(state)
  }

  function remember() {
    const latest = queued || writing
    if (latest) {
      localStorage.setItem(pendingKey, JSON.stringify({
        version, sent: writing?.writeId, writing: queued ? writing : null, latest,
      }))
    }
  }

  function forget(writeId) {
    const stored = JSON.parse(localStorage.getItem(pendingKey))
    if (stored?.latest.writeId === writeId) localStorage.removeItem(pendingKey)
  }

  function retry(delay) {
    clearTimeout(timer)
    timer = setTimeout(() => flush().catch(() => {}), delay)
  }

  function stage(farm, profile) {
    if (state === 'conflict' || state === 'closed') throw Error('changed')
    const previous = queued
    const actions = [...(previous?.actions ?? []), ...events]
    queued = { writeId: writeId(), progress: JSON.parse(JSON.stringify(farm)), profile, actions }
    try {
      remember()
      events.length = 0
    } catch {
      queued = previous
      throw Error('storage')
    }

    if (state !== 'offline' && state !== 'pending') {
      status('saving')
      if (!active && session.approving) retry(0)
      else if (!active && !timer) retry(400)
    }
  }

  async function upload() {
    try {
      while (queued || writing) {
        if (!writing) {
          writing = queued
          queued = null
        }

        remember()
        const result = await request({ action: 'save', version, ...writing })
        if (result.wallet?.cash !== writing.progress.cash ||
            result.wallet?.gems !== (writing.progress.market?.gems ?? 0)) {
          throw Error('unverified')
        }
        id = result.id
        version = result.version
        session.wallet = result.wallet
        if (result.rolls) session.rolls = result.rolls
        forget(writing.writeId)
        writing = null
      }
      status('saved')
    } catch (error) {
      if (error.message === 'pending') {
        status('pending')
        retry(1500)
      } else if (['unverified', 'invalid', 'conflict', 'unauthorized', 'rid_conflict',
        'exchange_open', 'too_large'].includes(error.message)) {
        session.rejection = error.message
        status('conflict')
      } else {
        status('offline')
        retry(5000)
      }
      throw error
    }
  }

  async function flush() {
    if (state === 'conflict' || state === 'closed') throw Error('changed')
    clearTimeout(timer)
    timer = null
    if (!active && (writing || queued)) {
      active = upload().finally(() => { active = null })
    }
    return active
  }

  async function command(action, target) {
    await flush()
    const data = await request({ action, target })
    if (data.version > version && !writing) status('conflict')
    return data
  }

  async function island(command, signal) {
    // Only a new account needs its first private save before island access.
    // The island version is independent of the private farm's save queue.
    if (state === 'closed') throw Error('changed')
    if (!id) await flush()
    if (['read', 'watch', 'presence'].includes(command.action)) {
      return request(command, '/api/island', signal)
    }

    const mutation = { ...command, rid: command.rid ?? writeId() }
    try {
      return await request(mutation, '/api/island', signal)
    } catch (error) {
      // A dropped reply may follow a successful commit. Reuse the receipt ID.
      const interrupted = ['TimeoutError', 'TypeError', 'SyntaxError'].includes(error.name)
      if (signal?.aborted || (!interrupted && error.message !== 'unavailable')) throw error
      return request(mutation, '/api/island', signal)
    }
  }

  const session = {
    key, progress, stage, flush, command, island, record, now, checkout,
    paymentHelp: command => request(command, '/api/payment-help'),
    start: initial.start, rolls: initial.rolls, wallet: initial.wallet,
    diveFrame(lane, dt) {
      if (events.at(-1)?.[1] !== 'dive') record('dive', [])
      const event = events.at(-1)
      event[0] = now()
      event[2].push([lane, dt])
    },
    day: () => Math.floor((now() - initial.offset * 60000) / 86400000),
    get paused() {
      return (state !== 'saving' && state !== 'saved') || session.approving || Boolean(checkout?.busy)
    },
    get approving() {
      return [writing, queued].some(save => save && (
        save.progress.cash !== session.wallet.cash ||
        (save.progress.market?.gems ?? 0) !== session.wallet.gems ||
        save.progress.pendingTrade ||
        save.actions?.some(event => ['harvest', 'sow', 'heist', 'cast', 'fair', 'launch', 'visit'].includes(event[1]))
      ))
    },
    get id() { return id },
    get state() { return state },
    reload() {
      const unsynced = queued || writing
      if (unsynced) forget(unsynced.writeId)
      location.reload()
    },
    close() {
      clearTimeout(timer)
      status('closed')
    },
  }

  window.addEventListener('offline', () => {
    if (state !== 'closed' && state !== 'conflict') status('offline')
  })
  window.addEventListener('online', () => {
    if (state === 'offline' && !writing && !queued) status('saved')
    else flush().catch(() => {})
  })
  return session
}
