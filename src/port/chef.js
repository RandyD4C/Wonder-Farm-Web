function plannedDish() {
  if (!bookState.dish?.items.length) return null
  const { ticket, items, plate } = bookState.dish
  const upcoming = islandShows.unlocked() && !islandShows.progress() && ticket === 'show' + islandShows.show().turn
  const order = islandShows.special()
  if (!upcoming && (ticket !== order.ticket || bookState.dish.theme !== order.theme)) return null
  return plate?.fruit ? [...items, plate.fruit] : items
}

function flavorName(note) {
  return {
    fresh: labelOf('清新', 'Fresh'), tart: labelOf('酸爽', 'Tart'),
    rich: labelOf('浓郁', 'Rich'), floral: labelOf('花香', 'Floral'),
  }[note]
}
function chefClue(goal) {
  const t = labelOf
  if (goal.gap == null) return fruitLabel(goal.region, goal.n)
  if (!goal.gap) return t('同甜度', 'Same score')
  return t('甜度差 ' + goal.gap, goal.gap + ' apart')
}
function dishLabel(order) {
  return chefMenu.request(order).map(flavorName).join(' + ') + labelOf(' · 甜度 ', ' · Sweet ') + order.target
}
function updateChefCrops() {
  const menu = $('chefFruits')
  if (!menu || !$('modal').open) return
  const region = +$('chefRegion').value
  for (const label of menu.querySelectorAll('[data-grow]')) {
    const [i] = fruitPlots({ n: +label.dataset.grow, region })
    const crop = s.plots[i]
    const status = !crop ? (+label.dataset.grow === 5 ? labelOf('手种', 'Manual') : labelOf('种植', 'Grow')) :
      crop.g === 1 ? labelOf('成熟', 'Ready') : labelOf('生长中', 'Growing')
    if (status !== label.textContent) label.textContent = status
  }
}

function chefDoor(route = null) {
  const t = labelOf, order = islandShows.special()
  const title = order.host == null ? t('主厨特调', "Chef's special") : t('风筝会甜品', 'Show dish')
  return `<button id="chefDoor" data-intl-ignore onclick="chefOrder(false,${route})">
    ${title} ›<small>${dishLabel(order)}</small></button>`
}

