function barnFX(i, kind) {
  petFx.push({ i, kind, t: performance.now() })
}
function barnFeed(i) {
  let a = barn.pens[i],
    type = animalType(i)
  if (stateOf(a) !== 'hungry' || barn.feed < type + 1) return false
  globalThis.farmCloud?.record('feed', i)
  barn.feed -= type + 1
  a.start = globalThis.farmCloud?.now() ?? Date.now()
  a.end = a.start + seconds[type] * 1000
  a.pet = false
  a.treat = false
  barnFX(i, 'hay')
  return true
}
function barnTake(i, sell = false) {
  let a = barn.pens[i],
    type = animalType(i)
  if (stateOf(a) !== 'ready') return
  globalThis.farmCloud?.record('take', i, sell)
  const v = yieldPrice(i), count = a.treat ? 2 : 1
  for (let j = 0; j < count; j++) {
    if (sell) s.cash += v
    else P.store.push({ name: goods[type], id: P.serial++, n: 10 + type, v })
    farmClub.produced()
  }
  barn.counts[type] += count
  a.start = a.end = 0
  a.pet = a.treat = false
  a.bond = Math.min(20, a.bond + 1)
  barnFX(i, sell ? 'coin' : type ? 'milk' : 'egg')
  return { amount:v * count, count }
}
function tend(i, expected, second = false) {
  if (!pastureUI.current()) return
  let a = barn.pens[i],
    mode = stateOf(a),
    type = animalType(i)
  if (mode !== expected) {
    penUI()
    return
  }
  if (second && mode === 'empty') {
    penSelect(type * 3)
    return
  }
  if (second && mode === 'fed' && !a.pet && !a.treat) {
    if (!pastureFair.state.snacks) return pastureUI.open()
    globalThis.farmCloud?.record('treat', i)
    pastureFair.state.snacks--
    a.treat = true
    barnFX(i, 'heart')
    chime([523, 659, 784, 1046])
    note(labelOf('点心 −1，本轮' + goods[type] + '产量翻倍！', 'Treat −1 · Double yield this cycle!'))
    bookState.revision++
    return refresh()
  }
  if (second && mode !== 'ready') {
    ranchManual()
    return
  }
  if (mode === 'empty') {
    if (s.cash < ranchPrice[i])
      return note('还差 ' + (ranchPrice[i] - s.cash) + ' 金币，可以去种植园收获作物。')
    globalThis.farmCloud?.record('resident', i)
    s.cash -= ranchPrice[i]
    barn.pens[i] = newResident()
    paintRoster()
    cycle = -1
    barnFX(i, 'heart')
    note(petNames[i] + '入住牧场啦！')
    chime([392, 523, 659])
  } else if (mode === 'hungry') {
    if (!barnFeed(i)) return note('饲料不足，收获作物或购买饲料即可补充。')
    note(labelOf('摸摸加速或喂点心翻倍，每轮选一种。', 'Choose a speed boost or a double yield this cycle.'))
    chime([392, 523])
  } else if (mode === 'fed') {
    if (a.pet || a.treat) return
    globalThis.farmCloud?.record('pet', i)
    a.pet = true
    a.bond = Math.min(a.bond + 1, 20)
    a.end -= seconds[type] * 250
    barnFX(i, 'heart')
    chime([659, 880])
    note(petNames[i] + '很开心！本轮缩短 ' + seconds[type] / 4 + ' 秒。')
  } else {
    const { count, amount } = barnTake(i, second)
    const item = labelOf(goods[type],type ? 'Milk' : 'Egg') + ' ×' + count
    note(item + (second ? labelOf(' · 金币 +', ' · Coins +') + amount : labelOf(' 已入库', ' stored')) +
      pastureUI.collect(count))
    chime([523, 659, 784])
  }
  bookState.revision++
  refresh()
}
