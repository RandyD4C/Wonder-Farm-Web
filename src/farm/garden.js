const tourDesigns = [
  { id: 'chimes', marks: 3, spot: [144, 232], zh: '风铃门', en: 'Bell arch' },
  { id: 'cart', marks: 12, spot: [208, 264], zh: '蜜橙小车', en: 'Citrus cart' },
  { id: 'fox', marks: 24, spot: [272, 264], zh: '霜雪灵狐', en: 'Frost fox' },
  { id: 'moonship', marks: 36, spot: [336, 232], zh: '月牙飞船', en: 'Moonship' },
]
const festivalDesigns = [
  { id: 'bellLight', host: 0, spot: [144, 232], zh: '风铃灯', en: 'Bell lantern' },
  { id: 'sunLight', host: 1, spot: [176, 248], zh: '朝阳灯', en: 'Sun lantern' },
  { id: 'snowLight', host: 2, spot: [304, 248], zh: '雪花灯', en: 'Snow lantern' },
  { id: 'starLight', host: 3, spot: [368, 200], zh: '星辰灯', en: 'Star lantern' },
]
// Three deliveries complete a festival. Each host returns once per circuit.
function festivalsHeld(port, host) {
  const completed = Math.floor((port?.festivalSteps ?? 0) / 3)
  return Math.floor((completed + 3 - host) / 4)
}
// Older saves already have a count of tours. Each one after #4 is worth
// one mark, with two extra marks for taking the collector's route.
function tourMarks(port) {
  const tours = Math.max(0, (port?.contracts?.[4] ?? 0) - 4)
  return Math.min(tourDesigns.at(-1).marks, tours + 2 * (port?.collectorTrips ?? 0))
}

