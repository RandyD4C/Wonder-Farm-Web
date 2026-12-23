const festivalStars = (host, extra = 0) => '★'.repeat(Math.min(3, festivalsHeld(P, host) + extra))
const festivalComplete = () => festivalsHeld(P, festivalDesigns.length - 1) >= 3

const gateTitle = () => labelOf('灯会已集齐', 'All gates earned') + ' · 12/12 ★'

function festivalShelf(receipt = '', host = null) {
  const t = labelOf, prize = festivalDesigns[host]
  const complete = festivalComplete()
  const title = complete ? gateTitle() :
    prize ? t(prize.zh, prize.en) + ' ' + festivalStars(host) : t('节庆灯会', 'Festival lanterns')
  const current = contracts.offer(festivalRoute).event
  const placeLabel = item => t('摆放' + item.zh, 'Place ' + item.en)
  const place = t('摆放', 'Place') + ' ›'

  function gates() {
    return `<div class="festivalGates">${festivalDesigns.map(item =>
      `<button data-place="${item.id}" aria-label="${placeLabel(item)}">
        ${designIcon(item)}${isleName(item.host)}<span>${place}</span>
      </button>`).join('')}</div>
      <button class="mainbtn" id="festivalDone">${t('返回农场', 'Back to farm')}</button>
      ${showDoor()}
      <div class="row"><button id="nextTour">${t('再次举办', 'Replay festivals')} · ${isleName(current.host)} ${current.stage + 1}/3 ›</button></div>`
  }
  function lanterns() {
    const rows = festivalDesigns.map(item => {
      const score = festivalStars(item.host)
      const progress = item.host === current.host ? ' · ' + current.stage + '/3' : ''
      return `<div class="item tourItem">
        ${designIcon(item)}
        <span>${t(item.zh, item.en)} <b>${score}</b><small>${isleName(item.host)}${progress}</small></span>
        ${score ? `<button class="secondary" data-place="${item.id}" aria-label="${placeLabel(item)}">${place}</button>` : ''}
      </div>`
    })
    return rows.join('') + `
      <p class="nextContract">${t('每岛完成三单，永久获得节庆灯。再次举办可点亮双灯，第三次升级为金色灯门。商贸远航保留节庆进度。',
        'Finish three deliveries to keep the island lantern. Return for twin lights, then a gilded gate. Trade keeps your festival progress.')}</p>
      <button id="nextTour" class="mainbtn">${isleName(current.host)}${t('节庆', ' festival')} · ${current.stage + 1}/3 ›</button>`
  }

  modal(title, `
    <div id="contracts" data-intl-ignore>
      ${receipt ? `<p class="contractNote" role="status">${receipt}</p>` : ''}
      ${complete ? gates() : lanterns()}
      <div class="row"><button id="oldTours">${t('远航典藏', 'Tour collection')} ›</button>${projectButton()}</div>
    </div>`)
  drawDesigns()
  bindPlacement()
  if (complete) $('festivalDone').onclick = () => {
    closeModal()
    if (grazing || sailing || inTown) ranchSwitch(false)
  }
  $('oldTours').onclick = () => tourCollection()
  $('projectDoor').onclick = () => projectBoard()
  $('nextTour').onclick = () => chooseShipment(festivalRoute)
}

function passOptions(deal) {
  if (!deal.craft) return ''
  const t = labelOf, { earned, left } = adventureLoot.passes(), limit = adventureLoot.passLimit
  const full = earned === limit
  const status = left ? t('交付券 ×' + left, left + (left === 1 ? ' delivery pass' : ' delivery passes')) :
    full ? t('今日交付券已用完', 'No passes left today') : t('赢取交付券', 'Win a delivery pass')
  const covered = deal.assist ? exchangeName(deal.craft, bookState.language === 'en') : ''
  return `<details id="passOptions">
    <summary>${status}${covered ? t(' · 可替代 ', ' · Covers ') + covered : ''}</summary>
    ${t('今日已获得 ' + earned + '/' + limit + ' 张，午夜失效。每单可替代最后一件缺少的加工品，不计该件货值。',
      'Earned today · ' + earned + '/' + limit + '. Passes expire at midnight. Cover the last missing crafted item and earn no resale for it.')}
    ${full ? '' : `<p>${t('大盗每关每天限领一张。也可击退真实入侵，或在滑翔赛飞满 9 次，送达至少 3 颗水果。',
      'Win a Heist (once per level daily), repel a real raid or finish all 9 Sling launches with at least 3 fruit delivered.')}</p>
      <div class="row"><button id="passHeist">${t('农场大盗', 'Play Heist')} ›</button>
      <button id="passSling">${t('滑翔赛', 'Play Sling')} ›</button></div>`}
  </details>`
}

function bindPassGames(route) {
  if (!$('passHeist')) return
  function play(id, open) {
    const before = adventureLoot.passes().earned
    $(id).addEventListener('close', () => {
      contractBoard(route)
      const options = $('passOptions')
      if (!options) return
      options.open = adventureLoot.passes().earned === before
      options.querySelector('summary').focus({ preventScroll: true })
      const target = options.open ? options : $('shipContract')
      target.scrollIntoView({ block: 'nearest' })
    }, { once: true })
    open()
  }
  $('passHeist').onclick = () => play('heist', heistUI.picker)
  $('passSling').onclick = () => play('sling', slingUI.open)
}
