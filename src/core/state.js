const $ = (id) => document.getElementById(id),
  C = $('farm'),
  c = C.getContext('2d'),
  W = $('world'),
  bg = W.getContext('2d')
let now = globalThis.farmCloud?.start ?? Date.now(),
  s = newFarm(now),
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
