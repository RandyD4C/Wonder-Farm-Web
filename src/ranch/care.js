function barnFX(i, kind) {
  petFx.push({ i, kind, t: performance.now() })
}
// The three meters store hundredths. A skill reset only changes future gains.
const ranchRank = () => typeof manor === 'undefined' ? 0 : manor.rank('ranch')
const ranchCredit = n => Number.isInteger(n) && n >= 0 && n < 100 ? n : 0
const ranchSeconds = type => seconds[type] - 4 * (P.projects?.[2] ?? 0)
function barnYield(i) {
  const base = barn.pens[i].treat ? 2 : 1
  const credit = ranchCredit(barn.yieldCredit?.[animalType(i)]) + base * ranchRank()
  const bonus = Math.floor(credit / 100)
  return { count:base + bonus, bonus, remainder:credit % 100 }
}
function barnFeed(i) {
  let a = barn.pens[i],
    type = animalType(i)
  if (stateOf(a) !== 'hungry' || barn.feed < type + 1) return false
  globalThis.farmCloud?.record('feed', i)
  const credit = ranchCredit(barn.feedCredit) + (type + 1) * ranchRank()
  barn.feed -= type + 1 - Math.floor(credit / 100)
  barn.feedCredit = credit % 100
  a.start = globalThis.farmCloud?.now() ?? Date.now()
  a.end = a.start + ranchSeconds(type) * 1000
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
  const v = yieldPrice(i), { count, bonus, remainder } = barnYield(i)
  if (!Array.isArray(barn.yieldCredit)) barn.yieldCredit = [0, 0]
  barn.yieldCredit[type] = remainder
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
  return { amount:v * count, count, bonus }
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
    const before = barn.feed
    if (!barnFeed(i)) return note('饲料不足，收获作物或购买饲料即可补充。')
    note(before - barn.feed < type + 1
      ? labelOf('养殖技能返还 1 份饲料！', 'Ranch skill refunded 1 feed!')
      : labelOf('摸摸加速或喂点心翻倍，每轮选一种。', 'Choose a speed boost or a double yield this cycle.'))
    chime([392, 523])
  } else if (mode === 'fed') {
    if (a.pet || a.treat) return
    globalThis.farmCloud?.record('pet', i)
    a.pet = true
    a.bond = Math.min(a.bond + 1, 20)
    const boost = (a.end - a.start) / 4
    a.end -= boost
    barnFX(i, 'heart')
    chime([659, 880])
    note(petNames[i] + '很开心！本轮缩短 ' + boost / 1000 + ' 秒。')
  } else {
    const { count, amount, bonus } = barnTake(i, second)
    const item = labelOf(goods[type],type ? 'Milk' : 'Egg') + ' ×' + count
    note(item + (second ? labelOf(' · 金币 +', ' · Coins +') + amount : labelOf(' 已入库', ' stored')) +
      (bonus ? labelOf('（含养殖加成 +1）',' (includes +1 from Ranch)') : '') + pastureUI.collect(count))
    chime([523, 659, 784])
  }
  bookState.revision++
  refresh()
  if (mode === 'ready' && !second) ingredientStored(10 + type)
}
