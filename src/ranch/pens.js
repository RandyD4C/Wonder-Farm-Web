const ranchSpot = [
  [104, 175],
  [173, 193],
  [130, 235],
  [278, 170],
  [365, 192],
  [281, 240],
]
const species = ['母鸡', '奶牛'],
  petNames = ['米粒', '团子', '栗子', '奶糖', '花卷', '芝麻'],
  goods = ['鸡蛋', '牛奶'],
  seconds = [18, 35],
  proceeds = [65, 150],
  ranchPrice = [0, 220, 460, 0, 480, 960]
const animalType = (i) => Number(i >= 3)
const newResident = () => ({ start: 0, end: 0, bond: 0, pet: false })
const barn = (s.barn ??= {
  feed: 8,
  pens: [newResident(), null, null, newResident(), null, null],
  counts: [0, 0],
})
P.jobs[3] ??= 0
P.jobs[4] ??= 0
let sailing = false
let grazing = location.hash === '#ranch',
  spot = 0,
  hoverPen = -1,
  petFx = [],
  cycle = -1
const stateOf = (a) => (!a ? 'empty' : !a.end ? 'hungry' : gameTime() >= a.end ? 'ready' : 'fed')
const bondLv = (a) => Math.min(5, Math.floor(a.bond / 4))
const yieldPrice = (i) => Math.round(proceeds[animalType(i)] * (1 + bondLv(barn.pens[i]) * 0.1))
const penList = (state) => barn.pens.map((a, i) => (stateOf(a) === state ? i : -1)).filter((i) => i >= 0)
const productId = (n) => (n === 9 ? 'pudding' : n === 10 ? 'egg' : 'milk')
const productName = (n) => (n === 9 ? '鲜奶布丁' : goods[n - 10])
function barnPic(id) {
  return '<canvas width="38" height="38" data-ranch="' + id + '"></canvas>'
}
function ranchDrawIcons(container) {
  container.querySelectorAll('canvas[data-ranch]').forEach((cv) => {
    cv.width = cv.height = 38
    ranchIcon(cv.getContext('2d'), 19, 19, cv.dataset.ranch)
  })
}
function ranchManual() {
  modal(
    '牧场手册',
    '<div class="ranchBill flex" data-intl-ignore>' +
      barnPic('egg') +
      labelOf(`母鸡吃 1 份饲料，${ranchSeconds(0)} 秒产 1 枚蛋。<br>奶牛吃 2 份饲料，${ranchSeconds(1)} 秒产 1 瓶奶。`,
        `A hen needs 1 feed to lay an egg in ${ranchSeconds(0)}s.<br>A cow needs 2 feed to give milk in ${ranchSeconds(1)}s.`) +
      '</div><article><b>喂食与照料</b><br>每只动物每轮只需喂一次。进食后可摸摸一次，生产时间缩短四分之一。切换到种植或离开游戏也能继续生产。产物会一直留到收取，收取后才能开始下一轮。</article><article><b>亲密度</b><br>摸摸和收取都会各增加 1 点亲密度。每 4 点升一颗心，下次产物增值 10%，最多加成 50%。</article><article><b>云港商行</b><br>产物可直接出售，或收进仓库。鸡蛋和牛奶可以交给早餐店，也能在工坊做成布丁，交给甜品店。一键收取会全部入库。</article><article><b>扩建畜群</b><br>点击空栏位可添购动物。种植园每收获一株，就能获得 1 份饲料。</article>',
  )
  $('body').insertAdjacentHTML('beforeend', '<article data-intl-ignore>' +
    labelOf('<b>游园会与点心</b><br>每轮进食后可以摸摸加速，或用 1 块点心换双份产物。游园会翻牌配对能赢点心和四叶草。用四叶草领养伙伴，带它出门，每收取 4 份蛋奶就能收到一次回礼。', '<b>Ranch Fair & treats</b><br>After feeding, either pet for speed or spend 1 treat to double this yield. Match pairs at the fair for treats and clovers. Adopt a pal with clovers and bring it along for a gift every 4 products.') + '</article>')
  const rank = ranchRank(), feed = ranchCredit(barn.feedCredit)
  const [egg, milk] = [0, 1].map(type => ranchCredit(barn.yieldCredit?.[type]))
  $('body').insertAdjacentHTML('beforeend', '<article data-intl-ignore>' +
    labelOf(`<b>养殖技能 · Lv.${rank}</b><br>在庄园升级养殖技能，收蛋、挤奶或喂食就能累积奖励。每份增加 1% × 技能等级，点心双份都算。对应进度满 100% 时多收 1 份产物或返还 1 份饲料。<br>鸡蛋 ${egg}% · 牛奶 ${milk}% · 饲料 ${feed}%`,
      `<b>Ranch skill · Lv.${rank}</b><br>Each Ranch rank adds 1% to the matching meter per product collected or feed spent. At 100%, gain one extra product or get one feed back. Both items from treats count.<br>Eggs ${egg}% · Milk ${milk}% · Feed ${feed}%`) + '</article>')
  ranchDrawIcons($('body'))
}
function ranchSwitch(show, change = true, town = false, ocean = false) {
  sceneDetails.close()
  if (change) {
    bookState.scene = ocean ? 'ocean' : town ? 'town' : show ? 'ranch' : 'farm'
    bookState.started = true
  }
  grazing = show
  document.body.classList.toggle('ranchMode', show)
  $('toRanch').setAttribute('aria-pressed', show)
  $('toFarm').setAttribute('aria-pressed', !show && !ocean && !town)
  $('farm').setAttribute(
    'aria-label',
    show
      ? '云朵牧场，点击动物选中，再点一次喂食、摸摸或收进仓库'
      : farmMapLabel(),
  )
  $('toast').className = ''
  hoverPen = -1
  hover = -1
  if (change) {
    try {
      history.replaceState(null, '', '#' + bookState.scene)
    } catch {}
  }
  oceanGame.enter(ocean)
  tSceneMode(town)
  if (show) paintRoster()
  if (change) save()
  ui()
}
function ranchLink(n) {
  closeModal()
  ranchSwitch(true)
  let type = n - 10
  spot =
    ['ready', 'fed', 'hungry']
      .map((st) => penList(st).find((i) => animalType(i) === type))
      .find((i) => i != null) ?? type * 3
  penSelect(spot)
  note('收取' + goods[type] + '时选择入库，就可以交货或加工。')
}
function animalThumb(cv, i, small, t = 0.7) {
  let g = cv.getContext('2d'),
    a = barn.pens[i]
  g.clearRect(0, 0, cv.width, cv.height)
  g.save()
  g.imageSmoothingEnabled = false
  let k = animalType(i) ? (small ? 0.91 : 1.08) : small ? 1.16 : 1.53
  g.translate(cv.width / 2, cv.height - 4)
  g.scale(k, k)
  ranchAnimal(g, 0, 0, animalType(i), t, a ? stateOf(a) : 'hungry', i, animalType(i) ? -1 : 1)
  g.restore()
}
function paintRoster() {
  $('residents').innerHTML = barn.pens
    .map(
      (a, i) =>
        '<button id="animal' +
        i +
        '" onclick="penSelect(' +
        i +
        ')"><canvas width="66" height="48"></canvas>' +
        (a ? petNames[i] : '＋ ' + species[animalType(i)]) +
        '<small id="status' +
        i +
        '"></small></button>',
    )
    .join('')
  barn.pens.forEach((a, i) => animalThumb($('animal' + i).firstChild, i, true))
}
function penSelect(i) {
  spot = i
  cycle = -1
  penUI()
  sceneDetails.reveal($('animalActions'))
  ding(i >= 3 ? 294 : 622, 0.025)
}
function penUI() {
  let ready = penList('ready')
  $('ranchReady').textContent = ready.length || ''
  if (!grazing) return
  pastureUI.status()
  let a = barn.pens[spot],
    type = animalType(spot),
    mode = stateOf(a),
    main = $('animalMain'),
    extra = $('animalExtra'),
    cost = type + 1
  const left = (q) => Math.max(0, Math.ceil((q.end - gameTime()) / 1000))
  if (cycle !== spot) {
    animalThumb($('animalThumb'), spot, false)
    cycle = spot
  }
  $('feedCount').textContent = '饲料 × ' + barn.feed
  $('ranchStats').textContent = '累计收获　鸡蛋 ' + barn.counts[0] + ' 枚　·　牛奶 ' + barn.counts[1] + ' 瓶'
  $('feedAll').disabled = !penList('hungry').length
  $('takeAll').disabled = !ready.length
  $('animalName').textContent = a ? petNames[spot] + ' · ' + species[type] : '添购' + species[type]
  $('affinity').textContent = a ? '♥'.repeat(bondLv(a)) + '♡'.repeat(5 - bondLv(a)) : '空栏位'
  $('produceProgress').style.display = mode === 'fed' ? 'flex' : 'none'
  main.disabled = extra.disabled = false
  main.classList.toggle('ripe', mode === 'ready')
  if (mode === 'empty') {
    $('animalInfo').textContent = '每轮吃 ' + cost + ' 份饲料，' + ranchSeconds(type) + ' 秒生产一次'
    main.textContent = '购买　' + ranchPrice[spot] + ' 金币'
    extra.textContent = '返回'
  } else if (mode === 'hungry') {
    $('animalInfo').textContent =
      ranchSeconds(type) + ' 秒产' + goods[type] + ' · 价值 ' + yieldPrice(spot) + ' 金币'
    main.textContent = '喂食　消耗 ' + cost + ' 份'
    extra.textContent = '手册'
  } else if (mode === 'fed') {
    $('animalInfo').textContent = (type ? '产奶中' : '下蛋中') + ' · 还有 ' + left(a) + ' 秒'
    $('produceProgress').firstElementChild.style.width =
      Math.min(100, (100 * (gameTime() - a.start)) / (a.end - a.start)) + '%'
    main.textContent = a.treat ? labelOf('已喂点心 · 产量 ×2', 'Double yield ×2') :
      a.pet ? '已摸摸 · 生产加速中' : '摸摸 · 加速 25%'
    main.disabled = a.pet || !!a.treat
    extra.textContent = main.disabled ? '手册' : pastureFair.state.snacks ?
      labelOf('点心翻倍', 'Treat ×2') : labelOf('赢点心', 'Win treats')
    extra.title = main.disabled ? '' : labelOf('用 1 块点心让本轮产量翻倍，不能同时摸摸。', '1 treat doubles this yield instead of petting.')
  } else {
    const {count, bonus} = barnYield(spot), price = yieldPrice(spot) * count
    $('animalInfo').textContent = count > 1 ?
      labelOf(goods[type] + ' ×' + count + ' · 价值 ' + price + ' 金币', (type ? 'Milk' : 'Egg') + ' ×' + count + ' · ' + price + ' coins') +
        (bonus ? labelOf('（含技能 +1）', ' (incl. +1)') : '') :
      goods[type] + '准备好了 · 价值 ' + yieldPrice(spot) + ' 金币'
    main.textContent = (type ? '挤奶' : '收蛋') + '入库'
    extra.textContent = '出售'
  }
  barn.pens.forEach((q, i) => {
    let state = stateOf(q),
      el = $('animal' + i)
    el.className = (i === spot ? 'on ' : '') + (q ? '' : 'vacant')
    el.setAttribute('aria-pressed', i === spot)
    $('status' + i).className = state === 'ready' ? 'hasGoods' : ''
    $('status' + i).textContent = !q
      ? ranchPrice[i] + ' 金币'
      : state === 'fed'
        ? left(q) + ' 秒'
        : state === 'hungry'
          ? '等喂食'
          : i >= 3
            ? '可挤奶'
            : '可收蛋'
  })
  if (mode !== 'fed') extra.title = ''
  main.dataset.mode = mode
  extra.dataset.mode = mode
}
