const springBoard = (() => {
  const t = labelOf
  const name = r => t(springs.sites[r].zh, springs.sites[r].en)
  const title = () => t('海岛复苏', 'Island restoration')
  const channel = side => side ? t('瀑布', 'Cascade') : t('引水渠', 'Inlet')
  const complete = () => t('已复苏', 'Restored')
  const crowns = n => t(n + ' 顶王冠', n + (n === 1 ? ' crown' : ' crowns'))
  const coins = () => t(' 金币', ' coins')
  const art = (r, stage = 2) => `<canvas width="84" height="84" data-spring="${r}" data-stage="${stage}" aria-hidden="true"></canvas>`
  function paint() {
    for (const cv of $('body').querySelectorAll('[data-spring]')) {
      const g = cv.getContext('2d')
      g.translate(42, 53)
      springArt.draw(g, +cv.dataset.spring, +cv.dataset.stage)
    }
  }
  function door() {
    if (!springs.open(0)) return ''
    const built = springs.sites.filter((_, r) => springs.stage(r) === 2).length
    return `<button class="plateLink" id="springDoor" onclick="springBoard.list()">${title()} · ${built}/4 ›</button>`
  }
  function list() {
    modal(title(), `<div class="showBoard springSites" data-intl-ignore>
      <div class="row"><b>${crowns(springs.crowns())}</b><b>${walletBalance('cash') + coins()}</b></div>
      ${springs.sites.map(({ fee, crowns: cost }, r) => {
        const step = springs.stage(r)
        const status = step === 2 ? complete() + ' ✓' : springs.funded(r) ?
          t('继续 · ', 'Resume · ') + step + '/2' : springs.open(r) ? num(fee) + coins() : crowns(cost)
        return `<button class="showReward" data-restore="${r}">
          ${art(r)}<span><b>${name(r)}</b><small>${isleName(r)}</small></span><b>${status} ›</b></button>`
      }).join('')}
      <button id="backToStars" class="springBack">‹ ${t('星光风筝会', 'Star shows')}</button>
    </div>`)
    paint()
    for (const b of $('body').querySelectorAll('[data-restore]')) b.onclick = () => site(+b.dataset.restore)
    $('backToStars').onclick = starBoard
  }
  function apply(action, ...args) {
    if (staleBook || olderJournal() || !springs[action](...args)) {
      note(t('进度已更新，请重新核对。', 'Progress changed. Please check again.'))
      return false
    }
    if (action === 'restoreChannel' && bookState.channels) delete bookState.channels[args[0]]
    globalThis.farmCloud?.record(action, ...args)
    bookState.revision++
    refresh()
    chime([392, 523, 659, 784])
    return true
  }
  function preview(r) {
    const { fee, crowns: count } = springs.sites[r]
    if (!springs.open(r)) return `<p>${t('需要', 'Requires ') + crowns(count) + ' · ' + num(fee) + coins()}</p>
      <button id="earnCrown" class="mainbtn">${t('参加星光风筝会', 'Star shows')} ›</button>`
    const short = fee - s.cash
    return `<p>${t('接通两条水渠，永久保留这座景观。点击可前往商贸，不增加产量。',
      'Connect two channels to keep this landmark and its Trade shortcut. No production bonus.')}</p>
      ${farmPlayers.member ? `<p>${t('已资助的工程对好友可见，好友可免费协助。', 'Pals can see funded sites and help for free.')}</p>` : ''}
      <b>${walletBalance('cash') + coins()}</b>
      <button class="mainbtn" id="fundSpring" ${short > 0 ? 'disabled' : ''}>${t('一次资助 · ', 'Fund once · ') + num(fee) + coins()}</button>
      ${short > 0 ? `<p>${t('还差 ', 'Need ') + num(short) + t(' 金币', ' more coins')}</p>
        <button id="fundHarvest">${t('采摘', 'Harvest')} ${demandSummary(r)} ›</button>` :
        `<p>${t('可免费重试', 'Free retries')}</p>`}`
  }
  function tradeLink(r) {
    const offer = islandDemand.offer(r)
    const bonus = offer.bonus < offer.full ? t(' → 下次采摘 +', ' → next harvest +') + num(offer.full) : ''
    return `<button id="springTrade" class="plateLink">${t('商贸', 'Trade') + bonus} ›</button>`
  }
  function jobs(r) {
    return P.springs[r].channels.map((start, side) => {
      const id = 2*r + side, done = P.springs[r].done & (1 << side)
      const size = Math.sqrt(start.length)
      return `<button class="plateLink" data-channel="${id}" ${done ? 'disabled' : ''}>
        ${channel(side)} · ${done ? '✓' : size + ' × ' + size + ' ›'}</button>`
    }).join('')
  }
  function site(r) {
    const funded = springs.funded(r), step = springs.stage(r)
    modal(name(r) + ' · ' + isleName(r), `<div class="showBoard springSite" data-intl-ignore>
      ${art(r, funded ? step : 2)}
      ${!funded ? preview(r) : step === 2 ? `<b>${complete()} ✓</b>` : jobs(r)}
      ${funded && farmPlayers.member ? `<p id="crewCredits"></p>
        <button id="checkCrew" class="springBack" ${step === 2 ? 'hidden' : ''}>${t('查看好友援助', 'Check Pal help')} ↻</button>` : ''}
      ${funded ? `<button id="visitSpring" class="${step === 2 ? 'mainbtn' : 'springBack'}">${t('前往', 'View on ') + isleName(r)} ›</button>` : ''}
      ${step === 2 || (!funded && springs.open(r) && s.cash < springs.sites[r].fee) ? tradeLink(r) : ''}
      <button id="allSprings" class="springBack">‹ ${title()}</button>
    </div>`)
    paint()
    $('allSprings').onclick = list
    if ($('earnCrown')) $('earnCrown').onclick = starBoard
    if ($('visitSpring')) $('visitSpring').onclick = () => visitFields(r)
    if ($('fundHarvest')) $('fundHarvest').onclick = () => harvestDemand(r)
    if ($('springTrade')) $('springTrade').onclick = () => renewHarvest(r)
    if ($('fundSpring')) $('fundSpring').onclick = () => {
      if (apply('fundSpring', r, springs.sites[r].fee)) site(r)
    }
    function connect(id, board) {
      if (apply('restoreChannel', id, board)) site(r)
    }
    if ($('checkCrew')) springCrew.check(r, connect)
    for (const b of $('body').querySelectorAll('[data-channel]')) {
      const id = +b.dataset.channel
      b.onclick = () => channelBoard(id, P.springs[r].channels[id%2], name(r) + ' · ' + channel(id%2),
        () => site(r), board => connect(id, board))
    }
  }
  return { list, door, site, name, art, paint, channel }
})()
