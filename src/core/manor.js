// Permanent farm progression is independent of the town and the seasonal pass.
// All sources are lifetime counters. A reload, a season rollover or selling an
// item that already counted at harvest cannot award the same XP twice.
const manor = (() => {
  const branches = ['plant', 'research', 'ranch', 'trade', 'explore']
  const cap = 100, maxRank = 20, relicXP = 60
  const count = n => Number.isSafeInteger(n) && n > 0 ? n : 0
  const sum = values => (values || []).reduce((total, n) => total + count(n), 0)
  const state = s.manor ??= { initialLand: s.initialized ? 6 : 4 }
  const initialLand = state.initialLand = state.initialLand === 6 ? 6 : 4
  const milestones = [
    [1, '新手农夫', 'New farmer'],
    [5, '快乐农夫', 'Happy farmer', 'feed', 10],
    [10, '庄园主人', 'Estate keeper', 'seed', 3],
    [15, '小镇商人', 'Town merchant', 'stamp', 5],
    [20, '岛屿开拓者', 'Island pioneer', 'wood', 20],
    [30, '海洋探险家', 'Ocean explorer', 'pearl', 10],
    [40, '植物研究员', 'Botanist', 'pollen', 5],
    [50, '庄园大亨', 'Estate tycoon'],
    [100, '传奇岛主', 'Island legend'],
  ]
  function sources() {
    const port = s.port, town = s.town, sea = s.ocean, dive = sea?.expedition
    const harvests = Math.max(count(port?.harvests), sum(Object.values(s.book)), s.records.length)
    return [
      ['播种', 'Seeds planted', count(bookState.planted), 3],
      ['收获作物', 'Harvests', harvests, 7],
      ['新增田地', 'Extra plots', Math.max(0, s.land - initialLand), 15],
      ['品质图鉴', 'Quality entries', totalCount(), 10],
      ['变异图鉴', 'Mutation entries', plantMutations.total(), 10],
      ['终极组合', 'Ultimate combos', plantMutations.comboCount(), 12],
      ['鸡蛋与牛奶', 'Eggs and milk', sum(s.barn?.counts), 6],
      ['小镇生产', 'Town products', count(town?.collected), 6],
      ['云港与居民订单', 'Port and town orders', sum(port?.jobs) + sum(town?.jobs), 16],
      ['岛屿合约', 'Island contracts', sum(port?.contracts?.slice(0, 4)), contractXP.local],
      ['环岛远航', 'Grand Tours', count(port?.contracts?.[4]), contractXP.tour],
      ['海岛节庆', 'Island festivals', count(port?.festivalSteps), contractXP.festival],
      ['冒险首次通关', 'Adventure first clears', count(s.adventures?.clears), adventureLoot.firstXP],
      ['冒险重复通关', 'Adventure rematches', count(s.adventures?.repeats), adventureLoot.repeatXP],
      ['火车卸货', 'Trains unloaded', count(town?.trips), 24],
      ['钓到鱼', 'Fish caught', count(sea?.catches), 10],
      ['鱼类图鉴', 'Fish species', sea?.records?.filter(f => f.count > 0).length || 0, 20],
      ['岛屿遗物', 'Island relics', dive?.relics?.filter(Boolean).length || 0, relicXP],
      ['最深下潜（米）', 'Deepest dive (m)', count(Math.floor(dive?.best)), 1],
    ]
  }
  const threshold = level => {
    const n = level - 1
    return 34 * n + 3 * n * n + Math.floor(n ** 3 / 32)
  }
  const level = () => state.level
  const rank = id => branches.includes(id) ? state.skills[id] : 0
  const points = () => level() - 1 - sum(Object.values(state.skills))
  const title = () => milestones.filter(([lv]) => lv <= level()).at(-1)
  function progress() {
    const base = threshold(level()), max = level() === cap
    const earned = state.xp - base, need = max ? 0 : threshold(level() + 1) - base
    return { max, earned, need, percent: max ? 100 : 100 * earned / need }
  }
  let notify
  function sync() {
    const before = count(state.xp), previous = level() || 1
    const xp = sources().reduce((total, [, , n, value]) => total + n * value, 0)
    state.xp = Math.max(before, xp)
    let next = 1
    while (next < cap && state.xp >= threshold(next + 1)) next++
    state.level = next
    if (notify) notify(next - previous, state.xp - before)
    return state.xp !== before
  }
  sync()
  const skills = state.skills
  state.skills = {}
  for (const id of branches) state.skills[id] = Math.min(points(), maxRank, count(skills?.[id]))
  state.claimed = Math.min(level(), count(state.claimed) || 1)
  state.fruit = count(state.fruit) % 100
  function upgrade(id) {
    if (!branches.includes(id) || points() <= 0 || rank(id) >= maxRank) return false
    state.skills[id]++
    return true
  }
  const resetFee = () => state.resetUsed ? (level() - 1 - points()) * 200 : 0
  function reset(shown) {
    if (!sum(Object.values(state.skills)) || resetFee() !== shown || s.cash < shown) return false
    s.cash -= shown
    state.resetUsed = true
    for (const id of branches) state.skills[id] = 0
    return true
  }
  const pending = () => milestones.filter(([lv,,,id]) => id && lv > state.claimed && lv <= level())
  function claim() {
    const gifts = pending()
    if (!gifts.length) return false
    for (const [,,,id,n] of gifts) {
      if (id === 'feed') s.barn.feed += n
      if (id === 'seed') s.bag[5] += n
      if (id === 'stamp') s.port.stamps += n
      if (id === 'wood') s.town.wood += n
      if (id === 'pearl') s.ocean.expedition.pearls += n
      if (id === 'pollen') s.mat.forEach((_, i) => { s.mat[i] += n })
    }
    state.claimed = level()
    return true
  }
  // A bonus fruit is ordinary warehouse stock. It cannot advance the album,
  // grant more feed or trigger another bonus.
  function extraFruit() {
    state.fruit += rank('plant')
    if (state.fruit < 100) return false
    state.fruit -= 100
    return true
  }
  const bonus = value => Math.round(value * (100 + 4 * rank('trade')) / 100)
  const freight = () => 65 + 3 * rank('trade')
  const pollen = () => Math.floor(rank('research') / 10)
  return {
    state, branches, maxRank, relicXP, milestones, sources, threshold, level, rank, points, title, progress,
    sync, listen(fn) { notify = fn }, upgrade, resetFee, reset, pending, claim, extraFruit, bonus, freight, pollen,
  }
})()
