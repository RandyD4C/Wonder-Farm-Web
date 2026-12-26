function expand(i) {
  if (s.land >= 64 || !validPlot(i) || owned(i) || isleOf(i) !== s.isle || !s.zones[s.isle]) return
  if (s.cash < price()) return note('开垦还差 ' + (price() - s.cash) + ' 金币，先收获一些作物。')
  globalThis.farmCloud?.record('expand', i)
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
// A replant preference only. The server still verifies each sow and seed.
const lastHarvest = bookState.lastSeeds ??= {}
// Shared single-plot operations. The caller handles inventory, feedback and saving once per batch.
function sowField(i, aim = null, crop = plant(seed)) {
  globalThis.farmCloud?.record('sow', i, crop.n, aim)
  s.plots[i] = crop
  if (aim != null) s.plots[i].aim = aim
  if (s.newField === i) s.newField = null
  bookState.planted++
  farmClub.planted(i)
  burst(i, 'sow')
}
function harvestField(i, store) {
  const p = s.plots[i]
  globalThis.farmCloud?.record('harvest', i, store)
  const result = collectCrop(i, store)
  lastHarvest[i] = p.n
  if (result.complete) flashStart = performance.now()
  burst(i, store ? 'stock' : 'gold', p)
  return result
}
function protectedHarvest(p) {
  return p.kind >= 2 || p.n === 5 || p.aim != null || plantMutations.valid(p.mutation)
}
// Plan without consuming seeds. The preview and release use the same order.
function sweepPlan(mode, path) {
  const plots = [], missing = []
  const left = s.bag.slice()
  let protectedCount = 0
  for (const i of new Set(path)) {
    if (!owned(i) || isleOf(i) !== s.isle) continue
    const p = s.plots[i]
    if (mode === 'plant' || mode === 'replant') {
      if (p) continue
      const n = mode === 'plant' ? seed : lastHarvest[i]
      if (!Number.isInteger(n) || !crops[n]) continue
      if (!left[n]) {
        missing.push(n)
        continue
      }
      left[n]--
    } else {
      if (p?.g !== 1) continue
      if (mode === 'sell' && protectedHarvest(p)) {
        protectedCount++
        continue
      }
    }
    plots.push(i)
  }
  return { plots, protectedCount, missing }
}
function demandReceipt(bonus) {
  return bonus ? labelOf('海岛需求 +', 'Island demand +') + num(bonus) : ''
}
function harvestBatch(ready, store, protectedCount = 0) {
  const t = labelOf
  // Settle growth beside mixed crops before a neighbour disappears.
  advance(gameTime())
  const before = s.cash
  const challenge = islandShows.progress()
  let complete = false, mutations = 0, combos = 0, rewards = 0, extras = 0, bonus = 0
  for (const i of ready) {
    const result = harvestField(i, store)
    bonus += result.demandBonus
    if (result.extra) extras++
    if (result.complete) complete = true
    if (result.mutation?.fresh) mutations++
    if (result.mutation?.comboFresh) combos++
    if (result.mutation?.complete) rewards++
  }
  selected = ready.includes(selected) ? selected : ready[0]
  bookState.revision++
  refresh()
  chime([523, 659, 784, 1047])
  const n = ready.length, coins = num(s.cash - before - bonus)
  const cropsLabel = n === 1 ? '1 crop' : n + ' crops'
  const message = store ? t(`${n} 株已入库`, `Stored ${cropsLabel}`) :
    t(`已出售 ${n} 株 · 金币 +${coins}`, `Sold ${cropsLabel} · +${coins} coins`)
  note((bonus ? demandReceipt(bonus) + ' · ' : '') + message +
    (protectedCount ? t(' · 已保护 ', ' · Protected ') + protectedCount : '') +
    (extras ? t(' · 增产入库 +', ' · Extra stored +') + extras : '') +
    (mutations ? t(' · 新变异 ', ' · New mutations ') + mutations : '') +
    (combos ? t(' · 新组合 ', ' · New combos ') + combos : '') +
    (rewards ? t(' · 杂交种子 +', ' · Hybrid seeds +') + rewards : '') +
    (complete ? t(' · 本岛图鉴集齐！', ' · Island album complete!') : ''))
  harvestReward(challenge, demandReceipt(bonus))
}
function seedNeeds(missing) {
  const names = [...new Set(missing)].map(n => fruitLabel(s.isle, n) + ' ×' + missing.filter(id => id === n).length)
  return labelOf('还需种子 · ', 'Seeds needed · ') + names.join(labelOf('、', ', '))
}
function plantBatch({ plots, missing }, repeat = false) {
  const t = labelOf
  advance(gameTime())
  for (const i of plots) {
    const n = repeat ? lastHarvest[i] : seed
    s.bag[n]--
    sowField(i, null, plant(n))
  }
  selected = plots[0]
  bookState.revision++
  refresh()
  chime([392, 523, 659])
  const count = plots.length
  const fruit = fruitLabel(s.isle, seed)
  const message = repeat ? t(`已补种 ${count} 块田`, `Replanted ${count} ${count === 1 ? 'plot' : 'plots'}`) :
    t(`已种下 ${count} 株${fruit}，仅用库存`, `Planted ${count} × ${fruit} from stock`)
  const hint = missing.length ? seedNeeds(missing) : free() != null && demandAhead()
  note(message + (hint ? ' · ' + hint : ''))
}
function action(store = false, aim = null, materials = null) {
  let p = s.plots[selected],
    was = p?.g === 1
  advance(gameTime())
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
      globalThis.farmCloud?.record('water', selected)
      p.wet = true
      burst(selected, 'rain')
      chime([523, 659])
    }
  } else if (was) {
    const challenge = islandShows.progress()
    const { fresh, charging, complete, mutation, extra, demandBonus } = harvestField(selected, store)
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
    if (extra) message += labelOf(' · 增产 1 份已入库', ' · 1 extra fruit stored')
    if (demandBonus) message = demandReceipt(demandBonus) + ' · ' + message
    note(message, complete ? 4300 : mutation?.comboFresh || demandBonus ? 3900 : 2550)
    chime(p.kind > 1 || mutation?.comboFresh ? [523, 659, 784, 988, 1046] : [523, 659, 784])
    harvestReward(challenge, demandReceipt(demandBonus))
  }
  refresh()
  if (was && store) ingredientStored(p.n, p.region ?? 0)
}
$('action').onclick = () => action()
$('water').onclick = () => {
  advance(gameTime())
  let n = 0
  s.plots.forEach((p, i) => {
    if (isleOf(i) === s.isle && p && p.g < 1 && !p.wet) {
      globalThis.farmCloud?.record('water', i)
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
      (s.pet ? '小满已经住进风铃岛' : '领养费用　' + num(adoptionFee) + ' 金币') +
      '</b></div><p>小满住在小屋旁，每次播种都会自动浇水。点击岛上的小满还能和它打招呼。</p>' +
      (s.pet ? '' : '<button class="mainbtn" onclick="adopt()">带小满回家</button>'),
  )
function adopt() {
  closeModal()
  if (s.pet) return
  if (s.cash < adoptionFee) return note('领养小满还差 ' + num(adoptionFee - s.cash) + ' 金币。')
  globalThis.farmCloud?.record('adopt')
  s.cash -= adoptionFee
  s.pet = true
  $('water').click()
  note('小满到家！以后每次播种都会自动浇水。')
}
$('wish').onclick = () => {
  advance(gameTime())
  if (s.charge < 5) return
  let p = s.plots[selected]
  if (!p || p.g >= 1) {
    let j = fieldsIn().find((j) => s.plots[j] && s.plots[j].g < 1)
    if (j == null) return note('先播下一颗种子，再向风铃许愿。')
    selected = j
    ui()
    return note('已选中 ' + speciesName(s.plots[j].n) + '，再次点击许愿确认。')
  }
  if (globalThis.farmCloud && !globalThis.farmCloud.rolls[selected]) return
  globalThis.farmCloud?.record('wish', selected)
  let r = cropDraw(p, 4)
  ripe(p, weather(gameTime()), r < 0.03 ? 5 : r < 0.15 ? 4 : r < 0.57 ? 3 : 2)
  flashStart = performance.now()
  s.charge = 0
  burst(selected, 'wish', p)
  chime([392, 494, 587, 784, 988, 1175, 1568])
  note('风铃回应了！长出了' + nameOf(p) + '。', 3500)
  if (farmSweep.active()) farmSweep.exit()
  refresh()
  if (sceneDetails.open()) sceneDetails.select()
}
