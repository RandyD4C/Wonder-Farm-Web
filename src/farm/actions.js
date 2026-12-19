function expand(i) {
  if (s.land >= 64 || !validPlot(i) || owned(i) || isleOf(i) !== s.isle || !s.zones[s.isle]) return
  if (s.cash < price()) return note('开垦还差 ' + (price() - s.cash) + ' 金币，先收获一些作物。')
  s.cash -= price()
  annex(i)
  const packed = gardenStudio.annex(i)
  selected = i
  s.newField = i
  burst(i, 'soil')
  chime([392, 493, 588])
  if (packed) note(labelOf('新田已开垦，收回 '+packed+' 件装饰，可免费再摆放。', 'Plot ready. '+packed+' decorations stored for reuse.'))
  else note('已选中第 ' + fieldNumber(i) + ' 块新田，在种子袋里选一种作物吧。')
  refresh()
}
$('expand').onclick = () => {
  if (nextLand() == null) return islandMap()
  selected = owned(selected) ? nextLand() : selected
  ui()
  note('选中想开的草地，确认后花费 ' + price() + ' 金币。')
}
// Shared single-plot operations. The caller handles inventory, feedback and saving once per batch.
function sowField(i, aim = null, crop = plant(seed)) {
  s.plots[i] = crop
  if (aim != null) s.plots[i].aim = aim
  if (s.newField === i) s.newField = null
  bookState.planted++
  farmClub.planted(i)
  burst(i, 'sow')
}
function harvestField(i, store) {
  const p = s.plots[i]
  if (store) stash(p)
  else s.cash += p.value
  s.mat[p.n]++
  const tag = bookKey(p.region || 0, p.n, p.kind)
  const fresh = !s.book[tag]
  s.book[tag] = (s.book[tag] || 0) + 1
  const record = { name: nameOf(p), w: p.w, v: p.value, n: p.n, k: p.kind, region: p.region }
  const mutation = plantMutations.record(p)
  if (mutation) record.mutation = p.mutation
  s.records.push(record)
  farmClub.harvest(record, i)
  s.records.sort((a, b) => b.w - a.w || b.v - a.v)
  s.records.length = Math.min(10, s.records.length)
  barn.feed++
  P.harvests++
  const prevCharge = s.charge
  s.charge = Math.min(5, s.charge + (P.owned[2] && P.harvests % 3 === 0 ? 2 : 1))
  const charging = prevCharge < 5 && s.charge === 5
  const complete = fresh && regionCount(s.isle) === 36
  if (complete) flashStart = performance.now()
  burst(i, store ? 'stock' : 'gold', p)
  s.plots[i] = null
  return { fresh, charging, complete, mutation }
}
function action(store = false, aim = null, materials = null) {
  let p = s.plots[selected],
    was = p?.g === 1
  advance(Date.now())
  if (!owned(selected)) return expand(selected)
  if (!p) {
    if (!s.bag[seed]) {
      if (seed === 5) return mix()
      if (canRescue()) return rescue()
      if (!purchaseSeed(seed, $('action').dataset.fee)) return
    } else s.bag[seed]--
    if (materials) {
      s.mat[seed] -= materials.pollen
      T.wood -= materials.timber
      T.brick -= materials.bricks
    }
    sowField(selected, aim)
    ding(420)
    note(
      '第 ' +
        fieldNumber(selected) +
        ' 块田已种下' +
        speciesName(seed) +
        '。' +
        (s.charge === 5 ? '风铃已充满，可以许愿。' : ''),
    )
  } else if (p.g < 1) {
    if (!p.wet) {
      p.wet = true
      burst(selected, 'rain')
      chime([523, 659])
    }
  } else if (was) {
    const { fresh, charging, complete, mutation } = harvestField(selected, store)
    farmPlayers.harvested()
    let message = store
      ? '已入库 · ' + nameOf(p) + '，点击热气球查看订单。'
      : charging
        ? '风铃充满了！选一株正在生长的作物许愿。'
        : (fresh ? '图鉴新发现 · ' : '收获 ') + nameOf(p) + '　花粉 +1 · 饲料 +1'
    if (mutation?.comboFresh) {
      const reward = mutation.complete ? labelOf(' · 集齐六种，杂交种子 +1', ' · All six! Hybrid seed +1') : ''
      const prefix = mutation.fresh ? labelOf('新变异与新组合 · ', 'New mutation & combo · ') :
        labelOf('终极图鉴新组合 · ', 'New combo · ')
      message = prefix + nameOf(p) +
        (store ? labelOf(' 已入库', ' stored') : ' +' + num(p.value)) + reward
    }
    if (complete) {
      message = (mutation?.comboFresh ? message + ' · ' : '') + labelOf(
        isleName(s.isle) + '图鉴集齐，锦鲤旗升起来了！',
        isleName(s.isle) + ' complete! Your koi flag is flying.',
      )
    }
    note(message, complete ? 4300 : mutation?.comboFresh ? 3900 : 2550)
    chime(p.kind > 1 || mutation?.comboFresh ? [523, 659, 784, 988, 1046] : [523, 659, 784])
  }
  refresh()
}
$('action').onclick = () => action()
$('water').onclick = () => {
  advance(Date.now())
  let n = 0
  s.plots.forEach((p, i) => {
    if (isleOf(i) === s.isle && p && p.g < 1 && !p.wet) {
      p.wet = true
      n++
      burst(i, 'rain')
    }
  })
  note(n ? '浇透了 ' + n + ' 块地，生长速度提升 65%。' : '现在没有需要浇水的作物。')
  if (n) chime([392, 494, 659])
  refresh()
}
$('pet').onclick = () =>
  modal(
    '橘猫小满',
    '<div class="row"><canvas data-icon="cat"></canvas><b>' +
      (s.pet ? '小满已经住进风铃岛' : '领养费用　250 金币') +
      '</b></div><p>小满住在小屋旁，每次播种都会自动浇水。点击岛上的小满还能和它打招呼。</p>' +
      (s.pet ? '' : '<button class="mainbtn" onclick="adopt()">带小满回家</button>'),
  )
function adopt() {
  closeModal()
  if (s.pet) return
  if (s.cash < 250) return note('领养小满还差 ' + (250 - s.cash) + ' 金币。')
  s.cash -= 250
  s.pet = true
  $('water').click()
  note('小满到家！以后每次播种都会自动浇水。')
}
$('wish').onclick = () => {
  advance(Date.now())
  if (s.charge < 5) return
  let p = s.plots[selected]
  if (!p || p.g >= 1) {
    let j = fieldsIn().find((j) => s.plots[j] && s.plots[j].g < 1)
    if (j == null) return note('先播下一颗种子，再向风铃许愿。')
    selected = j
    ui()
    return note('已选中 ' + speciesName(s.plots[j].n) + '，再次点击许愿确认。')
  }
  let r = Math.random()
  ripe(p, weather(Date.now()), r < 0.03 ? 5 : r < 0.15 ? 4 : r < 0.57 ? 3 : 2)
  flashStart = performance.now()
  s.charge = 0
  burst(selected, 'wish', p)
  chime([392, 494, 587, 784, 988, 1175, 1568])
  note('风铃回应了！长出了' + nameOf(p) + '。', 3500)
  refresh()
}
