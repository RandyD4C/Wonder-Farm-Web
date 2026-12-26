// The tool stays selected between strokes. A stroke is only a preview until release.
const farmSweep = (() => {
  const t = labelOf
  const door = $('quickFarm'), tools = $('sweepTools')
  const mobile = matchMedia('(max-width: 900px)')
  const toolButtons = [...tools.querySelectorAll('[data-sweep]')]
  const plantButton = tools.querySelector('[data-sweep="plant"]')
  const mixedButton = tools.querySelector('[data-sweep="mixed"]')
  let mode, island, stroke, lastSeed
  const active = tool => tool ? mode === tool : !!mode
  function cancel() {
    if (mode === 'mixed') mixedButton.lastElementChild.textContent = t('混种', 'Mixed')
    stroke = null
  }

  function showMix(request) {
    mixedButton.hidden = !request
    if (!request) return
    const title = t('按需求混种 · ', 'Mixed · ') +
      request.picks.map(p => fruitLabel(s.isle, p.n)).join(' + ')
    if (mixedButton.title === title) return
    mixedButton.title = title
    mixedButton.setAttribute('aria-label', title)
    const g = mixedButton.firstElementChild.getContext('2d')
    g.clearRect(0, 0, 46, 46)
    gfIcon(g, 14, 15, request.picks[0].n, 0, 0, .76, s.isle)
    gfIcon(g, 31, 30, request.picks[1].n, 0, 0, .76, s.isle)
  }

  function update() {
    const farm = !inTown && !grazing && !sailing
    if (mode && (!farm || island !== s.isle)) exit()
    door.hidden = !!mode || !farm
    if (!mode) return
    showMix(islandDemand.offer(s.isle))
    const planting = t('播种', 'Plant') + ' ×' + s.bag[seed]
    if (plantButton.lastElementChild.textContent !== planting) {
      plantButton.lastElementChild.textContent = planting
    }
    if (lastSeed !== seed) {
      lastSeed = seed
      const cv = plantButton.firstElementChild
      const g = cv.getContext('2d')
      g.clearRect(0, 0, 46, 46)
      gfIcon(g, 23, 23, seed, 0, 0, 1, s.isle)
      plantButton.title = t('播种', 'Plant ') + fruitLabel(s.isle, seed)
    }
  }
  function place() {
    cancel()
    if (mobile.matches) $('detailBar').append(door)
    else $('farmTray').prepend(door)
    update()
  }
  function labels() {
    door.lastElementChild.textContent = t('连划', 'Sweep')
    door.title = tools.ariaLabel = t('点按或划过田块，收获或播种', 'Tap or drag across plots to harvest or plant')
    $('endSweep').lastElementChild.textContent = t('完成', 'Done')
    for (const button of toolButtons) {
      const name = button.dataset.sweep
      if (name === 'sell') button.lastElementChild.textContent = t('出售', 'Sell')
      if (name === 'store') button.lastElementChild.textContent = t('入库', 'Store')
      if (name === 'mixed') button.lastElementChild.textContent = t('混种', 'Mixed')
      if (name === 'replant') button.lastElementChild.textContent = t('原种补种', 'Replant')
    }
  }
  function select(tool) {
    cancel()
    const refreshStock = mode === 'replant' || tool === 'replant'
    mode = tool
    island = s.isle
    $('farmTray').hidden = true
    tools.hidden = false
    C.classList.add('sweeping')
    for (const button of toolButtons) button.setAttribute('aria-pressed', button.dataset.sweep === mode)
    if (refreshStock) buttons()
  }
  function choose(tool) {
    const enteringMix = mode !== 'mixed' && tool === 'mixed'
    select(tool)
    sceneDetails.close()
    ui()
    if (mode === 'plant' && !s.bag[seed]) {
      $('toast').className = ''
      return sceneDetails.seeds()
    }
    if (mode === 'mixed') {
      const plan = sweepPlan(mode, fieldsIn())
      if (plan.missing.length && !plan.showReady && (enteringMix || !plan.plots.length)) {
        $('toast').className = ''
        return sceneDetails.seeds()
      }
      if (!plan.plots.length) return note(free() == null ? t('请先腾出空田。', 'Free a plot first.') :
        t('两轮作物已种足。可选播种种植其他作物。', 'Both rounds are planted. Choose Plant for other crops.'))
      return note(t('划过空田预览混种，松手播种。金色留到下轮采摘。',
        'Drag to preview. Release to plant. Pick gold plots next round.'))
    }
    const hint = {
      sell: t('点按或划过成熟作物出售，带锁的作物会保留。', 'Tap or drag to sell. Locked crops stay in the field.'),
      store: t('点按或划过成熟作物，松手入库。', 'Tap or drag over ripe crops. Release to store.'),
      plant: t('划过空田，播种选中的库存种子。', 'Drag over empty plots to plant the selected seed.'),
      replant: t('划过空田，使用库存补种上次收获的作物。', 'Drag to replant each plot’s last crop from your seed bag.'),
    }
    note(hint[mode])
  }
  function exit() {
    cancel()
    const refreshStock = mode === 'replant'
    mode = null
    lastSeed = null
    tools.hidden = true
    $('farmTray').hidden = false
    C.classList.remove('sweeping')
    door.hidden = false
    if (refreshStock) buttons()
  }
  door.onclick = () => {
    choose('store')
    tools.querySelector('[aria-pressed="true"]').focus({ preventScroll: true })
  }
  for (const button of toolButtons) button.onclick = () => choose(button.dataset.sweep)
  $('endSweep').onclick = () => {
    exit()
    ui()
    door.focus({ preventScroll: true })
  }
  document.addEventListener('keydown', e => {
    if (mode && e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open], :popover-open')) {
      $('endSweep').click()
    }
  })
  window.addEventListener('blur', cancel)
  document.addEventListener('visibilitychange', cancel)
  mobile.addEventListener('change', place)

  function preview() {
    stroke.plan = sweepPlan(mode, stroke.path)
    if (mode !== 'mixed') return
    const { plots, ahead } = stroke.plan
    mixedButton.lastElementChild.textContent = '×' + (plots.length - ahead) + (ahead ? '+' + ahead : '')
  }
  function begin(e) {
    if (!mode || e.target !== C) return false
    const [hit, x, y] = pointer(e)
    if (!owned(hit)) return false // Dragging the landscape still pans.
    stroke = { path: new Set([hit]), x, y, seed }
    preview()
    return true
  }
  function move(e) {
    const [, x, y] = pointer(e)
    const dx = x - stroke.x, dy = y - stroke.y
    const size = stroke.path.size
    // Fast swipes can cross a whole plot between consecutive pointer events.
    const steps = Math.ceil(Math.hypot(dx, dy) / 7)
    for (let step = 1; step <= steps; step++) {
      // A horizontal swipe between two beds skims the corners of their neighbours.
      const i = plotAt(stroke.x + dx * step / steps, stroke.y + dy * step / steps, 0.8)
      if (owned(i)) stroke.path.add(i)
    }
    stroke.x = x
    stroke.y = y
    if (stroke.path.size !== size) preview()
  }
  function finish(e) {
    if (e.type !== 'pointerup' || staleBook || olderJournal() || cloudFarm?.paused ||
        stroke.seed !== seed || island !== s.isle || document.querySelector('dialog[open]')) return cancel()
    const rect = $('mapViewport').getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return cancel()
    move(e)
    const plan = stroke.plan
    const { plots, missing, protectedCount, held, showHeld } = plan
    cancel()
    if (mode === 'replant' && missing.length) {
      seed = missing[0]
      if (plots.length) plantBatch(plan, mode)
      else {
        buttons()
        ui()
        note(seedNeeds(missing))
      }
      return sceneDetails.seeds()
    }
    if (!plots.length) {
      if (showHeld) return note(t('已为后续采摘留用，退出连划可单独采摘。', 'Held for a later pick. Exit Sweep to harvest individually.'))
      if (held) return note(t('金色沙漏为下轮保留。可退出连划单独采摘。',
        'Held for next round. Exit Sweep to pick individually.'))
      if (protectedCount) return note(t('已保护珍稀作物，可选入库或单独出售。', 'Protected crop. Store it or sell it individually.'))
      if (missing.length) return sceneDetails.seeds()
      return note(mode === 'replant' ? t('这里还没有收获记录，请选择播种。', 'No harvest here yet. Choose Plant.') :
        mode === 'plant' || mode === 'mixed' ? t('请划过空田。', 'Choose empty plots.') : t('请划过成熟作物。', 'Choose ripe crops.'))
    }
    if (plan.seeds.length) plantBatch(plan, mode)
    else harvestBatch(plots, mode === 'store', protectedCount, held, showHeld)
  }
  function paint() {
    if (mode === 'mixed' && stroke) {
      const { plots, seeds, ahead } = stroke.plan
      for (const [j, i] of plots.entries()) {
        const [x, y] = plotPoint(i)
        const next = j >= plots.length - ahead
        diamond(x, y, 15, next ? '#764217' : '#145441')
        diamond(x, y, 13, next ? '#ffcf57' : '#9df0bc')
        gfIcon(c, x, y, seeds[j], 0, 0, .75, s.isle)
      }
    }
    for (const i of fieldsIn()) {
      const p = s.plots[i]
      const locked = mode === 'sell' && p?.g === 1 && protectedHarvest(p)
      const chosen = mode !== 'mixed' && stroke?.plan.plots.includes(i)
      const held = p && pickLater(i)
      if (!locked && !chosen && !held) continue
      const [x, y] = plotPoint(i)
      px(x - 7, y - 2, 15, 13, '#422c39')
      if (held && !chosen && !locked) {
        px(x - 6, y - 1, 13, 11, '#ffcf57')
        for (let j = 0; j <= 3; j++) {
          px(x - 3 + j, y + 1 + j, 7 - j * 2, 1, '#64391f')
          px(x - 3 + j, y + 7 - j, 7 - j * 2, 1, '#64391f')
        }
      } else if (locked) {
        px(x - 4, y - 6, 9, 6, '#422c39')
        px(x - 2, y - 4, 5, 3, '#fff2ad')
        px(x - 5, y, 11, 9, '#ffce5a')
        px(x - 1, y + 2, 3, 4, '#704636')
      } else {
        px(x - 6, y - 1, 13, 11, '#187560')
        for (let j = 0; j < 9; j++) px(x - 5 + j, y + 5 - Math.abs(j - 3), 3, 3, '#fffaca')
      }
    }
  }
  return { active, update, labels, place, select, choose, begin, move, finish, cancel, exit, paint, tracing: () => !!stroke }
})()