function chefOrder(preview = false, route = null, previewTheme) {
  kitchenTrip = null
  const t = labelOf, { sweetness } = chefMenu
  const order = preview ? islandShows.show(previewTheme) : islandShows.special()
  if (preview) order.infusion = nextSkills().includes('infusion')
  const { ticket = 'show' + order.turn, target, host, guest, theme } = order
  const goals = chefMenu.challenges(order)
  const run = preview ? order : host == null ? null : islandShows.progress()
  const tandem = run && kiteArt.partner(run.turn, 0) != null
  const ribbons = theme && starShows.ribbons(theme)
  const name = q => exchangeName(exchangeGood(q), bookState.language === 'en')
  const held = islandShows.reserved(route)
  if (!held) return port(1)
  const stock = (n, region) => findGoods([{ n, region }], new Set(held))[0]
  const sample = (n, region) => ({ n, region, id: 'sample' + region + n, v: 0, sample: true })
  const draft = bookState.dish?.ticket === ticket && bookState.dish.theme === theme ? bookState.dish : null
  const request = !preview && farmMastery.request()
  let plate = request ? draft?.plate : null
  let tasting = request && draft?.tasting
  // Save a shopping list, never a second copy of goods or their value.
  const chosen = (draft?.items || []).map(({ id, n, region }) =>
    P.store.find(q => q.id === id && !held.has(q.id)) || stock(n, region) || sample(n, region))
  let region = draft?.region ?? host ?? s.isle, style = draft?.style ?? 0
  const back = () => route != null ? contractBoard(route) : run ? showBoard(true, '', theme) : port(1)
  const islands = s.zones.map((open, r) => open && (guest == null || r === host || r === guest) ?
    `<option value="${r}" ${region === r ? 'selected' : ''}>${isleName(r)}</option>` : '').join('')
  modal(preview ? t('预览甜品', 'Preview dish') : t('主厨特调', "Chef's special"), `<div class="showBoard chefBoard" data-intl-ignore>
    <div class="showReward">
      ${run ? kiteIcon(run.turn, theme) : ''}
      <span><b id="taste" role="status"></b>${run ? `<small>${guest != null ?
        isleName(host) + ' + ' + isleName(guest) :
        t('至少一种来自', 'One from ') + isleName(host)}</small>` : ''}</span>
      <select id="chefRegion" aria-label="${t('原料产地', 'Ingredient island')}">${islands}</select>
    </div>
    <div id="chefNotes" role="status"></div>
    <div id="chefFruits"></div>
    <div id="chefPair"></div>
    ${request ? '<button id="secondServing" class="plateLink"></button>' : ''}
    <div id="chefStyles">${[t('冰镇', 'Chill'), t('青柠拌', 'Lime mix'), t('糖渍', 'Glaze')].map((text, i) =>
      `<button data-style="${i-1}">${ribbons?.has(i-1) ? '✓ ' : ''}${text} ${['−1', '0', '+1'][i]}
        <small class="finishNote">${flavorName(chefMenu.finish(i-1))}</small>
        ${theme === 'phoenix' ? '<small class="finale">' + phoenixLabel(run.turn, i-1) + '</small>' :
          tandem ? '<small>' + kiteSpecies(kiteArt.partner(run.turn, i-1)) + '</small>' : ''}
        ${goals?.[i] ? '<b class="chefClue"></b>' : ''}
      </button>`).join('')}</div>
    <button class="mainbtn" id="serveDish"></button>
    <div class="row">
      <button id="chefBack">‹ ${route != null ? t('合约', 'Contract') : run ? t('风筝会', 'Kite show') : t('工坊', 'Kitchen')}</button>
      <details id="chefTips">
        <summary id="chefTip"></summary>
        <small id="tipRates"></small>
        ${run ? `<small>${theme ? t('✓ 已收集的做法。集齐三种可为风筝加冕。', '✓ marks a collected technique. All three crown this kite.') :
          tandem ? t('做法决定搭档', 'Technique picks the partner') :
          t('做法决定飘带样式', 'Technique sets the kite ribbons')}</small>` : ''}
      </details>
    </div>
  </div>`)

  function ingredients() {
    const rows = []
    for (let n = 0; n < crops.length; n++) {
      const q = stock(n, region)
      const packed = !q && held.size && findGoods([{ n, region }])[0]
      const later = !q && !preview && laterPick(n, region)
      const hint = later ? t('第' + later.step + '步', 'Step ' + later.step) : packed ? t('预留', 'Held') : ''
      const badge = q ? (storage.ordinary(q) ? '' : '★') :
        hint ? `<small>${hint}</small>` : `<small data-grow="${n}"></small>`
      const item = q || { n, region }
      rows.push(`<button data-fruit-slot="${n}">
        <span>${goodPic(item)}${badge}</span>
        <b>${fruitLabel(region, n)}</b>
        <small>${flavorName(chefMenu.note(item))} +${sweetness(n)}</small>
      </button>`)
    }
    $('chefFruits').innerHTML = rows.join('')
    icons($('chefFruits'))
    updateChefCrops()
    for (const b of $('chefFruits').children) b.onclick = () => {
      const n = +b.dataset.fruitSlot
      const q = stock(n, region)
      const at = chosen.findIndex(item => item.n === n && (item.region ?? 0) === region)
      if (at >= 0) {
        chosen.splice(at, 1)
      } else {
        if (chosen.length === 2) chosen.pop()
        chosen.push(q || sample(n, region))
      }
      update()
    }
  }

  function update(remember = true) {
    let goods = plateGoods(chosen, plate, held)
    const serving = plate && chosen.length === 2 && farmMastery.judge(goods, plate)
    if (plate && !serving) {
      plate = null
      goods = chosen
    }
    const fruit = goods[2]
    if (remember || draft) {
      const items = chosen.map(q => ({ n: q.n, region: q.region ?? 0, id: q.sample ? null : q.id }))
      bookState.dish = { ticket, style, region, items }
      if (theme) bookState.dish.theme = theme
      if (tasting && (items.length !== 2 || (tasting.lead !== 2 &&
          chefMenu.note(draft.items[tasting.lead]) !== chefMenu.note(items[tasting.lead])))) tasting = null
      if (tasting) bookState.dish.tasting = tasting
      if (plate) {
        if (fruit) plate.fruit.id = fruit.sample ? null : fruit.id
        bookState.dish.plate = plate
      }
      if (remember) save()
    }
    const tastes = [-1, 0, 1].map(k => chefMenu.taste(chosen, k, order, goals))
    const { notes, present, total, sweet, paired, missing: origin, tip, value: main, pairTip, fullTip, chef } =
      tastes[style + 1]
    const saved = serving?.keep
    const value = main && main + (fruit?.v ?? 0) - (saved == null ? 0 : goods[saved].v)
    const missing = !preview && goods.find(q => q.sample)
    const special = !preview && goods.some((q, i) => i !== saved && !storage.ordinary(q))
    $('taste').textContent = t('甜度 ', 'Sweetness ') + (chosen.length ? total : 0) + '/' + target + (sweet ? ' ✓' : '')
    $('chefNotes').innerHTML = notes.map(n => present.includes(n) ?
      `<b class="matched">✓ ${flavorName(n)}</b>` : `<b>${flavorName(n)}</b>`).join('')
    $('chefTip').textContent = chef ? '✓ ' + t('主厨小费 +', 'Chef tip +') + num(tip) :
      value ? (paired && sweet ? (goals ? t('双项小费 +', 'Both +') : t('完美小费 +', 'Perfect tip +')) :
      paired ? t('风味小费 +', 'Flavor tip +') : t('甜度小费 +', 'Sweet tip +')) + num(tip) :
      (goals ? '✦ ' : '') + t('最高小费 +', 'Best tip +') + num(goals ? chefMenu.chefTip : fullTip)
    $('tipRates').textContent = t('货值加一份小费。甜度 +100，风味 +', 'Resale plus one tip. Sweet +100, flavors +') +
      num(pairTip) + t('，两项全中 +', ', both +') + num(fullTip) +
      (goals ? t('。配齐三种风味，并符合做法的 ✦ 条件，可得主厨小费 +',
        '. Match all three flavors and the ✦ rule on your technique for +') + num(chefMenu.chefTip) +
        (goals.some(g => g?.gap != null) ? t('。甜度差只比较两种水果。', '. Compare the two fruit scores before cooking.') : '') : '')
    for (const b of $('chefFruits').children) {
      b.setAttribute('aria-pressed', chosen.some(q => (q.region ?? 0) === region && q.n === +b.dataset.fruitSlot))
    }
    $('chefPair').innerHTML = chosen.length ? chosen.map(q =>
      `<button>${q.sample ? fruitLabel(q.region, q.n) : name(q) + ' · ' + num(q.v)} ×</button>`).join('') :
      `<small>${goals ? t('匹配甜度或风味。最高小费需三种风味和 ✦。', 'Match sweetness or flavors. The top tip needs 3 flavors + ✦.') :
        t('匹配甜度或凑齐三种风味', 'Match sweetness or all three flavors.')}</small>`
    $('chefPair').querySelectorAll('button').forEach((b, i) => b.onclick = () => {
      chosen.splice(i, 1)
      update()
    })
    if (request) {
      const link = $('secondServing')
      link.classList.toggle('matched', !!plate)
      link.disabled = chosen.length !== 2
      const extraName = fruit && (fruit.sample ? fruitLabel(fruit.region, fruit.n) : name(fruit) + ' · ' + num(fruit.v))
      link.textContent = (plate ? servingLabel(request, plate, goods, extraName) : guestLabel(request)) + ' ›'
      if (link.disabled) link.textContent = guestLabel(request)
      link.onclick = () => secondServing(request, chosen, held, plate, next => {
        if (next !== plate) delete bookState.dish.tasting
        if (next) bookState.dish.plate = next
        else delete bookState.dish.plate
        save()
        chefOrder(false, route)
      })
    }
    for (const b of $('chefStyles').children) {
      const k = +b.dataset.style, clue = b.querySelector('.chefClue')
      b.setAttribute('aria-pressed', k === style)
      if (order.infusion) {
        const note = tastes[k + 1].present.at(-1)
        const tag = b.querySelector('.finishNote')
        tag.classList.toggle('infused', note !== chefMenu.finish(k))
        tag.textContent = (note !== chefMenu.finish(k) ? '✧ ' : '') + flavorName(note)
      }
      if (!clue) continue
      const hit = tastes[k + 1].chef
      const goal = goals[k + 1]
      if (goal.region != null) b.title = fruitLabel(goal.region, goal.n) + ' · ' + isleName(goal.region)
      clue.classList.toggle('matched', hit)
      clue.textContent = (hit ? '✓ ' : '✦ ') + chefClue(goal)
    }
    if (run) paintKites()
    const serve = $('serveDish')
    serve.disabled = !value
    if (preview && value) {
      serve.textContent = t('搭配成功 · 返回风筝会', 'Match ✓ · Back to show')
    } else if (value && missing) {
      const later = laterPick(missing.n, missing.region)
      const find = later ? t('第' + later.step + '步 · ', 'Step ' + later.step + ' · ') : t('寻找', 'Find ')
      serve.textContent = find + fruitLabel(missing.region, missing.n) + ' ›'
    } else if (value) {
      serve.textContent = (special ? t('使用特殊水果', 'Serve special fruit') : t('上菜', 'Serve')) +
        ' · +' + num(value) + t(' 金币', ' coins')
    } else if (chosen.length < 2) serve.textContent = t('选择水果 ', 'Pick fruit ') + chosen.length + '/2'
    else if (origin != null) serve.textContent = t('需要', 'Use fruit from ') + isleName(origin) + t('的水果', '')
    else if (tastes.some(dish => dish.value)) {
      serve.textContent = t('更换做法', 'Try another technique')
    } else serve.textContent = t('缺少风味 · ', 'Missing ') + notes.filter(n => !present.includes(n)).map(flavorName).join(' + ')
    serve.onclick = () => {
      if (preview) return back()
      if (missing) return findIngredient(missing.n, null, route, missing.region)
      const extra = plate ? { lead: plate.lead, steps: plate.steps } : null
      if (plate?.adapt) extra.adapt = true
      if (fruit) extra.extra = fruit.id
      if (!value || !eventAction('serve', ticket, chosen.map(q => q.id), style, route, chef, extra)) return
      const msg = (chef ? t('主厨挑战完成 · +', 'Chef challenge · +') :
        paired && sweet ? (goals ? t('甜度风味全中 · +', 'Both matched · +') : t('完美搭配 · +', 'Perfect pairing · +')) :
        paired ? t('风味搭配 · +', 'Flavor match · +') : t('上菜成功 · +', 'Served · +')) + num(value) + t(' 金币', ' coins')
      if (run && !islandShows.progress()) return kiteWon(run.turn, msg, serving || 0)
      chime([523, 659, 784])
      if (route != null) contractBoard(route, msg)
      else if (run) showBoard(true, msg)
      else port(1, msg)
    }
  }
  function showFruitFrom(r) {
    region = r
    $('chefRegion').value = r
    ingredients()
    update()
  }
  $('chefRegion').onchange = e => showFruitFrom(+e.target.value)
  for (const b of $('chefStyles').children) b.onclick = () => {
    style = +b.dataset.style
    const goal = goals?.[style + 1]
    if (goal?.region != null && region !== goal.region &&
        !chosen.some(q => (q.region ?? 0) === goal.region && q.n === goal.n)) {
      return showFruitFrom(goal.region)
    }
    update()
  }
  $('chefBack').onclick = back
  $('chefTips').ontoggle = e => {
    if (e.target.open) e.target.scrollIntoView({ block: 'nearest' })
  }
  ingredients()
  update(false)
}
