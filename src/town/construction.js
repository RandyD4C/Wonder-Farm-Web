function tMarkup(id, str) {
  let el = $(id)
  if (el._text !== str) {
    el._text = str
    el.innerHTML = str
  }
}
function tOp(id, text, main = true, off = false) {
  return (
    '<button id="' +
    id +
    '" class="' +
    (main ? 'mainbtn' : 'secondary') +
    '" ' +
    (off ? 'disabled' : '') +
    '>' +
    text +
    '</button>'
  )
}
function tCatalog() {
  let cache = JSON.stringify([tChoice, T.stock, tMove])
  if (cache === tCatalogKey) return
  tCatalogKey = cache
  $('catalog').innerHTML = Object.keys(townKinds)
    .slice(0, 6)
    .map(
      (k) =>
        '<button data-kind="' +
        k +
        '" class="' +
        (tChoice === k && tMove < 0 ? 'on' : '') +
        '" onclick="tPick(\'' +
        k +
        '\')"><canvas width="80" height="74"></canvas>' +
        townKinds[k][0] +
        '<small class="' +
        (tStock(k) ? 'gift' : '') +
        '">' +
        (tStock(k) ? (k === 'home' && !T.built ? '赠送 1 栋' : tPrice(k)) : tPrice(k)) +
        '</small></button>',
    )
    .join('')
  $('catalog')
    .querySelectorAll('button')
    .forEach((el) => tThumb(el.firstChild, el.dataset.kind))
}
function tPosView() {
  tView.x = Math.max(-460, Math.min(460, tView.x))
  tView.y = Math.max(-10, Math.min(480, tView.y))
  const zoom = Math.round((tView.z / 0.5) * 100) + '%'
  if ($('zoomText').textContent !== zoom) $('zoomText').textContent = zoom
}
function tFocus(i) {
  if ($('modal').open) closeModal()
  tReset()
  tSel = i
  let [x, y] = tPoint(i)
  tView.x = x
  tView.y = y - 12
  tView.z = Math.max(0.8, tView.z)
  tPosView()
  gameMap.remember()
  townUI()
}
function tPick(k, move = -1) {
  if (!inTown) ranchSwitch(false, true, true)
  if (tChoice === k && tMove === move) {
    tReset()
    townUI()
    return
  }
  let start = tSel
  tReset()
  tChoice = k
  tMove = move
  if (tEmpty(start) && k !== 'road') tCandidate = start
  if (tCandidate < 0) sceneDetails.close()
  townUI()
  if (sceneDetails.open()) $('detailPanels').scrollTop = 0
  ding(494, 0.02)
}
function tBuild() {
  let k = tChoice,
    i = tCandidate
  if (!k || !tEmpty(i)) return note('请先点一块高亮的空地。')
  let [name, g, m, b] = townKinds[k]
  if (tMove >= 0) {
    if (T.grid[tMove]?.k !== k) return
    T.grid[i] = T.grid[tMove]
    T.grid[tMove] = null
  } else {
    if (tStock(k) > 0) T.stock[k]--
    else {
      if (s.cash < g || T.wood < m || T.brick < b) return note('材料或金币不足。发车运货能换回金币和建材。')
      s.cash -= g
      T.wood -= m
      T.brick -= b
    }
    T.grid[i] = { k }
    T.built++
  }
  globalThis.farmCloud?.record('build', i, k, tMove)
  tSel = i
  tFlash(i)
  tReset()
  townCommit(name + '已放置。')
  chime([392, 494, 659])
}
function tPack() {
  let b = T.grid[tSel]
  if (!b || b.run || !['home', 'wheat', 'mill', 'bakery', 'dairy', 'park'].includes(b.k)) return
  globalThis.farmCloud?.record('pack', tSel)
  T.stock[b.k] = tStock(b.k) + 1
  T.grid[tSel] = null
  tReset()
  townCommit('已收纳，重新放置不消耗建材。')
}
function tPaintRoad(i) {
  if (i < 0 || isWater(i) || isRail(i) || (!tEmpty(i) && T.grid[i]?.k !== 'road'))
    return note('只能在绿地上铺路，铁路和桥梁固定。')
  globalThis.farmCloud?.record('road', i)
  T.grid[i] = T.grid[i]?.k === 'road' ? null : { k: 'road' }
  pathState = null
  roadTiles.clear()
  tSel = i
  tFlash(i)
  townCommit()
  ding(374, 0.016)
}
function tCap(k) {
  return ['home', 'wheat', 'mill', 'bakery', 'dairy', 'park'].includes(k)
}
function tTap(i) {
  if (i < 0) {
    sceneDetails.close()
    if (tChoice) {
      tCandidate = -1
      townUI()
      note('请选择岛上的绿地。')
    }
    return
  }
  if (tChoice === 'road') {
    tPaintRoad(i)
    return
  }
  if (tChoice) {
    if (tEmpty(i)) {
      tCandidate = i
      tSel = i
      toast.className = ''
      townUI()
      sceneDetails.select()
      ding(449, 0.025)
    } else {
      tCandidate = -1
      sceneDetails.close()
      townUI()
      note('这里已有建筑或水道，请换一块绿地。')
    }
    return
  }
  if (isRail(i)) {
    sceneDetails.close()
    tSel = 89
    townUI()
    return tRail()
  }
  tSel = i
  townUI()
  if (tEmpty(i) || isWater(i) || T.grid[i]?.k === 'road') sceneDetails.close()
  else sceneDetails.select()
  ding(394, 0.02)
}
function tSelection() {
  let b = T.grid[tSel],
    k = b?.k,
    r = tPlan(tSel),
    label = '',
    subtitle = '',
    buttons = '',
    glyph = k,
    focus = () => {}
  if (tChoice) {
    let [name, coin, wood, br] = townKinds[tChoice]
    label = (tMove >= 0 ? '搬迁' : '建造') + ' · ' + name
    glyph = tChoice
    subtitle =
      tMove >= 0
        ? '免费搬迁，原有生产进度会保留。'
        : tStock(tChoice)
          ? '已收纳，放置时不消耗金币和材料。'
          : coin + ' 金币 · 木材 ' + wood + ' · 砖块 ' + br
    if (tChoice === 'road') {
      label = '铺设石板路'
      subtitle = '点绿地铺路，点已有道路移除。免费，可连续操作。'
    }
    if (tChoice !== 'road')
      buttons = tOp(
        'tConfirm',
        tCandidate < 0 ? '请选择绿地' : tMove >= 0 ? '确认搬迁' : '确认建造',
        true,
        tCandidate < 0,
      )
    buttons += tOp('tCancel', tChoice === 'road' ? '完成' : '取消', false)
  } else if (k === 'ruin') {
    glyph = b.building.k
    label = townKinds[glyph][0] + labelOf(' · 废墟', ' · Ruins')
    subtitle = labelOf('半价重建，无需建材。', 'Rebuild at half price without materials.')
    const price = invasion.cost(b)
    buttons = tOp('tRebuild', labelOf('重建 · ', 'Rebuild · ') + price + labelOf(' 金币', ' coins'), true, s.cash < price)
  } else if (tEmpty(tSel)) {
    label = '可建造的绿地'
    glyph = 'tree'
    subtitle = '选一个建筑，确认后就能放在这里。'
    buttons = tOp('tStart', '建造住宅') + tOp('tRoadNow', '铺路', false)
  } else if (isWater(tSel) || k === 'road') {
    label = isWater(tSel) ? '风铃河' : '石板路'
    glyph = 'road'
    subtitle = isWater(tSel) ? '两岸由石桥相连，铁路桥可供火车通过。' : townKinds.road[4]
    buttons = tOp('tRoadNow', '铺设道路')
  } else if (k) {
    label = townKinds[k][0]
    subtitle = townKinds[k][4]
    if (r) {
      let missing = r.input !== null && !r.mat
      if (b.run) {
        subtitle = tReady(b)
          ? tName(r.out) + '已完成 · 价值 ' + num(b.run.v) + ' 金币'
          : tName(r.out) + '制作中 · ' + tLeft(b.run.end) + ' 秒后完成'
        buttons = tOp('tOperate', tReady(b) ? '收获入库' : '生产中', true, !tReady(b))
      } else {
        subtitle =
          (r.input === null ? '免费播种' : (missing ? '缺少' : '消耗') + tName(r.input) + ' × 1') +
          ' · ' +
          r.dur +
          ' 秒产出' +
          tName(r.out)
        buttons = tOp('tOperate', r.input === null ? '播种小麦' : missing ? '找原料' : '开始生产')
      }
    } else if (k === 'station') {
      buttons = tOp('tOpenRail', !T.train ? '装车出发' : tLeft(T.train.end) ? '查看运输' : '卸货领建材')
    } else buttons = tOp('tOrderNow', '居民订单')
    if (tCap(k)) {
      buttons += tOp('tRelocate', '搬迁', false)
      if (!b.run) buttons += tOp('tPutAway', '收纳', false)
    }
  }
  let memo = [label, subtitle, buttons, tSel, glyph, tMove].join(':')
  if (tOld === memo) return
  tOld = memo
  $('townLabel').textContent = label
  $('townDetail').textContent = subtitle
  tThumb($('nowThumb'), glyph)
  $('nowOps').innerHTML = buttons
  let bind = (id, fun) => {
    if ($(id)) $(id).onclick = fun
  }
  bind('tConfirm', tBuild)
  bind('tRebuild', () => invasion.rebuild(tSel))
  bind('tCancel', () => {
    tReset()
    townUI()
  })
  bind('tRelocate', () => tPick(k, tSel))
  bind('tPutAway', tPack)
  bind('tStart', () => tPick('home'))
  bind('tRoadNow', () => tPick('road'))
  bind('tOpenRail', () => tRail())
  bind('tOrderNow', () => tShowOrders())
  bind('tOperate', () => {
    let plan = tPlan(tSel)
    if (!plan) return
    if (!plan.run && plan.input !== null && !plan.mat) return tGoSource(plan.input)
    let msg = tWork(tSel)
    townCommit(msg)
  })
}
function townUI() {
  let n = tTiles.filter((i) => tReady(T.grid[i])).length,
    ready = T.train && tLeft(T.train.end) === 0
  $('townCount').textContent = n + (ready ? 1 : 0) || ''
  if (!inTown) return
  $('townTitle').textContent = '风铃镇 Lv.' + tLevel()
  $('townPopulation').textContent = tPopulation() + ' 位居民 · 奖金 +' + tBoost() + '%'
  $('townExp').textContent = '经验 ' + (T.xp % 10) + '/10'
  $('townXPBar').style.width = (T.xp % 10) * 10 + '%'
  $('woodAmt').textContent = num(T.wood)
  $('brickAmt').textContent = num(T.brick)
  $('townWorks').classList.toggle('hasAlert', n > 0)
  $('townRail').classList.toggle('hasAlert', !!ready)
  $('townOrders').classList.toggle(
    'hasAlert',
    neighbors.some((_, i) => !!tRequest(i).item),
  )
  $('townRoad').classList.toggle('toolActive', tChoice === 'road')
  let task = T.train
    ? ready
      ? '列车到站 · 点击卸货'
      : '列车运输中 · ' + tLeft(T.train.end) + ' 秒后到站'
    : T.trips === 0
      ? P.store.length
        ? '首趟列车 · 选择货物出发'
        : '收获小麦，装上首趟列车'
      : !T.built
        ? '新家落成 · 放置一栋住宅'
        : !tUnlock()
          ? '开始第一笔居民订单'
          : n
            ? n + ' 件产品可入库'
            : '查看居民订单 · 已交付 ' + tUnlock() + ' 单'
  const damage = invasion.ruins().length
  if (damage) task = labelOf('待重建建筑 · ', 'Find ruins · ') + damage
  tMarkup('townHint', task + '<span>›</span>')
  $('townMsg').textContent =
    tChoice === 'road'
      ? '点选铺路 · 再点移除'
      : tChoice
        ? tCandidate < 0
          ? '点击绿地选择位置'
          : '位置已选 · 请确认'
        : '拖动地图 · 滚轮或双指缩放'
  tCatalog()
  tSelection()
}
function tSceneMode(show) {
  inTown = show
  document.body.classList.toggle('inTown', show)
  $('toTown').setAttribute('aria-pressed', show)
  if (show) {
    $('toFarm').setAttribute('aria-pressed', false)
    $('farm').setAttribute('aria-label', '风铃镇地图，可拖动缩放，点击建筑管理')
  }
  let w = show ? 960 : 480
  if (C.width !== w) {
    C.width = w
    C.height = show ? 760 : 380
    c.imageSmoothingEnabled = false
  }
  tReset()
  gameMap.refresh()
  document.querySelector('.mast h1').textContent = show ? '云海小镇' : '奇迹庄园'
}
