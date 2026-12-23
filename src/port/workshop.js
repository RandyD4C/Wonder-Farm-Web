const quickFee = 80

function kitchenInputs(j, route) {
  const [, a, b] = recipes[j]
  if (route == null) return findGoods([a, b])
  // A contract needs both its named fruit and the jar. Use substitutes for
  // the jar even when the fruit promised for delivery would be cheaper.
  const deal = contracts.offer(route)
  if (!deal?.need.some((q, i) => q.n === j + 6 && !deal.items[i])) return null
  const held = new Set(deal.items.filter(Boolean).map(q => q.id))
  return findGoods([a, b], held)
}
function factory(route = null) {
  if (P.pot) {
    let q = P.pot
    if (works())
      return (
        '<div class="order ready"><div class="flex">' +
        goodPic(q) +
        '<b>' +
        q.name +
        '　熬好啦！</b></div><p>价值 ' +
        num(q.v) +
        ' 金币</p><button class="mainbtn" onclick="bottle()">成品入库</button></div>'
      )
    return (
      '<div class="order"><div class="row"><div class="flex">' +
      goodPic(q) +
      '<b>' +
      q.name +
      '</b></div><span class="tag" id="heatLeft"></span></div><div class="bar"><span id="simmer"></span></div><p id="potHint">' +
      (q.tried
        ? '火候稍偏，等待自然出锅即可。'
        : '在指针划过绿色区时关火，立即出锅，成品增值 20%。每锅有一次机会。') +
      '</p>' +
      (q.tried
        ? ''
        : '<div id="gauge"><div id="needle"></div></div><button class="mainbtn" id="stopFire" onclick="heat()">精准关火</button>') +
      '</div>'
    )
  }
  return (grazing ? [3, 0, 1, 2] : [0, 1, 2, 3])
    .map((j) => {
      const [name, a, b] = recipes[j]
      const sec = islandProjects.cookSeconds(j)
      const items = kitchenInputs(j, route)
      if (!items) return ''
      const yes = items.every(Boolean)
      return (
        '<div class="order" id="recipe' + (6 + j) + '"><div class="row"><div class="flex">' +
        goodPic({ n: 6 + j }) +
        '<b>' +
        name +
        '</b></div><span class="tag">' +
        sec +
        ' 秒</span></div>' +
        inventoryLine([a, b], items) +
        '<small>' +
        (yes ? '成品估值 ' + num(jamPrice(items)) + ' 金币' :
          labelOf('原料总价 +50%，最多加 ' + maxCookingBonus, 'Ingredients +50% (max +' + maxCookingBonus + ')')) +
        '</small><div class="row">' +
        (yes
          ? `<button class="secondary" onclick="brew(${j},${route})">开始熬制</button>
             <button class="note-btn quickCook" data-intl-ignore ${s.cash < quickFee ? 'disabled' : ''}
               onclick="quickCook(${j},${route},[${items.map(q => q.id)}])">${labelOf('快煮 · ' + quickFee + ' 金币', 'Quick · ' + quickFee + ' coins')}</button>`
          : `<button class="note-btn" onclick="findIngredient(${items[0] ? b : a},${j},${route})">找原料 ›</button>`) +
        '</div></div>'
      )
    })
    .join('')
}
const jamPrice = (qs) => jarCoins(qs[0].v + qs[1].v)
// A quick jar is the same standard product as a finished unattended pot.
// Recheck the displayed inputs so a later harvest can't silently replace them.
function instantBatch(j, route, ids, price) {
  if (P.pot || price !== quickFee || s.cash < price || !Array.isArray(ids) || ids.length !== 2) return false
  const items = kitchenInputs(j, route)
  if (!items || items.some((q, i) => !q || q.id !== ids[i])) return false
  useGoods(items)
  s.cash -= price
  P.store.push({ id: P.serial++, name: recipes[j][0], n: j + 6, v: jamPrice(items) })
  return true
}
function quickCook(j, route, ids) {
  const t = labelOf, items = kitchenInputs(j, route)
  const changed = () => port(1, t('原料或库存有变化，请核对。', 'Stock changed. Check your ingredients.'), route)
  if (!items?.every((q, i) => q && q.id === ids[i])) return changed()
  function finish() {
    if (staleBook || olderJournal() || !instantBatch(j, route, ids, quickFee)) return changed()
    globalThis.farmCloud?.record('quickCook', j, route, ids, quickFee)
    bookState.revision++
    chime([523, 784])
    refresh()
    const name = exchangeName({ n: j + 6 }, bookState.language === 'en')
    const msg = t(name + '已入库', name + ' stored') + ' · −' + quickFee + t(' 金币', ' coins')
    if (route != null) return contractBoard(route, msg)
    port(1, msg)
  }
  if (items.every(storage.ordinary)) return finish()
  modal(t('使用特殊原料？', 'Use special ingredients?'),
    '<div data-intl-ignore>' + items.map(q => `<div class="item">${goodPic(q)}
      <b>${exchangeName(exchangeGood(q), bookState.language === 'en')}</b> ${num(q.v)}</div>`).join('') +
    `<div class="row"><button id="keepFruit">${t('取消', 'Cancel')}</button>
      <button class="secondary" id="confirmQuick">${t('快煮 · ', 'Quick cook · ') + quickFee + t(' 金币', ' coins')}</button></div></div>`)
  drawGoods($('body'))
  $('keepFruit').onclick = () => port(1, '', route)
  $('confirmQuick').onclick = finish
}
function startBatch(j, route, start) {
  if (P.pot) return false
  const items = kitchenInputs(j, route)
  if (!items?.every(Boolean)) return false
  const [name] = recipes[j]
  const sec = islandProjects.cookSeconds(j)
  P.pot = { id: P.serial++, name, n: j + 6, v: jamPrice(items), start, end: start + sec * 1000, tried: false }
  if (route != null) P.pot.route = route
  useGoods(items)
  return true
}
function brew(j, route = null) {
  if (!startBatch(j, route, gameTime())) return
  globalThis.farmCloud?.record('brew', j, route)
  refresh()
  chime([392, 523])
  port(1, '小火慢熬中，离开后也会继续。')
}
function clockHand() {
  return 1 - Math.abs(((gameTime() - P.pot.start) % 2600) / 1300 - 1)
}
function heat() {
  if (!P.pot || P.pot.tried || works()) return
  let v = clockHand(),
    perfect = v >= 0.39 && v <= 0.61
  globalThis.farmCloud?.record('heat')
  P.pot.tried = true
  if (perfect) {
    P.pot.end = gameTime()
    P.pot.v = Math.round(P.pot.v * 1.2)
    P.pot.name = '特酿' + P.pot.name
    chime([494, 659, 988])
  }
  refresh()
  port(1, perfect ? '火候刚好！特酿售价提升 20%。' : '没有命中，原料和售价都不会损失。')
}
function bottle() {
  if (!works()) return
  const { id, name, n, v, route } = P.pot
  globalThis.farmCloud?.record('bottle')
  P.store.push({ id, name, n, v })
  P.pot = null
  chime([523, 784])
  refresh()
  if (route != null) return contractBoard(route, labelOf(name + '已入库', exchangeName(exchangeGood({ n, name }), true) + ' stored'))
  port(0, name + '已经入库，可在订单中交付。')
}
