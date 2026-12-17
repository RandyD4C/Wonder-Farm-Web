// Closed, a single selection card, or the full set of scene panels.
const sceneDetails = (() => {
  const mobile = matchMedia('(max-width: 900px)')
  const sheet = $('detailSheet')
  const handle = $('detailHandle')
  const panels = $('detailPanels')
  const board = sheet.parentElement
  const play = board.querySelector('.play')
  const hud = document.querySelector('.hud')
  const open = () => sheet.dataset.mode === 'full'
  const card = () => sheet.dataset.mode === 'card'
  let startY, startOffset, dragged = false

  function sizeCard() {
    if (!card()) return
    const item = [...panels.querySelectorAll('.selection')].find(el => el.offsetHeight)
    if (!item) return
    // Include the card's top padding and shadow, stopping before the next panel.
    board.style.setProperty('--card-height', item.offsetHeight + 14 + 'px')
  }
  const observer = new ResizeObserver(sizeCard)
  for (const el of panels.querySelectorAll('.selection')) observer.observe(el)

  function setMode(mode) {
    startY = undefined
    sheet.classList.remove('dragging')
    sheet.style.translate = ''
    if (!open() || mode !== 'full') panels.scrollTop = 0
    sheet.dataset.mode = mode
    if (card()) sizeCard()
    else board.style.removeProperty('--card-height')
    handle.setAttribute('aria-expanded', open())
    handle.setAttribute('aria-label', labelOf('游戏详情', 'Game details'))
    play.inert = hud.inert = open()
    // Keep action feedback above the panels and clear of the selected object.
    const host = mode === 'closed' ? $('field') : board
    if ($('toast').parentElement !== host) host.append($('toast'))
    if (mode === 'closed' && panels.contains(document.activeElement)) handle.focus({ preventScroll: true })
  }
  const close = () => setMode('closed')
  function select() {
    if (!mobile.matches) return
    setMode('card')
    gameMap.keepSelectionVisible()
  }
  mobile.addEventListener('change', close)
  board.addEventListener('click', (event) => {
    if (event.target === board && open()) close()
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && (open() || card()) && !document.querySelector('dialog[open]')) close()
  })

  // Only the handle and the compact card own a drag. Full panels scroll normally.
  sheet.onpointerdown = (event) => {
    dragged = false
    if (!event.isPrimary || event.button !== 0 || (!card() && !handle.contains(event.target))) return
    event.target.setPointerCapture(event.pointerId)
    startY = event.clientY
    startOffset = sheet.getBoundingClientRect().bottom - board.getBoundingClientRect().bottom
  }
  sheet.onpointermove = (event) => {
    if (startY === undefined || !event.isPrimary) return
    const dy = event.clientY - startY
    if (!dragged && Math.abs(dy) < 6) return
    if (!dragged) sheet.setPointerCapture(event.pointerId)
    dragged = true
    sheet.classList.add('dragging')
    sheet.style.translate = '0 ' + Math.max(0, Math.min(panels.offsetHeight, startOffset + dy)) + 'px'
  }
  sheet.onpointerup = (event) => {
    if (startY === undefined || !event.isPrimary) return
    const dy = event.clientY - startY
    startY = undefined
    if (dragged) setMode(Math.abs(dy) < 24 ? sheet.dataset.mode : dy < 0 ? 'full' : 'closed')
  }
  sheet.onpointercancel = () => {
    if (startY !== undefined) setMode(sheet.dataset.mode)
  }
  handle.onclick = (event) => {
    if (event.detail === 0 || !dragged) setMode(open() ? 'closed' : 'full')
  }
  let pullY
  panels.addEventListener('touchstart', e => {
    pullY = open() && panels.scrollTop <= 0 && e.touches.length === 1 ? e.touches[0].clientY : undefined
  }, { passive: true })
  panels.addEventListener('touchend', e => {
    if (pullY !== undefined && open() && e.changedTouches[0].clientY - pullY > 48) close()
    pullY = undefined
  })

  // Point players to the handle when a quest targets a folded-away action.
  function visibleTarget(el) {
    if (!mobile.matches || open() || !panels.contains(el)) return el
    return card() && el.closest('.selection') && el.offsetHeight ? el : handle
  }
  return { open, card, close, select, visibleTarget, canRepeat: () => !mobile.matches || card() }
})()
