// Social identity is local to this browser. It is deliberately separate from the portable farm save.
const farmPlayers = (() => {
  const storeKey = key + ':farmers-v1'
  const credentialKey = storeKey + ':key'
  const randomHex = (bytes) =>
    Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (n) => n.toString(16).padStart(2, '0')).join('')
  const validName = (name) =>
    typeof name === 'string' && !!name.trim() && Array.from(name).length <= 12 &&
    !/[\p{Cc}\p{Cs}\p{Bidi_Control}<>]/u.test(name) && !/^[\s\p{Cf}]+$/u.test(name)
  const validId = (id) => typeof id === 'string' && /^c[a-f0-9]{12}$/.test(id)
  const slot = (n) => Number.isInteger(n) && n >= 0 && n < 6
  const validCrop = (p) =>
    p && slot(p.n) && slot(p.k) && slot(p.r) && p.r < 4 &&
    Number.isFinite(p.w) && p.w > 0 && p.w <= 6.2 && +p.w.toFixed(2) === p.w
  const validCard = (p) =>
    p && validId(p.id) && validName(p.name) && slot(p.avatar) &&
    (p.best === null || validCrop(p.best)) && Array.isArray(p.album) && p.album.length === 4 &&
    p.album.every((n) => Number.isInteger(n) && n >= 0 && n <= 36) &&
    Number.isSafeInteger(p.time) && p.time > 0 && p.time < 1e13 &&
    (p.heist === undefined || heistProgress.places.every(job => heistProgress.valid(p.heist?.[job]))) &&
    (p.frame === undefined || farmVisits.validFrame(p.frame)) &&
    (p.visit === undefined || farmVisits.valid(p.visit))
  const web = /^https?:$/.test(location.protocol) && !embedded
  let account, token, live = null, offline = false
  let scheduled, lastSent = '', tail = Promise.resolve()
  try {
    account = JSON.parse(localStorage.getItem(storeKey))
    if (web) token = localStorage.getItem(credentialKey)
  } catch {}
  if (!/^[a-f0-9]{64}$/.test(token)) token = null
  if (!validId(account?.id)) {
    account = { id: 'c' + randomHex(6), name: '', avatar: 0, cards: [] }
    try { write(account) } catch {}
  }
  if (!slot(account.avatar)) account.avatar = 0
  if (!validName(account.name)) account.name = ''
  account.cards = Array.isArray(account.cards) ? account.cards.filter(validCard).slice(0, 100) : []
  const sharing = () => account.allowVisits === true
  const myFarm = () => farmVisits.snapshot(account.shelf)
  function setVisits(enabled, shelf) {
    write({ ...account, allowVisits: enabled, shelf: farmVisits.selected(shelf).map(([id]) => id) })
  }

  function write(next) {
    try {
      localStorage.setItem(storeKey, JSON.stringify(next))
      account = next
    } catch {
      throw Error('storage')
    }
  }
  function profile() {
    // The original game already stores the ten heaviest harvested crops in descending order.
    const p = s.records[0]
    const crop = p && { w: p.w, n: p.n, k: p.k, r: p.region ?? 0 }
    return {
      name: account.name || labelOf('庄园主', 'Farmer') + account.id.slice(-4).toUpperCase(),
      avatar: account.avatar,
      frame: farmVisits.frame(),
      best: validCrop(crop) ? crop : null,
      album: islandNames.map((_, i) => regionCount(i)),
      heist: s.heist.bakery || s.heist.ranch ? { bakery: s.heist.bakery, ranch: s.heist.ranch } : undefined,
    }
  }
  function personalize(name, avatar) {
    name = name.normalize('NFC')
    if (!validName(name) || !slot(avatar)) throw Error('name')
    write({ ...account, name: name.trim(), avatar })
  }
  function card() {
    const p = profile()
    write({ ...account, name: p.name })
    const crop = p.best && [Math.round(p.best.w * 100), p.best.n, p.best.k, p.best.r]
    const fields = [account.id, p.name, p.avatar, crop, p.album, Date.now()]
    if (sharing() || p.frame || p.heist) fields.push(p.frame)
    if (sharing() || p.heist) fields.push(sharing() ? myFarm() : null)
    if (p.heist) fields.push(p.heist)
    const raw = JSON.stringify(fields)
    return 'WF1.' + btoa(String.fromCharCode(...new TextEncoder().encode(raw)))
      .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  }
  function decode(code) {
    if (!/^WF1\.[\w-]{30,640}$/.test(code)) throw Error('card')
    let p
    try {
      const bytes = atob(code.slice(4).replaceAll('-', '+').replaceAll('_', '/'))
      const raw = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes, (ch) => ch.charCodeAt(0)))
      const data = JSON.parse(raw)
      if (!Array.isArray(data) || data.length < 6 || data.length > 9) throw Error('card')
      const [id, name, avatar, crop, album, time, frame, visit, heist] = data
      if (crop !== null && (!Array.isArray(crop) || crop.length !== 4 || !Number.isInteger(crop[0])))
        throw Error('card')
      const best = crop === null ? null : { w: crop[0] / 100, n: crop[1], k: crop[2], r: crop[3] }
      p = { id, name, avatar, best, album, time, frame, visit: visit ?? undefined, heist }
    } catch {}
    if (!validCard(p)) throw Error('card')
    if (p.id === account.id) throw Error('self')
    return p
  }
  function importCard(p) {
    if (!validCard(p) || p.id === account.id) throw Error('card')
    if (live?.friends.some((f) => f.cardId === p.id)) throw Error('exists')
    const old = account.cards.find((other) => other.id === p.id)
    if (old && p.time <= old.time) throw Error('outdated')
    if (!old && account.cards.length >= 100) throw Error('limit')
    write({ ...account, cards: [p, ...account.cards.filter((f) => f.id !== p.id)] })
  }
  function removeCard(id) {
    write({ ...account, cards: account.cards.filter((p) => p.id !== id) })
  }

  // Only explicit enrolment enables requests. A static web host can still exchange scorecards.
  async function fetchFarm(options = {}) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 7000)
    try {
      const result = await fetch('api/farm', {
        ...options, signal: controller.signal, cache: 'no-store', redirect: 'error', mode: 'same-origin',
      })
      if (!result.headers.get('content-type')?.includes('application/json')) throw Error('unavailable')
      const data = await result.json()
      if (!result.ok) throw Error(data.error || 'unavailable')
      return data
    } finally {
      clearTimeout(timer)
    }
  }
  function marketBadge(count) {
    const badge=$('bazaarDue')
    if (!badge) return
    badge.textContent=count || ''
    badge.hidden=!count
  }
  async function send(action, target) {
    const joining = action === 'join'
    if (joining) {
      if (!web || (await fetchFarm()).version !== 1) throw Error('unavailable')
      if (!token) {
        personalize(profile().name, account.avatar)
        const secret = randomHex(32)
        try {
          localStorage.setItem(credentialKey, secret)
        } catch {
          throw Error('storage')
        }
        token = secret
      }
      action = 'sync'
    }
    if (!token && action === 'exchange') throw Error('unknown_player')
    if (!token) return
    if (token !== localStorage.getItem(credentialKey)) throw Error('changed')
    if (action === 'leave' && (s.pendingTrade || JSON.parse(localStorage.getItem(key))?.pendingTrade))
      throw Error('exchange_open')
    const info = sharedProfile()
    if (action === 'refresh') action = JSON.stringify(info) === lastSent ? 'read' : 'sync'
    const body = action === 'sync' ? { action, profile: { ...info, cardId: account.id } } : { action, target }
    try {
      const result = await fetchFarm({
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(body),
      })
      if (action === 'exchange') {
        marketBadge(result.mine?.filter(row=>row.status==='sold').length)
        return result
      }
      if (action === 'leave') {
        localStorage.removeItem(credentialKey)
        token = null
        lastSent = ''
        live = null
      } else {
        if (!result.me?.id || !Array.isArray(result.friends)) throw Error('unavailable')
        live = result
        heistProgress.update(result.me.heist)
        if (action === 'sync') lastSent = JSON.stringify(info)
      }
      offline = false
      marketBadge(live?.marketDue)
    } catch (error) {
      if (joining && !live) {
        localStorage.removeItem(credentialKey)
        token = null
      }
      offline = !['self', 'exists', 'not_found', 'limit', 'invalid', 'exchange_open'].includes(error.message)
      throw error
    } finally {
      const count = live?.incoming.length || 0
      $('friendAlert').hidden = !count
      $('friendAlert').textContent = count || ''
    }
  }
  function request(action, target) {
    const next = tail.then(() => send(action, target))
    tail = next.catch(() => {})
    return next
  }
  function sharedProfile() {
    const info = profile()
    if (sharing()) info.visit = myFarm()
    return info
  }
  function harvested() {
    if (!token || staleBook) return
    clearTimeout(scheduled)
    scheduled = setTimeout(() => {
      if (token && JSON.stringify(sharedProfile()) !== lastSent) request('sync').catch(() => {})
    }, 750)
  }
  function points(p, tab) {
    if (tab === 'album') return p.album.reduce((a, b) => a + b, 0)
    if (tab === 'bakery' || tab === 'ranch') return p.heist?.[tab] || 0
    return p.best?.w || 0
  }
  const me = () => ({ id: live?.me.id || account.id, ...profile() })
  function friends() {
    const current = live?.friends || []
    const synced = new Set(current.map((p) => p.cardId))
    return [...current, ...account.cards.filter((p) => !synced.has(p.id))]
  }
  function scores(tab, global) {
    const mine = me()
    const users = global
      ? (live?.[tab] || [])
      : [mine, ...friends()].filter((p) => points(p, tab) > 0)
        .sort((a, b) => points(b, tab) - points(a, tab) || a.id.localeCompare(b.id))
    let rank = 0
    const rows = users.map((p, i) => {
      if (!i || points(users[i - 1], tab) !== points(p, tab)) rank = i + 1
      return { p, rank }
    })
    const place = global ? live?.[tab + 'Rank'] : rows.find((x) => x.p.id === mine.id)?.rank
    return { rows, place }
  }
  return {
    web, me, profile, personalize, card, decode, importCard, removeCard, harvested, points, scores,
    friends, request, sharing, setVisits, myFarm,
    get member() { return !!token },
    get online() { return live },
    get offline() { return offline },
  }
})()
