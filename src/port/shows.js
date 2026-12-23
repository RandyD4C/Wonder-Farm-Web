// Shared by the farm and the server replay. A picking order follows actual
// harvests. It never reserves a plot or takes the fruit away from the farmer.
const islandShows = (() => {
  const fees = [18000, 26000, 34000, 42000]
  // Each stop is [crop offset, islands clockwise from the host]. The
  // second circuit introduces guest cooks, then routes rotate among hosts.
  const routes = [
    [[0], [1], [2]],                             // local trio
    [[0], [1, 3], [2], [3, 3]],                  // relay
    [[0], [0], [2], [2]],                        // matching pairs
    [[0], [1, 1], [2, 2], [3, 3]],               // island circuit
    [[0], [1], [1, 1], [0, 1]],                  // mirrored orchards
    [[0], [1, 1], [2], [3, 2]],                  // two neighbours
    [[0], [0, 1], [0, 2], [0, 3]],               // one seed, four climates
    [[0], [1, 2], [2, 1], [0], [3, 3]],          // return home before the final stop
  ]
  const ledger = () => P.events ??= { harvests: 0, orders: 0, run: null, kites: [], flying: [-1, -1, -1, -1] }
  const unlocked = () => s.land === 64 && P.festivalSteps >= 36
  const kites = () => P.events?.kites ?? []
  const flying = region => P.events?.flying[region] ?? -1
  const sweetness = n => 1 + n % 3

  function local(host) {
    const turn = P.events?.harvests ?? 0
    const offsets = turn % 2 ? [0, 2, 1] : [0, 1, 2]
    const picks = offsets.map(offset => ({ region: host, n: (offset + turn) % 5 }))
    return { host, picks, price: 0 }
  }
  function show() {
    const turn = kites().length, host = turn % 4, lap = Math.floor(turn / 4)
    const route = routes[(turn + Math.floor(turn / routes.length)) % routes.length]
    const picks = route.map(([offset, step = 0]) =>
      ({ region: (host + step) % 4, n: (lap + host + offset) % 5 }))
    const guest = lap && picks.at(-1).region !== host ? picks.at(-1).region : null
    // The first and last pick always make a valid dish with one of the
    // three styles. Other stored combinations are equally welcome.
    const base = sweetness(picks[0].n) + sweetness(picks.at(-1).n)
    const target = Math.max(3, Math.min(5, base + (turn + 1) % 3 - 1))
    return { host, guest, picks, price: fees[host], turn, target }
  }
  function progress() {
    const run = P.events?.run
    if (!run) return null
    return { ...(run.sponsored ? show() : local(run.host)), ...run }
  }
  function pickOrder(host) {
    if (P.events?.run || !Number.isInteger(host) || !s.zones[host] || !fieldsIn(host).length) return false
    ledger().run = { host, sponsored: false, picked: 0 }
    return true
  }
  function cancelPicking() {
    if (!P.events?.run || P.events.run.sponsored) return false
    P.events.run = null
    return true
  }
  function sponsor(turn, price) {
    const offer = show()
    if (!unlocked() || P.events?.run || turn !== offer.turn || price !== offer.price || s.cash < price) return false
    s.cash -= price
    ledger().run = { host: offer.host, sponsored: true, picked: 0, style: null }
    return true
  }
  function finish() {
    const plan = progress()
    if (plan.picked < plan.picks.length) return
    const log = P.events
    if (plan.sponsored) {
      if (plan.style == null) return
      log.kites.push(plan.style)
      log.flying[plan.host] = plan.turn
    } else {
      log.harvests++
      P.stamps += 2
    }
    log.run = null
  }
  function harvest(crop) {
    const plan = progress()
    if (!plan) return
    const next = plan.picks[plan.picked]
    if (!next || crop.n !== next.n || (crop.region ?? 0) !== next.region) return
    P.events.run.picked++
    finish()
  }
  function special() {
    const plan = progress()
    if (plan?.sponsored && plan.style == null) {
      return { ticket: 'show' + plan.turn, target: plan.target, host: plan.host, guest: plan.guest }
    }
    const turn = P.events?.orders ?? 0
    return { ticket: 'chef' + turn, target: [4, 5, 3][turn % 3] }
  }
  function dish(items, style, order = special()) {
    if (items.length !== 2 || items.some(q => !q || q.n >= 6) || ![-1, 0, 1].includes(style)) return null
    const [a, b] = items, { target, host, guest } = order
    if (a.id === b.id || (a.n === b.n && (a.region ?? 0) === (b.region ?? 0))) return null
    if (host != null && !items.some(q => (q.region ?? 0) === host)) return null
    if (guest != null && !items.some(q => (q.region ?? 0) === guest)) return null
    if (sweetness(a.n) + sweetness(b.n) + style !== target) return null
    return a.v + b.v + 100
  }
  // A kitchen opened from a delivery keeps its packed goods off the menu.
  function reserved(route) {
    if (route == null) return new Set()
    const deal = contracts.offer(route)
    return deal && new Set(deal.items.filter(Boolean).map(q => q.id))
  }
  function serve(ticket, ids, style, route = null) {
    const order = special()
    if (ticket !== order.ticket || !Array.isArray(ids) || ids.length !== 2) return false
    const held = reserved(route)
    if (!held || ids.some(id => held.has(id))) return false
    const items = ids.map(id => P.store.find(q => q.id === id))
    const value = dish(items, style, order)
    if (!value) return false
    useGoods(items)
    s.cash += value
    if (order.host == null) ledger().orders++
    else {
      P.events.run.style = style
      finish()
    }
    return true
  }
  function flyKite(region, id) {
    if (!Number.isInteger(region) || !s.zones[region] || !Number.isInteger(id) ||
        id < -1 || id >= kites().length || id === flying(region)) return false
    P.events.flying[region] = id
    return true
  }
  return { unlocked, kites, flying, sweetness, local, show, progress, pickOrder, cancelPicking,
    sponsor, harvest, special, dish, reserved, serve, flyKite }
})()
