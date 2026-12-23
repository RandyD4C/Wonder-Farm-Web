function projectButton() {
  const n = islandProjects.sites.reduce((sum, _, r) => sum + islandProjects.level(r), 0)
  return `<button id="projectDoor">${labelOf('岛屿工程', 'Projects')} · ${n}/8 ›</button>`
}

function useProject(region) {
  closeModal()
  if (farmSweep.active()) farmSweep.exit()
  if (region === 0) {
    if (grazing || sailing || inTown) ranchSwitch(false)
    return sceneDetails.seeds()
  }
  if (region === 1) return port(1)
  if (region === 2) return ranchSwitch(true)
  if (!inTown) ranchSwitch(false, true, true)
  tOpenWorks()
}

function projectBoard(region = null, message = '') {
  if (!islandProjects.open()) return
  const t = labelOf, { sites, level, seedTarget } = islandProjects
  const title = r => t(sites[r].zh, sites[r].en)
  const art = (r, stage) => `<canvas width="64" height="76" aria-hidden="true" data-project="${r}" data-stage="${stage}"></canvas>`
  const stageName = stage => t('第 ' + stage + ' 期', 'Stage ' + stage)
  function benefit(r, stage) {
    if (r === 0) return t('在种子袋一键买齐五种普通种子，各补足 ' + seedTarget(stage) + ' 粒',
      'Buy standard seeds in one tap, up to ' + seedTarget(stage) + ' each')
    if (r === 1) return t('工坊熬制用时 −' + 25*stage + '%', 'Kitchen time −' + 25*stage + '%')
    if (r === 2) return t('鸡蛋和牛奶用时 −' + 4*stage + ' 秒', 'Eggs and milk −' + 4*stage + 's')
    return t('面粉、面包和奶酪用时 −' + 3*stage + ' 秒', 'Flour, bread and cheese −' + 3*stage + 's')
  }
  const selected = sites[region]
  const coins = t(' 金币', ' coins')
  function overview() {
    return sites.map(({ costs }, r) => {
      const current = level(r), stage = Math.min(2, current+1)
      return `<button class="projectItem" data-site="${r}">
        ${art(r, stage)}<span><b>${title(r)}</b> · ${isleName(r)}<small>${benefit(r, stage)}</small></span>
        <b>${current === 2 ? t('已竣工', 'Built') : num(costs[current])} ›</b>
      </button>`
    }).join('')
  }
  const current = level(region), price = selected?.costs[current]
  function detail() {
    const short = price - s.cash
    const here = !grazing && !sailing && !inTown && s.isle === region
    const action = t(['种子袋', '工坊', '牧场', '生产工坊'][region], ['Seeds', 'Kitchen', 'Ranch', 'Craft'][region])
    return selected.costs.map((cost, i) => `<div class="projectItem">
      ${art(region, i+1)}<span><b>${stageName(i+1)} · ${current > i ? t('已完工', 'Built') + ' ✓' : num(cost) + coins}</b>
      <small>${benefit(region, i+1)}</small></span></div>`).join('') +
      (price ? `<button class="mainbtn" id="fundProject" ${short > 0 ? 'disabled' : ''}>
        ${short > 0 ? t('还差 ', 'Need ') + num(short) + t(' 金币', ' more coins') :
          t('建造', 'Build ') + stageName(current+1) + ' · ' + num(price) + coins}</button>` : '') +
      (current ? `<div class="row">
        <button id="useProject">${action} ›</button>
        ${here ? '' : `<button id="visitProject">${t('前往','Visit ')}${isleName(region)} ›</button>`}
      </div>` : '')
  }
  modal(selected ? title(region) + ' · ' + isleName(region) : t('岛屿工程', 'Island projects'), `
    <div id="contracts" data-intl-ignore>
      <div class="row"><b>${walletBalance('cash')}${coins}</b>
        <button id="projectBack">‹ ${selected ? t('全部工程', 'All projects') : contractName(4)}</button>
      </div>
      ${message ? `<p role="status" class="contractNote">${message}</p>` : ''}
      ${selected ? detail() : overview()}
    </div>`)
  for (const cv of $('contracts').querySelectorAll('[data-project]')) {
    const g = cv.getContext('2d')
    g.translate(32, 54)
    projectArt.draw(g, +cv.dataset.project, +cv.dataset.stage)
  }
  for (const b of $('contracts').querySelectorAll('[data-site]')) b.onclick = () => projectBoard(+b.dataset.site)
  $('projectBack').onclick = () => selected ? projectBoard() : contractBoard(tourRoute())
  function visit() {
    closeModal()
    if (farmSweep.active()) farmSweep.exit()
    if (grazing || sailing || inTown) ranchSwitch(false)
    sceneDetails.close()
    enterFields(region)
    refresh()
  }
  if ($('visitProject')) $('visitProject').onclick = visit
  if ($('useProject')) $('useProject').onclick = () => useProject(region)
  if ($('fundProject')) $('fundProject').onclick = () => {
    if (staleBook || olderJournal() || !islandProjects.build(region, current, price)) {
      return projectBoard(region, t('进度已改变，请重新核对。', 'Progress changed. Check the project again.'))
    }
    globalThis.farmCloud?.record('project', region, current, price)
    bookState.revision++
    visit()
    chime([392, 523, 659, 784, 1047])
    note(title(region) + ' · ' + stageName(current+1) + ' ✓ · ' + benefit(region, current+1), 3600)
  }
}
