const contractName = route => route >= 4 ? labelOf('环岛远航', 'Grand Tour') : isleName(route)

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
      <p>${t('远航典藏已开启。继续远航收集印记，解锁四款专属岛屿装饰。', 'Tour collection unlocked. Earn marks on future tours to place four exclusive designs on your islands.')}</p>
      <button id="tourShelf">${tourDesigns.map(designIcon).join('')} ›</button>
      <button id="nextTour" class="mainbtn">${t('选择下一单', 'Choose a shipment')} ›</button>
      <details><summary>${t('查看升级', 'View upgrades')}</summary><ol>${tourMilestones()}</ol></details>
    </div>`)
  drawDesigns()
  $('tourShelf').setAttribute('aria-label', t('查看远航典藏', 'View tour collection'))
  $('tourShelf').onclick = () => tourCollection()
  $('nextTour').onclick = () => contractBoard(4)
}

function contractBoard(route = s.isle, message = '') {
  const t = labelOf, english = bookState.language === 'en'
  if (route === 5 && !contracts.available(5)) route = 4
  const deal = contracts.offer(route)
  const tour = route >= 4
  const collecting = tour && deal?.turn >= 4
  const choice = collecting && contracts.available(5)
  const options = [0, 1, 2, 3, 4].filter(r => r === 4 || contracts.available(r))
  const title = t('岛屿合约', 'Island contracts')
  const name = need => exchangeName(need, english)

  function row(need, i) {
    const item = deal.items[i], q = item ? exchangeGood(item) : need
    const action = need.n < 6 ? t('去田里', 'Farm') : need.n < 10 ? t('工坊', 'Kitchen') : t('小镇', 'Town')
    return `<div class="item">
      ${goodPic(q)}
      <span>${name(q)}${need.n < 6 && tour && (!collecting || !item) ? `<small>${isleName(need.region)}</small>` : ''}</span>
      ${item ? `<b>✓ ${num(q.v)}</b>` : `<button class="secondary" data-source="${i}">${action} ›</button>`}
    </div>`
  }
  function cargo() {
    if (!collecting) return deal.need.map(row).join('')
    // Keep the actions for missing items visible above the packed goods.
    const missing = [], packed = []
    deal.need.forEach((need, i) => {
      const list = deal.items[i] ? packed : missing
      list.push(row(need, i))
    })
    return missing.join('') + `<div class="packedGoods">${packed.join('')}</div>`
  }
  const send = choice ? t('交付' + shipmentName(route) + '单', 'Deliver ' + shipmentName(route)) : t('交付', 'Deliver')
  const nextRoute = route === 5 && contracts.marks() + deal.reward >= tourDesigns.at(-1).marks ? 4 : route
  const next = deal ? contracts.manifest(nextRoute, deal.turn + 1).map(name).join(' · ') : ''
  const reward = tour && deal && deal.turn < 4
    ? t('永久升级 · ', 'Permanent upgrade · ') + isleName(deal.turn) : ''
  const progress = s.land < 64 ? s.land + '/64' : P.contracts[4] < 4 ? P.contracts[4] + '/4' : markCount(contracts.marks())
  modal(title, `
    <div id="contracts" data-intl-ignore>
      <div class="row">
        <select id="contractRoute" aria-label="${title}">
          ${options.map(r => `<option value="${r}" ${r === (tour ? 4 : route) ? 'selected' : ''}>
            ${contractName(r)}${contracts.offer(r)?.ready || (r === 4 && contracts.offer(5)?.ready) ? ' ✓' : ''}
          </option>`).join('')}
        </select>
        <b>${deal ? t('已交付 ', 'Delivered ') + deal.turn : s.land + '/64 ' + t('块田', 'plots')}</b>
      </div>
      ${message ? `<p class="contractNote" role="status">${message}</p>` : ''}
      ${deal ? `
        ${collecting ? tourChoices(route) : ''}
        ${!tour ? `<small class="contractDaily">${deal.remaining ?
          t('本岛今日加奖剩余 ' + deal.remaining + '/4 单', 'Bonus deliveries left here today · ' + deal.remaining + '/4') :
          t('本岛今日加奖已用完，明日恢复。', 'Regular rate. This island’s bonuses return tomorrow.')}</small>` : ''}
        ${cargo()}
        <div class="contractPrize">
          <b>+${deal.xp} XP · +${deal.stamps} ${t('邮票', 'stamps')}</b>
          ${deal.ready && !choice ? `<span>${num(deal.total-deal.bonus)}${t(' 货值 + ', ' resale + ')}${num(deal.bonus)}${t(' 奖金', ' bonus')}</span>` : ''}
          ${reward ? `<span>${reward}</span>` : ''}
        </div>
        <button class="mainbtn" id="shipContract" ${deal.ready ? '' : 'disabled'}>
          ${deal.ready ? send + ' · ' + num(deal.total) : t('货值 + ', 'Goods + ') + num(deal.bonus)}${t(' 金币', ' coins')}
        </button>
        ${choice ? `<small class="contractDaily">${t('交付后两单一起刷新', 'Delivering replaces both offers.')}</small>` : ''}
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
  if (collecting) {
    drawDesigns()
    $('tourShelf').onclick = () => tourCollection()
    for (const button of $('shipments')?.querySelectorAll('button') ?? []) {
      button.onclick = () => {
        const trip = +button.dataset.shipment
        if (route === trip) return
        bookState.tourRoute = trip
        save()
        contractBoard(trip)
      }
    }
  }
  $('contractRoute').onchange = e => contractBoard(+e.target.value === 4 ? tourRoute() : +e.target.value)
  $('backToPort').onclick = () => port(0)
  if (!tour) $('grandTour').onclick = () => contractBoard(tourRoute())
  if (!deal) return
  for (const button of $('contracts').querySelectorAll('[data-source]')) {
    button.onclick = () => findContractGood(deal.need[+button.dataset.source], route)
  }
  $('shipContract').onclick = () => {
    const ids = deal.items.map(q => q.id)
    const target = contracts.nextDesign()
    if (staleBook || olderJournal() || deal.total !== contracts.offer(route)?.total || !contracts.deliver(route, deal.turn, ids)) {
      return contractBoard(route, t('合约已变动，请重新核对。', 'Offer changed. Check this delivery again.'))
    }
    globalThis.farmCloud?.record('contract', route, deal.turn, ids)
    bookState.revision++
    refresh()
    chime([392, 494, 659, 784, 988])
    const receipt = t('已交付', 'Delivered') + ' · +' + num(deal.total) + t(' 金币', ' coins') +
      ' · +' + deal.xp + ' XP · +' + deal.stamps + t(' 邮票', ' stamps') +
      (deal.reward ? ' · +' + markCount(deal.reward) : '')
    if (tour && deal.turn === 3) return tourComplete(receipt)
    if (deal.reward && contracts.marks() >= target.marks) return tourCollection(receipt, target)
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
