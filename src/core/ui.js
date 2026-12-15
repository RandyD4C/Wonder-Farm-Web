const num = (x) => x.toLocaleString('zh-CN')
function note(str, duration = 2550) {
  $('toast').textContent = str
  $('toast').className = 'show'
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('toast').className = ''), duration)
}
function modal(title, html) {
  $('title').textContent = title
  $('body').innerHTML = html
  icons($('body'))
  $('body')
    .querySelectorAll('[data-icon]')
    .forEach((e) => drawIcon(e, e.dataset.icon))
  if (!$('modal').open) $('modal').showModal()
  $('modal').scrollTop = 0
}
function closeModal() {
  $('modal').close()
}
$('close').onclick = closeModal
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    note('当前浏览器未开放全屏。')
  }
}
