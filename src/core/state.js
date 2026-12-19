const $ = (id) => document.getElementById(id),
  C = $('farm'),
  c = C.getContext('2d'),
  W = $('world'),
  bg = W.getContext('2d')
const crops = [
  ['西瓜', 25, 20, 100],
  ['草莓', 35, 30, 150],
  ['南瓜', 60, 45, 260],
  ['葡萄', 100, 60, 450],
  ['蜜桃', 140, 75, 620],
  ['星蜜果', 0, 52, 880],
]
const kinds = ['普通', '巨型', '水晶', '彩虹', '黄金', '星空'],
  mult = [1, 3, 10, 50, 200, 1000],
  sky = ['晴朗', '春雨', '雷暴', '飘雪', '满月', '流星雨'],
  mods = ['', '', '雷电', '冰晶', '月光', '星尘'],
  order = [5, 6, 9, 10, 1, 4, 7, 11, 14, 13, 8, 2, 0, 3, 12, 15]
let now = Date.now(),
  s = {
    cash: 160,
    land: 6,
    pet: false,
    bag: [3, 2, 1, 0, 0, 0],
    plots: Array(16).fill(null),
    book: {},
    records: [],
    last: now,
    mat: Array(6).fill(0),
    start: now,
    stock: 0,
    bought: 0,
    charge: 2,
  },
  selected = 5,
  seed = 0,
  fx = [],
  sound = null,
  enabled = false,
  toastTimer,
  hover = -1,
  flashStart = -10000,
  transferred = false
const { key: localKey, embedded } = JSON.parse($('save-data').textContent)
const cloudFarm = globalThis.farmCloud
const key = cloudFarm?.key || localKey
if (cloudFarm) {
  s = cloudFarm.progress || s
} else {
  try {
    const current = localStorage.getItem(key)
    const old = localStorage.getItem('windbell-ranch-v3') ||
      localStorage.getItem('windbell-sky-v2') ||
      localStorage.getItem('windbell-orchard-v1')
    if (!current && !embedded && old) transferred = true
    s = JSON.parse(current) || embedded || JSON.parse(old) || s
  } catch {
    s = embedded || s
  }
}
const bookState = (s.journal ??= {
  started: !!s.initialized,
  scene: 'farm',
  language: cloudFarm?.language || 'zh',
  planted: 0,
  claims: {},
  total: 0,
  day: 0,
  revision: 0,
})
s.charge ??= 2
