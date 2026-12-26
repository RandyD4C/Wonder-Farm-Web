const contractName = route => route >= festivalRoute ? labelOf('海岛节庆', 'Island festival') :
  route >= 4 ? labelOf('环岛远航', 'Grand Tour') : isleName(route)

function chooseShipment(route) {
  bookState.tourRoute = route
  save()
  contractBoard(route)
}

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
      <div class="row">${projectButton()}</div>
      <details><summary>${t('查看升级', 'View upgrades')}</summary><ol>${tourMilestones()}</ol></details>
    </div>`)
  drawDesigns()
  $('tourShelf').setAttribute('aria-label', t('查看远航典藏', 'View tour collection'))
  $('tourShelf').onclick = () => tourCollection()
  $('nextTour').onclick = () => contractBoard(4)
  $('projectDoor').onclick = () => projectBoard()
}

function contractBoard(route = s.isle, message = '') {
  const t = labelOf, english = bookState.language === 'en'
  if (route > 4 && !contracts.available(route)) route = tourRoute()
  const deal = contracts.offer(route)
  const tour = route >= 4
  const collecting = tour && P.contracts[4] >= 4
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
  function renewChoice() {
    if (!deal.renewals.length) return ''
    const chosen = deal.renewals.includes(bookState.renewIsland) ? bookState.renewIsland : s.isle
    return `<label class="renewChoice">${t('下次采摘奖励', 'Next harvest bonus')}
      <select id="renewIsland">${deal.renewals.map(r => {
        const { full } = islandDemand.offer(r)
        return `<option value="${r}" ${r === chosen ? 'selected' : ''}>${isleName(r)} +${num(full)}</option>`
      }).join('')}</select></label>`
  }
  const shipment = deal?.event && contracts.available(craftRoute) ? menuName(route) : shipmentName(route)
  const send = deal?.assist ? t('用券交付', 'Use pass & deliver') : collecting ?
    t('交付' + shipment + '单', 'Deliver ' + shipment) : t('交付', 'Deliver')
  const canSend = deal?.ready || deal?.assist
  const unlocksFestival = deal?.reward && contracts.marks() + deal.reward >= tourDesigns.at(-1).marks
  const next = deal ? (unlocksFestival ? contracts.manifest(festivalRoute, 0) :
    contracts.manifest(route, deal.turn + 1)).map(name).join(' · ') : ''
  const reward = tour && !collecting && deal
    ? t('永久升级 · ', 'Permanent upgrade · ') + isleName(deal.turn) : ''
  const progress = s.land < 64 ? s.land + '/64' : P.contracts[4] < 4 ? P.contracts[4] + '/4' : markCount(contracts.marks())
  modal(title, `
    <div id="contracts" data-intl-ignore>
      <div class="row">
        <select id="contractRoute" aria-label="${title}">
          ${options.map(r => `<option value="${r}" ${r === (tour ? 4 : route) ? 'selected' : ''}>
            ${contractName(r)}${contracts.offer(r)?.ready || (r === 4 && [5, festivalRoute, craftRoute].some(id => contracts.offer(id)?.ready)) ? ' ✓' : ''}
          </option>`).join('')}
        </select>
        ${islandProjects.open() ? projectButton() : `<b>${deal ? t('已交付 ', 'Delivered ') + deal.turn : s.land + '/64 ' + t('块田', 'plots')}</b>`}
      </div>
      ${message ? `<p class="contractNote" role="status">${message}</p>` : ''}
      ${islandShows.unlocked() || islandShows.progress() ? showDoor() : ''}
      ${deal ? `
        ${collecting ? tourChoices(route) : ''}
        ${!tour ? `<small class="contractDaily">${deal.remaining ?
          t('本岛今日加奖剩余 ' + deal.remaining + '/4 单', 'Bonus deliveries left here today · ' + deal.remaining + '/4') :
          t('本岛今日加奖已用完，明日恢复。', 'Regular rate. This island’s bonuses return tomorrow.')}</small>` : ''}
        ${cargo()}
        ${tour ? passOptions(deal) : ''}
        ${renewChoice()}
        <div class="contractPrize">
          <b>+${deal.xp} XP · +${deal.stamps} ${t('邮票', 'stamps')}</b>
          ${canSend && (!choice || deal.assist) ? `<span>${num(deal.total-deal.bonus)}${t(' 货值 + ', ' resale + ')}${num(deal.bonus)}${t(' 奖金', ' bonus')}</span>` : ''}
          ${reward ? `<span>${reward}</span>` : ''}
        </div>
        <button class="mainbtn" id="shipContract" ${canSend ? '' : 'disabled'}>
          ${canSend ? send + ' · ' + num(deal.total) : t('货值 + ', 'Goods + ') + num(deal.bonus)}${t(' 金币', ' coins')}
        </button>
        ${choice ? `<small class="contractDaily">${t('交付后两单一起刷新', 'Delivering replaces both offers.')}</small>` : ''}
        <p class="nextContract">${t('下单需要', 'Up next')} · ${next}</p>` :
        `<p>${t('拥有全部 64 块田后，交付四岛鲜果和加工品，永久提升各岛加成。',
          'Own all 64 plots to deliver fruit from all four islands with kitchen and town goods. Each of the first four tours permanently upgrades a farm.')}</p>`}
      ${tour ? `<details ${deal ? '' : 'open'}><summary>${t('永久升级', 'Permanent upgrades')} · ${Math.min(4, P.contracts[4])}/4</summary>
        <ol>${tourMilestones()}</ol></details>` : ''}
      ${!islandShows.unlocked() && !islandShows.progress() ? showDoor() : ''}
      <div class="row">
        <button id="backToPort">${t('云港商行', 'Sky Port')}</button>
        ${tour ? '' : `<button id="grandTour">${contractName(4)} · ${progress} ›</button>`}
      </div>
    </div>`)
  drawGoods($('contracts'))
  if ($('projectDoor')) $('projectDoor').onclick = () => projectBoard()
  bindPassGames(route)
  if (collecting) {
    drawDesigns()
    $('tourShelf').onclick = () => contracts.nextDesign() ? tourCollection() : festivalShelf()
    for (const button of $('shipments')?.querySelectorAll('button') ?? []) {
      button.onclick = () => {
        const trip = +(button.dataset.menu ?? button.dataset.shipment)
        if (button.getAttribute('aria-pressed') === 'true') return
        chooseShipment(trip)
      }
    }
  }
  $('contractRoute').onchange = e => contractBoard(+e.target.value === 4 ? tourRoute() : +e.target.value)
  $('backToPort').onclick = () => port(0)
  if (!tour) $('grandTour').onclick = () => contractBoard(tourRoute())
  if (!deal) return
  // Follow the chosen island across sourcing trips, even when another
  // island supplies the last ingredient.
  function rememberIsland() {
    if (!$('renewIsland')) return
    bookState.renewIsland = +$('renewIsland').value
    save()
  }
  if ($('renewIsland')) $('renewIsland').onchange = rememberIsland
  for (const button of $('contracts').querySelectorAll('[data-source]')) {
    button.onclick = () => {
      rememberIsland()
      findContractGood(deal.need[+button.dataset.source], route)
    }
  }
  $('shipContract').onclick = () => {
    const ids = deal.items.map(q => q?.id ?? null)
    const renew = $('renewIsland') ? +$('renewIsland').value : null
    const target = contracts.nextDesign()
    if (staleBook || olderJournal() || deal.total !== contracts.offer(route)?.total || !contracts.deliver(route, deal.turn, ids, renew)) {
      return contractBoard(route, t('合约已变动，请重新核对。', 'Offer changed. Check this delivery again.'))
    }
    globalThis.farmCloud?.record('contract', route, deal.turn, ids, renew)
    if (renew !== null) delete bookState.renewIsland
    if (deal.reward && !contracts.nextDesign()) bookState.tourRoute = festivalRoute
    bookState.revision++
    refresh()
    chime([392, 494, 659, 784, 988])
    const receipt = t('已交付', 'Delivered') + ' · +' + num(deal.total) + t(' 金币', ' coins') +
      ' · +' + deal.xp + ' XP · +' + deal.stamps + t(' 邮票', ' stamps') +
      (deal.reward ? ' · +' + markCount(deal.reward) : '') +
      (deal.assist ? t(' · 已用 1 张交付券', ' · 1 pass used') : '') +
      (renew === null ? '' : ' · ' + isleName(renew) + t(' 采摘奖励已恢复', ' harvest bonus restored'))
    if (deal.event?.stage === 2) return festivalShelf(receipt, deal.event.host)
    if (route === 4 && deal.turn === 3) return tourComplete(receipt)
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
  visitFruit({ n, region })
}

function fruitPlots({ n, region }) {
  const plots = region == null ? order.slice(0, s.land) : fieldsIn(region)
  return plots.filter(i => s.plots[i]?.n === n).sort((a, b) => s.plots[b].g - s.plots[a].g)
}

function visitFruit({ n, region }, occurrence = 0, hint = '') {
  if (farmSweep.active()) farmSweep.exit()
  if (grazing || inTown || sailing) ranchSwitch(false)
  const plot = fruitPlots({ n, region })[occurrence]
  enterFields(region, plot ?? openGround(region))
  if (plot == null) pickSeed(n)
  refresh()
  if (!$('modal').open) {
    sceneDetails.select()
    if (plot != null || openGround(region) != null) {
      note(hint || labelOf('成熟后选择「收进仓库」。', 'Store the crop when ripe.'))
    }
  }
}
