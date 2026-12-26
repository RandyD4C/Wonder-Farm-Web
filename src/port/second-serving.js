function guestLabel(request) {
  const dish = bookState.dish, draft = dish?.tasting
  if (draft?.adapt && dish.ticket === 'show' + islandShows.kites().length) {
    const orchard = draft.lead === 2
    const start = orchard ? request.fruit : chefMenu.note(dish.items[draft.lead])
    const guest = farmMastery.change(request, start, draft.steps[0], orchard)
    if (guest) return labelOf('新要求 · 收尾 ', 'Adapt · Finish on ') + flavorName(guest.goal)
  }
  return labelOf('加餐 · ', 'Second serving · ') + flavorName(request.fruit) + ' → ' + flavorName(request.goal)
}
function servingLabel(request, plate, items, name) {
  const start = items[plate.lead]
  const points = farmMastery.points(request, chefMenu.note(start), plate.adapt)
  if (!plate.adapt && islandShows.progress()?.theme) name = labelOf('留存', 'Keep ') + fruitLabel(start.region ?? 0, start.n)
  return '✓ ' + (name || labelOf('调味', 'Pantry')) + ' · +' + points + ' ★'
}
function plateFruit(fruit, items, held) {
  const used = new Set(held)
  for (const q of items) used.add(q.id)
  return P.store.find(q => q.id === fruit.id && !used.has(q.id)) ||
    findGoods([{ n: fruit.n, region: fruit.region }], used)[0]
}
function plateGoods(items, plate, held) {
  if (!plate?.fruit) return items
  const fruit = plateFruit(plate.fruit, items, held) || { ...plate.fruit, sample: true, v: 0 }
  return [...items, fruit]
}

