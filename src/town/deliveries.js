const neighbors = [
  ['面包师 · 阿棠', [12, 13, 14], 42],
  ['花店主 · 绵绵', [-1, 1, 0, -1, 4, 3, 2], 56],
  ['旅店主 · 安叔', [10, 11, 15, 14], 70],
]
function tRequest(i) {
  let [name, q, pay] = neighbors[i],
    n = q[T.jobs[i] % q.length],
    item = findGoods([n])[0]
  let bonus = manor.bonus(pay * (1 + tBoost() / 100))
  return { name, n, item, bonus }
}
function tShowOrders(msg = '') {
  tDialog(
    '居民订单',
    (msg ? '<p id="mtNote">' + msg + '</p>' : '') +
      '<div class="topCard">常住居民 ' +
      tPopulation() +
      ' 人　·　奖励加成 ' +
      tBoost() +
      '%' + (manor.rank('trade') ? labelOf(' · 商业 +', ' · Trade +') + 4 * manor.rank('trade') + '%' : '') +
      '<br><small>交付一件指定货物，获得货值、奖金和 2 点经验。优先使用低价货品。</small></div>' +
      neighbors
        .map((_, i) => {
          let { name, n, item, bonus } = tRequest(i)
          return (
            '<div class="townJob"><div class="row"><b>' +
            name +
            '</b><span class="readyLabel">已交付 ' +
            T.jobs[i] +
            ' 单</span></div><div class="row"><div class="flex">' +
            (item ? goodPic(item) : tFood(n)) +
            '<div>' +
            (item ? item.name : tName(n)) +
            ' × 1<br><small>' +
            (item ? '总收入 ' + num(item.v + bonus) : '货值 + ' + bonus) +
            ' 金币</small></div></div><button class="' +
            (item ? 'mainbtn' : 'secondary') +
            '" onclick="' +
            (item ? 'tDeliver(' + i + ')' : 'tGoSource(' + n + ')') +
            '">' +
            (item ? '交付' : '找货源') +
            '</button></div></div>'
          )
        })
        .join(''),
  )
}
function tDeliver(i) {
  let { item, bonus } = tRequest(i)
  if (!item) return tShowOrders()
  globalThis.farmCloud?.record('townOrder', i)
  useGoods([item])
  T.jobs[i]++
  farmClub.gain(25)
  T.xp += 2
  s.cash += item.v + bonus
  chime([523, 659, 988])
  townCommit()
  tShowOrders('订单完成，获得 ' + num(item.v + bonus) + ' 金币、2 点经验。')
}
function tRail(msg = '') {
  let train = T.train
  if (train) {
    let ready = tLeft(train.end) === 0
    tDialog(
      '风铃火车站',
      '<canvas class="trainArt" id="tSketch" width="144" height="92"></canvas><div class="topCard">' +
        (ready
          ? '列车已经进站'
          : '列车运输中 · <span data-trip="' + train.end + '">' + tLeft(train.end) + ' 秒</span>') +
        '<br><small>' +
        train.count +
        ' 件货物 · 第 ' +
        (T.trips + 1) +
        ' 趟运输</small></div><article>带回 ' +
        train.wood +
        ' 份木材、' +
        train.brick +
        ' 块砖和 ' +
        num(train.cash) +
        ' 金币。</article><button class="mainbtn" onclick="' +
        (ready ? 'tUnload()' : 'tWatchTrain()') +
        '">' +
        (ready ? '卸货领建材' : '到站台看看') +
        '</button>',
    )
    townTrain($('tSketch').getContext('2d'), 110, 68, 1, false, false)
    return
  }
  tTrainList = P.store.slice().sort((a, b) => a.v - b.v)
  let n = tTrainList.length
  tDialog(
    '风铃火车站',
    (msg ? '<p id="mtNote">' + msg + '</p>' : '') +
      '<div class="topCard">装运 1～3 件货品 · 往返 25 秒<br><small>' +
      labelOf('每件换回 2 份木材、1 块砖和货值加 ' + manor.freight() + ' 金币。空闲时经过的观光列车不消耗货物。',
        'Each item brings back 2 wood, 1 brick and its value plus ' + manor.freight() + ' coins. Sightseeing trains take no goods.') +
      '</small></div>' +
      (n
        ? '<div id="cargoList">' +
          tTrainList
            .map(
              (q, i) =>
                '<label class="manifest"><div class="flex"><input type="checkbox" value="' +
                q.id +
                '" ' +
                (!i ? 'checked' : '') +
                ' onchange="tManifest()">' +
                goodPic(q) +
                q.name +
                '</div><span>' +
                num(q.v) +
                ' 金币</span></label>',
            )
            .join('') +
          '</div><p id="freight"></p><button class="mainbtn" id="depart" onclick="tDepart()">装车出发</button>'
        : '<article>仓库还没有货物。先收获一份小麦，或把种植园里的果实收进仓库。</article><button class="mainbtn" onclick="tGoSource(12)">前往麦田</button>'),
  )
  if (n) tManifest()
}
function tManifest() {
  let ids = Array.from($('cargoList').querySelectorAll('input:checked'), (el) => +el.value)
  let items = P.store.filter((q) => ids.includes(q.id)),
    n = items.length
  $('cargoList')
    .querySelectorAll('input')
    .forEach((el) => (el.disabled = n >= 3 && !el.checked))
  $('depart').disabled = !n || n > 3
  let cash = items.reduce((v, q) => v + q.v + manor.freight(), 0)
  $('freight').textContent = '木材 ×' + n * 2 + '　砖块 ×' + n + '　金币 +' + num(cash)
  return { items, cash, n }
}
function tDepart() {
  if (T.train || !$('cargoList')) return
  let { items, cash, n } = tManifest()
  if (!n || n > 3) return
  globalThis.farmCloud?.record('depart', items.map(q => q.id))
  useGoods(items)
  let time = tNow()
  T.train = { start: time, end: time + 25000, cash, wood: n * 2, brick: n, count: n }
  tWatchTrain()
  townCommit('列车出发，25 秒后带回建材。')
  chime([330, 440, 660])
}
function tWatchTrain() {
  closeModal()
  tFocus(89)
  tView.z = 0.62
  tView.x = 0
  tView.y = 280
  tPosView()
}
function tUnload() {
  let tr = T.train
  if (!tr || tr.end > tNow()) return
  globalThis.farmCloud?.record('unload')
  s.cash += tr.cash
  T.wood += tr.wood
  T.brick += tr.brick
  T.trips++
  farmClub.gain(40)
  T.train = null
  T.xp += 3
  closeModal()
  townCommit('卸货成功！木材 +' + tr.wood + '，砖块 +' + tr.brick + '，金币 +' + num(tr.cash))
  chime([392, 523, 659, 784])
}
function tDialog(title, html) {
  modal(title, html)
  ranchDrawIcons($('body'))
  $('body').querySelectorAll('[data-jar]').forEach(jarPic)
  tIcons($('body'))
}
function tGuide() {
  tDialog(
    '风铃镇 · 镇志',
    '<div class="topCard">等级 ' +
      tLevel() +
      '　居民 ' +
      tPopulation() +
      ' 人　奖励加成 ' +
      tBoost() +
      '%<br><small>生产 ' +
      T.collected +
      ' 件 · 交付 ' +
      tUnlock() +
      ' 单 · 运输 ' +
      T.trips +
      ' 趟</small></div><article class="townHelp"><b>第一趟火车</b><p>初始麦田已经成熟，点击「收获入库」，再到火车站勾选货物出发。25 秒后点击卸货，建材会存入小镇。</p></article><article><b>生产与订单</b><p>麦田免费播种。磨坊把小麦制成面粉，面包坊使用面粉，乳品坊用牧场牛奶制作奶酪。每件成品入库 +1 经验，居民订单 +2，火车卸货 +3。每 10 经验升一级。</p></article><article><b>自由规划</b><p>点击建造工坊的图标，选中绿地后确认放置。樱花树会自动让位。建筑可免费搬迁或收纳，收纳后可免费再建。生产中仅可搬迁。选择铺路可连续点击修路，点已有的路可移除。铁轨、桥梁、镇公所和车站固定。</p></article><article><b>小镇生活</b><p>每栋住宅增加 5 人和 2% 订单奖金。每座公园增加 5% 奖金，每次升级增加 3%，总加成上限 100%。拖动查看街区，滚轮或双指缩放。点击菱形按钮可回到全岛视角。</p></article>',
  )
}
function tTick() {
  if (!$('modal').open) return
  let el = $('body').querySelector('[data-trip]')
  if (el) {
    let n = tLeft(+el.dataset.trip)
    if (n) el.textContent = n + ' 秒'
    else tRail()
    return
  }
  let needs = false
  $('body')
    .querySelectorAll('[data-left]')
    .forEach((el) => {
      let n = tLeft(+el.dataset.left)
      if (!n) needs = true
      else el.textContent = n + ' 秒'
    })
  if (needs) tOpenWorks()
}
