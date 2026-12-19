function writeId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

// Keep one retryable request and coalesce subsequent saves. A lost response
// must never cause the next change to be sent against the wrong version.
export async function openFarm(user, projectId) {
  const key = 'wonder-farm:' + projectId + ':' + user.uid
  const pendingKey = key + ':pending'
  const initial = await request({ action: 'load' })
  let { id, version, progress } = initial
  let queued = null
  let writing = null
  let active = null
  let timer
  let state = 'saved'

  async function request(command) {
    const token = await user.getIdToken()
    const body = JSON.stringify(command)
    const response = await fetch(command.action === 'save' ? '/api/save' : '/api/farm', {
      method: 'POST',
      mode: 'same-origin',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body,
      keepalive: document.hidden && new Blob([body]).size < 60000,
      signal: AbortSignal.timeout(15000),
    })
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
      queued = pending.latest
      const previousCommitted = pending.sent && pending.sent === initial.writeId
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
      localStorage.setItem(pendingKey, JSON.stringify({ version, sent: writing?.writeId, latest }))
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
    queued = { writeId: writeId(), progress: JSON.parse(JSON.stringify(farm)), profile }
    try {
      remember()
    } catch {
      queued = previous
      throw Error('storage')
    }

    if (state !== 'offline') {
      status('saving')
      if (!active && !timer) retry(400)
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
        id = result.id
        version = result.version
        forget(writing.writeId)
        writing = null
      }
      status('saved')
    } catch (error) {
      if (error.message === 'conflict' || error.message === 'unauthorized') {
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

  const session = {
    key, progress, stage, flush, command,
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

  window.addEventListener('online', () => flush().catch(() => {}))
  return session
}
