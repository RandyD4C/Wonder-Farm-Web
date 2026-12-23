function tourRoute() {
  if (contracts.available(festivalRoute)) {
    if (bookState.tourRoute === craftRoute && contracts.available(craftRoute)) return craftRoute
    return bookState.tourRoute === 4 ? 4 : festivalRoute
  }
  return bookState.tourRoute === 5 && contracts.available(5) ? 5 : 4
}
const shipmentName = r => r >= festivalRoute ? labelOf('节庆', 'Festival') :
  r === 5 ? labelOf('典藏', 'Collector') : labelOf('商贸', 'Trade')
const menuName = r => r === craftRoute ? labelOf('工艺', 'Craft') : labelOf('果园', 'Orchard')
const markCount = n => labelOf(n + ' 枚印记', n + (n === 1 ? ' mark' : ' marks'))
const designIcon = item => `<canvas width="48" height="${item.host == null ? 54 : 61}" data-design="${item.id}" aria-hidden="true"></canvas>`

function drawDesigns() {
  for (const canvas of $('contracts').querySelectorAll('[data-design]')) {
    drawGardenItem(canvas.getContext('2d'), canvas.dataset.design, 24, canvas.height-9,
      0, false, 0, canvas.parentElement.id === 'tourShelf')
  }
}

function tourChoices(route) {
  const t = labelOf, next = contracts.nextDesign()
  const other = next ? 5 : festivalRoute
  const trade = contracts.offer(4), alternative = contracts.offer(other), craft = contracts.offer(craftRoute)
  const event = alternative.event
  const design = next || festivalDesigns[event.host]
  const progress = next ? t(next.zh, next.en) + ' · ' + contracts.marks() + '/' + markCount(next.marks) :
    festivalComplete() ? gateTitle() :
      isleName(event.host) + ' · ' + t(design.zh, design.en) + ' ' + festivalStars(event.host, 1)
  const packed = offer => offer.items.filter(Boolean).length + '/' + offer.need.length
  // Resale can reverse the apparent order of the bonuses. Compare totals
  // only when both shipments are fully packed without a pass.
  const total = offer => `<span>${num(offer.total)}${t(' 金币合计', ' total')}</span>`
  function menus() {
    const orchard = alternative
    return [festivalRoute, craftRoute].map(r => {
      const produce = r === festivalRoute
      const offer = produce ? orchard : craft
      const extra = produce ? (orchard.stamps - craft.stamps) + t(' 邮票', ' stamp') :
        num(craft.bonus - orchard.bonus) + t(' 奖金', ' bonus')
      return `<button data-menu="${r}" aria-pressed="${route === r}">
        <b>${menuName(r)} · ${packed(offer)}</b>+${extra}
        ${orchard.ready && craft.ready ? total(offer) : ''}</button>`
    }).join('')
  }
  return `<button id="tourShelf">${designIcon(design)}${progress} ›</button>
    <div id="shipments">${[4, other].map(r => {
      const offer = r === 4 ? trade : alternative
      const level = offer.event?.stage
      const subtitle = next ? '+' + markCount(offer.reward) :
        offer.event ? t(['果篮', '市集', '盛宴'][level], ['Harvest', 'Market', 'Feast'][level]) + ' · ' + (level+1) + '/3' : ''
      const active = offer.event ? route >= festivalRoute : route === r
      return `<button data-shipment="${r}" aria-pressed="${active}">
        <b>${shipmentName(r)}${craft && offer.event ? '' : ' · ' + packed(offer)}</b>
        ${!offer.event ? `<span>+${num(offer.bonus)}${t(' 奖金',' bonus')}</span>` : ''}
        ${subtitle}
        ${next && trade.ready && alternative.ready ? total(offer) : ''}
      </button>`
    }).join('')}${craft && route >= festivalRoute ? menus() : ''}</div>`
}

function tourCollection(receipt = '', unlocked = null) {
  const t = labelOf, marks = contracts.marks()
  const title = unlocked ? t(unlocked.zh + '已解锁', unlocked.en + ' unlocked') : t('远航典藏', 'Tour collection')
  modal(title, `
    <div id="contracts" data-intl-ignore>
      ${receipt ? `<p class="contractNote" role="status">${receipt}</p>` : ''}
      <b>${contracts.nextDesign() ? markCount(marks) : t('远航典藏 · 已集齐', 'Tour collection complete')}</b>
      ${tourDesigns.map(item => `<div class="item tourItem">
        ${designIcon(item)}<span>${t(item.zh, item.en)}</span>
        ${item.marks <= marks ?
          `<button data-place="${item.id}" class="secondary" aria-label="${t('摆放' + item.zh, 'Place ' + item.en)}">${t('摆放', 'Place')} ›</button>` :
          `<small>${markCount(item.marks)}</small>`}
        </div>`).join('')}
      ${contracts.nextDesign() ? `<p class="nextContract">${t('商贸远航得 1 枚印记，典藏远航得 3 枚。任选一单交付后，两单一起刷新。', 'Trade earns 1 mark. Collector earns 3. Delivering either shipment replaces both offers.')}</p>` : ''}
      <button id="nextTour" class="mainbtn">${contracts.nextDesign() ? t('环岛远航', 'Grand Tour') : t('海岛节庆', 'Island festivals')} ›</button>
    </div>`)
  drawDesigns()
  $('nextTour').onclick = () => chooseShipment(contracts.nextDesign() ? tourRoute() : festivalRoute)
  bindPlacement()
}

function bindPlacement() {
  for (const button of $('contracts').querySelectorAll('[data-place]')) {
    button.onclick = () => {
      closeModal()
      if (farmSweep.active()) farmSweep.exit()
      if (grazing || inTown || sailing) ranchSwitch(false)
      gardenStudio.show(button.dataset.place)
    }
  }
}
