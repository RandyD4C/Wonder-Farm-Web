function showDoor() {
  const t = labelOf, run = islandShows.progress()
  const title = run ? t('继续挑战', 'Resume challenge') + ' · ' + run.picked + '/' + run.picks.length :
    islandShows.unlocked() ? t('风筝会', 'Kite show') + ' · ' + isleName(islandShows.show().host) :
      t('采摘挑战', 'Harvest challenge')
  const shows = `<button id="showDoor" data-intl-ignore onclick="showBoard()">${title} ›</button>`
  const restore = springBoard.door()
  return restore ? `<div class="eventDoors" data-intl-ignore>${shows}${restore}</div>` : shows
}

function guidedPick(run, i) {
  const q = run.picks[i]
  return q && run.theme === 'prism' && i >= run.picked ? starShows.suggestion(q) : q
}
function echoOpener(run, i) {
  return run.theme === 'echo' && !run.picked && i < 3
}

// Farm taps, sweeps and Club harvests all feed the same picking order.
function updatePickGuide() {
  const tracker = $('pickTracker'), button = $('pickGuide'), jump = $('jumpPick')
  const run = islandShows.progress()
  if (run && $('modal').open && $('pickSteps')) updatePickSteps(run)
  tracker.hidden = !run || grazing || inTown || sailing
  if (tracker.hidden) return
  const next = guidedPick(run, run.picked)
  const opening = echoOpener(run, run.picked)
  const step = (run.picked + 1) + '/' + run.picks.length
  const label = !next ? labelOf('制作风筝会甜品', 'Cook for the show') : opening ? labelOf('任选开场', 'Choose first') :
    run.theme === 'prism' && next.g == null ? flavorName(chefMenu.note(next)) : fruitLabel(next.region, next.n)
  const key = step + label + (run.style ?? '') + (next?.region ?? '')
  if (button.onclick && tracker.dataset.label === key) {
    if (next && !opening) updatePickTime(next)
    return
  }
  tracker.dataset.label = key
  const serving = next && farmMastery.request(run)
  button.onclick = next ? () => showBoard() : () => chefOrder()
  button.textContent = next ? (serving ? '✦ ' : '☰ ') + step : label + ' ›'
  button.setAttribute('aria-label', next ? labelOf('采摘清单 ', 'Picking list ') + step +
    (serving ? ' · ' + guestLabel(serving) : '') : label)
  jump.hidden = !next
  if (!next) return
  if (opening) {
    jump.onclick = () => showBoard()
    jump.title = jump.ariaLabel = starRule('echo')
    jump.textContent = label + ' ›'
    return
  }
  jump.onclick = () => {
    const current = islandShows.progress()
    visitPick(current, current.picked)
  }
  jump.innerHTML = goodPic(next) + '<b>' + label + '</b><small></small>'
  updatePickTime(next)
  icons(jump)
}

function updatePickTime(next) {
  const [plot] = fruitPlots(next), crop = s.plots[plot]
  const jump = $('jumpPick'), mark = jump.lastElementChild, t = gameTime()
  const text = !crop ? '›' : crop.g === 1 ? '✓' :
    growSecondsLeft(crop, weather(t), growthBonus(crop, plot, t)) + labelOf('秒', 's')
  if (mark.textContent === text) return
  mark.textContent = text
  const status = !crop ? labelOf('种植', 'Plant') : crop.g === 1 ? labelOf('采摘', 'Pick') : text
  jump.title = fruitLabel(next.region, next.n) + ' · ' + isleName(next.region) + ' · ' + status
  jump.setAttribute('aria-label', jump.title)
}

function updatePickSteps(run) {
  const t = labelOf
  for (const b of $('pickSteps').querySelectorAll('[data-pick]:enabled')) {
    const i = +b.dataset.pick, q = guidedPick(run, i)
    const times = +b.dataset.skip
    const crop = s.plots[fruitPlots(q)[times]]
    let action = crop ? t('生长中', 'Growing') : t('种植', 'Plant')
    if (crop?.g === 1) action = i === run.picked || echoOpener(run, i) ?
      t('采摘', 'Pick') : t('稍后采摘', 'Pick later')
    const label = b.querySelector('b')
    if (label.textContent !== action + ' ›') label.textContent = action + ' ›'
  }
}

// Warn before a kitchen trip uses the only crop still needed for a later
// step. Extra plants of that crop can be picked in any order.
function laterPick(n, region) {
  const run = islandShows.progress()
  if (!run) return
  const pending = run.picks.slice(run.picked)
  const matches = q => q.n === n && q.region === region
  const index = pending.findIndex(matches)
  if (index <= 0) return
  const count = fruitPlots({ n, region }).length
  if (count <= pending.filter(matches).length) {
    return { step: run.picked + index + 1, next: pending[0] }
  }
}

