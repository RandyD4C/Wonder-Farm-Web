// The tool stays selected between strokes. A stroke is only a preview until release.
const farmSweep = (() => {
  const t = labelOf
  const door = $('quickFarm'), tools = $('sweepTools')
  const mobile = matchMedia('(max-width: 900px)')
  const toolButtons = [...tools.querySelectorAll('[data-sweep]')]
  const plantButton = tools.querySelector('[data-sweep="plant"]')
  let mode, island, stroke, lastSeed
  const active = tool => tool ? mode === tool : !!mode
  const cancel = () => { stroke = null }

  function update() {
    const farm = !inTown && !grazing && !sailing
    if (mode && (!farm || island !== s.isle)) exit()
    door.hidden = !!mode || !farm
    if (!mode) return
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
      if (name === 'replant') button.lastElementChild.textContent = t('原种补种', 'Replant')
    }
  }
  function choose(tool) {
    cancel()
    const refreshStock = mode === 'replant' || tool === 'replant'
    mode = tool
    island = s.isle
    sceneDetails.close()
    $('farmTray').hidden = true
    tools.hidden = false
    C.classList.add('sweeping')
    for (const button of toolButtons) button.setAttribute('aria-pressed', button.dataset.sweep === mode)
    if (refreshStock) buttons()
    ui()
    if (mode === 'plant' && !s.bag[seed]) {
      $('toast').className = ''
      return sceneDetails.seeds()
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

  function begin(e) {
    if (!mode || e.target !== C) return false
    const [hit, x, y] = pointer(e)
    if (!owned(hit)) return false // Dragging the landscape still pans.
    const path = new Set([hit])
    stroke = { path, x, y, plan: sweepPlan(mode, path), seed }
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
    if (stroke.path.size !== size) stroke.plan = sweepPlan(mode, stroke.path)
  }
  function finish(e) {
    if (e.type !== 'pointerup' || staleBook || olderJournal() || cloudFarm?.paused ||
        stroke.seed !== seed || island !== s.isle || document.querySelector('dialog[open]')) return cancel()
    const rect = $('mapViewport').getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return cancel()
    move(e)
    const { plots, missing, protectedCount } = stroke.plan
    cancel()
    if (mode === 'replant' && missing.length) {
      seed = missing[0]
      if (plots.length) plantBatch({ plots, missing }, true)
      else {
        buttons()
        ui()
        note(seedNeeds(missing))
      }
      return sceneDetails.seeds()
    }
    if (!plots.length) {
      if (protectedCount) return note(t('已保护珍稀作物，可选入库或单独出售。', 'Protected crop. Store it or sell it individually.'))
      if (missing.length) return sceneDetails.seeds()
      return note(mode === 'replant' ? t('这里还没有收获记录，请选择播种。', 'No harvest here yet. Choose Plant.') :
        mode === 'plant' ? t('请划过空田。', 'Choose empty plots.') : t('请划过成熟作物。', 'Choose ripe crops.'))
    }
    if (mode === 'plant' || mode === 'replant') plantBatch({ plots, missing }, mode === 'replant')
    else harvestBatch(plots, mode === 'store', protectedCount)
  }
  function paint() {
    for (const i of fieldsIn()) {
      const p = s.plots[i]
      const locked = mode === 'sell' && p?.g === 1 && protectedHarvest(p)
      if (!locked && !stroke?.plan.plots.includes(i)) continue
      const [x, y] = plotPoint(i)
      px(x - 7, y - 2, 15, 13, '#422c39')
      if (locked) {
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
  return { active, update, labels, place, choose, begin, move, finish, cancel, exit, paint, tracing: () => !!stroke }
})()
