const islandNames = ['风铃岛', '蜜橙岛', '霜雪岛', '星月岛']
const isleEN = ['Windbell', 'Citrus', 'Frost', 'Starlight']
const fruitRows = [
  crops.map((x) => x[0]),
  ['蜜橙', '樱桃', '菠萝', '荔枝', '芒果', '火龙果'],
  ['雪梨', '蓝莓', '白南瓜', '霜葡萄', '白桃', '冰晶莲'],
  ['星纹瓜', '月光莓', '灯笼果', '星铃串', '紫月桃', '银河花'],
]
const fruitEN = [
  ['Melon', 'Berry', 'Pumpkin', 'Grapes', 'Peach', 'Starfruit'],
  ['Orange', 'Cherry', 'Pineapple', 'Lychee', 'Mango', 'Pitaya'],
  ['Snow Pear', 'Blueberry', 'White Squash', 'Frost Grape', 'White Peach', 'Ice Lotus'],
  ['Star Melon', 'Lunar Berry', 'Lantern Fruit', 'Bell Grapes', 'Moon Peach', 'Galaxy Lily'],
]
const qualityEN = ['Normal', 'Giant', 'Crystal', 'Rainbow', 'Golden', 'Cosmic']
const labelOf = (zh, en) => (bookState.language === 'en' ? en : zh)
const isleName = (r) => labelOf(islandNames[r], isleEN[r])
const farmMapLabel = () => isleName(s.isle) + labelOf(
  '，点击田块选中，再点一次播种或出售普通作物。珍稀作物须点出售按钮。',
  ' · Select a plot. Tap again to plant or sell ordinary crops. Use Sell for protected crops.',
)
const fruitLabel = (r, n) => labelOf(fruitRows[r][n], fruitEN[r][n])
const speciesName = (n, r = s.isle) => fruitRows[r][n]
// The first four Grand Tour deliveries improve one island each, in map order.
const contractXP = { local: 40, tour: 120, festival: 100 }
const islandPerks = [[25, 50], [50, 75], [20, 30], [100, 150]]
const islandMastered = r => (s.port?.contracts?.[4] ?? 0) > r
const islandPerk = (r, earned = islandMastered(r)) => islandPerks[r][Number(earned)]
function islandTrait(r, earned) {
  const n = islandPerk(r, earned)
  if (r === 0) return labelOf('浇水后，西瓜、草莓、南瓜生长 +' + n + '%', 'Watered melons, berries and pumpkins grow ' + n + '% faster')
  if (r === 1) return labelOf('与不同作物相邻，生长 +' + n + '%', 'Grow ' + n + '% faster beside a different crop')
  if (r === 2) return labelOf('浇水后变异概率 +' + n + ' 个百分点', 'Watering adds ' + n + ' extra points to mutation chance')
  return labelOf('夜间生长速度 +' + n + '%', 'Crops grow ' + n + '% faster at night')
}
const beforeOrder = order.slice()
const order64 = Array.from({ length: 4 }, (_, r) => beforeOrder.map((i) => i + r * 16)).flat()
const validPlot = (i) => Number.isInteger(i) && i >= 0 && i < 64
const oldOrder = Array.isArray(s.order) ? s.order.filter(validPlot) : []
order.splice(0, order.length, ...new Set(oldOrder.concat(order64)))
s.land = Math.min(64, Math.max(1, s.land))
s.order = order.slice()
s.plots = Array.from({ length: 64 }, (_, i) => {
  let p = s.plots[i] || null
  if (p) p.region = Math.floor(i / 16)
  return p
})
s.zones = Array.from(
  { length: 4 },
  (_, r) => !r || !!s.zones?.[r] || order.slice(0, s.land).some((i) => isleOf(i) === r),
)
s.isle = Number.isInteger(s.isle) && s.zones[s.isle] ? s.isle : 0
function isleOf(i) {
  return Math.floor(i / 16)
}
const fieldsIn = (r = s.isle) => order.slice(0, s.land).filter((i) => isleOf(i) === r)
const nextLand = (r = s.isle) => order.slice(s.land).find((i) => isleOf(i) === r)
const fieldNumber = (i) => fieldsIn(isleOf(i)).indexOf(i) + 1
const localReady = (r) => fieldsIn(r).filter((i) => s.plots[i]?.g === 1)
const openGround = (r = s.isle) => fieldsIn(r).find((i) => !s.plots[i])
const bookKey = (r, n, k) => (r ? r + ':' : '') + n + '-' + k
const visits = (r, n, k) => Math.max(0, Number(s.book[bookKey(r, n, k)]) || 0)
const variants = (r, n) => kinds.filter((_, k) => visits(r, n, k) > 0).length
const regionCount = (r) => crops.reduce((sum, _, n) => sum + variants(r, n), 0)
const totalCount = () => islandNames.reduce((sum, _, r) => sum + regionCount(r), 0)
const timesGrown = (r, n) => kinds.reduce((sum, _, k) => sum + visits(r, n, k), 0)
function costLand() {
  const count = fieldsIn().length
  if (!s.isle) return 80 + Math.max(0, count - 4) * 55
  const fee = [0, 800, 2400, 6000][s.isle] + [0, 225, 575, 1450][s.isle] * count
  return manor.level() >= 20 ? Math.round(fee * .9) : fee
}
function conditions(r) {
  const land = ['land', labelOf('累计开垦', 'Fields owned'), s.land, [0, 10, 22, 38][r]]
  const found = [
    'index',
    isleName(r - 1) + labelOf('图鉴', ' entries'),
    regionCount(r - 1),
    [0, 6, 12, 15][r],
  ]
  const trips = ['train', labelOf('完成火车货运', 'Train trips'), T.trips, [0, 0, 2, 5][r]]
  const cropsDone = [
    'harvest',
    labelOf('收获作物', 'Crops harvested'),
    Math.max(
      P.harvests || 0,
      crops.reduce((m, _, n) => m + timesGrown(0, n), 0),
    ),
    12,
  ]
  const milk = ['barn', labelOf('收取鸡蛋或牛奶', 'Eggs or milk'), barn.counts[0] + barn.counts[1], 8]
  return r === 1 ? [land, found, cropsDone] : r === 2 ? [land, found, trips] : [land, found, trips, milk]
}
function readyZone(r) {
  return r > 0 && r < 4 && !s.zones[r] && s.zones[r - 1] && conditions(r).every((row) => row[2] >= row[3])
}
function annex(i) {
  let at = order.indexOf(i)
  if (at < s.land || !validPlot(i)) return
  ;[order[s.land], order[at]] = [order[at], order[s.land]]
  s.land++
  s.order = order.slice()
}
function enterFields(r, id) {
  if (!s.zones[r]) return
  s.isle = r
  hover = -1
  fx.length = 0
  lastImg = ''
  C.setAttribute('aria-label', farmMapLabel())
  selected =
    validPlot(id) && isleOf(id) === r
      ? id
      : (localReady(r)[0] ?? openGround(r) ?? fieldsIn(r)[0] ?? nextLand(r))
  ix.splice(0, ix.length, ...sortedFields(r))
  buttons()
}
function discover(r) {
  if (!readyZone(r)) return false
  globalThis.farmCloud?.record('discover', r)
  s.zones[r] = true
  for (let n = 0; n < 2; n++) annex(nextLand(r))
  enterFields(r, openGround(r))
  s.newField = selected
  refresh()
  chime([392, 493, 659, 784, 988, 1174])
  note(
    labelOf(
      '抵达' + isleName(r) + '，已开好两块新田！',
      'Welcome to ' + isleName(r) + '! Two fields are ready.',
    ),
    3700,
  )
  return true
}
function plotIcon(n, k = 0, r = s.isle, mutation) {
  const trait = Number.isInteger(mutation) ? ' data-mutation="' + mutation + '"' : ''
  return `<canvas width="46" height="46" data-n="${n}" data-k="${k}" data-region="${r}"${trait}></canvas>`
}
function recipeFor(r, n, k) {
  const own = Array.from({ length: 6 }, (_, q) => visits(r, n, q) > 0)
  const rank = k === 5 ? 5 : k === 4 ? 4 : 0
  const used = k === 5 ? 12 : k === 4 ? 6 : 0
  const pollen = [1, 1, 2, 3, 5, 8][k] - (k >= 4 && manor.level() >= 40 ? 2 : 0)
  const timber = k >= 4 ? (k === 4 ? 2 : 3) : 0,
    bricks = k === 5 ? 2 : 0
  const row = fieldsIn(r)
  const pending = row.find((i) => {
    let p = s.plots[i]
    return p && p.n === n && (p.aim === k || p.kind === k)
  })
  const have = s.bag[n] > 0
  const need = have || n === 5 ? 0 : cost(n)
  const land =
    validPlot(selected) && isleOf(selected) === r && owned(selected) && !s.plots[selected]
      ? selected
      : openGround(r)
  const needs = []
  if (rank) {
    needs.push([
      labelOf('前 ' + rank + ' 个品质', 'First ' + rank + ' qualities'),
      own.slice(0, rank).filter(Boolean).length,
      rank,
    ])
    needs.push([labelOf('本岛该作物收获', 'Harvests of this fruit'), timesGrown(r, n), used])
  }
  needs.push([fruitLabel(r, n) + labelOf('花粉', ' pollen'), s.mat[n], pollen])
  if (timber) needs.push([labelOf('木材', 'Wood'), T.wood, timber])
  if (bricks) needs.push([labelOf('砖块', 'Bricks'), T.brick, bricks])
  if (need) needs.push([labelOf('买种金币', 'Seed cost'), s.cash, need])
  else needs.push([labelOf('种子', 'Seed'), s.bag[n], 1])
  return {
    needs,
    pollen,
    timber,
    bricks,
    land,
    pending,
    need,
    ok: land != null && s.zones[r] && !own[k] && pending == null && needs.every((row) => row[1] >= row[2]),
  }
}
function qualityWhenRipe(p, k) {
  if (p.aim != null) return p.aim
  if (!p.region || k < 4 || visits(p.region, p.n, k)) return k
  return 3
}
