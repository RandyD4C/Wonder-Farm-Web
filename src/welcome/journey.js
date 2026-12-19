const journey = (() => {
  const welcome = $('welcome'),
    journal = $('journal'),
    j = bookState
  let lang = j.language === 'en',
    pane = 'daily',
    tick = -1000,
    paint = -1000,
    shownDay = '',
    guideEl = null
  const tr = (cn, en) => (lang ? en : cn)
  const home = () => !welcome.hidden
  const scene = () => (sailing ? 'ocean' : inTown ? 'town' : grazing ? 'ranch' : 'farm')
  const zoneName = (id) =>
    ({ farm: tr('种植园', 'Farm'), ranch: tr('牧场', 'Ranch'), town: tr('小镇', 'Town'), ocean: tr('海洋', 'Ocean') })[id]
  const week = [
    ['coin', 120],
    ['fruit1', 3],
    ['hay', 8],
    ['gems', 10],
    ['fruit4', 3],
    ['wood', 6],
    ['gems', 60],
  ]
  const items = {
    coin: ['金币', 'Coins'],
    fruit1: ['草莓种子', 'Berry seeds'],
    fruit4: ['蜜桃种子', 'Peach seeds'],
    hay: ['饲料', 'Feed'],
    gems: ['钻石', 'Gems'],
    wood: ['木材', 'Wood'],
    fruit3: ['葡萄种子', 'Grape seeds'],
    brick: ['砖块', 'Bricks'],
  }
  const quests = [
    [
      'crop',
      'fruit0',
      '收获 1 株作物',
      'Harvest a crop',
      '出售或入库都算',
      'Sell it or store it',
      1,
      () => Math.max(P.harvests || 0, s.records.length),
      ['coin', 80],
    ],
    [
      'sow',
      'fruit1',
      '在空地播种 2 次',
      'Plant two seeds',
      '选块空地，种下喜欢的作物',
      'Choose an empty field',
      2,
      () => j.planted,
      ['fruit3', 2],
    ],
    [
      'land',
      'spade',
      '拥有 7 块田地',
      'Own seven fields',
      '选一片草地并开垦',
      'Clear a new field',
      7,
      () => s.land,
      ['hay', 6],
    ],
    [
      'barn',
      'egg',
      '收取 2 份牧场产品',
      'Collect two animal goods',
      '鸡蛋和牛奶都算',
      'Eggs and milk both count',
      2,
      () => barn.counts[0] + barn.counts[1],
      ['coin', 150],
    ],
    [
      'mill',
      'wheat',
      '小镇生产入库 1 次',
      'Store a town product',
      '从成熟的麦田开始',
      'Start with ripe wheat',
      1,
      () => T.collected || 0,
      ['brick', 3],
    ],
    [
      'rail',
      'engine',
      '完成 1 趟货运',
      'Complete a train trip',
      '发车并在返程后卸货',
      'Send and unload the train',
      1,
      () => T.trips || 0,
      ['gems', 15],
    ],
  ].map(([id, art, cn, en, hint, tip, target, progress, prize]) => ({
    id,
    art,
    cn,
    en,
    hint,
    tip,
    target,
    progress,
    prize,
  }))
  const count = () => quests.filter((q) => j.claims[q.id]).length
  const ready = (q) => q.progress() >= q.target && !j.claims[q.id]
  const available = () => quests.filter(ready).length + Number(count() === quests.length && !j.claims.grad)
  function today() {
    let d = new Date()
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
  }
  const eligible = () => j.day < today()
  function tile(id, css = '') {
    let n = id.startsWith('fruit') ? 46 : ['wheat', 'wood', 'brick', 'engine'].includes(id) ? 36 : 32
    let [w, h] = id === 'mascot' ? [114, 102] : id === 'gems' ? [94, 62] : id === 'crest' ? [60, 32] : [n, n]
    return `<canvas class="stamp ${css}" width="${w}" height="${h}" data-pixel="${id}" aria-hidden="true"></canvas>`
  }
  function paintTiles(root, t = 0, moving = false) {
    for (const cv of root.querySelectorAll(
      moving ? '[data-pixel="gems"],[data-pixel="mascot"]' : '[data-pixel]',
    ))
      iconDraw(cv, cv.dataset.pixel, t)
  }
  function quick(compact = false) {
    return `<button data-nav="daily">${tile('daily')}<span>${compact ? tr('签到', 'Daily') : tr('每日签到', 'Daily gifts')}</span><b class="questDot" data-red="daily" hidden></b></button>
 <button data-nav="quests">${tile('quests')}<span>${compact ? tr('任务', 'Tasks') : tr('新手任务', 'Quests')}</span><b class="questDot" data-red="quests" hidden></b></button>`
  }
  function badges() {
    const n = available()
    for (let el of document.querySelectorAll('[data-red]')) {
      el.hidden = el.dataset.red === 'daily' ? !eligible() : !n
      if (el.dataset.red === 'quests' && el.textContent !== String(n)) el.textContent = String(n)
    }
  }
  function sound() {
    let el = $('entrySound')
    el.innerHTML = $('audio').innerHTML
    el.setAttribute('aria-pressed', String(enabled))
    el.title = enabled ? tr('关闭音乐', 'Mute music') : tr('开启音乐', 'Play music')
    el.setAttribute('aria-label', el.title)
  }
  function renderHome() {
    let title = tr('奇迹庄园', 'Wonder Farm')
    welcome.className = lang ? 'inEnglish' : ''
    welcome.innerHTML = `<canvas id="entrySky" aria-hidden="true"></canvas>
  <div class="entryWorld"><canvas width="420" height="294" id="entryIsland" aria-hidden="true"></canvas>
  <div class="titleBlock"><div class="titleMark">${tile('crest', 'littleLeaf')}<h2 id="entryName" data-face="${title}">${title}</h2>
  <div class="titleRibbon"><span>${tr('云海小镇', 'CLOUD TOWN')}</span></div></div>
  <div class="startPad">
  <button id="enterFarm" data-nav="play"><i></i>${j.started ? tr('继续游戏', 'Continue') : tr('开始游戏', 'Start game')}</button>
  <div class="titlePair">${quick()}</div><div id="entryInfo"></div></div></div></div>
  <div class="entrySettings">
   ${cloudFarm ? '<button id="entryAccount" data-nav="account">' + tr('账号', 'Account') + '</button>' : ''}
   <div class="entryLanguage" role="group" aria-label="语言 / Language"><button data-nav="zh" aria-pressed="${!lang}">中文</button><button data-nav="en" aria-pressed="${lang}">EN</button></div>
   <button id="entrySound" data-nav="sound"></button></div>`
    welcome.setAttribute('aria-labelledby', 'entryName')
    paintTiles(welcome)
    badges()
    sound()
    info()
    entryScene(sceneClock(performance.now()))
  }
  function info() {
    const x = $('entryInfo')
    if (!x || !home()) return
    if (staleBook) {
      x.textContent = tr('其他页面已更新存档，请刷新', 'Refresh to sync with your other tab.')
      return
    }
    if (!canStore) {
      x.textContent = tr('自动保存不可用，请在游戏内导出存档', 'Cannot save here. Export a copy in game.')
      return
    }
    x.innerHTML = j.started
      ? `<span>${tr('上次', 'Last')} · ${zoneName(j.scene)}</span><em></em>${tile('spade')}${s.land}/64<em></em>${tile('coin')}${num(s.cash)}`
      : cloudFarm ? tr('进度自动同步到账号', 'Progress syncs to your account') : tr('进度自动保存在本机', 'Saved on this device')
    paintTiles(x)
  }
  function syncLang() {
    document.documentElement.lang = lang ? 'en' : 'zh-CN'
    document.title = tr('奇迹庄园 · 云海小镇', 'Wonder Farm · Cloud Town')
    if (typeof gameEnglish === 'function') gameEnglish(lang)
    $('travelTools').innerHTML = quick(true)
    $('gardenDoor').querySelector('span').textContent = tr('装修', 'Decor')
    $('bazaarDoor').querySelector('span').textContent = tr('集市', 'Market')
    paintTiles($('travelTools'))
    badges()
    const link = $('homeLink')
    link.title = tr('返回首页', 'Title screen')
    link.setAttribute('aria-label', link.title)
  }
  function dismissAll() {
    for (let el of document.querySelectorAll('dialog[open]')) el.close()
  }
  function showHome() {
    dismissAll()
    try {
      history.replaceState(null, '', '#home')
    } catch {}
    save()
    document.body.classList.add('onStage')
    welcome.hidden = false
    window.scrollTo(0, 0)
    renderHome()
  }
  function play(where = j.scene) {
    dismissAll()
    document.body.classList.remove('onStage')
    welcome.hidden = true
    j.started = true
    window.scrollTo(0, 0)
    ranchSwitch(where === 'ranch', true, where === 'town', where === 'ocean')
    wake()
    resize()
    render(performance.now())
    badges()
    chime([392, 523, 659])
  }
  function liveName(k) {
    return tr(...items[k])
  }
  function gift([k, n]) {
    return `<span class="bonusLine">${tile(k)}<b>+${n}</b> <small>${liveName(k)}</small></span>`
  }
  function give([k, n], source) {
    if (k === 'coin') s.cash += n
    else if (k === 'hay') barn.feed += n
    else if (k.startsWith('fruit')) s.bag[+k.slice(5)] += n
    else if (k === 'gems') market.earn(n, source)
    else T[k] += n
  }
  function calendarBody() {
    const open = eligible(),
      next = j.total % 7,
      done = !open && next === 0 ? 7 : next
    const days = week
      .map(([k, n], i) => {
        let earned = i < done,
          now = open && next === i
        return `<div class="dayCell ${earned ? 'stamped' : now ? 'today' : ''} ${i === 6 ? 'finalDay' : ''}">
   <span>${tr('第 ' + (i + 1) + ' 天', 'Day ' + (i + 1))}</span>
   ${tile(k)}<b>${liveName(k)} × ${n}</b>
   ${earned ? '<i aria-label="' + tr('已领取', 'Claimed') + '">✓</i>' : now ? '<i>' + tr('今日', 'Today') + '</i>' : ''}</div>`
      })
      .join('')
    return `<div class="rewardHero"><div><h3>${tr('七日好礼', 'Seven days of gifts')}</h3>
 <p>${tr('累计签到，漏签不清零。第七天领 60 钻石！', 'Missed days are fine. Get 60 gems on day 7!')}</p></div>${tile('mascot')}</div>
 <div class="dayGrid">${days}</div>
 <div class="rewardBottom"><div><strong>${tr('本轮已签 ' + done + ' / 7 天', done + ' / 7 days claimed')}</strong>
 <small>${tr('本地零点刷新 · 签满再开新一轮', 'Local midnight · Repeats after 7 gifts')}</small></div>
 <button id="dailyCollect" data-do="check" class="rewardBtn" ${open ? '' : 'disabled'}>${open ? tr('领取今日奖励', 'Claim today') : tr('今日已签到', 'Claimed today')}</button></div>`
  }
  function questBody() {
    let finished = count(),
      won = j.claims.grad
    let rows = quests
      .map((q) => {
        let value = Math.min(q.target, q.progress()),
          done = !!j.claims[q.id],
          ok = ready(q)
        return `<article class="qRow ${done ? 'finished' : ok ? 'claimable' : ''}">
   <div class="qi">${tile(q.art)}</div>
   <div class="qDesc"><strong>${tr(q.cn, q.en)} <small>${value}/${q.target}</small></strong>
   <span>${tr(q.hint, q.tip)}</span></div>
   ${gift(q.prize)}
   <button class="rewardBtn ${ok ? '' : 'goTask'}" data-do="${ok ? 'claim' : 'go'}" data-id="${q.id}" ${done ? 'disabled' : ''}>${done ? tr('已领取', 'Claimed') : ok ? tr('领取', 'Claim') : tr('前往', 'Go')}</button></article>`
      })
      .join('')
    return `<div class="gradBox">${tile('chest')}
 <div><strong>${tr('毕业礼 · 45 钻石', 'Finish all · 45 gems')}</strong>
 <p>${tr('已领任务奖励', 'Rewards claimed')}　${finished}/6</p>
 <div class="questTrack">${quests.map((q) => '<i class="' + (j.claims[q.id] ? 'hit' : '') + '"></i>').join('')}</div></div>
 <button class="rewardBtn" data-do="grad" ${finished < 6 || won ? 'disabled' : ''}>${won ? tr('已领取', 'Claimed') : tr('领毕业礼', 'Collect')}</button></div>
 <div id="entryJobs">${rows}</div>`
  }
  function panel(name, message = '', keep = false) {
    const oldTop = keep ? $('journalScroll')?.scrollTop || 0 : 0
    pane = name
    const isDay = name === 'daily'
    journal.setAttribute('lang', lang ? 'en' : 'zh-CN')
    journal.innerHTML = `<div class="journalHeading">${tile(isDay ? 'daily' : 'quests')}<h2 id="journalTitle">${isDay ? tr('每日签到', 'Daily gifts') : tr('新手任务', 'Starter quests')}</h2>
 <div class="journalMoney">${tile('coin')}${num(s.cash)}</div>
 <button class="journalX" data-do="close" aria-label="${tr('关闭', 'Close')}">×</button></div>
 <div id="journalScroll">${isDay ? calendarBody() : questBody()}</div>
 <div class="bookFooter"><span role="status" id="bookMsg" class="${message ? 'noted' : ''}">${message || (isDay ? tr('奖励会直接存入你的庄园', 'Gifts go straight to your farm') : tr('任务可按任意顺序完成', 'Complete these in any order'))}</span>
 <button data-do="${isDay ? 'quests' : 'daily'}">${isDay ? tr('新手任务', 'Quests') : tr('每日签到', 'Daily gifts')} ›</button></div>`
    paintTiles(journal, sceneClock(performance.now()))
    if (!journal.open) journal.showModal()
    $('journalScroll').scrollTop = oldTop
    if (isDay && eligible() && !keep) $('dailyCollect').focus({ preventScroll: true })
    else journal.querySelector('.journalX').focus({ preventScroll: true })
    shownDay = today()
  }
  function claim(kind, id) {
    if (staleBook || olderJournal()) {
      $('bookMsg').textContent = tr('其他页面已领取，请刷新游戏。', 'Refresh to sync with your other tab.')
      return
    }
    let prize
    if (kind === 'check') {
      if (!eligible() || pane !== 'daily') return
      prize = week[j.total % 7]
      j.total++
      j.day = today()
      farmClub.gain(40)
    } else if (kind === 'grad') {
      if (pane !== 'quests' || j.claims.grad || count() !== quests.length) return
      j.claims.grad = true
      prize = ['gems', 45]
    } else {
      let q = quests.find((x) => x.id === id)
      if (!q || !ready(q) || pane !== 'quests') return
      j.claims[id] = true
      prize = q.prize
    }
    j.revision++
    give(prize, kind === 'check' ? 'daily' : 'quest')
    refresh()
    chime([523, 659, 784, 1047, 1319])
    badges()
    info()
    panel(
      pane,
      tr('获得 ', 'Received ') +
        liveName(prize[0]) +
        ' × ' +
        prize[1] +
        (canStore ? '' : tr(' · 未保存', ' · Not saved')),
      true,
    )
    const fx = document.createElement('div')
    fx.className = 'giftBurst'
    fx.setAttribute('aria-hidden', 'true')
    for (let i = 0; i < 16; i++) {
      let p = document.createElement('i')
      p.style.cssText =
        '--dx:' +
        round(150 * sin(i * 2.4)) +
        'px;--dy:' +
        round(-60 - 120 * abs(cos(i * 1.8))) +
        'px;background:' +
        ['#ffc032', '#ff7554', '#78dcbb', '#fffbe7'][i % 4]
      fx.appendChild(p)
    }
    journal.appendChild(fx)
    setTimeout(() => fx.remove(), 1150)
  }
  function guide(id, msg) {
    const el = sceneDetails.visibleTarget($(id))
    note(msg, 4250)
    guideEl?.classList.remove('questFocus')
    if (el) {
      guideEl = el
      el.classList.add('questFocus')
      el.scrollIntoView({ block: 'nearest' })
      setTimeout(() => el.classList.remove('questFocus'), 4500)
    }
  }
  function go(id) {
    if (id === 'barn') {
      play('ranch')
      const n = penList('ready')[0] ?? penList('hungry')[0] ?? penList('fed')[0] ?? 0
      penSelect(n)
      if (penList('ready').length)
        guide('takeAll', tr('点击「全部入库」收取产品。', 'Collect the ready goods.'))
      else if (penList('hungry').length && barn.feed)
        guide(
          'feedAll',
          tr('喂饱小动物，生产完成后再来收取。', 'Feed the animals, then collect their goods.'),
        )
      else if (!barn.feed && penList('hungry').length)
        guide(
          'buyFeed',
          tr('收获作物会送饲料，也可以在这里购买。', 'Harvest a crop for feed, or buy some here.'),
        )
      else guide('animalMain', tr('等动物生产完毕，就可以收取了。', 'Wait for the goods to be ready.'))
      return
    }
    if (id === 'mill' || id === 'rail') {
      play('town')
      if (id === 'rail' && (P.store.length || T.train)) return tRail()
      tGoSource(12)
      guide(
        'tOperate',
        tr('把成熟的小麦收进仓库，就能去火车站发货。', 'Store ripe wheat, then send it by train.'),
      )
      return
    }
    play('farm')
    if (id === 'land' && s.cash >= price()) {
      $('expand').click()
      guide('action', tr('确认价格后点击开垦，新田会自动选中。', 'Confirm the price to clear this field.'))
      return
    }
    let ripeId = order.slice(0, s.land).find((i) => s.plots[i]?.g === 1)
    if ((id !== 'sow' || free() == null) && ripeId != null) {
      enterFields(isleOf(ripeId), ripeId)
      ui()
      guide('action', tr('已选中成熟作物，出售或入库都算收获。', 'Sell or store the selected crop.'))
      return
    }
    if ((id === 'sow' || !s.plots.some(Boolean)) && free() != null) {
      selected = free()
      const n = s.bag.findIndex((k) => k > 0)
      pickSeed(n < 0 ? 0 : n)
      guide('action', tr('空地已经选好，点击播种。', 'The field is ready. Plant a seed.'))
      return
    }
    let waiting = s.plots.findIndex(Boolean)
    if (waiting >= 0) enterFields(isleOf(waiting), waiting)
    ui()
    guide('water', tr('等作物成熟后再收获，浇水可以加速。', 'Water your crops and wait for the harvest.'))
  }
  function nav(event) {
    let b = event.target.closest('[data-nav]')
    if (!b) return
    const mode = b.dataset.nav
    if (mode === 'account') return $('save').click()
    if (mode === 'sound') {
      Promise.resolve($('audio').onclick()).then(sound)
      return
    }
    if (mode === 'zh' || mode === 'en') {
      lang = mode === 'en'
      j.language = mode
      syncLang()
      save()
      renderHome()
      return
    }
    if (mode === 'play') return play()
    panel(mode)
  }
  function route() {
    const h = location.hash.slice(1)
    if (!h || ['home', 'daily', 'quests'].includes(h)) {
      showHome()
      if (h === 'daily' || h === 'quests') panel(h)
    } else {
      if (journal.open) journal.close()
      welcome.hidden = true
      document.body.classList.remove('onStage')
      j.scene = scene()
      j.started = true
      save()
    }
  }
  function init() {
    syncLang()
    welcome.onclick = nav
    $('travelTools').onclick = nav
    $('homeLink').onclick = () => {
      j.scene = scene()
      showHome()
    }
    $('homeLink').onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        $('homeLink').click()
      }
    }
    journal.onclick = (e) => {
      let b = e.target.closest('button[data-do]')
      if (!b || b.disabled) return
      const k = b.dataset.do
      if (k === 'close') journal.close()
      else if (k === 'daily' || k === 'quests') panel(k)
      else if (k === 'go') go(b.dataset.id)
      else claim(k, b.dataset.id)
    }
    window.addEventListener('hashchange', route)
    window.addEventListener('storage', (e) => {
      if (e.key === key && olderJournal()) {
        staleBook = true
        info()
        note(tr('其他页面已更新存档，请刷新。', 'Another tab saved progress. Refresh to sync.'), 7600)
      }
    })
    route()
  }
  function frame(t, ms) {
    if (ms - tick > 300) {
      tick = ms
      badges()
      if (journal.open && shownDay !== today()) panel(pane)
    }
    if (journal.open && ms - paint > 85) {
      paint = ms
      paintTiles(journal, t, true)
    }
    if (home()) entryScene(t)
  }
  return { init, frame, home }
})()
