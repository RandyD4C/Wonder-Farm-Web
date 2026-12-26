function demandSummary(region) {
  const request = islandDemand.offer(region)
  if (!request) return ''
  const rows = request.picks.map(p =>
    `<span>${goodPic(p)}${islandDemand.size - p.left}/${islandDemand.size}</span>`)
  const title = labelOf('采摘需求', 'Harvest') + ' · ' +
    request.picks.map(p => fruitLabel(region, p.n)).join(' + ')
  return `<span class="demandSummary" title="${title}">${rows.join('')}<b>+${num(request.bonus)}</b></span>`
}

function demandAhead(request = islandDemand.offer(s.isle), links = false) {
  if (!request || request.picks.some(q => fruitPlots(q).length < q.left)) return ''
  const names = request.next.map(n => {
    const name = fruitLabel(s.isle, n)
    return links ? `<button type="button" data-ahead="${n}">${name}</button>` : name
  })
  return labelOf('下轮再采 · ', 'Pick next round · ') + names.join(' + ')
}

function plantForDemand(n) {
  if (free() == null) return note(labelOf('请先腾出空田。', 'Free a plot first.'))
  pickSeed(n)
  farmSweep.choose('plant')
  if (s.bag[n] && seedBundle() > 0) {
    $('toast').className = ''
    sceneDetails.seeds()
  }
}

let lastDemand = ''
function demandBar() {
  const request = islandDemand.offer(s.isle)
  const full = $('seedDemand'), quick = $('sweepDemand'), t = labelOf
  if (!request) {
    if (!full.hidden) full.hidden = quick.hidden = true
    return
  }
  if (full.hidden) full.hidden = quick.hidden = false
  const { size } = islandDemand
  const choices = request.picks.map(p => {
    const plots = fruitPlots(p)
    const ready = Math.min(p.left, plots.filter(i => s.plots[i].g === 1).length)
    const plant = Math.max(0, p.left - plots.length)
    const short = Math.min(plant - s.bag[p.n], seedShortfall(p.n, false))
    const count = (size - p.left) + '/' + size
    const action = !p.left ? '✓' : ready ? t('采摘 ', 'Pick ') + ready :
      short > 0 ? t('缺种 ', 'Need ') + short + t(' 粒', short === 1 ? ' seed' : ' seeds') :
      plant ? t('种植 ', 'Plant ') + plant : t('生长中', 'Growing')
    const name = fruitLabel(s.isle, p.n)
    const title = name + ' · ' + count + ' · ' + action
    return `<button type="button" data-demand="${p.n}" title="${title}" aria-label="${title}" ${!p.left ? 'disabled' : ''}>
      <b>${name}</b>${goodPic(p)}${count}<small>${action}</small></button>`
  }).join('')
  const ahead = demandAhead(request, free() != null)
  if (lastDemand === choices + ahead) return
  lastDemand = choices + ahead
  full.innerHTML = `<span>${t('采摘需求', 'Harvest')}<b>+${num(request.bonus)}</b></span>` + choices +
    (ahead ? `<small>${ahead}</small>` : '')
  for (const b of full.querySelectorAll('[data-ahead]')) b.onclick = () => plantForDemand(+b.dataset.ahead)
  quick.innerHTML = choices
  for (const bar of [full, quick]) {
    icons(bar)
    for (const b of bar.querySelectorAll('[data-demand]')) b.onclick = () => {
      const n = +b.dataset.demand
      const plots = fruitPlots({ n, region: s.isle })
      if (s.plots[plots[0]]?.g === 1) return farmSweep.choose('store')
      const pick = request.picks.find(q => q.n === n)
      if (plots.length >= pick.left) {
        return visitFruit(pick, 0, t('成熟后出售或入库均可。', 'Sell or store when ripe.'))
      }
      plantForDemand(n)
    }
  }
}
