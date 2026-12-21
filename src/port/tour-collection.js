const tourRoute = () => bookState.tourRoute === 5 && contracts.available(5) ? 5 : 4
const shipmentName = r => r === 5 ? labelOf('典藏', 'Collector') : labelOf('商贸', 'Trade')
const markCount = n => labelOf(n + ' 枚印记', n + (n === 1 ? ' mark' : ' marks'))
const designIcon = item => `<canvas width="48" height="54" data-design="${item.id}" aria-hidden="true"></canvas>`

function drawDesigns() {
  for (const canvas of $('contracts').querySelectorAll('[data-design]')) {
    drawGardenItem(canvas.getContext('2d'), canvas.dataset.design, 24, 45)
  }
}

function tourChoices(route) {
  const t = labelOf, next = contracts.nextDesign()
  const progress = next ? t(next.zh, next.en) + ' · ' + contracts.marks() + '/' + markCount(next.marks)
    : t('远航典藏 · 已集齐', 'Tour collection complete')
  return `<button id="tourShelf">${designIcon(next ?? tourDesigns.at(-1))}${progress} ›</button>
    ${next ? `<div id="shipments">${[4, 5].map(r => {
      const offer = contracts.offer(r)
      return `<button data-shipment="${r}" aria-pressed="${route === r}">
        <b>${shipmentName(r)} · ${offer.items.filter(Boolean).length}/${offer.need.length}</b>
        <span>+${num(offer.bonus)}${t(' 金币',' coins')}</span>
        +${markCount(offer.reward)}
      </button>`
    }).join('')}</div>` : ''}`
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
      <button id="nextTour" class="mainbtn">${t('环岛远航', 'Grand Tour')} ›</button>
    </div>`)
  drawDesigns()
  $('nextTour').onclick = () => contractBoard(tourRoute())
  for (const button of $('contracts').querySelectorAll('[data-place]')) {
    button.onclick = () => {
      closeModal()
      if (farmSweep.active()) farmSweep.exit()
      if (grazing || inTown || sailing) ranchSwitch(false)
      gardenStudio.show(button.dataset.place)
    }
  }
}
