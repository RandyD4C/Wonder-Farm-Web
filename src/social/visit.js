// Visits use one character per tile, not farm saves, player resources or production timers.
// Tiles: closed, empty, six sprouts, six young crops, then 36 mature fruit / quality combinations.
const farmVisits = (() => {
  const tiles = '._0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijkl'
  const frames = ['', 'gold', 'mint', 'cosmos']
  const pets = ['', 'lucky', 'bunny', 'astro', 'ufo']
  const validFrame = (frame) => frames.includes(frame)
  function valid(snapshot) {
    if (!Array.isArray(snapshot) || snapshot.length !== 4) return false
    const [fields, shelf, pet, theme] = snapshot
    return typeof fields === 'string' && fields.length === 64 &&
      Array.from(fields).every((ch) => tiles.includes(ch)) && /[^.]/.test(fields.slice(0, 16)) &&
      Array.isArray(shelf) && shelf.length <= 3 &&
      shelf.every((pair) => Array.isArray(pair) && pair.length === 2 &&
        Number.isInteger(pair[0]) && pair[0] >= 0 && pair[0] < 144 &&
        Number.isInteger(pair[1]) && pair[1] > 0 && pair[1] <= 620) &&
      new Set(shelf.map((pair) => pair[0])).size === shelf.length &&
      pets.includes(pet) && ['', 'moon'].includes(theme)
  }
  const frame = () => typeof farmClub !== 'undefined' ? farmClub.frame() : ''
  function awards() {
    const items = new Map()
    for (const p of Object.values(s.trophies || {}).concat(s.records)) {
      const r = p?.region ?? 0
      if (!p || !Number.isInteger(r) || r < 0 || r > 3 ||
          ![p.n, p.k].every((i) => Number.isInteger(i) && i >= 0 && i < 6)) continue
      const code = r * 36 + p.n * 6 + p.k
      const weight = Math.round(p.w * 100)
      if (weight > (items.get(code) || 0) && weight <= 620) items.set(code, weight)
    }
    return Array.from(items).sort(([a, wa], [b, wb]) => (b % 6 - a % 6) || wb - wa)
  }
  function selected(shelf) {
    const items = awards()
    if (!Array.isArray(shelf)) return items.slice(0, 3)
    return shelf.slice(0, 3).map((id) => items.find(([code]) => code === id)).filter(Boolean)
  }
  function snapshot(shelf) {
    const fields = Array.from({ length: 64 }, (_, i) => {
      if (!owned(i)) return tiles[0]
      const p = s.plots[i]
      if (!p) return tiles[1]
      if (p.g < 1 || p.kind < 0) return tiles[(p.g < 0.3 ? 2 : 8) + p.n]
      return tiles[14 + p.n * 6 + p.kind]
    }).join('')
    const worn = (slot) => typeof farmClub !== 'undefined' && farmClub.worn(slot)
    return [fields, selected(shelf), pets.includes(worn('pet')) ? worn('pet') : '', worn('theme') === 'moon' ? 'moon' : '']
  }

  const islandFields = (fields, r) => fields.slice(r * 16, r * 16 + 16)
  const land = (fields, r) => islandFields(fields, r).replaceAll('.', '').length
  const unpack = (code) => ({ r: Math.floor(code / 36), n: Math.floor(code / 6) % 6, k: code % 6 })
  function trophy([code, weight], edit, selected = false) {
    const { r, n, k } = unpack(code)
    const name = labelOf(kinds[k], qualityEN[k] + ' ') + fruitLabel(r, n)
    const tag = edit ? 'button' : 'div'
    const props = edit ? `data-s="pickTrophy ${code}" aria-pressed="${selected}"` : ''
    return `<${tag} class="fvTile fvQ${k}" ${props}>
      ${plotIcon(n, k, r)}<strong>${name}</strong><span>${(weight / 100).toFixed(2)} kg</span>
    </${tag}>`
  }
  function shelf(items) {
    const html = items.map((pair) => trophy(pair, false))
    while (html.length < 3) html.push(`<div class="fvTile fvEmpty"><b>✧</b>${labelOf('待陈列', 'Empty')}</div>`)
    return `<div class="fvShelf">${html.join('')}</div>`
  }
  function display(snapshot, r, self) {
    const t = labelOf
    const [fields, items, pet, moon] = snapshot
    const tabs = islandNames.map((_, i) => {
      const count = land(fields, i)
      return `<button data-s="visitIsland ${i}" aria-pressed="${i === r}" ${count ? '' : 'disabled'}>
        ${isleName(i)}<small>${count ? count + '/16' : t('未开岛','Locked')}</small></button>`
    })
    const ripe = Array.from(islandFields(fields, r)).filter((ch) => tiles.indexOf(ch) >= 14).length
    return `<nav class="fvTabs">${tabs.join('')}</nav>
      <div class="fvScene fvZone${r} ${moon ? 'fvMoon' : ''}">
        <canvas id="fvIsland" width="480" height="380" aria-label="${isleName(r)}"></canvas>
        ${pet ? '<canvas id="fvPet" width="64" height="64" aria-hidden="true"></canvas>' : ''}
        <span>${self ? t('我的预览', 'Preview') : t('只读快照', 'Read only')}</span>
        <small>${t('成熟 ', 'Ripe ')}${ripe}</small>
      </div>
      <div class="sfMeta"><b>${t('珍藏展示柜', 'Trophy case')}</b>
      ${self ? `<button class="sfBtn refresh" data-s="arrange">${t('布置展示柜', 'Arrange')} ›</button>` : t('精选 ', 'Selected ') + items.length + '/3'}
      </div>${shelf(items)}`
  }
  function edit(codes) {
    const t = labelOf
    const options = awards().map((pair) => trophy(pair, true, codes.includes(pair[0])))
    return `<div class="fvArrange"><div class="sfMeta"><b id="fvTotal">${codes.length}/3</b>
      <button data-s="saveShelf" class="sfBtn green">${t('保存陈列','Save display')}</button></div>
      <p class="sfHint">${t('按选择顺序展示最多三件珍藏。再次点选即可撤下。展示不会消耗作物。',
        'Pick up to three crops in display order. Tap again to remove. Crops are never consumed.')}</p></div>
      <div class="fvGrid">${options.join('')}</div>
      ${options.length ? '' : `<div class="sfBlank">${plotIcon(0,1,0)}${t('先收获一株作物，再来布置。','Harvest a crop to start your collection.')}</div>`}`
  }
  function draw(data, r, complete) {
    const canvas = $('fvIsland')
    if (!canvas) return
    const [fields, , pet, moon] = data
    const ctx = canvas.getContext('2d')
    const visitorPet = $('fvPet')
    const cells = sortedFields(r).map((i) => {
      const [x, y] = plotPoint(i)
      const tile = tiles.indexOf(fields[i])
      if (tile < 2) return { i, x, y, tile }
      const plant = tile >= 14
        ? { n: Math.floor((tile - 14) / 6), kind: (tile - 14) % 6, g: 1 }
        : { n: (tile - 2) % 6, kind: -1, g: tile < 8 ? 0.22 : 0.78 }
      return { i, x, y, tile, plant: { ...plant, region: r } }
    })
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let last = -1000
    function paint(ms) {
      if (!canvas.isConnected || !$('social').open) return
      if (!still) requestAnimationFrame(paint)
      if (ms - last < 80) return
      last = ms
      const t = sceneClock(ms)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (moon) drawMoonFarm(ctx, t, false, 0)
      else if (r) farmRegion(ctx, t, false, 0, r)
      else giLandscape(ctx, t, false, 0, 0.5)
      if (complete) koiFlag(ctx, t, r)
      for (const {i, x, y, tile} of cells)
        if (tile) ctx.drawImage(soilTile(i, false), x - 38, y - 19)
      for (const {x, y, plant} of cells) if (plant) gfCrop(ctx, x, y, plant, t)
      if (visitorPet && typeof drawClubArt === 'function') drawClubArt(visitorPet.getContext('2d'), pet, t)
    }
    paint(performance.now())
  }
  return { valid, validFrame, frame, snapshot, selected, display, edit, draw }
})()

// Use the same narrow schema on the server and for incoming offline cards.
if (typeof module !== 'undefined' && module.exports) module.exports = farmVisits
