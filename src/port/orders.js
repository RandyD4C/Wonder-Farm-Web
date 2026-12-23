const P = (s.port ??= {
  store: [],
  jobs: [0, 0, 0],
  stamps: 0,
  owned: [false, false, false],
  show: [false, false, false],
  pot: null,
  serial: 1,
  harvests: 0,
})
const recipes = [
  ['日落蜜酱', 0, 2, 12, '#e88127'],
  ['桃莓果酱', 1, 4, 18, '#e73d68'],
  ['星河果酱', 3, 5, 24, '#8261d8'],
  ['鲜奶布丁', 10, 11, 16, '#ffcb74'],
]
const charms = [
  ['丰收风车', 3, '作物生长速度提升 15%'],
  ['暖夜灯串', 5, '每张订单多赚 80 金币'],
  ['紫晶拱门', 8, '每三次收获多充一格风铃'],
]
const tradePairs = [
  [0, 1],
  [2, 4],
  [3, 0],
  [1, 2],
  [3, 4],
  [5, 0],
]
let tab = -1,
  portPage = 0,
  readyPort = false,
  friendVisit = 0
const works = () => P.pot && gameTime() >= P.pot.end
const stampTotal = () => P.jobs.concat(P.contracts ?? []).reduce((a, b) => a + b, P.festivalSteps ?? 0)
const travel = () => (P.owned[0] ? 1.15 : 1) * (1 + manor.rank('plant') * .02)
function stash(p) {
  P.store.push({
    id: P.serial++,
    n: p.n,
    k: p.kind,
    region: p.region,
    v: p.value,
    name: nameOf(p),
    mass: p.w,
    mods: p.mods.slice(),
    ...(p.mutation != null ? { mutation: p.mutation } : {}),
  })
}
function goodPic(q) {
  if (q.n >= 12) return tFood(q.n)
  if (q.n >= 9) return barnPic(productId(q.n))
  return q.n >= 6
    ? '<canvas width="40" height="40" data-jar="' + (q.n - 6) + '"></canvas>'
    : plotIcon(q.n, q.k, q.region || 0, q.mutation)
}
function jarPic(canvas) {
  let g = canvas.getContext('2d'),
    u = +canvas.dataset.jar,
    tone = recipes[u][4]
  let pix = (x, y, w, h, col) => {
    g.fillStyle = col
    g.fillRect(x, y, w, h)
  }
  pix(9, 9, 22, 27, '#492435')
  pix(7, 13, 26, 20, '#492435')
  pix(9, 14, 22, 17, '#fffbce')
  pix(11, 10, 18, 24, '#ffd796')
  pix(10, 15, 20, 16, tone)
  pix(12, 30, 16, 3, tone)
  pix(7, 5, 26, 8, '#632b3d')
  pix(9, 4, 22, 7, '#742d36')
  pix(10, 5, 20, 2, '#ffecac')
  for (let k = 0; k < 5; k++) {
    pix(9 + k * 5, 7, 3, 5, k % 2 ? '#f45b55' : '#ffe1a1')
  }
  pix(12, 16, 2, 6, '#fffdc3')
  pix(13, 20, 14, 8, '#ffefc1')
  pix(15, 18, 10, 12, '#ffefc1')
  pix(19, 20, 2, 8, tone)
  pix(16, 23, 8, 2, tone)
  pix(18, 22, 4, 4, tone)
}
const requirements = (i) =>
  i === 3
    ? [10, 11]
    : i === 4
      ? [9]
      : i === 0
        ? [-1]
        : i === 1
          ? tradePairs[P.jobs[1] % tradePairs.length]
          : [-2]
