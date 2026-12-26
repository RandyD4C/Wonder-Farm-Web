function pic(n, k = 0, lock = false) {
  return (
    '<canvas width="46" height="46" class="' +
    (lock ? 'hiddenFruit' : '') +
    '" data-n="' +
    n +
    '" data-k="' +
    k +
    '"></canvas>'
  )
}
function icons(parent) {
  parent.querySelectorAll('canvas[data-n]').forEach((el) => {
    const k = +el.dataset.k
    const mutation = el.hasAttribute('data-mutation') ? Number(el.dataset.mutation) : undefined
    gfIcon(el.getContext('2d'), 23, 23, +el.dataset.n, k, 0, k === 1 && mutation == null ? 1.27 : 1, +el.dataset.region || 0, mutation)
  })
}
function drawIcon(el, id) {
  el.width = el.height = 32
  ghIcon(el.getContext('2d'), id)
}
const free = () => openGround()
function payForSeeds(items, total) {
  const discount = stock()
  for (const { n, count } of items) {
    for (let j = 0; j < count; j++) globalThis.farmCloud?.record('seed', n)
    if (n === discount) s.bought = Math.min(3, s.bought + count)
  }
  s.cash -= total
}
function mixedRefill() {
  const { missing, seeds, next } = sweepPlan('mixed', fieldsIn())
  if (!missing.length) return null
  const items = seedCounts(missing)
  const total = items.reduce((sum, { n, count }) => sum + cost(n, count), 0)
  return { items, total, available: seeds.length, next }
}
// Check the whole quote before recording any of the usual single-seed buys.
function buyMixedSeeds(quote) {
  const bill = mixedRefill()
  if (!bill || staleBook || olderJournal() || s.cash < bill.total || quote.total !== bill.total ||
      JSON.stringify(quote.items) !== JSON.stringify(bill.items)) return false
  payForSeeds(bill.items, bill.total)
  for (const { n, count } of bill.items) s.bag[n] += count
  return true
}
function purchaseSeed(i, shown, count = 1) {
  if (i === 5) return false
  const pay = cost(i, count)
  if (pay !== Number(shown)) {
    refresh()
    note('种子价格已刷新，请确认新价格。')
    return false
  }
  if (s.cash < pay) {
    ui()
    note('购买' + speciesName(i) + '种子还差 ' + (pay - s.cash) + ' 金币。')
    return false
  }
  payForSeeds([{ n: i, count }], pay)
  return true
}
function seedShortfall(n, replant) {
  return fieldsIn().filter(i => !s.plots[i] && (!replant || lastHarvest[i] === n)).length - s.bag[n]
}
function seedBundle() {
  // Sweep can be planting a smaller request. The regular seed shop still
  // offers the full field, and Replant uses each plot's previous crop.
  const all = seedShortfall(seed, farmSweep.active('replant'))
  if (!farmSweep.active('plant')) return all
  const pick = islandDemand.offer(s.isle)?.picks.find(p => p.n === seed)
  if (!pick) return all
  const remaining = pick.left - fruitPlots(pick).length
  return remaining > 0 ? Math.min(all, remaining - s.bag[seed]) : all
}
function stockUp(button, count) {
  if (seed === 5) return mix()
  if (count < 1 || !purchaseSeed(seed, button.dataset.fee, count)) return
  s.bag[seed] += count
  refresh()
  ding(659)
  note(speciesName(seed) + '种子已放入种子袋，现有 ' + s.bag[seed] + ' 粒。')
}
$('buySeed').onclick = () => stockUp($('buySeed'), 1)
$('buyStock').onclick = () => stockUp($('buyStock'), seedBundle())
$('buyMix').onclick = () => {
  const price = +$('buyMix').dataset.fee
  if (staleBook || olderJournal() || !islandProjects.restock(price)) {
    refresh()
    return note(labelOf('库存或价格有变化，请核对。', 'Check the new stock and price.'))
  }
  globalThis.farmCloud?.record('refill', price)
  bookState.revision++
  refresh()
  chime([523, 659, 784])
  note(labelOf('已补足五种普通种子。', 'All five standard seeds restocked.'))
}
function seedBadge(i) {
  if (farmSweep.active('replant')) {
    const missing = seedShortfall(i, true)
    if (missing > 0) return '<i class="seedNeed">' + labelOf('缺 ', 'Need ') + missing + '</i>'
  }
  return s.bag[i] ? '<i>×' + s.bag[i] + '</i>' : ''
}
function buttons() {
  let offer = stock()
  $('seeds').innerHTML = crops
    .map(
      ([, base], i) =>
        '<button aria-pressed="' +
        (i === seed) +
        '" class="' +
        (i === seed ? 'on' : '') +
        '" onclick="pickSeed(' +
        i +
        ')">' +
        plotIcon(i) +
        seedBadge(i) +
        speciesName(i) +
        (i === 5
          ? '<small>杂交限定</small>'
          : i === offer && s.bought < 3
            ? '<em>半价 ' + cost(i) + '</em>'
            : '<small>' + base + ' 金币</small>') +
        '</button>',
    )
    .join('')
  icons($('seeds'))
  $('seedHint').innerHTML =
    '<b>' +
    speciesName(seed) +
    ' · 库存 ' +
    s.bag[seed] +
    ' 粒</b><br>' +
    crops[seed][2] +
    ' 秒成熟 · 基础售价 ' +
    crops[seed][3]
  $('pet').lastChild.textContent = s.pet ? '猫舍' : '领养'
  $('expand').lastChild.textContent = nextLand() == null ? '群岛' : '开垦'
  $('dots').innerHTML = [1, 2, 3, 4, 5]
    .map((i) => '<i class="' + (s.charge >= i ? 'lit' : '') + '"></i>')
    .join('')
  $('magic').className = s.charge === 5 ? 'active' : ''
  $('charge').textContent = s.charge === 5 ? '选一株催熟提质' : '再收获 ' + (5 - s.charge) + ' 株即可许愿'
  $('wish').disabled = s.charge < 5
}
function pickSeed(i) {
  seed = i
  if (farmSweep.active('mixed')) farmSweep.select('plant')
  let open = free()
  if ((s.plots[selected] || !owned(selected)) && open != null) selected = open
  if (i === 5 && !s.bag[i]) mix()
  else if (open == null) note('田里种满啦。可以先买入种子袋，等有空地再种。')
  buttons()
  ui()
  if (!farmSweep.active()) sceneDetails.reveal($('take'))
  ding(390 + i * 44)
}
const narrowHeader = matchMedia('(max-width: 580px)')
const compactCoins = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const balanceButton = $('coinBalance')
const balancePopup = $('coinPopup')
let balanceTimer
const balancePosition = new ResizeObserver(() => {
  const box = balanceButton.getBoundingClientRect()
  balancePopup.style.left = box.left + box.width / 2 + 'px'
  balancePopup.style.top = box.bottom + 9 + 'px'
})
balancePopup.onbeforetoggle = ({ newState }) => {
  if (newState === 'closed') {
    clearTimeout(balanceTimer)
    balancePosition.disconnect()
    return
  }
  balancePosition.observe(balanceButton)
  balancePosition.observe(document.documentElement)
  balanceTimer = setTimeout(() => balancePopup.hidePopover(), 3000)
}
function showCoins() {
  const amount = $('money')
  const cash = globalThis.farmCloud?.wallet.cash ?? s.cash
  const full = num(cash)
  const label = full + labelOf(' 金币', ' coins')
  amount.textContent = narrowHeader.matches ? compactCoins.format(cash) : full
  amount.classList.toggle('long', !narrowHeader.matches && cash >= 100000)
  if (balancePopup.textContent !== label) {
    balancePopup.textContent = label
    balanceButton.setAttribute('aria-label', label)
  }
}
narrowHeader.addEventListener('change', showCoins)
let lastImg = '',
  lastClimate = ''
