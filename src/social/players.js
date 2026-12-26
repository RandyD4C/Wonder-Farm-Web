// The Firebase account owns the profile. Offline copies only keep local scorecards.
const farmPlayers = (() => {
  const storeKey = key + ':farmers-v1'
  const cloud = globalThis.farmCloud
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
  let account = cloud ? s.farmer : null
  let live = null
  let offline = false
  let tail = Promise.resolve()

  if (!cloud) {
    try {
      account = JSON.parse(localStorage.getItem(storeKey))
    } catch {}
  }
  if (!validId(account?.id)) {
    account = { id: 'c' + randomHex(6), name: '', avatar: 0, cards: [] }
    if (!cloud) {
      try { write(account) } catch {}
    }
  }

  if (!slot(account.avatar)) account.avatar = 0
  if (!validName(account.name)) account.name = ''
  account.cards = Array.isArray(account.cards) ? account.cards.filter(validCard).slice(0, 100) : []
  if (cloud) {
    if (!account.name) account.name = labelOf('庄园主', 'Farmer') + account.id.slice(-4).toUpperCase()
    s.farmer = account
  }

  const sharing = () => account.allowVisits === true
  const myFarm = () => farmVisits.snapshot(account.shelf)
  function setVisits(enabled, shelf) {
    write({ ...account, allowVisits: enabled, shelf: farmVisits.selected(shelf).map(([id]) => id) })
  }

  function write(next) {
    if (cloud) {
      if (staleBook) throw Error('changed')
      s.farmer = next
      account = next
      save()
      return
    }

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
    if (!account.name) write({ ...account, name: p.name })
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

  function sharedProfile() {
    const info = { ...profile(), cardId: account.id }
    if (sharing()) info.visit = myFarm()
    return info
  }

  function badge(id, count) {
    const el = $(id)
    el.textContent = count || ''
    el.hidden = !count
  }

  async function send(action, target) {
    if (!cloud || staleBook) throw Error('unavailable')
    try {
      const result = await cloud.command(action, target)
      offline = false
      if (action === 'search') return result.matches
      if (action === 'springCrew' || action === 'helpSpring') return result

      if (action === 'exchange') {
        badge('bazaarDue', result.mine.filter(row => row.status === 'sold').length)
        return result
      }

      if (action === 'status') {
        badge('friendAlert', result.incoming + (result.islandInvites || 0) + (result.springHelp || 0))
      } else {
        live = result
        heistProgress.update(result.me.heist)
        badge('friendAlert', result.incoming.length + (result.islandInvites || 0) + (result.springHelp || 0))
      }

      badge('bazaarDue', result.marketDue)
    } catch (error) {
      offline = !['self', 'exists', 'not_found', 'limit', 'invalid', 'forbidden'].includes(error.message)
      throw error
    }
  }

  function request(action, target) {
    const next = tail.then(() => send(action, target))
    tail = next.catch(() => {})
    return next
  }

  function points(p, tab) {
    if (tab === 'album') return p.album.reduce((a, b) => a + b, 0)
    if (tab === 'bakery' || tab === 'ranch') return p.heist?.[tab] || 0
    return p.best?.w || 0
  }
  const me = () => ({ id: live?.me.id || cloud?.id || account.id, ...profile() })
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
    me, profile, sharedProfile, personalize, card, decode, importCard, removeCard, points, scores,
    friends, request, sharing, setVisits, myFarm,
    get member() { return !!cloud },
    get online() { return live },
    get offline() { return offline },
  }
})()