// Try both routes locally. Only attaching a serving changes the shopping
// list, and the player still confirms the actual goods in the Kitchen.
function secondServing(request, items, held, plate, done) {
  const t = labelOf
  const { toppings, follow, points } = farmMastery
  const names = t(['青柠薄荷', '薄荷奶油', '茉莉茶', '柠檬酱', '玫瑰果冻', '玫瑰奶油'],
    ['Mint & lime', 'Mint cream', 'Jasmine tea', 'Lemon curd', 'Rose jelly', 'Rose cream'])
  const run = islandShows.progress()
  const options = []
  for (const region of s.zones.keys()) {
    if (!s.zones[region]) continue
    for (let n = 0; n < crops.length; n++) {
      const fruit = { n, region }
      if (chefMenu.note(fruit) !== request.fruit) continue
      const q = plateFruit(fruit, items, held)
      if (!q && n === 5) continue
      const i = run.picks.findIndex((p, i) => i >= run.picked && p.n === n && p.region === region)
      const [plot] = fruitPlots(fruit)
      const status = q ? (storage.ordinary(q) ? '' : '★ ') + num(q.v) :
        i >= 0 ? t('第 ' + (i+1) + ' 步', 'Step ' + (i+1)) :
        plot == null ? t('种植', 'Grow') : s.plots[plot].g === 1 ? t('成熟', 'Ready') : t('生长中', 'Growing')
      options.push({ n, region, id: q?.id ?? null, v: q?.v, status, rank: q ? 0 : i >= 0 ? 1 : plot == null ? 3 : 2 })
    }
  }
  options.sort((a, b) => a.rank - b.rank)
  const draft = bookState.dish.tasting || plate
  const initial = options.find(q => q.region === draft?.fruit?.region && q.n === draft.fruit.n)
  let fruit = initial || options[0]
  let lead = draft?.lead ?? 0, steps = draft?.steps.slice() || []
  let adapt = draft?.adapt ?? false
  let other = draft?.other?.slice() || steps.slice(0, 1)

  function choice() {
    const result = { lead, steps: steps.slice() }
    if (adapt) result.adapt = true
    if (lead === 2) result.fruit = { n: fruit.n, region: fruit.region, id: fruit.id }
    return result
  }
  function draw(remember = true) {
    if (remember) {
      // The draft resumes both experiments. Only the attached plate can
      // reserve a fruit or be submitted for a reward.
      bookState.dish.tasting = { ...choice(), other: other.slice() }
      save()
    }
    const orchard = lead === 2
    const base = orchard ? fruit : items[lead]
    const start = chefMenu.note(base)
    const guest = steps.length && farmMastery.change(request, start, steps[0], orchard)
    const order = adapt ? guest : request
    const trail = [start]
    for (const step of steps) trail.push(follow(order, trail.at(-1), [step]))
    const current = trail.at(-1)
    const count = (orchard ? 2 : 3) + Number(adapt)
    const left = count - steps.length
    const needsTopping = adapt && guest.required != null && !steps.includes(guest.required)
    const won = !left && current === order.goal && !needsTopping
    const bases = orchard ? options : items
    const preference = guest && (guest.absent != null ?
      t('不用', 'Skip ') + names[guest.absent] : t('加入', 'Use ') + names[guest.required])
    const matches = items.some(item => chefMenu.note(item) === request.fruit)
    function hint() {
      if (run.theme && guest) {
        const fruit = fruitLabel(base.region ?? 0, base.n)
        const price = base.v ? num(base.v) + t(' 金币', ' coins') : t('货值', 'its resale value')
        return t('保持原味可留存' + fruit + '。接受新要求将消耗它，获得' + price + '。',
          'Keep saves the ' + fruit + '. Adapt uses it for ' + price + '.')
      }
      if (adapt) return preference + t('，收尾风味 ', '. Finish on ') + flavorName(guest.goal) + t('。', '.')
      const flavor = flavorName(request.fruit)
      if (orchard) return run.theme ? t('另选一份' + flavor + '水果。', 'Choose an extra ' + flavor + ' fruit.') :
        t('另用一份' + flavor + '水果，返还货值。', 'Add a ' + flavor + ' fruit for its resale value.')
      return matches ? t('用主菜水果。以' + flavor + '起步得 2 ★。', 'Start on ' + flavor + ' for 2 ★. No extra fruit needed.') :
        t('主菜没有' + flavor + '水果。两种起步均为 1 ★。', 'No ' + flavor + ' fruit in this dish. Either start earns 1 ★.')
    }
    const tiles = toppings.map((_, slot) => {
      if (slot === request.absent) return ''
      // The new topping takes the first (already spent) tile's place.
      const i = adapt && slot === steps[0] ? request.absent : slot
      const [a, b] = toppings[i]
      if (i === order.absent) return `<button disabled class="unwanted">${names[i]}<small>${t('不要', 'Skip')}</small></button>`
      const used = steps.indexOf(i)
      const next = follow(order, current, [i])
      const label = used >= 0 ? flavorName(trail[used]) + ' → ' + flavorName(trail[used + 1]) :
        next ? flavorName(current) + ' → ' + flavorName(next) : flavorName(a) + ' ↔ ' + flavorName(b)
      return `<button data-topping="${i}" ${needsTopping && i === guest.required ? 'class="requested"' : ''} ${used !== -1 || !left || !next ? 'disabled' : ''}>
        ${used !== -1 ? '✓ ' : ''}${names[i]}<small>${label}</small></button>`
    }).join('')
    const path = Array.from({ length: count + 1 }, (_, i) => {
      const note = trail[i]
      const target = i === count
      return `<b class="${note ? 'filled' : ''} ${target ? 'goal' : ''}">${note ? flavorName(note) :
        target ? flavorName(order.goal) : '?'}</b>`
    }).join('<span>›</span>')
    modal(t('加餐', 'Second serving'), `<div class="showBoard guestBoard" data-intl-ignore>
      <div class="guestRoutes">
        <button id="pantryRoute" aria-pressed="${!orchard}">${t('调味', 'Pantry')} · ${matches ? '1–2' : 1} ★</button>
        <button id="orchardRoute" aria-pressed="${orchard}">${t('鲜果', 'Orchard')} · 2 ★</button>
      </div>
      <p>${hint()}</p>
      <div class="guestBases ${orchard ? 'orchard' : ''}">
        ${bases.map((q, i) => `<button data-base="${i}" aria-pressed="${q === base}">${goodPic(q)}
          <span>${fruitLabel(q.region ?? 0, q.n)}<small>${orchard ? q.status :
            flavorName(chefMenu.note(q)) + ' · ' + points(request, chefMenu.note(q)) + ' ★'}</small></span>
        </button>`).join('')}
      </div>
      <div class="guestSteps">
        ${guest ? `<div class="guestRoutes changeRequest" aria-live="polite">
          <button id="keepGuest" aria-pressed="${!adapt}">${t('保持原味', 'Keep')} · ${points(request, start)} ★
            <small>${t('收尾 ', 'Finish ') + flavorName(request.goal)}</small></button>
          <button id="adaptGuest" aria-pressed="${adapt}">${t('接受新要求', 'Adapt')} · ${points(request, start, true)} ★
            <small>${preference} · ${flavorName(guest.goal)}</small></button>
        </div>` : `<p>${t('接力搭配 ' + count + ' 种不同配料。', 'Link ' + count + ' different toppings by flavor.')}</p>`}
        <div class="flavorTrail" role="status">${path}</div>
        <div class="toppingRow">${tiles}
          <button id="undoTopping" ${steps.length ? '' : 'disabled'}>↶ ${t('撤销', 'Undo')}</button></div>
      </div>
      <button id="addPlate" class="mainbtn" ${won ? '' : 'disabled'}>${won ?
        t('加入甜品 · +', 'Add to dish · +') + points(request, start, adapt) + ' ★' :
        !left && needsTopping ? t('撤销 · 缺少', 'Undo · Need ') + names[guest.required] :
        (left ? t('还剩 ' + left + ' 步 · ', left + ' left · ') : t('撤销重试 · ', 'Undo · ')) +
          t('收尾风味 ', 'Finish on ') + flavorName(order.goal)}</button>
      <div class="row">
        <button id="backDish">‹ ${t('主菜', 'Back to dish')}</button>
        ${plate ? `<button id="removePlate">${t('取消加餐', 'Remove serving')}</button>` : ''}
      </div>
    </div>`)
    function changeBase(index) {
      if (lead === index) return
      lead = index
      steps = []
      other = []
      adapt = false
      draw()
    }
    function swap() {
      const current = steps
      steps = other
      other = current
      adapt = !adapt
      draw()
    }
    if (guest) {
      $('keepGuest').onclick = () => { if (adapt) swap() }
      $('adaptGuest').onclick = () => { if (!adapt) swap() }
    }
    $('pantryRoute').onclick = () => { if (orchard) changeBase(0) }
    $('orchardRoute').onclick = () => changeBase(2)
    for (const b of $('body').querySelectorAll('[data-base]')) b.onclick = () => {
      if (!orchard) return changeBase(+b.dataset.base)
      fruit = options[+b.dataset.base]
      draw()
    }
    for (const b of $('body').querySelectorAll('[data-topping]')) b.onclick = () => {
      steps.push(+b.dataset.topping)
      if (steps.length === 1) other = steps.slice()
      ding(392 + steps.length * 90)
      draw()
    }
    $('undoTopping').onclick = () => {
      steps.pop()
      if (!steps.length) adapt = false
      draw()
    }
    $('backDish').onclick = () => done(plate)
    if ($('removePlate')) $('removePlate').onclick = () => done(null)
    $('addPlate').onclick = () => done(choice())
  }
  draw(false)
}