function ui() {
  sceneDetails.shortcuts()
  farmSweep.update()
  demandBar()
  penUI()
  townUI()
  let t = gameTime(),
    p = s.plots[selected],
    w = weather(t),
    a = $('action'),
    open = owned(selected),
    n = p ? p.n : seed,
    ready = p?.g === 1
  showCoins()
  let climate = sky[w] + ' · ' + (isNight(t) ? '夜晚' : '白昼')
  $('weather').innerHTML =
    climate +
    '<small>' +
    ['自然生长', '生长翻倍', '雷电属性', '冰晶属性', '月光属性', '星空机会'][w] +
    '　' +
    (45 - (Math.floor((t - s.start) / 1000) % 45)) +
    's</small>'
  if (lastClimate !== climate) {
    document.body.classList.toggle('night', isNight(t))
    lastClimate = climate
  }
  const fee = cost(seed),
    short = Math.max(0, fee - s.cash),
    buy = $('buySeed')
  buy.dataset.fee = fee
  buy.disabled = short > 0
  buy.textContent =
    seed === 5 ? '杂交育种' : short ? '买入还差 ' + short + ' 金币' : '买入 1 粒 · ' + fee + ' 金币'
  buy.title =
    seed === 5
      ? '用两种花粉培育' + speciesName(5) + '种子'
      : '买入一粒' + speciesName(seed) + '种子，放入种子袋'
  const count = seedBundle(), refill = $('buyStock')
  refill.hidden = seed === 5 || count < 2 || farmSweep.active('mixed')
  if (!refill.hidden) {
    const total = cost(seed, count)
    refill.dataset.fee = total
    refill.disabled = total > s.cash
    refill.textContent = labelOf('买入 ' + count + ' 粒 · ' + num(total) + ' 金币', 'Buy ' + count + ' · ' + num(total) + ' coins')
  }
  const mix = $('buyMix'), quote = P.projects?.[0] && islandProjects.refill()
  mix.hidden = !quote
  if (quote) {
    mix.dataset.fee = quote.total
    mix.disabled = quote.total > s.cash
    mix.textContent = labelOf('五种补至 ' + quote.target + ' 粒', 'Refill to ' + quote.target + ' each') +
      ' · ' + num(quote.total) + labelOf(' 金币', ' coins')
  }
  $('restock').textContent =
    '半价余 ' + (3 - s.bought) + ' 粒 · ' + (90 - (Math.floor((t - s.start) / 1000) % 90)) + ' 秒刷新'
  $('fields').textContent = '田块 ' + fieldsIn().length + '/16 ›'
  refreshIsland()
  updatePickGuide()
  updateChefCrops()
  portBadge()
  $('keep').hidden = !ready
  const next = nextDishCrop(p)
  const trip = $('dishNext')
  a.hidden = !!next
  trip.hidden = !next
  if (next) {
    trip.textContent = labelOf('去种植', 'Find ') + fruitLabel(next.region ?? s.isle, next.n) + ' ›'
    trip.onclick = () => findIngredient(next.n, kitchenTrip.recipe, kitchenTrip.route, next.region)
  }
  $('mutate').hidden = !plantMutations.eligible(p)
  a.disabled = false
  a.className = 'mainbtn' + (ready ? ' ripe' : '')
  if (s.charge === 5) {
    const target = labelOf('田块 ', 'Plot ') + fieldNumber(selected) + ' · ' + fruitLabel(s.isle, n)
    $('charge').textContent = p && !ready
      ? target + (p.aim != null ? labelOf(' · 仅催熟', ' · Ripen only') : '')
      : '选一株催熟提质'
  }
  const held = ready && pickLater(selected)
  let title, desc
  if (!open) {
    title = '草甸 · 待开垦'
    desc =
      s.cash < price()
        ? '还差 ' + (price() - s.cash) + ' 金币'
        : '开垦后剩 ' + num(s.cash - price()) + ' 金币，可选种播种'
    a.textContent = '开垦这块地　' + price() + ' 金币'
  } else if (!p) {
    title = '准备种' + speciesName(n)
    desc = '第 ' + fieldNumber(selected) + ' 块田 · '
    a.dataset.fee = fee
    if (s.bag[n]) {
      desc += '库存 ' + s.bag[n] + ' 粒，播种不扣金币'
      a.textContent = '播种'
    } else if (n === 5) {
      desc += '需要两种不同的花粉'
      a.textContent = '去杂交'
    } else if (canRescue()) {
      desc += '暂无种子，金币不足'
      a.textContent = labelOf('免费领取' + speciesName(0) + '种子', 'Free ' + fruitLabel(s.isle, 0) + ' seed')
    } else if (short) {
      desc += '还差 ' + short + ' 金币，可换种或收获'
      a.textContent = '买种并播种　' + fee + ' 金币'
      a.disabled = true
    } else {
      desc += '无库存，可买 1 粒直接种下'
      a.textContent = '买种并播种　' + fee + ' 金币'
    }
  } else if (ready) {
    title = nameOf(p)
    const bonus = plantMutations.valid(p.mutation) ? ' · 变异 ×' + plantMutations.factor(p.mutation) : ''
    const status = held ? labelOf('下轮再采', 'Pick next round') : '已成熟'
    desc = kinds[p.kind] + ' · ' + p.w + ' kg · ' + status + bonus
    a.textContent = '收获出售　+' + num(p.value) + ' 金币'
  } else {
    const bonus = growthBonus(p, selected, t)
    title =
      plantMutations.name(p.infusion, false) + (p.aim != null ? kinds[p.aim] : '') +
      speciesName(n, p.region) + ' · ' + Math.floor(p.g * 100) + '%'
    desc =
      (p.wet ? '已浇水' : '生长中') +
      ' · 约 ' +
      growSecondsLeft(p, w, bonus) +
      ' 秒成熟 · ' + (plantMutations.valid(p.infusion) ? '变异已锁定' : '自然变异 ' + plantMutations.chance(p) + '%')
    if (bonus) desc += labelOf(' · 岛屿加速 +', ' · Island growth +') + bonus + '%'
    a.textContent = p.wet ? '等待成熟' : '浇水加速'
    a.disabled = p.wet
  }
  $('chooseSeed').textContent = title
  $('chooseSeed').disabled = !open
  $('detail').textContent = desc
  $('detail').classList.toggle('short', held || desc.includes('还差'))
  $('progress').style.display = p && !ready ? 'flex' : 'none'
  $('progress').firstElementChild.style.width = (p ? p.g * 100 : 0) + '%'
  const mutation = p?.mutation ?? p?.infusion
  let id = [s.isle, open, n, p?.kind, p?.aim, mutation].join('|')
  if (id !== lastImg) {
    lastImg = id
    let cv = $('preview'),
      d = cv.getContext('2d')
    cv.width = cv.height = 54
    d.imageSmoothingEnabled = false
    if (open) gfIcon(d, 27, 27, n, Math.max(0, p?.aim ?? p?.kind ?? 0), 0, mutation == null ? 1.38 : 1.18, s.isle, mutation)
    else {
      d.scale(1.65, 1.65)
      ghIcon(d, 'spade')
    }
  }
}
function growSecondsLeft(p, weather, bonus) {
  return Math.ceil(((1 - p.g) * crops[p.n][2]) / growthRate(p, weather, bonus))
}
function visitFields(region) {
  closeModal()
  if (farmSweep.active()) farmSweep.exit()
  if (grazing || sailing || inTown) ranchSwitch(false)
  sceneDetails.close()
  enterFields(region)
  refresh()
}

function refresh() {
  buttons()
  ui()
  save()
}
