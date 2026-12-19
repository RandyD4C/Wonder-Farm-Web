const townKinds = {
  home: ['红瓦住宅', 100, 2, 1, '每栋容纳 5 位居民，增加订单收入。'],
  wheat: ['麦田', 55, 1, 0, '免费播种，12 秒收获小麦。'],
  mill: ['风车磨坊', 210, 3, 1, '消耗小麦，磨制面粉。'],
  bakery: ['面包坊', 290, 3, 2, '把面粉烤成热面包。'],
  dairy: ['乳品坊', 260, 2, 2, '用牧场牛奶制作奶酪。'],
  park: ['喷泉公园', 150, 1, 2, '居民休闲地，提升订单收入。'],
  road: ['石板路', 0, 0, 0, '连成道路后，居民会来散步。'],
  tree: ['樱花树', 0, 0, 0, '可以在这里建造，树木会让出位置。'],
  hall: ['蓝顶镇公所', 0, 0, 0, '接受居民委托，积累小镇经验。'],
  station: ['风铃火车站', 0, 0, 0, '装上仓库里的货物，换取建材和金币。'],
}
const townGoods = ['小麦', '面粉', '面包', '奶酪'],
  tGlyph = ['wheat', 'flour', 'loaf', 'cheese']
const recipesTown = {
  wheat: [null, 12, 12, 42],
  mill: [12, 13, 10, 38],
  bakery: [13, 14, 14, 92],
  dairy: [11, 15, 16, 145],
}
const tCell = (x, y) => 12 * y + x,
  tPoint = (k) => [((k % 12) - Math.floor(k / 12)) * 40, ((k % 12) + Math.floor(k / 12)) * 20]
const isRail = (k) => Math.floor(k / 12) === 8,
  isWater = (k) => k % 12 === 8
const tTiles = Array.from({ length: 144 }, (_, i) => i).sort((a, b) => tPoint(a)[1] - tPoint(b)[1])
function newTown() {
  let grid = Array(144).fill(null)
  function set(x, y, k) {
    grid[tCell(x, y)] = { k }
  }
  for (let i = 1; i < 11; i++) {
    set(i, 5, 'road')
    if (i !== 8) set(4, i, 'road')
  }
  for (let j = 2; j < 8; j++) set(7, j, 'road')
  for (let i = 2; i <= 6; i++) set(i, 2, 'road')
  for (let i = 1; i < 5; i++) set(i, 9, 'road')
  for (let j = 3; j <= 7; j++) set(10, j, 'road')
  for (let [i, j] of [
    [2, 1],
    [3, 1],
    [6, 3],
    [1, 6],
    [2, 6],
    [9, 4],
    [9, 6],
    [10, 9],
  ])
    set(i, j, 'home')
  for (let [i, j] of [
    [0, 1],
    [1, 0],
    [5, 1],
    [1, 3],
    [3, 3],
    [1, 7],
    [9, 2],
    [7, 10],
    [10, 6],
    [1, 10],
    [3, 10],
    [6, 10],
    [9, 10],
    [10, 1],
    [11, 4],
    [7, 1],
  ])
    if (!grid[tCell(i, j)]) set(i, j, 'tree')
  set(4, 4, 'hall')
  set(2, 4, 'park')
  set(5, 7, 'station')
  set(6, 4, 'bakery')
  set(5, 3, 'mill')
  set(3, 6, 'dairy')
  set(5, 6, 'wheat')
  set(6, 6, 'wheat')
  grid[77].run = { start: 0, end: 1, v: 42 }
  return {
    grid,
    wood: 5,
    brick: 3,
    stock: { home: 1 },
    trips: 0,
    train: null,
    jobs: [0, 0, 0],
    xp: 0,
    built: 0,
    collected: 0,
  }
}
const T = (s.town ??= newTown())
let inTown = location.hash === '#town',
  tSel = 77,
  tChoice = '',
  tMove = -1,
  tCandidate = -1,
  tHover = -1,
  tView = { x: 0, y: 240, z: 0.5 },
  tPuff = [],
  tOld = '',
  tCatalogKey = '',
  tTrainList = [],
  tRailPage = false
const tNow = () => globalThis.farmCloud?.now() ?? Date.now(),
  tReady = (b) => b?.run && b.run.end <= tNow(),
  tLeft = (end) => Math.max(0, Math.ceil((end - tNow()) / 1000))
const tCount = (k) => T.grid.filter((b) => b?.k === k).length,
  tLevel = () => 1 + Math.floor(T.xp / 10),
  tPopulation = () => 5 * tCount('home')
const tBoost = () => Math.min(100, tCount('home') * 2 + tCount('park') * 5 + (tLevel() - 1) * 3)
const tStock = (k) => T.stock[k] || 0,
  tEmpty = (i) => i >= 0 && i < 144 && !isRail(i) && !isWater(i) && (!T.grid[i] || T.grid[i].k === 'tree')
const tPrice = (k) => (tStock(k) ? '已收纳 ×' + tStock(k) : townKinds[k][1] + ' 金币')
const tName = (n) =>
  n === -1
    ? '任意鲜果'
    : n >= 12
      ? townGoods[n - 12]
      : n === 9
        ? '鲜奶布丁'
        : n >= 10
          ? goods[n - 10]
          : crops[n][0]
function tFood(n) {
  return n >= 12
    ? '<canvas class="townFood" data-item="' + tGlyph[n - 12] + '"></canvas>'
    : goodPic({ n: Math.max(n, 0), k: 0 })
}
function tUnlock() {
  return T.jobs.reduce((x, y) => x + y, 0)
}
function tFlash(k) {
  let [x, y] = tPoint(k)
  tPuff.push({ x, y, time: performance.now() })
}
function townCommit(msg) {
  refresh()
  if (msg) note(msg)
  if (msg) ding(590)
}