function eventAction(action, ...args) {
  if (staleBook || olderJournal() || !islandShows[action](...args)) {
    note(labelOf('进度已更新，请重新核对。', 'Progress changed. Please check again.'))
    return false
  }
  globalThis.farmCloud?.record(action, ...args)
  if (action === 'serve') delete bookState.dish
  bookState.revision++
  refresh()
  return true
}

function showBoard(paid = islandShows.unlocked(), receipt = '', previewTheme) {
  const t = labelOf, run = islandShows.progress()
  const sponsored = run ? run.sponsored : paid && islandShows.unlocked()
  const plan = run || (sponsored ? islandShows.show(previewTheme) : islandShows.local(s.isle))
  const { host, picks, price, turn, theme } = plan
  const mastery = sponsored && turn >= 8
  const starMenu = mastery && !run && !theme && farmMastery.stats().slots === 3
  const guest = run && farmMastery.request(run)
  const plate = guest && bookState.dish?.ticket === 'show' + turn && bookState.dish.theme === theme && bookState.dish.plate
  const skills = mastery && !run ? nextSkills() : []
  const send = run && courierStock(run)
  const done = run?.picked ?? 0
  const short = !run && sponsored ? price - (theme ? starShows.balance() : s.cash) : 0
  const title = theme ? t('星光风筝会', 'Star show') : sponsored ? t('风筝会', 'Kite show') : t('采摘挑战', 'Harvest challenge')
  const funds = theme ? starShows.balance() : walletBalance('cash')
  const unit = theme ? ' ★' : t(' 金币', ' coins')
  const rows = picks.map((item, i) => {
    const checked = i < done
    const q = guidedPick(plan, i)
    const times = picks.slice(done, i).filter(p => p.region === q.region && p.n === q.n).length
    const active = run && (i === done || echoOpener(run, i))
    const source = theme !== 'prism' ? isleName(q.region) : checked ? '' :
      q.g == null ? t('如', 'Try ') + fruitLabel(q.region, q.n) : fruitLabel(q.region, q.n) + ' · ' + isleName(q.region)
    return `<button class="pickStep ${active ? 'nextPick' : ''}" data-pick="${i}" data-skip="${times}"
        ${!run || checked ? 'disabled' : ''}>
      <strong>${checked ? '✓' : i+1}</strong>${goodPic(q)}
      <span>${theme === 'prism' ? flavorName(chefMenu.note(item)) : fruitLabel(q.region, q.n)}<small>${source}${
        i === done && done && !send && !run.sent && farmMastery.active('courier') ?
          ' · ' + courierHint(q) : ''}</small></span>
      ${run && !checked ? '<b></b>' : ''}
    </button>`
  }).join('')
  function startButton() {
    if (!sponsored) return `<button class="mainbtn" id="startPicking">${t('开始采摘 · +2 邮票', 'Start challenge · +2 stamps')}</button>`
    return `<button class="mainbtn" id="fundShow">
      ${(theme ? t('入场 · 花费 ', 'Enter · Spend ') : t('赞助风筝会 · ', 'Sponsor show · ')) + num(price) + unit}</button>`
  }
  modal(title + ' · ' + isleName(host), `
    <div class="showBoard" data-intl-ignore>
      ${sponsored ? `<div class="showReward">${kiteIcon(turn, theme)}
        <span><b>${kiteName(turn, theme)}</b>${mastery ? '' : '<small>' + t('永久收藏 · 任意岛屿可放飞', 'Keep forever · Fly on any island') + '</small>'}
        ${run ? '' : `<small>${short > 0 ? funds + ' / ' + num(price) + unit :
          (theme ? t('可用 ', 'Available ') : '') + funds + unit}</small>`}</span>
        ${mastery ? masteryLink(run) : ''}</div>` : ''}
      ${short > 0 && !theme ? `<button id="fundHarvest">${t('采摘需求', 'Harvest')} ${demandSummary(host)} ›</button>` : ''}
      ${starMenu ? starDoor() : guest ? `<button id="guestDoor" class="plateLink ${plate ? 'matched' : ''}">${plate ?
        servingLabel(guest, plate, plannedDish(), plate.fruit && fruitLabel(plate.fruit.region, plate.fruit.n)) :
        guestLabel(guest)} ›</button>` :
        `<p>${theme && (!done || theme === 'prism') ? starRule(theme) : mastery && !done && run?.style == null ?
          t('按顺序采摘。首采后可选做加餐。', 'The first pick reveals an optional second serving.') :
          t('按顺序采摘。其他作物不会打断进度。', "Pick in order. Other crops won't reset your progress.")}</p>`}
      <div id="pickSteps">${rows}</div>
      ${send ? `<button id="sendPick">${skillName('courier') + t(' · 消耗', ' · Send ') +
        fruitLabel(send.region ?? 0, send.n) + ' ×1 (' + num(send.v) + ')' +
        t(' · 代替第 ' + (done+1) + ' 步', ' for step ' + (done+1))}</button>` : ''}
      ${sponsored ? `<button id="showDish" ${run?.style != null ? 'disabled' : ''}>
        ${run?.style != null ? receipt || t('已上菜 ✓', 'Dish served ✓') :
          (run ? t('主厨特调', "Chef's special") : t('预览甜品', 'Preview dish')) +
          (chefMenu.challenges(plan) ? t(' · ✦ 最高 +', ' · ✦ max +') + num(chefMenu.chefTip) : '') + ' ›<small>' + dishLabel(plan) + '</small>'}
        </button>` : ''}
      ${!run && short <= 0 ? startButton() : ''}
      <div class="row">
        ${run && !sponsored ? `<button id="stopPicking">${t('结束挑战', 'End challenge')}</button>` : ''}
        ${!run && islandShows.unlocked() ? `<button id="switchShow">${theme ? t('星光风筝会', 'Star shows') : sponsored ?
          t('免费采摘挑战', 'Free challenge') : t('风筝会', 'Kite show')} ›</button>` : ''}
        ${islandShows.kites().length ? `<button id="kiteShelf">${t('风筝收藏', 'Kites')} · ${islandShows.kites().length} ›</button>` : ''}
        <button id="showOrders">${t('合约', 'Contracts')} ›</button>
      </div>
    </div>`)
  paintKites()
  if (run) updatePickSteps(run)
  $('showOrders').onclick = () => contractBoard(s.land === 64 ? tourRoute() : s.isle)
  if ($('switchShow')) $('switchShow').onclick = theme ? starBoard : () => showBoard(!sponsored)
  if ($('starDoor')) $('starDoor').onclick = starBoard
  if ($('kiteShelf')) $('kiteShelf').onclick = () => kiteGallery()
  if ($('masteryLink')) $('masteryLink').onclick = () => masteryBoard(() => showBoard(paid, receipt, theme))
  if ($('sendPick')) $('sendPick').onclick = () => {
    if (!eventAction('courier', turn, send.id)) return showBoard()
    if (!islandShows.progress()) return kiteWon(turn, '', run.serving)
    showBoard()
  }
  if ($('fundHarvest')) $('fundHarvest').onclick = () => harvestDemand(host)
  if ($('startPicking')) $('startPicking').onclick = () => {
    if (eventAction('pickOrder', host)) showBoard()
  }
  if ($('stopPicking')) $('stopPicking').onclick = () => {
    if (eventAction('cancelPicking')) showBoard(false)
  }
  if ($('fundShow')) $('fundShow').onclick = () => {
    if (!eventAction('sponsor', turn, price, ...(theme ? [skills, theme] : mastery ? [skills] : []))) return showBoard()
    chime([392, 494, 659, 784])
    showBoard()
  }
  if ($('showDish')) $('showDish').onclick = () => chefOrder(!run, null, theme)
  if ($('guestDoor')) $('guestDoor').onclick = () => {
    chefOrder()
    if (!$('secondServing').disabled) $('secondServing').click()
  }
  for (const b of $('body').querySelectorAll('[data-pick]:enabled')) {
    b.onclick = () => visitPick(run, +b.dataset.pick, +b.dataset.skip)
  }
}

