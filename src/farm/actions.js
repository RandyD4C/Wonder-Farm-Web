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
// A planting preference, like Replant. Manual picks and Club actions
// remain unrestricted. A new demand round releases the hold automatically.
const demandTurn = i => P.demand?.[isleOf(i)]?.turn ?? 0
const pickLater = i => bookState.mixedAhead?.[i] === demandTurn(i)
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
  if (bookState.mixedAhead?.[i] != null) {
    delete bookState.mixedAhead[i]
    if (!Object.keys(bookState.mixedAhead).length) delete bookState.mixedAhead
  }
  if (result.complete) flashStart = performance.now()
  burst(i, store ? 'stock' : 'gold', p)
  return result
}
function protectedHarvest(p) {
  return p.kind >= 2 || p.n === 5 || p.aim != null || plantMutations.valid(p.mutation)
}
// A show pick can also go in a dish or meet demand. Plan the larger
// requirement, accounting for the dish's stored ingredients first.
function showSeeds() {
  if (!farmMastery.active('plan')) return []
  const run = islandShows.progress()
  const remaining = run.picks.slice(run.picked)
  const targets = run.theme === 'prism' ? remaining.map(starShows.suggestion) : remaining
  const route = targets.filter(q => q.region === s.isle).map(q => q.n)
  const dish = bookState.dish
  if (run.style != null || dish?.ticket !== 'show' + run.turn || dish.theme !== run.theme) return route
  const items = dish.items.slice()
  if (dish.plate?.fruit) items.push(dish.plate.fruit)
  const stock = findGoods(items.map(({ n, region }) => ({ n, region })))
  const shared = route.slice()
  items.forEach(({ n, region }, i) => {
    // A planned hybrid still needs an explicit choice in the seed bag.
    if (stock[i] || n === 5 || region !== s.isle) return
    const at = shared.indexOf(n)
    if (at === -1) route.push(n)
    else shared.splice(at, 1)
  })
  return route
}
// Use standing crops before seeds, reserving each for just one round.
// Start the next pair only when the current one is fully accounted for.
function mixedSweep(plots) {
  const seeds = [], missing = []
  const offer = islandDemand.offer(s.isle)
  const stock = s.bag.slice(), growing = crops.map(() => 0)
  for (const i of fieldsIn()) if (s.plots[i]) growing[s.plots[i].n]++
  const standing = growing.slice()
  for (const n of showSeeds()) {
    if (seeds.length + missing.length >= plots.length) break
    if (standing[n]) {
      standing[n]--
      continue
    }
    growing[n]++
    if (stock[n]) {
      stock[n]--
      seeds.push(n)
    } else missing.push(n)
  }
  // A shortage for island demand shouldn't interrupt a stocked show.
  const showReady = seeds.length > 0 && !missing.length
  function fill(pair) {
    const need = pair.map(({ n, left }) => {
      const used = Math.min(left, growing[n])
      growing[n] -= used
      return { n, count: left - used }
    })
    while (seeds.length + missing.length < plots.length) {
      // Favour the larger shortage, alternating on ties for mixed neighbours.
      need.sort((a, b) => b.count - a.count || a.n - b.n)
      if (!need[0].count) break
      const pick = need.find(q => q.count && stock[q.n]) || need[0]
      pick.count--
      if (stock[pick.n]) {
        stock[pick.n]--
        seeds.push(pick.n)
      } else missing.push(pick.n)
    }
  }
  if (offer) fill(offer.picks)
  const current = seeds.length
  const next = !missing.length
  if (offer && next) fill(offer.next.map(n => ({ n, left: islandDemand.size })))
  return { plots: plots.slice(0, seeds.length), seeds, missing, ahead: seeds.length - current, next, showReady }
}
// Preserve the last fruit for a later stop, without silently reordering
// the player's stroke. A single harvest outside Sweep always overrides it.
function showHarvest(plots) {
  const run = islandShows.progress()
  const key = run.theme === 'prism' ? chefMenu.note : q => (q.region ?? 0) * crops.length + q.n
  let steps = run.picks.slice(run.picked).map(key)
  if (run.theme === 'echo' && !run.picked) {
    const first = plots.map(i => key(s.plots[i])).find(k => steps.includes(k))
    if (first !== undefined) steps = starShows.mirror(steps, steps.indexOf(first))
  }
  const ripe = s.plots.filter(q => q?.g === 1).map(key)
  return plots.filter(i => {
    const fruit = key(s.plots[i])
    if (fruit === steps[0]) steps.shift()
    else if (steps.includes(fruit) &&
        ripe.filter(k => k === fruit).length <= steps.filter(k => k === fruit).length) return false
    ripe.splice(ripe.indexOf(fruit), 1)
    return true
  })
}
// Plan without consuming seeds. The preview and release use the same order.
function sweepPlan(mode, path) {
  const plots = [], seeds = [], missing = []
  const left = s.bag.slice()
  const later = []
  const request = (mode === 'store' || mode === 'sell') && bookState.mixedAhead && islandDemand.offer(s.isle)
  let protectedCount = 0
  for (const i of new Set(path)) {
    if (!owned(i) || isleOf(i) !== s.isle) continue
    const p = s.plots[i]
    if (mode === 'mixed') {
      if (!p) plots.push(i)
      continue
    }
    if (mode === 'plant' || mode === 'replant') {
      if (p) continue
      const n = mode === 'plant' ? seed : lastHarvest[i]
      if (!Number.isInteger(n) || !crops[n]) continue
      if (!left[n]) {
        missing.push(n)
        continue
      }
      left[n]--
      seeds.push(n)
    } else {
      if (p?.g !== 1) continue
      if (mode === 'sell' && protectedHarvest(p)) {
        protectedCount++
        continue
      }
      if (request && request.picks.some(q => q.left)) {
        if (pickLater(i)) {
          later.push(i)
          continue
        }
        const pick = request.picks.find(q => q.n === p.n && q.left)
        if (pick) pick.left--
      }
    }
    plots.push(i)
  }
  if (mode === 'mixed') return mixedSweep(plots)
  // A complete stroke can collect the forecast last, even in reverse.
  // Active picking challenges always keep the player's exact swipe order.
  if (later.length && request.picks.every(q => !q.left)) {
    const run = islandShows.progress()
    const ordered = run?.picks.slice(run.picked).some(q =>
      q.region === s.isle && later.some(i => s.plots[i].n === q.n))
    if (!ordered) {
      plots.push(...later)
      later.length = 0
    }
  }
  const ready = (mode === 'sell' || mode === 'store') && farmMastery.active('plan') ? showHarvest(plots) : plots
  return { plots: ready, seeds, protectedCount, missing, held: later.length, showHeld: plots.length - ready.length }
}
function demandReceipt(bonus) {
  return bonus ? labelOf('海岛需求 +', 'Island demand +') + num(bonus) : ''
}
function harvestBatch(ready, store, protectedCount = 0, held = 0, showHeld = 0) {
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
    (showHeld ? t(' · 风筝会留用 ', ' · Held for show ') + showHeld : '') +
    (held ? t(' · 下轮保留 ', ' · Held for next round ') + held : '') +
    (protectedCount ? t(' · 已保护 ', ' · Protected ') + protectedCount : '') +
    (extras ? t(' · 增产入库 +', ' · Extra stored +') + extras : '') +
    (mutations ? t(' · 新变异 ', ' · New mutations ') + mutations : '') +
    (combos ? t(' · 新组合 ', ' · New combos ') + combos : '') +
    (rewards ? t(' · 杂交种子 +', ' · Hybrid seeds +') + rewards : '') +
    (complete ? t(' · 本岛图鉴集齐！', ' · Island album complete!') : ''))
  harvestReward(challenge, demandReceipt(bonus))
}
function seedCounts(seeds) {
  return [...new Set(seeds)].map(n => ({ n, count: seeds.filter(id => id === n).length }))
}
function seedNeeds(missing) {
  const names = seedCounts(missing).map(({ n, count }) => fruitLabel(s.isle, n) + ' ×' + count)
  return labelOf('还需种子 · ', 'Seeds needed · ') + names.join(labelOf('、', ', '))
}
function plantBatch({ plots, seeds, missing, ahead }, mode = 'plant') {
  const t = labelOf
  advance(gameTime())
  for (const [index, i] of plots.entries()) {
    const n = seeds[index]
    s.bag[n]--
    sowField(i, null, plant(n))
    if (ahead && index >= plots.length - ahead) {
      bookState.mixedAhead ??= {}
      bookState.mixedAhead[i] = demandTurn(i)
    }
  }
  selected = plots[0]
  bookState.revision++
  refresh()
  chime([392, 523, 659])
  const count = plots.length
  const fruit = fruitLabel(s.isle, seed)
  const message = mode === 'mixed' ? t(`混种 ${count} 株`, `Mixed · Planted ${count}`) +
    (ahead ? t(` · ${ahead} 株下轮采摘`, ` · Pick ${ahead} next round`) : '') :
    mode === 'replant' ? t(`已补种 ${count} 块田`, `Replanted ${count} ${count === 1 ? 'plot' : 'plots'}`) :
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
