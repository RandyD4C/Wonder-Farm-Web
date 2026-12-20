const contractName = route => route === 4 ? labelOf('环岛远航', 'Grand Tour') : isleName(route)

function tourMilestones() {
  return islandNames.map((_, r) =>
    `<li class="${islandMastered(r) ? 'earned' : ''}">
      <b>${islandMastered(r) ? '✓' : r + 1} · ${isleName(r)}</b> ${islandTrait(r, true)}
    </li>`).join('')
}

function tourComplete(receipt) {
  const t = labelOf
  modal(t('环岛远航完成', 'Grand Tour complete'), `
    <div id="contracts" data-intl-ignore>
      <p class="contractNote" role="status">${receipt}</p>
      <b>${t('永久升级', 'Permanent upgrades')} · 4/4</b>
      <ol>${tourMilestones()}</ol>
      <button id="nextTour" class="mainbtn">${t('下一趟远航', 'Next tour')} ›</button>
    </div>`)
  $('nextTour').onclick = () => contractBoard(4)
}

function contractBoard(route = s.isle, message = '') {
  const t = labelOf, english = bookState.language === 'en'
  const deal = contracts.offer(route)
  const tour = route === 4
  const options = [0, 1, 2, 3, 4].filter(r => r === 4 || contracts.available(r))
  const title = t('岛屿合约', 'Island contracts')
  const name = need => exchangeName(need, english)

  function row(need, i) {
    const item = deal.items[i], q = item ? exchangeGood(item) : need
    const action = need.n < 6 ? t('去田里', 'Farm') : need.n < 10 ? t('工坊', 'Kitchen') : t('小镇', 'Town')
    return `<div class="item">
      ${goodPic(q)}
      <span>${name(q)}${need.n < 6 && tour ? `<small>${isleName(need.region)}</small>` : ''}</span>
      ${item ? `<b>✓ ${num(q.v)}</b>` : `<button class="secondary" data-source="${i}">${action} ›</button>`}
    </div>`
  }
  const next = deal ? contracts.manifest(route, deal.turn + 1).map(name).join(' · ') : ''
  const reward = tour && deal && deal.turn < 4
    ? t('永久升级 · ', 'Permanent upgrade · ') + isleName(deal.turn) : ''
  const progress = s.land < 64 ? s.land + '/64' : Math.min(4, P.contracts[4]) + '/4'
  modal(title, `
    <div id="contracts" data-intl-ignore>
      <div class="row">
        <select id="contractRoute" aria-label="${title}">
          ${options.map(r => `<option value="${r}" ${r === route ? 'selected' : ''}>
            ${contractName(r)}${contracts.offer(r)?.ready ? ' ✓' : ''}
          </option>`).join('')}
        </select>
        <b>${deal ? t('已交付 ', 'Delivered ') + deal.turn : s.land + '/64 ' + t('块田', 'plots')}</b>
      </div>
      ${message ? `<p class="contractNote" role="status">${message}</p>` : ''}
      ${deal ? `
        ${deal.need.map(row).join('')}
        <div class="contractPrize">
          <b>+${deal.xp} XP · +${deal.stamps} ${t('邮票', 'stamps')}</b>
          ${reward ? `<span>${reward}</span>` : ''}
        </div>
        <button class="mainbtn" id="shipContract" ${deal.ready ? '' : 'disabled'}>
          ${deal.ready ? t('交付 · ', 'Deliver · ') + num(deal.total) : t('货值 + ', 'Goods + ') + deal.bonus}${t(' 金币', ' coins')}
        </button>
        <p class="nextContract">${t('下单需要', 'Up next')} · ${next}</p>` :
        `<p>${t('拥有全部 64 块田后，交付四岛鲜果和加工品，永久提升各岛加成。',
          'Own all 64 plots to deliver fruit from all four islands with kitchen and town goods. Each of the first four tours permanently upgrades a farm.')}</p>`}
      ${tour ? `<details ${deal ? '' : 'open'}><summary>${t('永久升级', 'Permanent upgrades')} · ${Math.min(4, P.contracts[4])}/4</summary>
        <ol>${tourMilestones()}</ol></details>` : ''}
      <div class="row">
        <button id="backToPort">${t('云港商行', 'Sky Port')}</button>
        ${tour ? '' : `<button id="grandTour">${contractName(4)} · ${progress} ›</button>`}
      </div>
    </div>`)
  drawGoods($('contracts'))
  $('contractRoute').onchange = e => contractBoard(+e.target.value)
  $('backToPort').onclick = () => port(0)
  if (!tour) $('grandTour').onclick = () => contractBoard(4)
  if (!deal) return
  for (const button of $('contracts').querySelectorAll('[data-source]')) {
    button.onclick = () => findContractGood(deal.need[+button.dataset.source], route)
  }
  $('shipContract').onclick = () => {
    const ids = deal.items.map(q => q.id)
    if (staleBook || olderJournal() || !contracts.deliver(route, deal.turn, ids)) {
      return contractBoard(route, t('库存已变动，请重新核对。', 'Storage changed. Check this delivery again.'))
    }
    globalThis.farmCloud?.record('contract', route, deal.turn, ids)
    bookState.revision++
    refresh()
    chime([392, 494, 659, 784, 988])
    const receipt = t('已交付', 'Delivered') + ' · +' + num(deal.total) + t(' 金币', ' coins') +
      ' · +' + deal.xp + ' XP · +' + deal.stamps + t(' 邮票', ' stamps')
    if (tour && deal.turn === 3) return tourComplete(receipt)
    contractBoard(route, receipt + (reward ? ' · ' + reward : ''))
  }
}

function findContractGood({ n, region }, route) {
  if (n >= 6 && n < 10) {
    if (P.pot) return port(1)
    const held = contracts.offer(route).items.some(q => q?.n < 6)
    const hint = held ? labelOf(' · 已预留交付所需的鲜果', ' · Delivery fruit set aside') : labelOf(' · 合约配方', ' · Contract recipe')
    port(1, contractName(route) + hint, route)
    $('recipe' + n)?.scrollIntoView({ block: 'center' })
    return
  }
  closeModal()
  if (n >= 12) {
    if (!inTown) ranchSwitch(false, true, true)
    tGoSource(n)
    if (!tChoice) sceneDetails.select()
    return
  }
  if (farmSweep.active()) farmSweep.exit()
  if (grazing || inTown || sailing) ranchSwitch(false)
  const growing = fieldsIn(region).filter(i => s.plots[i]?.n === n)
  const plot = growing.find(i => s.plots[i].g === 1) ?? growing[0]
  enterFields(region, plot ?? openGround(region))
  if (plot == null) pickSeed(n)
  refresh()
  if (!$('modal').open) {
    sceneDetails.select()
    if (plot != null || openGround(region) != null) {
      note(labelOf('成熟后选择「收进仓库」。', 'Store the crop when ripe.'))
    }
  }
}
