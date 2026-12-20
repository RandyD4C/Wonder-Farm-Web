// Online rewards use the farm's calendar. Simulated offers are offline only.
const farmClub = (() => {
  const day = () => {
    if (globalThis.farmCloud) return globalThis.farmCloud.day()
    const d = new Date()
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000
  }
  const season = (start, number) => ({ start, number, xp: 0, premium: false, claimed: [] })
  const state = s.club ??= {
    latest: day(), gift: false, month: null, season: season(day(), 1), owned: [], wear: {},
  }
  const offers = {
    gift: ['首充礼包', 'Starter gift', '3.90'],
    member: ['庄园月卡', 'Farm Club', '12.90'],
    pass: ['丰收季', 'Harvest Pass', '19.90'],
  }
  const items = {
    lucky: ['招财猫', 'Lucky cat', 'pet', 'gift'],
    frameGold: ['金穗头像框', 'Gold frame', 'frame', 'gift'],
    spark: ['金雨丰收', 'Coin shower', 'harvest', 'gift'],
    bunny: ['月牙玉兔', 'Moon bunny', 'pet', 'member'],
    frameMint: ['翡翠头像框', 'Jade frame', 'frame', 'member'],
    garland: ['月华灯串', 'Moon lanterns', 'decor', 'member'],
    sprout: ['星光播种', 'Star sprouts', 'seed', 5],
    astro: ['太空小鸡', 'Astro chick', 'pet', 10],
    frameCosmos: ['星环头像框', 'Orbit frame', 'frame', 20],
    train: ['星空火车', 'Star train', 'train', 30],
    ufo: ['飞碟坐骑', 'UFO ride', 'pet', 40],
    moon: ['月球庄园', 'Moon farm', 'theme', 50],
  }
  const specials = Object.fromEntries(Object.entries(items).filter(([,v]) => typeof v[3] === 'number')
    .map(([id, v]) => [v[3], id]))
  const today = () => Math.max(state.latest, day())
  function remaining() {
    if (state.month?.paidUntil) {
      // The provider's billing hour can add a few hours to the first 30 days.
      const days = Math.ceil((state.month.paidUntil - gameTime()) / 86400000)
      return Math.max(0, Math.min(30, days))
    }
    return Math.max(0, (state.month?.end ?? 0) - today())
  }
  const active = () => Boolean(state.month && remaining() > 0)
  const ready = () => active() && state.month.claimed < today() && (state.month.claims ?? 0) < 30
  const level = () => Math.min(50, 1 + Math.floor(state.season.xp / 100))
  const seasonDays = (asOf = today()) => Math.max(0, state.season.start + 30 - asOf)
  const name = (id) => labelOf(...(items[id] || offers[id]))
  const available = (id) => items[id]?.[3] === 'member' ? active() : state.owned.includes(id)
  const worn = (slot) => {
    const id = state.wear[slot]
    return id && available(id) ? id : ''
  }
  const frame = () => ({ frameGold: 'gold', frameMint: 'mint', frameCosmos: 'cosmos' })[worn('frame')] || ''
  const actionAllowed = () => !staleBook && !olderJournal()
  function eligible(id) {
    if (id === 'gift') return !state.gift
    if (id === 'member') return !active()
    return id === 'pass' && !state.season.premium && seasonDays() > 0
  }
  const canBuy = id => !globalThis.farmCloud && eligible(id)
  function setOutfit(id) {
    const slot = items[id][2]
    if (slot === 'theme' && s.manor) s.manor.aurora = false
    state.wear[slot] = id
    if (slot === 'pet') s.market.wear.pet = ''
  }
  function commit(type, gems = 0) {
    state.latest = today()
    bookState.revision++
    if (type) market.earn(gems, type)
    refresh()
  }
  function equip(id) {
    if (!items[id] || !available(id) || !actionAllowed()) return false
    const slot = items[id][2]
    if (worn(slot) === id) delete state.wear[slot]
    else setOutfit(id)
    commit()
    return true
  }
  // Used by the offline shop and the server's confirmed receipt handler.
  // The cloud save API never accepts a purchase as a player action.
  function grant(id) {
    if (id === 'gift') state.gift = true
    if (id === 'member') state.month = { end: today() + 30, claimed: -1 }
    if (id === 'pass') state.season.premium = true
    for (const [item, spec] of Object.entries(items)) {
      if (spec[3] !== id) continue
      if (id === 'gift') state.owned.push(item)
      setOutfit(item)
    }
  }
  // Only the receipt handler supplies a paid period. Renewals must not
  // re-equip items or reset a gift claimed earlier on the same farm day.
  function subscribe(paidUntil, firstPeriod) {
    const claimed = state.month?.claimed ?? state.lastClubClaim ?? -1
    if (firstPeriod) grant('member')
    state.month = { paidUntil, claimed, claims: 0 }
  }
  function purchase(id, expectedSeason) {
    if (!actionAllowed() || !canBuy(id)) return false
    if (id === 'pass' && expectedSeason !== state.season.number) return false
    if (!s.market.owned.includes('chick')) s.market.owned.push('chick')
    grant(id)
    commit('club-' + id, id === 'gift' ? 100 : 0)
    return true
  }
  function daily() {
    if (!actionAllowed() || !ready()) return false
    globalThis.farmCloud?.record('memberGift')
    state.month.claimed = today()
    if (state.month.paidUntil) state.month.claims = (state.month.claims ?? 0) + 1
    commit('club-day', 10)
    return true
  }
  // Both tracks cost the same XP. Upgrading keeps the current level and opens earlier rewards.
  function reward(n, premium) {
    if (premium && specials[n]) return [specials[n], 1]
    const tier = Math.ceil(n / 10)
    const rewards = [['coin', 100 * tier], ['hay', 3 + tier], ['wood', 2 + tier],
      ['brick', 1 + tier], ['gems', 5 + tier]]
    const [kind, amount] = rewards[(n - 1) % 5]
    return [kind, premium ? amount * 2 : amount]
  }
  function readyLoot() {
    const rows = []
    for (let n = 1; n <= level(); n++) {
      for (const paid of state.season.premium ? [false, true] : [false]) {
        const code = n + (paid ? 50 : 0)
        if (!state.season.claimed.includes(code)) rows.push({code, prize: reward(n, paid)})
      }
    }
    return rows
  }
  function grantLoot() {
    const haul = {}
    for (const {code, prize} of readyLoot()) {
      let [id, n] = prize
      if (items[id]) {
        if (state.owned.includes(id)) {
          id = 'gems'
          n = 30
        } else state.owned.push(id)
      }
      state.season.claimed.push(code)
      haul[id] = (haul[id] || 0) + n
    }
    s.cash += haul.coin || 0
    barn.feed += haul.hay || 0
    T.wood += haul.wood || 0
    T.brick += haul.brick || 0
    return haul
  }
  function claim(expectedSeason) {
    if (!actionAllowed() || expectedSeason !== state.season.number || !seasonDays() || !readyLoot().length) return
    globalThis.farmCloud?.record('seasonLoot', expectedSeason)
    const haul = grantLoot()
    commit('club-loot', haul.gems || 0)
    return haul
  }
  function tick(fromGain = false) {
    const now = day()
    const expired = state.month && !active()
    if ((now <= state.latest && !expired) || !actionAllowed()) return false
    // A harvest or production replay also calls gain, including any rollover.
    if (!fromGain) globalThis.farmCloud?.record('calendar')
    state.latest = Math.max(now, state.latest)
    if (expired) {
      if (state.month.paidUntil) state.lastClubClaim = state.month.claimed
      barn.autoFeed = false
      for (const [slot, id] of Object.entries(state.wear)) {
        if (items[id]?.[3] === 'member') delete state.wear[slot]
      }
      state.month = null
    }
    const elapsed = Math.floor((now - state.season.start) / 30)
    if (elapsed > 0) {
      const haul = grantLoot()
      state.season = season(state.season.start + elapsed * 30, state.season.number + elapsed)
      commit(Object.keys(haul).length ? 'club-roll' : null, haul.gems || 0)
    } else save()
    return true
  }
  function gain(points) {
    if (day() > state.latest) tick(true)
    state.season.xp = Math.min(4900, state.season.xp + points)
  }
  // The leaderboard keeps ten harvests. The private cabinet keeps one best harvest per album entry.
  const trophies = s.trophies ??= {}
  function remember(p) {
    if (p.n == null || p.k == null) return
    const id = bookKey(p.region || 0, p.n, p.k)
    if (!trophies[id] || p.w > trophies[id].w) trophies[id] = { ...p, region: p.region || 0 }
  }
  s.records.forEach(remember)
  return {
    state, offers, items, name, available, worn, frame, equip, purchase, canBuy, eligible, grant, active, ready, remaining,
    subscribe, daily, tick, seasonDays, level, reward, readyLoot, claim, gain,
    planted: () => gain(2), produced: () => gain(15),
    harvest(record) { remember(record); gain(8) },
  }
})()