function findGoods(ids, used = new Set()) {
  return ids.map((need) => {
    const n = typeof need === 'number' ? need : need.n
    let q = null
    for (let a of P.store)
      if (
        !used.has(a.id) &&
        (need.id == null || a.id === need.id) &&
        (need.region == null || (a.region ?? 0) === need.region) &&
        (n === -1 ? a.n < 6 : n === -2 ? a.n >= 6 && a.n < 9 : a.n === n) &&
        (!q || a.v < q.v)
      )
        q = a
    if (q) used.add(q.id)
    return q
  })
}
const portBonus = base => manor.bonus(base) + (P.owned[1] ? 80 : 0)
const portStamps = base => base + Number(manor.level() >= 15)
function acceptOrder(i) {
  let need = requirements(i),
    items = findGoods(need),
    ready = items.every(Boolean),
    reward = portBonus([25, 110, 210, 90, 180][i]),
    marks = portStamps([1, 3, 5, 2, 4][i])
  return { need, items, ready, reward, marks, total: items.reduce((sum, q) => sum + (q?.v || 0), reward) }
}
function portBadge() {
  let readyJobs = [0, 1, 2, 3, 4].filter((i) => acceptOrder(i).ready).length,
    done = works()
  let text = done
    ? '工坊出锅'
    : P.pot
      ? '熬制 ' + Math.ceil((P.pot.end - gameTime()) / 1000) + 's'
      : '云港商行'
  readyPort = !!(readyJobs || done)
  $('airship').classList.toggle('ready', readyPort)
  $('airLabel').textContent = text
  $('airMark').hidden = !readyPort
  $('airMark').textContent = done ? '!' : readyJobs
}
function inventoryLine(need, items) {
  return (
    '<div class="portGoods">' +
    need
      .map((n, i) => {
        let q = items[i]
        if (!q && n >= 9)
          return '<span class="ingredient need">' + goodPic({ n }) + '缺' + productName(n) + '</span>'
        if (!q)
          return (
            '<span class="ingredient need">' +
            (n === -2 ? goodPic({ n: 6 }) : plotIcon(Math.max(n, 0))) +
            '缺' +
            (n === -1 ? '任一鲜果' : n === -2 ? '任一果酱' : speciesName(n)) +
            '</span>'
          )
        return '<span class="ingredient ok">' + goodPic(q) + q.name + ' ✓</span>'
      })
      .join('') +
    '</div>'
  )
}
function requestList() {
  return (grazing ? [3, 4, 0, 1, 2] : [0, 1, 2, 3, 4])
    .map((i) => {
      let { need, items, ready, reward, marks, total } = acceptOrder(i)
      return (
        '<div class="order ' +
        (ready ? 'ready' : '') +
        '"><div class="row"><b>' +
        [
          '早餐铺 · 任意鲜果',
          '野餐篮 · 双果拼盘',
          '云上茶会 · 任意果酱',
          '牧场早餐 · 鸡蛋配牛奶',
          '甜品铺 · 鲜奶布丁',
        ][i] +
        '</b><span class="tag">邮票 +' +
        marks +
        '</span></div>' +
        inventoryLine(need, items) +
        '<div class="row"><small>' +
        (ready ? '总收入 ' + num(total) + ' 金币' : '货值 + ' + reward + ' 金币') +
        '</small>' +
        (ready
          ? '<button class="secondary" onclick="deliver(' + i + ')">交付</button>'
          : i === 3
            ? '<button class="note-btn" onclick="ranchLink(' + (items[0] ? 11 : 10) + ')">去牧场 ›</button>'
            : i === 4
              ? '<button class="note-btn" onclick="port(1)">做布丁 ›</button>'
              : i === 2
                ? '<button class="note-btn" onclick="port(1)">去熬酱 ›</button>'
                : '<button class="note-btn" onclick="seek(' +
                  need.find((n, j) => !items[j]) +
                  ')">去找鲜果 ›</button>') +
        '</div></div>'
      )
    })
    .join('')
}
function seek(n) {
  if (n >= 10) return ranchLink(n)
  if (grazing || inTown || sailing) ranchSwitch(false)
  closeModal()
  let i = order.slice(0, s.land).find((j) => s.plots[j]?.g === 1 && (n === -1 || s.plots[j].n === n))
  if (i !== undefined) {
    enterFields(isleOf(i), i)
    ui()
    note('已选中可交付的果实，点击「收进仓库」。')
    return
  }
  pickSeed(n === -1 ? 0 : n)
  if (!$('modal').open) note('种下' + speciesName(seed) + '，成熟后选择「收进仓库」。')
}
function useGoods(items) {
  let ids = new Set(items.map((q) => q.id))
  P.store = P.store.filter((q) => !ids.has(q.id))
}
const storage = {
  // Leave crafted goods and special fruit for an explicit choice. Older produce
  // without weather metadata is also left out of an automatic selection.
  ordinary(q) {
    return (q.n >= 10 && q.n <= 12) || (q.n < 5 && q.k === 0 && q.mutation == null && q.mods?.length === 0)
  },
  quote(chosen, ingredients = []) {
    // Secure hand-picked items first, then regional fruit, then substitutes.
    const priority = q => q.id != null ? 2 : q.region != null ? 1 : 0
    const need = [...ingredients].sort((a, b) => priority(b) - priority(a))
    const reserved = new Set()
    // If a product isn't ready, work back through its recipe (bread → flour → wheat).
    for (const ingredient of need) {
      if (findGoods([ingredient], reserved)[0]) continue
      const n = ingredient.n ?? ingredient
      if (n >= 6 && n < 10) need.push(...recipes[n - 6].slice(1, 3))
      if (n > 12) {
        const input = Object.values(recipesTown).find(([, out]) => out === n)?.[0]
        if (input != null) need.push(input)
      }
    }
    const items = P.store.filter(q => chosen.has(q.id) && !reserved.has(q.id))
    return { items, reserved, total: items.reduce((sum, q) => sum + q.v, 0) }
  },
  sell(ids, shown) {
    if (!Array.isArray(ids) || !ids.length || ids.length > P.store.length) return false
    const chosen = new Set(ids)
    const { items, total } = storage.quote(chosen)
    if (chosen.size !== ids.length || items.length !== ids.length || total !== shown) return false
    useGoods(items)
    s.cash += total
    return true
  },
}
function deliver(i) {
  let deal = acceptOrder(i)
  if (!deal.ready) return
  globalThis.farmCloud?.record('order', i)
  useGoods(deal.items)
  P.stamps += deal.marks
  P.jobs[i]++
  farmClub.gain(25)
  s.cash += deal.total
  friendVisit = performance.now()
  chime([392, 494, 659, 784])
  refresh()
  port(0, '货物已送达！+' + num(deal.total) + ' 金币，+' + deal.marks + ' 枚邮票。')
}
