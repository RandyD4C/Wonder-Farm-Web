const farmAssistant = (() => {
  const t = labelOf
  // Exported HTML may already include these containers. Reuse the nodes and bind fresh handlers.
  function attach(id, parent, html) {
    const box = $(id) || document.createElement('div')
    box.id = id
    box.hidden = true
    box.dataset.intlIgnore = ''
    box.innerHTML = html
    parent.appendChild(box)
    return box
  }

  const tools = attach('clubTools', $('take').parentElement, `
    <div class="clubToolHead"><b id="clubIsland"></b><span id="clubStock"></span></div>
    <div class="clubBatch">
      <button id="clubSell"></button>
      <button id="clubStore"></button>
      <button id="clubSow"></button>
    </div>`)
  const feeder = attach('clubFeeder', $('feedBox'), `
    <div><b id="clubFeedName"></b><small id="clubFeedNote"></small></div>
    <button id="clubFeed" role="switch" aria-checked="false" aria-labelledby="clubFeedName"
      aria-describedby="clubFeedNote"></button>`)

  let lastFarm = '', lastFeed = ''

  function paint() {
    const fields = fieldsIn()
    const ready = fields.filter((i) => s.plots[i]?.g === 1).length
    const empty = fields.filter((i) => !s.plots[i]).length
    const stock = s.bag[seed]
    const farmKey = [s.isle, seed, ready, empty, stock, bookState.language].join('/')
    if (farmKey !== lastFarm) {
      lastFarm = farmKey
      $('clubIsland').textContent = isleName(s.isle) + t(` · 成熟 ${ready} · 空田 ${empty}`, ` · ${ready} ripe · ${empty} free`)
      const fruit = fruitLabel(s.isle, seed)
      const count = Math.min(stock, empty)
      $('clubStock').textContent = fruit + t('库存 ', ' × ') + stock +
        (stock < empty ? t(' · 缺 ', ' · need ') + (empty - stock) : '')
      $('clubStock').classList.toggle('short', stock < empty)
      $('clubSell').textContent = t('全部出售', 'Sell all')
      $('clubStore').textContent = t('全部入库', 'Store all')
      $('clubSow').textContent = t('一键播种', 'Sow') + (count ? ' × ' + count : '')
      $('clubSow').title = t('只用库存，不花金币。优先播种选中的空田。', 'Uses your seeds only. Plants the selected empty field first.')
      $('clubSell').disabled = $('clubStore').disabled = !ready
      $('clubSow').disabled = !count
    }
    const enabled = barn.autoFeed === true
    const waiting = enabled && penList('hungry').some((i) => barn.feed < animalType(i) + 1)
    const feedKey = [enabled, waiting, bookState.language].join('/')
    if (feedKey !== lastFeed) {
      lastFeed = feedKey
      $('clubFeedName').textContent = t('自动喂养', 'Auto-feed')
      $('clubFeedNote').textContent = waiting
        ? t('饲料不足，补充后自动继续。', 'Waiting for more feed.')
        : t('只用饲料，母鸡 1 份，奶牛 2 份。', 'Feed only · 1 per hen, 2 per cow.')
      $('clubFeed').setAttribute('aria-checked', enabled)
      $('clubFeed').textContent = enabled ? t('已开启', 'On') : t('已关闭', 'Off')
    }
  }

  function current() {
    return !staleBook && !olderJournal()
  }
  function canAct() {
    if (!current()) {
      note(t('其他页面已更新存档，请刷新。', 'Another tab saved progress. Please refresh.'))
      return false
    }
    if (farmClub.active()) return true
    tick()
    note(t('月卡已到期。', 'Your monthly membership has expired.'))
    return false
  }
  function commit() {
    bookState.revision++
    refresh()
    paint()
  }
  function harvest(store) {
    if (!canAct()) return
    const ready = localReady(s.isle)
    if (!ready.length) return
    const before = s.cash
    let complete = false, mutations = 0, combos = 0, rewards = 0, extras = 0
    for (const i of ready) {
      const result = harvestField(i, store)
      if (result.extra) extras++
      if (result.complete) complete = true
      if (result.mutation?.fresh) mutations++
      if (result.mutation?.comboFresh) combos++
      if (result.mutation?.complete) rewards++
    }
    selected = ready.includes(selected) ? selected : ready[0]
    commit()
    chime([523, 659, 784, 1047])
    const n = ready.length, coins = num(s.cash - before)
    const message = store ? t(`${n} 株已入库`, `Stored ${n} crops`) :
      t(`已出售 ${n} 株 · 金币 +${coins}`, `Sold ${n} crops · +${coins} coins`)
    note(message + (extras ? t(' · 增产入库 +', ' · Extra stored +') + extras : '') +
      (mutations ? t(' · 新变异 ', ' · New mutations ') + mutations : '') +
      (combos ? t(' · 新组合 ', ' · New combos ') + combos : '') +
      (rewards ? t(' · 杂交种子 +', ' · Hybrid seeds +') + rewards : '') +
      (complete ? t(' · 本岛图鉴集齐！', ' · Island album complete!') : ''))
  }

  $('clubSell').onclick = () => harvest(false)
  $('clubStore').onclick = () => harvest(true)
  $('clubSow').onclick = () => {
    if (!canAct()) return
    advance(gameTime())
    const fields = fieldsIn().filter((i) => !s.plots[i])
    if (!fields.length || !s.bag[seed]) return paint()
    if (fields.includes(selected)) fields.unshift(...fields.splice(fields.indexOf(selected), 1))
    const count = Math.min(fields.length, s.bag[seed])
    s.bag[seed] -= count
    for (const i of fields.slice(0, count)) sowField(i)
    selected = fields[0]
    commit()
    chime([392, 523, 659])
    const fruit = fruitLabel(s.isle, seed), rest = fields.length - count
    note(t(`已种下 ${count} 株${fruit}，仅用库存。`, `Planted ${count} × ${fruit} from stock.`) +
      (rest ? t(`还差 ${rest} 粒种子。`, ` Need ${rest} more seeds.`) : ''))
  }

  // Auto-feed never buys supplies or collects goods. A full pen waits for the player's next pickup.
  function feed() {
    if (!barn.autoFeed || !barn.feed || document.hidden || journey.home()) return false
    const hungry = penList('hungry')
    if (!hungry.some((i) => animalType(i) + 1 <= barn.feed) || !current()) return false
    for (const i of hungry) barnFeed(i)
    return true
  }

  $('clubFeed').onclick = () => {
    if (!canAct()) return
    barn.autoFeed = !barn.autoFeed
    feed()
    commit()
    ding(barn.autoFeed ? 659 : 392)
  }

  function tick() {
    if (!farmClub.active()) {
      if (!tools.hidden) tools.hidden = feeder.hidden = true
      if (barn.autoFeed && current()) {
        barn.autoFeed = false
        bookState.revision++
        save()
      }
      return
    }
    if (tools.hidden) tools.hidden = feeder.hidden = false
    if (feed()) commit()
    else paint()
  }

  // Refresh the selected seed and the available amounts before a second quick tap.
  document.addEventListener('click', () => {
    if (!tools.hidden) paint()
  })
  return { tick }
})()
