function showDoor() {
  const t = labelOf, run = islandShows.progress()
  const title = run ? t('继续挑战', 'Resume challenge') + ' · ' + run.picked + '/' + run.picks.length :
    islandShows.unlocked() ? t('风筝会', 'Kite show') + ' · ' + isleName(islandShows.show().host) :
      t('采摘挑战', 'Harvest challenge')
  return `<button id="showDoor" data-intl-ignore onclick="showBoard()">${title} ›</button>`
}

// Farm taps, sweeps and Club harvests all feed the same picking order.
function updatePickGuide() {
  const tracker = $('pickTracker'), button = $('pickGuide'), jump = $('jumpPick')
  const run = islandShows.progress()
  if (run && $('modal').open && $('pickSteps')) updatePickSteps(run)
  tracker.hidden = !run || grazing || inTown || sailing
  if (tracker.hidden) return
  const next = run.picks[run.picked]
  const step = (run.picked + 1) + '/' + run.picks.length
  const label = next ? fruitLabel(next.region, next.n) : labelOf('制作风筝会甜品', 'Cook for the show')
  if (button.onclick && tracker.dataset.label === step + label) {
    if (next) updatePickTime(next)
    return
  }
  tracker.dataset.label = step + label
  button.onclick = next ? () => showBoard() : () => chefOrder()
  button.textContent = next ? '☰ ' + step : label + ' ›'
  button.setAttribute('aria-label', next ? labelOf('采摘清单 ', 'Picking list ') + step : label)
  jump.hidden = !next
  if (!next) return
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
    const i = +b.dataset.pick, q = run.picks[i]
    const times = +b.dataset.skip
    const crop = s.plots[fruitPlots(q)[times]]
    let action = crop ? t('生长中', 'Growing') : t('种植', 'Plant')
    if (crop?.g === 1) action = i === run.picked ? t('采摘', 'Pick') : t('稍后采摘', 'Pick later')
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

function showBoard(paid = islandShows.unlocked(), receipt = '') {
  const t = labelOf, run = islandShows.progress()
  const sponsored = run ? run.sponsored : paid && islandShows.unlocked()
  const plan = run || (sponsored ? islandShows.show() : islandShows.local(s.isle))
  const { host, picks, price, turn } = plan
  const done = run?.picked ?? 0
  const short = !run && sponsored ? price - s.cash : 0
  const title = sponsored ? t('风筝会', 'Kite show') : t('采摘挑战', 'Harvest challenge')
  const coins = t(' 金币', ' coins')
  const rows = picks.map((q, i) => {
    const checked = i < done
    const times = picks.slice(done, i).filter(p => p.region === q.region && p.n === q.n).length
    return `<button class="pickStep ${i === done && run ? 'nextPick' : ''}" data-pick="${i}" data-skip="${times}"
        ${!run || checked ? 'disabled' : ''}>
      <strong>${checked ? '✓' : i+1}</strong>${goodPic(q)}
      <span>${fruitLabel(q.region, q.n)}<small>${isleName(q.region)}</small></span>
      ${run && !checked ? '<b></b>' : ''}
    </button>`
  }).join('')
  function startButton() {
    if (!sponsored) return `<button class="mainbtn" id="startPicking">${t('开始采摘 · +2 邮票', 'Start challenge · +2 stamps')}</button>`
    return `<button class="mainbtn" id="fundShow">
      ${t('赞助风筝会 · ', 'Sponsor show · ') + num(price) + coins}</button>`
  }
  modal(title + ' · ' + isleName(host), `
    <div class="showBoard" data-intl-ignore>
      ${sponsored ? `<div class="showReward">${kiteIcon(turn)}
        <span><b>${kiteName(turn)}</b><small>${short > 0 ? walletBalance('cash') + ' / ' + num(price) + coins :
          t('永久收藏 · 任意岛屿可放飞', 'Keep forever · Fly on any island')}</small>
        ${run ? '' : `<small>${short > 0 ?
          t('还差 ', 'Need ') + num(short) + t(' 金币', ' more coins') : walletBalance('cash') + coins}</small>`}</span></div>` : ''}
      ${short > 0 ? `<button id="fundHarvest">${t('采摘需求', 'Harvest')} ${demandSummary(host)} ›</button>` : ''}
      <p>${t('按顺序采摘。其他作物不会打断进度。', 'Pick in order. Other crops won\'t reset your progress.')}</p>
      <div id="pickSteps">${rows}</div>
      ${sponsored ? `<button id="showDish" ${run?.style != null ? 'disabled' : ''}>
        ${run?.style != null ? receipt || t('已上菜 ✓', 'Dish served ✓') :
          (run ? t('主厨特调', "Chef's special") : t('预览甜品', 'Preview dish')) + ' ›<small>' + dishLabel(plan) + '</small>'}
        </button>` : ''}
      ${!run && short <= 0 ? startButton() : ''}
      <div class="row">
        ${run && !sponsored ? `<button id="stopPicking">${t('结束挑战', 'End challenge')}</button>` : ''}
        ${!run && islandShows.unlocked() ? `<button id="switchShow">${sponsored ?
          t('免费采摘挑战', 'Free challenge') : t('风筝会', 'Kite show')} ›</button>` : ''}
        ${islandShows.kites().length ? `<button id="kiteShelf">${t('风筝收藏', 'Kites')} · ${islandShows.kites().length} ›</button>` : ''}
        <button id="showOrders">${t('合约', 'Contracts')} ›</button>
      </div>
    </div>`)
  paintKites()
  if (run) updatePickSteps(run)
  $('showOrders').onclick = () => contractBoard(s.land === 64 ? tourRoute() : s.isle)
  if ($('switchShow')) $('switchShow').onclick = () => showBoard(!sponsored)
  if ($('kiteShelf')) $('kiteShelf').onclick = () => kiteGallery()
  if ($('fundHarvest')) $('fundHarvest').onclick = () => {
    closeModal()
    if (farmSweep.active()) farmSweep.exit()
    if (grazing || inTown || sailing) ranchSwitch(false)
    enterFields(host)
    refresh()
    sceneDetails.seeds()
  }
  if ($('startPicking')) $('startPicking').onclick = () => {
    if (eventAction('pickOrder', host)) showBoard()
  }
  if ($('stopPicking')) $('stopPicking').onclick = () => {
    if (eventAction('cancelPicking')) showBoard(false)
  }
  if ($('fundShow')) $('fundShow').onclick = () => {
    if (!eventAction('sponsor', turn, price)) return showBoard()
    chime([392, 494, 659, 784])
    showBoard()
  }
  if ($('showDish')) $('showDish').onclick = () => chefOrder(!run)
  for (const b of $('body').querySelectorAll('[data-pick]:enabled')) {
    b.onclick = () => visitPick(run, +b.dataset.pick, +b.dataset.skip)
  }
}

function visitPick(run, index, skip = 0) {
  const t = labelOf, next = run.picks[run.picked], q = run.picks[index]
  const planned = plannedDish()
  const useful = planned ? planned.some(item => item.n === q.n && item.region === q.region) :
    run.guest == null || q.region === run.guest || q.region === run.host
  if ($('modal').open) closeModal()
  const hint = index > run.picked ?
    t('可以提前种植，先采摘', 'Plant ahead. Pick ') + fruitLabel(next.region, next.n) + t('。', ' first.') :
    run.sponsored && run.style == null && useful ?
      t('收进入库后可用于风筝会甜品。', 'Store to use it in the show dish.') :
      t('出售或入库都算。', 'Selling and storing both count.')
  visitFruit(q, skip, hint)
}

function harvestReward(before, receipt) {
  if (!before || islandShows.progress()) return
  if (before.sponsored) return kiteWon(before.turn, receipt)
  note(labelOf('采摘挑战完成 · +2 邮票', 'Harvest complete · +2 stamps') + (receipt ? ' · ' + receipt : ''))
  chime([523, 659, 880])
}