// One garden per island. All unlocked designs allow unlimited copies everywhere.
function createGarden(save, fieldsIn, plotPoint) {
  const items = [
    { id: 'path', cost: 0, zh: '石板路', en: 'Stone path' },
    { id: 'fence', cost: 0, zh: '白木篱笆', en: 'Picket fence' },
    { id: 'roses', cost: 0, zh: '玫瑰丛', en: 'Roses' },
    { id: 'hedge', cost: 0, zh: '绿篱', en: 'Hedge' },
    { id: 'lamp', cost: 0, zh: '星光路灯', en: 'Star lamp' },
    { id: 'bench', cost: 0, zh: '长椅', en: 'Bench' },
    { id: 'pond', cost: 0, zh: '锦鲤池', en: 'Koi pond' },
    { id: 'fountain', cost: 0, zh: '许愿喷泉', en: 'Fountain' },
    { id: 'cherry', cost: 80, zh: '樱花树', en: 'Cherry tree' },
    { id: 'mill', cost: 160, zh: '风车屋', en: 'Windmill' },
    { id: 'gazebo', cost: 350, zh: '花园亭', en: 'Gazebo' },
    { id: 'statue', cost: 520, zh: '招财猫', en: 'Lucky cat' },
    ...tourDesigns,
    ...festivalDesigns,
    { id: 'castle', cost: 0, level: 50, zh: '星冠城堡', en: 'Star Castle' },
  ]
  const catalog = new Map(items.map(item => [item.id, item]))
  const old = save.garden
  const bought = Array.isArray(old?.unlocked) ? old.unlocked : []
  const designs = items.filter(item => item.cost && bought.includes(item.id)).map(item => item.id)
  function unlocked(id) {
    const item = catalog.get(id)
    if (item?.marks) return tourMarks(save.port) >= item.marks
    if (item?.host != null) return festivalsHeld(save.port, item.host) > 0
    if (item?.level) return Number.isInteger(save.manor?.level) && save.manor.level >= item.level
    return item?.cost === 0 || designs.includes(id)
  }
  function unlock(id) {
    const item = catalog.get(id)
    if (!item?.cost || unlocked(id) || !Number.isSafeInteger(save.cash) || save.cash < item.cost) return false
    globalThis.farmCloud?.record('garden', id)
    save.cash -= item.cost
    designs.push(id)
    return true
  }

  // The saved tile index is stable across islands. Keep the road grid aligned
  // with 32 × 16 diamonds and clear of the farmhouse, forest and bridge.
  const tiles = []
  for (let a = -6; a <= 6; a++) {
    for (let b = -6; b <= 6; b++) {
      const x = 240 + (a - b) * 16, y = 184 + (a + b) * 8
      if (y < 120 || y > 280 || x < 64 || x > 384) continue
      if (y < 136 && (x < 130 || x > 290)) continue
      if (y < 152 && (x < 96 || x > 368)) continue
      tiles.push({ x, y })
    }
  }
  const validIsle = r => Number.isInteger(r) && r >= 0 && r < 4
  function overlaps(tile, field) {
    const { x, y } = tiles[tile]
    const [px, py] = plotPoint(field)
    return Math.abs(x - px) + 2 * Math.abs(y - py) < 56
  }
  function blocked(tile, r = save.isle) {
    return !validIsle(r) || !Number.isInteger(tile) || !tiles[tile] ||
      fieldsIn(r).some(field => overlaps(tile, field))
  }

  // Recover valid entries from older saves. Validate a preset in full before applying it.
  function read(rows, r, recover = false) {
    if (!Array.isArray(rows)) return recover ? [] : null
    const placed = new Map()
    for (const row of rows) {
      const { id, tile, turn } = row ?? {}
      if (!unlocked(id) || !Number.isInteger(turn) || turn < 0 || turn > 3 ||
          placed.has(tile) || blocked(tile, r)) {
        if (recover) continue
        return null
      }
      placed.set(tile, { id, tile, turn })
    }
    return [...placed.values()]
  }
  const layouts = Array.from({ length: 4 }, (_, r) =>
    read(Array.isArray(old?.layouts) ? old.layouts[r] : null, r, true))
  save.garden = { unlocked: designs, layouts }
  const layout = (r = save.isle) => validIsle(r) ? layouts[r] : []
  const canPlace = (tile, from = null) =>
    !blocked(tile) && (tile === from || !layout().some(item => item.tile === tile))

  // Only arrangements go into the undo stack. Coins and unlocks stay permanent.
  const history = layouts.map(() => ({ past: [], future: [] }))
  const canUndo = () => validIsle(save.isle) && history[save.isle].past.length > 0
  const canRedo = () => validIsle(save.isle) && history[save.isle].future.length > 0
  function resetHistory() {
    const changed = history.some(h => h.past.length || h.future.length)
    for (const h of history) h.past.length = h.future.length = 0
    return changed
  }
  function undo() {
    if (!canUndo()) return false
    const { past, future } = history[save.isle]
    future.push(layout())
    layouts[save.isle] = past.pop()
    return true
  }
  function redo() {
    if (!canRedo()) return false
    const { past, future } = history[save.isle]
    past.push(layout())
    layouts[save.isle] = future.pop()
    return true
  }
  function replace(next) {
    const r = save.isle
    if (!validIsle(r) || !Array.isArray(next) || next.length > tiles.length) return false
    const rows = read(next, r)
    if (!rows) return false
    const current = layout()
    if (rows.length === current.length && rows.every(({ id, tile, turn }) =>
      current.some(item => item.tile === tile && item.id === id && item.turn === turn))) return false
    const { past, future } = history[r]
    past.push(current)
    if (past.length > 40) past.shift()
    future.length = 0
    layouts[r] = rows
    return true
  }
  function edit(from, next) {
    const rows = layout().slice()
    if (from === null) rows.push(next)
    else {
      const i = rows.findIndex(item => item.tile === from)
      if (i < 0) return false
      if (next === null) rows.splice(i, 1)
      else if (rows[i].id === next?.id) rows[i] = next
      else return false
    }
    return replace(rows)
  }
  const clear = () => replace([])
  function annex(field) {
    if (!Number.isInteger(field) || field < 0 || field >= 64) return 0
    const r = Math.floor(field / 16)
    // Even if the current layout fits, older or redone layouts may cover the new field.
    const count = layout(r).length
    history[r].past.length = history[r].future.length = 0
    layouts[r] = layout(r).filter(item => !overlaps(item.tile, field))
    return count - layout(r).length
  }
  return { items, tiles, layout, blocked, canPlace, unlocked, unlock, edit, replace, clear,
    undo, redo, canUndo, canRedo, annex, resetHistory }
}
