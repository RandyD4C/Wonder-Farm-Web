function factory() {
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
        ' 金币，入库后可交给' +
        (q.n === 9 ? '甜品铺' : '云上茶会') +
        '。</p><button class="mainbtn" onclick="bottle()">成品入库</button></div>'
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
      let [name, a, b, sec] = recipes[j]
      let items = findGoods([a, b]),
        yes = items.every(Boolean)
      return (
        '<div class="order"><div class="row"><div class="flex">' +
        goodPic({ n: 6 + j }) +
        '<b>' +
        name +
        '</b></div><span class="tag">' +
        sec +
        ' 秒</span></div>' +
        inventoryLine([a, b], items) +
        '<div class="row"><small>' +
        (yes ? '成品估值 ' + num(jamPrice(items)) + ' 金币' : '原料总价 × 1.5') +
        '</small>' +
        (yes
          ? '<button class="secondary" onclick="brew(' + j + ')">开始熬制</button>'
          : '<button class="note-btn" onclick="seek(' + (items[0] ? b : a) + ')">找原料 ›</button>') +
        '</div></div>'
      )
    })
    .join('')
}
const jamPrice = (qs) => Math.round((qs[0].v + qs[1].v) * 1.5)
function brew(j) {
  if (P.pot) return
  let [name, a, b, sec] = recipes[j],
    items = findGoods([a, b])
  if (!items.every(Boolean)) return
  let t = gameTime()
  globalThis.farmCloud?.record('brew', j)
  P.pot = { id: P.serial++, name, n: j + 6, v: jamPrice(items), start: t, end: t + sec * 1000, tried: false }
  useGoods(items)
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
  let { id, name, n, v } = P.pot
  globalThis.farmCloud?.record('bottle')
  P.store.push({ id, name, n, v })
  P.pot = null
  chime([523, 784])
  refresh()
  port(0, name + '已经入库，可在订单中交付。')
}
