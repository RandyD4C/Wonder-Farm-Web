function listWare() {
  if (!P.store.length && grazing)
    return '<div class="order"><b>货架空空</b>喂饱动物，收蛋或挤奶时选择入库。<button class="secondary" onclick="closeModal()">回牧场</button></div>'
  if (!P.store.length)
    return '<div class="order"><b>货架空空</b>点击一株成熟作物，选择「收进仓库」。仓库里的作物不会枯萎。<button class="secondary" onclick="seek(-1)">去田里看看</button></div>'
  let pages = Math.ceil(P.store.length / 6)
  portPage = Math.min(portPage, pages - 1)
  let sort = P.store.slice().reverse()
  return (
    '<div class="row"><b>' +
    labelOf('仓库共有 ' + P.store.length + ' 件货品', P.store.length + (P.store.length === 1 ? ' item' : ' items')) +
    '</b><small>总值 ' +
    num(P.store.reduce((sum, q) => sum + q.v, 0)) +
    '</small></div>' +
    sort
      .slice(portPage * 6, portPage * 6 + 6)
      .map(
        (q) =>
          '<div class="item"><div class="flex">' +
          goodPic(q) +
          '<div>' +
          q.name +
          '<br><small>' +
          (q.n < 6 ? q.mass + ' kg · ' : '') +
          num(q.v) +
          ' 金币</small></div></div><button class="secondary" onclick="sellOne(' +
          q.id +
          ')">出售</button></div>',
      )
      .join('') +
    (pages > 1
      ? '<div class="row"><button ' +
        (!portPage ? 'disabled' : '') +
        ' onclick="portPage--;port(2)">上一页</button>' +
        (portPage + 1) +
        ' / ' +
        pages +
        '<button ' +
        (portPage === pages - 1 ? 'disabled' : '') +
        ' onclick="portPage++;port(2)">下一页</button></div>'
      : '')
  )
}
function sellOne(id) {
  let q = P.store.find((o) => o.id === id)
  if (!q) return
  globalThis.farmCloud?.record('sell', id)
  useGoods([q])
  s.cash += q.v
  ding(784)
  refresh()
  port(2, '出售' + q.name + '，获得 ' + num(q.v) + ' 金币。')
}
function decorate() {
  return (
    charms
      .map(
        ([name, cost, benefit], i) =>
          '<div class="order"><div class="row"><b>' +
          name +
          '</b><span class="tag">' +
          (P.owned[i] ? '已解锁' : cost + ' 枚邮票') +
          '</span></div><p>' +
          benefit +
          '</p><button class="secondary" onclick="build(' +
          i +
          ')" ' +
          (!P.owned[i] && cost > P.stamps ? 'disabled' : '') +
          '>' +
          (P.owned[i]
            ? P.show[i]
              ? '暂时收起'
              : '放回岛上'
            : cost > P.stamps
              ? '还差 ' + (cost - P.stamps) + ' 枚邮票'
              : '解锁并放置') +
          '</button></div>',
      )
      .join('') + '<button class="note-btn" onclick="port(0)">去接订单赚邮票 ›</button>'
  )
}
function build(i) {
  if (P.owned[i]) P.show[i] = !P.show[i]
  else {
    if (P.stamps < charms[i][1]) return
    advance(gameTime())
    globalThis.farmCloud?.record('charm', i)
    P.stamps -= charms[i][1]
    P.owned[i] = P.show[i] = true
  }
  chime([392, 494, 659, 988])
  refresh()
  closeModal()
  note(charms[i][0] + (P.show[i] ? '已放上岛屿！' : '已收起，效果仍生效。'))
}
// One active ingredient trip. Ordinary recipes accept fruit from any
// island. A chef's choice is tied to the island the player tapped.
let kitchenTrip
// While the first ingredient grows, offer a trip to the second one in
// place of the disabled Growing button. Water and harvest keep priority.
function nextDishCrop(crop) {
  const trip = kitchenTrip
  if (!trip || !crop?.wet || crop.g === 1 || trip.n !== crop.n ||
      (trip.region != null && trip.region !== crop.region)) return
  if (trip.recipe != null) {
    const inputs = kitchenInputs(trip.recipe, trip.route)
    const [, a, b] = recipes[trip.recipe]
    const n = trip.n === a ? b : a
    if (inputs && !inputs[trip.n === a ? 1 : 0] && n < 6 && !fruitPlots({ n }).length) return { n }
    return
  }
  const dish = bookState.dish
  if (dish?.ticket !== islandShows.special().ticket) return
  const other = dish.items.find(q => q.id == null && (q.n !== trip.n || q.region !== trip.region))
  if (other && !fruitPlots(other).length) return other
}
function findIngredient(n, recipe, route, region = null) {
  kitchenTrip = { n, recipe, route, region }
  if (n >= 10) {
    ranchLink(n)
    sceneDetails.select()
    return
  }
  if (region == null) {
    const [plot] = fruitPlots({ n })
    region = plot == null ? s.isle : isleOf(plot)
  }
  closeModal()
  const later = laterPick(n, region)
  const hint = later ? labelOf('第' + later.step + '步采摘。先采摘', 'Step ' + later.step + '. Pick ') +
    fruitLabel(later.next.region, later.next.n) + labelOf('，否则要重新种植。', ' first or replant this one.') :
    labelOf('入库后返回工坊。', 'Store this fruit to return to the Kitchen.')
  visitFruit({ n, region }, 0, hint)
}
function ingredientStored(n, region) {
  const trip = kitchenTrip
  if (!trip || trip.n !== n || (trip.region != null && trip.region !== region)) return
  kitchenTrip = null
  if ($('modal').open) return
  const { recipe, route } = trip
  if (recipe == null) {
    if (bookState.dish?.ticket === islandShows.special().ticket) chefOrder(false, route)
    return
  }
  if (route != null) {
    if (!kitchenInputs(recipe, route)) return contractBoard(route)
    return findContractGood({ n: recipe + 6 }, route)
  }
  port(1)
  $('recipe' + (recipe + 6))?.scrollIntoView({ block: 'center' })
}
function port(i = 0, msg = '', route = null) {
  kitchenTrip = null
  if (i !== tab) portPage = 0
  tab = i
  let copy = [
    '收获时选择「收进仓库」。交付优先使用低价货品，奖励包含货值。',
    '每锅消耗图中两份原料，优先使用低价原料。',
    '储存的货物可随时出售、加工或交付。',
    '用邮票布置岛屿，解锁后永久生效，收起也保留加成。',
  ]
  modal(
    '云港商行',
    '<div id="porthead"><div>白兔商队　<small>已交付 ' +
      stampTotal() +
      ' 单</small></div><b>邮票 ' +
      P.stamps +
      '</b></div>' +
      '<div id="tabsPort">' +
      ['订单', '工坊', '仓库', '布置']
        .map(
          (l, j) =>
            '<button class="' + (j === i ? 'active' : '') + '" onclick="port(' + j + ')">' + l + '</button>',
        )
        .join('') +
      '</div>' +
      (i === 0 && s.isle === 0 && !grazing && !inTown ? slingUI.entry() : '') +
      '<p id="report" class="' +
      (msg ? 'notice' : '') +
      '">' +
      (msg || copy[i]) +
      '</p>' +
      (i === 0 ? '<button id="contractDoor" class="secondary" onclick="contractBoard()" data-intl-ignore>' +
        labelOf('岛屿合约', 'Island contracts') + (contracts.offer(s.isle).ready ? ' ✓' : '') + ' ›</button>' : '') +
      (i === 0 ? showDoor() : '') +
      (i === 1 ? chefDoor(route ?? P.pot?.route) : '') +
      (i === 2 ? '<div id="storageActions" data-intl-ignore>' +
        (P.store.length ? '<button class="secondary" onclick="bulkSale()">' + labelOf('批量出售', 'Bulk sell') + '</button>' : '') +
        '<button id="warehouseMarket" class="secondary">' + labelOf('玩家集市 ›', 'Player market ›') + '</button></div>' : '') +
      [requestList, factory, listWare, decorate][i](route) +
      (i === 3 ? repeatMarket() : ''),
  )
  drawGoods($('body'))
  if ($('slingDoor')) slingUI.drawEntry()
  if (i===2) $('warehouseMarket').onclick = () => { closeModal(); playerBazaar.open() }
  portTick()
}
function drawGoods(container) {
  container.querySelectorAll('[data-jar]').forEach(jarPic)
  ranchDrawIcons(container)
  tIcons(container)
}
function portTick() {
  if (!$('modal').open || !$('heatLeft') || !P.pot) return
  if (works()) {
    port(1, '成品已出锅。')
    ding(988)
    return
  }
  let left = P.pot.end - gameTime()
  $('heatLeft').textContent = Math.max(1, Math.ceil(left / 1000)) + ' 秒'
  $('simmer').style.width = Math.min(100, 100 - (left / (P.pot.end - P.pot.start)) * 100) + '%'
  if ($('needle')) $('needle').style.left = clockHand() * 100 + '%'
}
$('airship').onclick = () => port(P.pot ? 1 : 0)
$('keep').onclick = () => {
  if (s.plots[selected]?.g === 1) action(true)
}
function drawPort(t, night) {
  let air = $('balloon').getContext('2d')
  air.clearRect(0, 0, 80, 106)
  air.save()
  if (friendVisit && performance.now() - friendVisit < 1800 && !reduce)
    air.translate(0, -3 * Math.sin((Math.PI * (performance.now() - friendVisit)) / 1800))
  portAir(air, t, night, false)
  air.restore()
}
function exchange(gift) {
  let price = gift === 0 ? 2 : 4
  if (P.stamps < price || (gift === 1 && s.charge === 5)) return
  globalThis.farmCloud?.record('redeem', gift)
  P.stamps -= price
  if (gift === 0) s.bag[5]++
  else s.charge = 5
  refresh()
  chime([659, 784, 1046])
  port(
    3,
    gift === 0
      ? '已兑换' + speciesName(5) + '种子，种子袋里还有 ' + s.bag[5] + ' 颗。'
      : '风铃已充满！回到田里选择幼苗许愿。',
  )
}
function repeatMarket() {
  return (
    '<div class="label-port"><b>商队补给</b> · 可重复兑换</div>' +
    [fruitLabel(s.isle, 5) + labelOf('种子 × 1', ' seed × 1'), '风铃能量补满']
      .map(
        (name, i) =>
          '<div class="item"><div class="flex">' +
          (i ? '<canvas data-icon="bell"></canvas>' : plotIcon(5)) +
          name +
          '</div><button class="secondary" onclick="exchange(' +
          i +
          ')" ' +
          (P.stamps < (i ? 4 : 2) || (i && s.charge >= 5) ? 'disabled' : '') +
          '>' +
          (i && s.charge === 5 ? '已充满' : (i ? 4 : 2) + ' 枚邮票') +
          '</button></div>',
      )
      .join('')
  )
}
