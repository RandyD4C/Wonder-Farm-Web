function barnFX(i, kind) {
  petFx.push({ i, kind, t: performance.now() })
}
function barnFeed(i) {
  let a = barn.pens[i],
    type = animalType(i)
  if (stateOf(a) !== 'hungry' || barn.feed < type + 1) return false
  barn.feed -= type + 1
  a.start = Date.now()
  a.end = a.start + seconds[type] * 1000
  a.pet = false
  barnFX(i, 'hay')
  return true
}
function barnTake(i, sell = false) {
  let a = barn.pens[i],
    type = animalType(i)
  if (stateOf(a) !== 'ready') return
  let v = yieldPrice(i)
  if (sell) s.cash += v
  else P.store.push({ name: goods[type], id: P.serial++, n: 10 + type, v })
  barn.counts[type]++
  a.start = a.end = 0
  a.pet = false
  a.bond = Math.min(20, a.bond + 1)
  barnFX(i, sell ? 'coin' : type ? 'milk' : 'egg')
  return v
}
function tend(i, expected, second = false) {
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
  if (second && mode !== 'ready') {
    ranchManual()
    return
  }
  if (mode === 'empty') {
    if (s.cash < ranchPrice[i])
      return note('还差 ' + (ranchPrice[i] - s.cash) + ' 金币，可以去种植园收获作物。')
    s.cash -= ranchPrice[i]
    barn.pens[i] = newResident()
    paintRoster()
    cycle = -1
    barnFX(i, 'heart')
    note(petNames[i] + '入住牧场啦！')
    chime([392, 523, 659])
  } else if (mode === 'hungry') {
    if (!barnFeed(i)) return note('饲料不足，收获作物或购买饲料即可补充。')
    note(petNames[i] + '吃饱了，摸摸可以加速生产。')
    chime([392, 523])
  } else if (mode === 'fed') {
    if (a.pet) return
    a.pet = true
    a.bond = Math.min(a.bond + 1, 20)
    a.end -= seconds[type] * 250
    barnFX(i, 'heart')
    chime([659, 880])
    note(petNames[i] + '很开心！本轮缩短 ' + seconds[type] / 4 + ' 秒。')
  } else {
    let amount = barnTake(i, second)
    note(
      second
        ? '卖出' + goods[type] + '，获得 ' + amount + ' 金币。'
        : goods[type] + '已入库，去云港商行制作布丁吧！',
    )
    chime([523, 659, 784])
  }
  refresh()
}
