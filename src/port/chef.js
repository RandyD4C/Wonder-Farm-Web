function plannedDish() {
  if (!bookState.dish?.items.length) return null
  const { ticket, items } = bookState.dish
  const upcoming = islandShows.unlocked() && !islandShows.progress() && ticket === 'show' + islandShows.show().turn
  if (!upcoming && ticket !== islandShows.special().ticket) return null
  return items
}

function chefDoor(route = null) {
  const t = labelOf, { target, host } = islandShows.special()
  const title = host == null ? t('主厨特调', "Chef's special") : t('风筝会甜品', 'Show dish')
  return `<button id="chefDoor" data-intl-ignore onclick="chefOrder(false,${route})">
    ${title} · ${t('甜度 ', 'Sweetness ') + target} ›</button>`
}

function chefOrder(preview = false, route = null) {
  kitchenTrip = null
  const t = labelOf, { sweetness, dish } = islandShows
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
      <span><b id="taste" role="status"></b><small>${guest != null ?
        isleName(host) + ' + ' + isleName(guest) : run ?
        t('两种水果，至少一种来自', 'Two fruits, one from ') + isleName(host) :
        t('任选两种水果 · 货值 +100 金币', 'Two different fruits · Resale +100 coins')}</small></span>
      <select id="chefRegion" aria-label="${t('原料产地', 'Ingredient island')}">${islands}</select>
    </div>
    <div id="chefFruits"></div>
    <div id="chefPair"></div>
    <div id="chefStyles">${[t('冰镇', 'Chill'), t('鲜拌', 'Mix'), t('糖渍', 'Glaze')].map((text, i) =>
      `<button data-style="${i-1}">${text} ${['−1', '0', '+1'][i]}
        ${tandem ? '<small>' + kiteSpecies(kiteArt.partner(run.turn, i-1)) + '</small>' : ''}
      </button>`).join('')}</div>
    <button class="mainbtn" id="serveDish"></button>
    <div class="row">
      <button id="chefBack">‹ ${route != null ? t('合约', 'Contract') : run ? t('风筝会', 'Kite show') : t('工坊', 'Kitchen')}</button>
      ${run ? `<small>${tandem ? t('做法决定搭档', 'Style picks a partner') : t('做法决定飘带样式', 'Style sets the kite ribbons')}</small>` : ''}
    </div>
  </div>`)

  function ingredients() {
    const rows = []
    for (let n = 0; n < crops.length; n++) {
      const q = stock(n, region)
      const packed = !q && held.size && findGoods([{ n, region }])[0]
      const later = !q && !preview && laterPick(n, region)
      const hint = later ? t(' · 第' + later.step + '步', ' · Step ' + later.step) :
        packed ? t(' · 预留', ' · Held') : preview ? '' : t(' · 种植 ›', ' · Grow ›')
      rows.push(`<button data-fruit-slot="${n}">
        ${goodPic(q || { n, region })}<b>${fruitLabel(region, n)}</b>
        <small>+${sweetness(n)}${q ? (storage.ordinary(q) ? '' : ' ★') : hint}</small>
      </button>`)
    }
    $('chefFruits').innerHTML = rows.join('')
    icons($('chefFruits'))
    for (const b of $('chefFruits').children) b.onclick = () => {
      const n = +b.dataset.fruitSlot
      const q = stock(n, region)
      const at = chosen.findIndex(item => item.n === n && (item.region ?? 0) === region)
      if (at >= 0) {
        if (q || preview) chosen.splice(at, 1)
      } else {
        if (chosen.length === 2) chosen.pop()
        chosen.push(q || sample(n, region))
      }
      update()
      if (!q && !preview) findIngredient(n, null, route, region)
    }
  }

  function update(remember = true) {
    if (remember || draft) {
      const items = chosen.map(q => ({ n: q.n, region: q.region ?? 0, id: q.sample ? null : q.id }))
      bookState.dish = { ticket, style, region, items }
      if (remember) save()
    }
    const sum = chosen.reduce((n, q) => n + sweetness(q.n), 0)
    const value = dish(chosen, style, order)
    const missing = !preview && chosen.find(q => q.sample)
    const special = !preview && chosen.some(q => !storage.ordinary(q))
    $('taste').textContent = t('甜度 ', 'Sweetness ') + (chosen.length ? sum + style : 0) + ' / ' + target
    for (const b of $('chefFruits').children) {
      b.setAttribute('aria-pressed', chosen.some(q => (q.region ?? 0) === region && q.n === +b.dataset.fruitSlot))
    }
    $('chefPair').innerHTML = chosen.map(q =>
      `<button>${q.sample ? fruitLabel(q.region, q.n) : name(q) + ' · ' + num(q.v)} ×</button>`).join('')
    Array.from($('chefPair').children).forEach((b, i) => b.onclick = () => {
      chosen.splice(i, 1)
      update()
    })
    for (const b of $('chefStyles').children) b.setAttribute('aria-pressed', +b.dataset.style === style)
    if (run) paintKites()
    const serve = $('serveDish')
    serve.disabled = !value
    if (preview && value) {
      serve.textContent = t('甜度合适 · 返回风筝会', 'Match ✓ · Back to show')
    } else if (value && missing) {
      serve.textContent = t('寻找', 'Find ') + fruitLabel(missing.region, missing.n) + ' ›'
    } else if (value) {
      serve.textContent = (special ? t('使用特殊水果', 'Serve special fruit') : t('上菜', 'Serve')) +
        ' · +' + num(value) + t(' 金币', ' coins')
    } else if (chosen.length < 2) serve.textContent = t('选择水果 ', 'Pick fruit ') + chosen.length + '/2'
    else if (host != null && !chosen.some(q => (q.region ?? 0) === host)) {
      serve.textContent = t('需要', 'Use fruit from ') + isleName(host) + t('的水果', '')
    } else if (guest != null && !chosen.some(q => (q.region ?? 0) === guest)) {
      serve.textContent = t('需要', 'Use fruit from ') + isleName(guest) + t('的水果', '')
    } else if (Math.abs(target - sum) > 1) {
      serve.textContent = target > sum ? t('换更甜的水果', 'Choose sweeter fruit') : t('换甜度低的水果', 'Choose less sweet fruit')
    } else serve.textContent = t('更换做法', 'Change cooking style')
    serve.onclick = () => {
      if (preview) return showBoard()
      if (missing) return findIngredient(missing.n, null, route, missing.region)
      if (!value || !eventAction('serve', ticket, chosen.map(q => q.id), style, route)) return
      const msg = t('上菜成功 · +', 'Served · +') + num(value) + t(' 金币', ' coins')
      if (run && !islandShows.progress()) return kiteWon(run.turn, msg)
      chime([523, 659, 784])
      if (route != null) contractBoard(route, msg)
      else if (run) showBoard()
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
  ingredients()
  update(false)
}
