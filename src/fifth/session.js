// Only the open island subscribes to live changes. Player movements use a
// separate channel so they neither interrupt turns nor touch the farm save.
function fifthSession(cloud, onChange, onError) {
  let data = null
  let cursor
  let presence = []
  let local
  let watching
  let visit
  let entered = false
  let reconnect
  let heartbeat
  let waiting
  let queued
  let playing
  let busy = false
  let closed = false
  let offline = false

  function report(error) {
    if (!closed) onError(error.message)
  }

  function accept(result) {
    const previous = data?.island
    const next = result.island
    const same = previous && next?.id === previous.id
    if (same && previous.version > next.version) return

    if (next !== undefined && !same) {
      stop()
      offline = false
      presence = []
      cursor = undefined
      local = null
    }

    if (result.me) data = result
    else if (next) {
      data.island = next
      if (result.invited) data.invited = result.invited
    }

    if (result.presence) {
      cursor = result.cursor
      presence = result.presence
    }
    if (local?.with && (!data.island?.members.some(p => p.id === local.with) ||
        presence.some(p => p.id === local.with))) {
      delete local.with
      if (queued) delete queued.with
    }
  }

  function stop() {
    watching?.abort()
    watching = null
    clearTimeout(reconnect)
    clearInterval(heartbeat)
    clearTimeout(waiting)
    waiting = null
    queued = null
  }

  // A different activity matters even when the same people stay online.
  function roster() {
    return presence.map(p => p.id + '/' + (p.playing || '')).join()
  }

  async function watch(signal) {
    while (!signal.aborted) {
      try {
        const { id, version } = data.island
        const result = await cloud.island({ action: 'watch', islandId: id, version, cursor }, signal)
        if (signal.aborted) return
        const wasOffline = offline
        offline = false
        const old = data.island.version
        const online = roster()
        accept(result)
        if (old !== data.island.version || wasOffline) onChange('game')
        else if (online !== roster()) onChange('roster')
      } catch (error) {
        if (signal.aborted) return
        if (error.message === 'not_member') {
          accept({ ...data, island: null, invited: [] })
          onChange('membership')
          report(error)
          return
        }

        stop()
        offline = true
        onChange('connection')
        reconnect = setTimeout(start, 2500)
        return
      }
    }
  }

  function start() {
    const island = data?.island
    if (closed || !island || document.hidden || watching) return
    const index = island.members.findIndex(p => p.id === data.me)
    if (!local) local = { id: data.me, ...fifthGeometry.home(index) }
    visit = crypto.randomUUID().replaceAll('-', '')
    entered = false
    watching = new AbortController()
    watch(watching.signal)
    move(local)
    heartbeat = setInterval(() => move(local), 20000)
  }

  // Let repeated key presses and drag destinations collapse to the latest
  // position. The local avatar moves immediately, including on slow links.
  async function publish(signal) {
    const point = queued
    queued = null
    if (!point || signal.aborted) return
    try {
      const request = { action: 'presence', islandId: data.island.id, visit, enter: !entered, ...point }
      await cloud.island(request, signal)
      if (!signal.aborted) entered = true
    } catch (error) {
      if (!signal.aborted && !offline && error.message !== 'not_member') report(error)
    } finally {
      if (!signal.aborted) {
        waiting = null
        if (queued) schedule(signal)
      }
    }
  }

  function schedule(signal) {
    waiting = setTimeout(() => publish(signal), 225)
  }

  function move({ x, y, with: companion }, emote) {
    if (!watching) return
    local = { ...local, x, y, playing, with: companion, at: cloud.now() }
    if (emote !== undefined) Object.assign(local, { emote, emoteAt: local.at })
    queued = { x, y, playing, with: companion, emote: emote ?? queued?.emote }
    if (!waiting) schedule(watching.signal)
  }

  function pause() {
    const connected = watching
    stop()
    if (connected && local && data?.island) {
      cloud.island({ action: 'presence', islandId: data.island.id, visit, offline: true }).catch(() => {})
    }
  }

  function visibility() {
    if (document.hidden) pause()
    else if (data?.island) start()
    else invitations()
  }

  // A waiting pal has no island to watch yet. Check only the open lobby
  // and don't interrupt a click or replace a newer membership response.
  async function invitations() {
    if (closed || busy || !data || data.island || document.hidden) return
    const previous = data
    try {
      const next = await cloud.island({ action: 'read' })
      if (closed || busy || data !== previous) return
      if (!next.island && JSON.stringify(next.invites) === JSON.stringify(previous.invites)) return
      accept(next)
      start()
      onChange(next.island ? 'membership' : 'game')
    } catch {}
  }

  async function command(action, params = {}) {
    if (busy || closed) return false
    if (action === 'leave') stop()
    busy = true
    onChange('pending')
    const id = data?.island?.id
    let failure
    try {
      const result = await cloud.island({ action, islandId: id, ...params })
      if (closed || (action === 'play' && data?.island?.id !== id)) return false
      accept(result)
    } catch (error) {
      failure = error
      if (!closed && action !== 'read') {
        // Refresh an expired invitation, occupied plot or lost reply. Do
        // not discard the last usable board if connectivity is interrupted.
        try {
          const result = await cloud.island({ action: 'read' })
          if (!closed) accept(result)
        } catch {}
      }
    } finally {
      busy = false
      if (!closed) onChange('pending')
    }

    if (closed) return false
    start()
    onChange(id !== data?.island?.id ? 'membership' : 'game')
    if (failure) report(failure)
    return !failure
  }

  const lobby = setInterval(invitations, 8000)
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', pause)
  window.addEventListener('pageshow', start)
  return {
    command, move, pause,
    activity(kind) {
      if (playing === kind) return
      playing = kind
      if (local) move(local)
    },
    get data() { return data },
    get busy() { return busy },
    get offline() { return offline },
    get presence() {
      const others = presence.filter(p => p.id !== data.me && p.at + 50000 > cloud.now() &&
        data.island?.members.some(member => member.id === p.id))
      return local ? [...others, local] : others
    },
    emote(index) {
      if (local) move(local, index)
    },
    close() {
      closed = true
      clearInterval(lobby)
      pause()
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', pause)
      window.removeEventListener('pageshow', start)
    },
  }
}
