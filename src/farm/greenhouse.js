const greenhouse = (() => {
  const m = plantMutations, t = labelOf, room = islandSheet
  const climates = ['Sunny', 'Rain', 'Storm', 'Snow', 'Full moon', 'Meteors']
  const climateName = id => t(sky[id], climates[id])
  const typeName = id => m.name(id)
  let target, variety, choice, lastWeather, lastReady
  const fieldLabel = i => t('田 ' + fieldNumber(i), 'Plot ' + fieldNumber(i))
  const fieldText = i => {
    const p = s.plots[i]
    return fieldLabel(i) + ' · ' + (!p ? t('空田', 'Empty') : fruitLabel(s.isle, p.n) +
      (p.g === 1 ? t('（已成熟）', ' (ripe)') : m.valid(p.infusion) ? ' · ' + typeName(p.infusion) : ''))
  }
  const entry = (r, n, id) => fieldsIn(r).find(i => {
    const p = s.plots[i]
    return p?.n === n && (p.mutation ?? p.infusion) === id
  })
  function open(i, id = weather(gameTime()), n = seed) {
    advance(gameTime())
    const plots = fieldsIn()
    if (i != null && plots.includes(i)) target = i
    else if (plots.includes(selected) && (!s.plots[selected] || m.eligible(s.plots[selected]))) target = selected
    else target = openGround() ?? plots.find(j => m.eligible(s.plots[j])) ?? plots[0]
    variety = s.plots[target]?.n ?? n
    choice = s.plots[target]?.infusion ?? s.plots[target]?.mutation ?? id
    render()
  }
  function option(id, text, current) {
    return `<option value="${id}" ${id === current ? 'selected' : ''}>${text}</option>`
  }
  function render(warning = '') {
    const r = s.isle, p = s.plots[target], w = weather(gameTime())
    const n = variety, fruit = fruitLabel(r, n), name = typeName(choice)
    const price = m.cost(choice, w), ripe = p?.g === 1, locked = m.valid(p?.infusion)
    const unavailable = !p && !s.bag[n]
    const owned = m.count(r, n, choice)
    const k = p?.aim
    const preview = k == null ? name + t('', ' ') + fruit :
      [t(kinds[k], qualityEN[k]), name, fruit].join(t('', ' '))
    const progress = k == null ? (owned ? t('已收获 ', 'Harvested ') + owned : t('未收集', 'Missing')) :
      (m.combo(r, n, k, choice) ? t('已收集', 'Collected') : t('新组合', 'New combo'))
    lastWeather = w
    lastReady = ripe
    const choosePlot = fieldsIn().map(i => option(i, fieldText(i), target)).join('')
    const chooseSeed = crops.map((_, j) => option(j, fruitLabel(r, j) + ' ×' + s.bag[j], n)).join('')
    const cards = m.types.map((info, id) => `
      <button class="mtType mt${id}" data-mt="type ${id}" aria-pressed="${choice === id}">
        ${plotIcon(n, k, r, id)}<span><b>${typeName(id)}</b>
        <small>${climateName(id)} · ×${info.factor}</small></span>
        ${id === w ? '<i>' + t('当前', 'Now') + '</i>' : ''}
      </button>`).join('')
    const materials = m.free() ? t('首次免花粉', 'First treatment free') :
      t(`${fruit}花粉 ${s.mat[n]} / ${price}`, `${fruit} pollen ${s.mat[n]} / ${price}`)
    const hint = ripe ? t('已成熟，收获后可再播种。', 'Ripe. Harvest to plant again.') :
      locked ? t('已锁定' + typeName(p.infusion) + '，不可重复变异。', typeName(p.infusion) + ' already set.') :
      unavailable ? t('没有这种种子，可换种或去种子袋补充。', 'No seeds. Choose another or visit your seed bag.') :
      s.mat[n] < price ? t('收获' + fruit + '可获得花粉。', 'Harvest ' + fruit + ' for pollen.') :
      p ? t('成熟时必定变异，品质不受影响。', 'Guaranteed on ripening. Quality is unchanged.') :
      t('消耗 1 粒库存种子，成熟时必定变异。', 'Uses 1 stored seed. Guaranteed on ripening.')
    const go = ripe || locked || unavailable
    const action = go ? (unavailable ? t('去种子袋', 'Seed bag') : t('查看田块', 'View plot')) :
      (p ? t('锁定', 'Apply ') : t('播种', 'Plant ')) + t(' · ', '') + name
    const current = room.querySelector('.iskBody')
    const top = $('mutationLab') ? current.scrollTop : 0
    sheet(t('变异温室', 'Mutation Lab'), `
      <div id="mutationLab">
        ${albumTabs(r, 'lab')}
        <div class="mtScene mt${choice}">
          <canvas width="168" height="90" aria-hidden="true"></canvas>
          <div><small>${t('成熟预览', 'Preview')} · ${progress}</small>
            <strong>${preview}</strong>
            <b>${t('估值', 'Raw value')} ×${num(m.comboFactor(k ?? 0, choice))}</b>
          </div>
        </div>
        <div class="mtPick">
          <label>${t('目标田块', 'Plot')}<select id="mtPlot">${choosePlot}</select></label>
          ${p ? '<span id="mtGrowth"></span>' : `<label>${t('种子', 'Seed')}<select id="mtSeed">${chooseSeed}</select></label>`}
        </div>
        <div class="mtWeather"><b>${climateName(w)} · <span id="mtClock"></span></b>
          <span>${t('天气匹配减 1 花粉', 'Weather match −1 pollen')}${manor.pollen() ?
            t(' · 研究减 ' + manor.pollen() + '，最低 1', ' · Research −' + manor.pollen() + ', min 1') : ''}</span></div>
        <div class="mtCards">${cards}</div>
        <div class="mtCost"><div>
          ${go ? '' : '<b>' + materials + '</b>'}
          <p role="status">${warning || hint}</p></div>
          <button class="mainbtn" data-mt="${go ? 'view' : 'apply ' + price}" ${!go && s.mat[n] < price ? 'disabled' : ''}>${action}</button>
        </div>
        <p class="mtTip">${t(`自然变异看成熟时的天气，概率为 ${m.chance({})}%，浇水后为 ${m.chance({wet:true, region:r})}%。可与品质和天气属性叠加。`,
          `Weather mutation at ripening · ${m.chance({})}% dry, ${m.chance({wet:true, region:r})}% watered. Stacks with quality and weather traits.`)}</p>
      </div>`, '', isleName(r))
    room.querySelector('.iskBody').scrollTop = top
    tick()
  }
  function tick() {
    if (!room.open || !$('mutationLab')) return
    const now = gameTime(), p = s.plots[target]
    if (lastWeather !== weather(now) || lastReady !== (p?.g === 1)) return render()
    $('mtClock').textContent = Math.ceil((s.start + (zone(now) + 1) * 45000 - now) / 1000) + 's'
    if (p) $('mtGrowth').textContent = (p.g === 1 ? t('已成熟', 'Ripe') : t('生长中 ', 'Growth ') + Math.floor(p.g * 100) + '%')
  }
  function paint(time) {
    paintGreenhouse($('mutationLab').querySelector('.mtScene canvas'), time, variety, s.isle, choice, s.plots[target]?.aim)
  }
  function viewField(i) {
    room.close()
    if (!s.plots[i]) seed = variety
    enterFields(isleOf(i), i)
    refresh()
    sceneDetails.select()
    if (!s.plots[i]) {
      if (sceneDetails.card()) $('detailHandle').click()
      $('buySeed').scrollIntoView({ block: 'nearest' })
    }
  }
  function apply(price) {
    if (staleBook || olderJournal()) return render(t('其他页面已更新存档，请刷新。', 'Another tab saved progress. Refresh first.'))
    const now = gameTime()
    advance(now)
    const p = s.plots[target], n = variety
    // Validate the original plot and quote again. Ripening or a weather change
    // while choosing a recipe must never charge pollen for a different result.
    if (!fieldsIn().includes(target) || (p ? p.n !== n || !m.eligible(p) : !s.bag[n])) return render()
    const crop = p || plant(n)
    if (!m.infuse(crop, choice, weather(now), price)) return render(t('请确认最新花粉用量。', 'Check the updated pollen cost.'))
    selected = target
    if (!p) {
      seed = n
      s.bag[n]--
      sowField(target, null, crop)
    }
    globalThis.farmCloud?.record('infuse', target, choice)
    bookState.revision++
    viewField(target)
    burst(target, 'wish', crop)
    chime([523, 784, 988, 1319])
    note(fieldLabel(target) + ' · ' + t('已锁定', 'Guaranteed ') + typeName(choice) + ' ×' + m.factor(choice))
  }
  function album(r) {
    const grid = fruitRows[r].map((_, n) => {
      const fruit = fruitLabel(r, n)
      const cells = m.types.map((_, id) => {
        const count = m.count(r, n, id), waiting = entry(r, n, id) != null
        const title = fruit + ' · ' + typeName(id) + ' · ' +
          (count ? t('已收获 ', 'Harvested ') + count : waiting ? t('田里已有', 'In field') : t('未收集', 'Missing'))
        return `<button class="mt${id} ${count ? 'found' : waiting ? 'waiting' : ''}" title="${title}" aria-label="${title}"
          data-mt="entry ${r} ${n} ${id}">${count ? plotIcon(n, 0, r, id) : waiting ? '◷' : '?'}</button>`
      }).join('')
      return '<strong>' + fruit + (m.found(r, n) === 6 ? ' ★' : '') + '</strong>' + cells
    }).join('')
    sheet(t('变异图鉴', 'Mutations'), `
      ${albumTabs(r, 'mutations')}
      <div class="iskTabs">${islandTabs(r, 'mutations', m.collected)}</div>
      <div class="iskGrid mtGrid"><strong>${t('作物', 'Fruit')}</strong>
        ${m.types.map((_, id) => `<b title="${typeName(id)}"><canvas width="18" height="16" data-bud="${id}"></canvas>${typeName(id)}</b>`).join('')}
        ${grid}
      </div>
      <div class="iskFoot"><span>${t('点击格子查看详情。收获同种作物的六种变异，送一粒杂交种子。', 'Tap a cell for details. Collect all six on one fruit to earn a hybrid seed.')}</span>
      <button data-mt="open">${t('去温室', 'Lab')} ›</button></div>`, '', m.total() + '/144')
    for (const el of room.querySelectorAll('[data-bud]')) cropMutationArt.bud(el.getContext('2d'), 9, 8, 0, +el.dataset.bud)
  }
  function detail(r, n, id) {
    const count = m.count(r, n, id), i = entry(r, n, id)
    const plot = fieldsIn(r).find(j => m.eligible(s.plots[j]) && s.plots[j].n === n) ?? openGround(r)
    const cmd = !s.zones[r] ? 'data-a="gate ' + r + '"' :
      i != null || plot == null ? 'data-a="visit ' + r + ' ' + (i ?? fieldsIn(r)[0]) + '"' :
      `data-mt="grow ${plot} ${id} ${n}"`
    const action = !s.zones[r] ? t('开岛条件', 'Island goals') : i != null ? t('查看田块', 'View plot') :
      plot == null ? t('去收获', 'Harvest') : t('去变异', 'Cultivate')
    sheet(isleName(r) + ' · ' + t('变异记录', 'Mutation'), `
      <div class="iskHero mt${id}">${plotIcon(n, 0, r, id)}<div>
        <strong>${typeName(id)} ${fruitLabel(r, n)} · ×${m.factor(id)}</strong>
        <div>${climateName(id)} · ${t('收获 ', 'Harvested ')}${count}</div>
      </div></div>
      <div class="iskFoot"><span>${i != null ? fieldLabel(i) + t(' 已种下，收获后记录。', ' · Harvest to record.') :
        plot == null && s.zones[r] ? t('没有合适的幼苗或空田。', 'No matching sprout or empty plot.') :
        t('可在对应天气成熟时自然变异，也可用花粉指定。', 'Ripen in matching weather for a chance, or guarantee it with pollen.')}</span>
        <button class="iskGo" ${cmd}>${action}</button></div>`, 'mutations ' + r)
  }
  room.addEventListener('click', e => {
    const button = e.target.closest('[data-mt]')
    if (!button || button.disabled) return
    const [cmd, ...args] = button.dataset.mt.split(' ')
    const [a, b, c] = args.map(Number)
    if (cmd === 'open') open()
    if (cmd === 'type') {
      choice = a
      render()
      room.querySelector(`[data-mt="type ${a}"]`).focus({ preventScroll: true })
      ding(392 + 44 * a)
    }
    if (cmd === 'view') viewField(target)
    if (cmd === 'apply') apply(a)
    if (cmd === 'entry') detail(a, b, c)
    if (cmd === 'grow') {
      enterFields(isleOf(a), a)
      refresh()
      open(a, b, c)
    }
  })
  room.addEventListener('change', e => {
    if (e.target.id === 'mtPlot') open(+e.target.value, choice, variety)
    if (e.target.id === 'mtSeed') open(target, choice, +e.target.value)
  })
  function land() {
    if (location.hash === '#mutations') open()
  }
  window.addEventListener('hashchange', land)
  room.addEventListener('close', () => {
    if (location.hash === '#mutations' || location.hash === '#ultimate') {
      try { history.replaceState(null, '', '#farm') } catch {}
    }
  })
  pollenFlask($('mutationDoor').querySelector('canvas').getContext('2d'), 18, 18)
  $('mutationDoor').onclick = () => open()
  $('mutate').onclick = () => open(selected)
  return { land, tick, paint, album, open }
})()
