// Closed, a single selection card, or the full set of scene panels.
const sceneDetails = (() => {
  const mobile = matchMedia('(max-width: 900px)')
  const sheet = $('detailSheet')
  const handle = $('detailHandle')
  const wish = $('wishShortcut')
  const panels = $('detailPanels')
  const focus = $('focus')
  const board = sheet.parentElement
  const play = board.querySelector('.play')
  const hud = document.querySelector('.hud')
  const open = () => sheet.dataset.mode === 'full'
  const card = () => sheet.dataset.mode === 'card'
  let startY, startOffset, dragged = false

  function shortcuts() {
    if (!mobile.matches) return
    const title = open() ? labelOf('收起', 'Close') :
      inTown ? labelOf('建造', 'Build') : grazing ? labelOf('畜栏和饲料', 'Pens & feed') :
      sailing ? labelOf('航线', 'Routes') : labelOf('种子袋', 'Seeds')
    if (handle.firstElementChild.textContent !== title) handle.firstElementChild.textContent = title
    wish.hidden = open() || inTown || grazing || sailing
    if (wish.hidden) return
    const charge = labelOf('许愿 ', 'Wish ') + s.charge + '/5'
    if (wish.textContent !== charge) wish.textContent = charge
    wish.classList.toggle('ready', s.charge === 5)
  }
  // Scroll only the sheet, even while it is sliding in over the map.
  function reveal(el) {
    if (!mobile.matches || !open()) return
    const box = el.getBoundingClientRect()
    const view = panels.getBoundingClientRect()
    if (box.top < view.top || box.height > view.height) panels.scrollTop += box.top - view.top
    else if (box.bottom > view.bottom) panels.scrollTop += box.bottom - view.bottom + 6
  }
  function sizeCard() {
    if (!card()) return
    const item = [...panels.querySelectorAll('.selection')].find(el => el.offsetHeight)
    if (!item) return
    // Keep Sweep under the player's thumb when the progress bar disappears.
    if ($('progress').offsetHeight) focus.style.minHeight = focus.offsetHeight + 'px'
    // Include the card's top padding and shadow, stopping before the next panel.
    board.style.setProperty('--card-height', item.offsetHeight + 14 + 'px')
  }
  const observer = new ResizeObserver(sizeCard)
  for (const el of panels.querySelectorAll('.selection')) observer.observe(el)
  window.addEventListener('resize', () => { focus.style.minHeight = '' })

  function setMode(mode) {
    startY = undefined
    sheet.classList.remove('dragging')
    sheet.style.translate = ''
    if (!open() || mode !== 'full') panels.scrollTop = 0
    sheet.dataset.mode = mode
    focus.style.minHeight = ''
    // Measure after the language observer has replaced the plot name.
    // A card that ends up the same height as before won't trigger a resize.
    if (card()) requestAnimationFrame(sizeCard)
    else board.style.removeProperty('--card-height')
    handle.setAttribute('aria-expanded', open())
    shortcuts()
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
    if (event.key === 'Escape' && (open() || card()) && !document.querySelector('dialog[open], :popover-open')) {
      event.preventDefault()
      close()
    }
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
    if (event.detail && dragged) return
    if (open()) return close()
    setMode('full')
    if (!sailing) reveal(inTown ? $('townBuild') : grazing ? $('residents') : $('seeds').parentElement)
  }
  wish.onclick = () => {
    setMode('full')
    reveal($('magic'))
    handle.focus({ preventScroll: true })
  }
  function seeds() {
    if (mobile.matches) setMode('full')
    reveal($('seeds').parentElement)
    $('seeds').querySelector('.on')?.focus({ preventScroll: mobile.matches })
  }
  $('chooseSeed').onclick = seeds
  $('preview').onclick = () => $('chooseSeed').click()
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
    if (el.closest('#magic')) return wish
    return card() && el.closest('.selection') && el.offsetHeight ? el : handle
  }
  return { open, card, close, select, shortcuts, reveal, seeds, visibleTarget, canRepeat: () => !mobile.matches || card() }
})()
