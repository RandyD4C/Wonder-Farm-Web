const motionPreference = matchMedia('(prefers-reduced-motion: reduce)')
let motionRate = [0.6, 1, 1.5].includes(s.motionRate) ? s.motionRate : motionPreference.matches ? 0.6 : 1
let reduce = motionRate < 1,
  visualTime = 0,
  animStart = performance.now(),
  lastPaintIcons = -1000
function sceneClock(ms) {
  return visualTime + (Math.max(0, ms - animStart) * motionRate) / 1000
}
function showMotion() {
  $('paceValue').textContent = motionRate + '×'
  $('pace').setAttribute('aria-label', '画面动画 ' + motionRate + ' 倍速，点击切换')
}
$('pace').onclick = () => {
  let ms = performance.now()
  visualTime = sceneClock(ms)
  animStart = ms
  motionRate = motionRate === 1 ? 1.5 : motionRate === 1.5 ? 0.6 : 1
  reduce = motionRate < 1
  s.motionRate = motionRate
  showMotion()
  save()
  note('动画 ' + motionRate + ' 倍速 · 生产与运输按正常时间进行。', 1900)
}
showMotion()