function visitPick(run, index, skip = 0) {
  const t = labelOf, next = guidedPick(run, run.picked), q = guidedPick(run, index)
  const planned = plannedDish()
  const useful = planned ? planned.some(item => item.n === q.n && item.region === q.region) :
    run.guest == null || q.region === run.guest || q.region === run.host
  if ($('modal').open) closeModal()
  const hint = echoOpener(run, index) ? starRule(run.theme) :
    run.theme === 'prism' ? t('采摘任意', 'Pick any ') + flavorName(chefMenu.note(next)) + t('水果。', ' fruit.') : index > run.picked ?
    t('可以提前种植，先采摘', 'Plant ahead. Pick ') + fruitLabel(next.region, next.n) + t('。', ' first.') :
    run.sponsored && run.style == null && useful ?
      t('收进入库后可用于风筝会甜品。', 'Store to use it in the show dish.') :
      t('出售或入库都算。', 'Selling and storing both count.')
  visitFruit(q, skip, hint)
}

function harvestReward(before, receipt) {
  if (!before) return
  const current = islandShows.progress()
  if (current) {
    const request = !before.picked && farmMastery.request(current)
    if (request) note(guestLabel(request) + ' · ' + $('toast').textContent, 4200)
    return
  }
  if (before.sponsored) return kiteWon(before.turn, receipt, before.serving)
  note(labelOf('采摘挑战完成 · +2 邮票', 'Harvest complete · +2 stamps') + (receipt ? ' · ' + receipt : ''))
  chime([523, 659, 880])
}
