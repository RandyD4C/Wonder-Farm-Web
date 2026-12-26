function plannedDish() {
  if (!bookState.dish?.items.length) return null
  const { ticket, items } = bookState.dish
  const upcoming = islandShows.unlocked() && !islandShows.progress() && ticket === 'show' + islandShows.show().turn
  if (!upcoming && ticket !== islandShows.special().ticket) return null
  return items
}

function flavorName(note) {
  return {
    fresh: labelOf('清新', 'Fresh'), tart: labelOf('酸爽', 'Tart'),
    rich: labelOf('浓郁', 'Rich'), floral: labelOf('花香', 'Floral'),
  }[note]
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
    const status = !crop ? labelOf('种植', 'Grow') :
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

function chefOrder(preview = false, route = null) {
  kitchenTrip = null
  const t = labelOf, { sweetness } = chefMenu
  const order = preview ? islandShows.show() : islandShows.special()
  const { ticket = 'show' + order.turn, target, host, guest } = order
  const run = preview ? order : host == null ? null : islandShows.progress()
  const tandem = run && kiteArt.partner(run.turn, 0) != null
  const name = q => exchangeName(exchangeGood(q), bookState.language === 'en')
  const held = islandShows.reserved(route)
  if (!held) return port(1)
  const stock = (n, region) => findGoods([{ n, region }], new Set(held))[0]
  const sample = (n, region) => ({ n, region, id: 'sample' + region + n, v: 0, sample: true })
  const draft = bookState.dish?.ticket === ticket ? bookState.dish : null
  // Save a shopping list, never a second copy of goods or their value.
  const chosen = (draft?.items || []).map(({ id, n, region }) =>
    P.store.find(q => q.id === id && !held.has(q.id)) || stock(n, region) || sample(n, region))
  let region = draft?.region ?? host ?? s.isle, style = draft?.style ?? 0
  const back = () => route != null ? contractBoard(route) : run ? showBoard() : port(1)
  const islands = s.zones.map((open, r) => open && (guest == null || r === host || r === guest) ?
    `<option value="${r}" ${region === r ? 'selected' : ''}>${isleName(r)}</option>` : '').join('')
  modal(preview ? t('预览甜品', 'Preview dish') : t('主厨特调', "Chef's special"), `<div class="showBoard chefBoard" data-intl-ignore>
    <div class="showReward">
      ${run ? kiteIcon(run.turn) : ''}
      <span><b id="taste" role="status"></b>${run ? `<small>${guest != null ?
        isleName(host) + ' + ' + isleName(guest) :
        t('至少一种来自', 'One from ') + isleName(host)}</small>` : ''}</span>
      <select id="chefRegion" aria-label="${t('原料产地', 'Ingredient island')}">${islands}</select>
    </div>
    <div id="chefNotes" role="status"></div>
    <div id="chefFruits"></div>
    <div id="chefPair"></div>
    <div id="chefStyles">${[t('冰镇', 'Chill'), t('青柠拌', 'Lime mix'), t('糖渍', 'Glaze')].map((text, i) =>
      `<button data-style="${i-1}">${text} ${['−1', '0', '+1'][i]}
        <small>${flavorName(chefMenu.finish(i-1))}</small>
        ${tandem ? '<small>' + kiteSpecies(kiteArt.partner(run.turn, i-1)) + '</small>' : ''}
      </button>`).join('')}</div>
    <button class="mainbtn" id="serveDish"></button>
    <div class="row">
      <button id="chefBack">‹ ${route != null ? t('合约', 'Contract') : run ? t('风筝会', 'Kite show') : t('工坊', 'Kitchen')}</button>
      <details id="chefTips">
        <summary id="chefTip"></summary>
        <small id="tipRates"></small>
        ${run ? `<small>${tandem ? t('做法决定搭档', 'Technique picks the partner') :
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
    if (remember || draft) {
      const items = chosen.map(q => ({ n: q.n, region: q.region ?? 0, id: q.sample ? null : q.id }))
      bookState.dish = { ticket, style, region, items }
      if (remember) save()
    }
    const { notes, present, total, sweet, paired, missing: origin, tip, value, pairTip, fullTip } =
      chefMenu.taste(chosen, style, order)
    const missing = !preview && chosen.find(q => q.sample)
    const special = !preview && chosen.some(q => !storage.ordinary(q))
    $('taste').textContent = t('甜度 ', 'Sweetness ') + (chosen.length ? total : 0) + '/' + target + (sweet ? ' ✓' : '')
    $('chefNotes').innerHTML = notes.map(n => present.includes(n) ?
      `<b class="matched">✓ ${flavorName(n)}</b>` : `<b>${flavorName(n)}</b>`).join('')
    $('chefTip').textContent = value ? (paired && sweet ? t('完美小费 +', 'Perfect tip +') :
      paired ? t('风味小费 +', 'Flavor tip +') : t('甜度小费 +', 'Sweet tip +')) + num(tip) :
      t('最高小费 +', 'Best tip +') + num(fullTip)
    $('tipRates').textContent = t('货值加一份小费。甜度 +100，风味 +', 'Resale plus one tip. Sweet +100, flavors +') +
      num(pairTip) + t('，两项全中 +', ', both +') + num(fullTip)
    for (const b of $('chefFruits').children) {
      b.setAttribute('aria-pressed', chosen.some(q => (q.region ?? 0) === region && q.n === +b.dataset.fruitSlot))
    }
    $('chefPair').innerHTML = chosen.length ? chosen.map(q =>
      `<button>${q.sample ? fruitLabel(q.region, q.n) : name(q) + ' · ' + num(q.v)} ×</button>`).join('') :
      `<small>${t('匹配甜度或凑齐三种风味', 'Match sweetness or all three flavors.')}</small>`
    $('chefPair').querySelectorAll('button').forEach((b, i) => b.onclick = () => {
      chosen.splice(i, 1)
      update()
    })
    for (const b of $('chefStyles').children) b.setAttribute('aria-pressed', +b.dataset.style === style)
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
    else if ([-1, 0, 1].some(i => chefMenu.taste(chosen, i, order).value)) {
      serve.textContent = t('更换做法', 'Try another technique')
    } else serve.textContent = t('缺少风味 · ', 'Missing ') + notes.filter(n => !present.includes(n)).map(flavorName).join(' + ')
    serve.onclick = () => {
      if (preview) return showBoard()
      if (missing) return findIngredient(missing.n, null, route, missing.region)
      if (!value || !eventAction('serve', ticket, chosen.map(q => q.id), style, route)) return
      const msg = (paired && sweet ? t('完美搭配 · +', 'Perfect pairing · +') :
        paired ? t('风味搭配 · +', 'Flavor match · +') : t('上菜成功 · +', 'Served · +')) + num(value) + t(' 金币', ' coins')
      if (run && !islandShows.progress()) return kiteWon(run.turn, msg)
      chime([523, 659, 784])
      if (route != null) contractBoard(route, msg)
      else if (run) showBoard(true, msg)
      else port(1, msg)
    }
  }
  $('chefRegion').onchange = e => {
    region = +e.target.value
    ingredients()
    update()
  }
  for (const b of $('chefStyles').children) b.onclick = () => {
    style = +b.dataset.style
    update()
  }
  $('chefBack').onclick = back
  $('chefTips').ontoggle = e => {
    if (e.target.open) e.target.scrollIntoView({ block: 'nearest' })
  }
  ingredients()
  update(false)
}
