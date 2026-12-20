const manorPanel = (() => {
  const m = manor, t = labelOf, room = $('manorSheet'), door = $('manorDoor')
  const labels = {
    plant: ['种植', 'Growing'], research: ['研究', 'Research'], ranch: ['养殖', 'Ranch'],
    trade: ['商业', 'Trade'], explore: ['探险', 'Exploring'],
  }
  const pages = [['技能树', 'Skills'], ['等级奖励', 'Rewards'], ['经验来源', 'XP guide']]
  const gifts = {
    feed: ['饲料', 'Feed'], seed: ['杂交种子', 'Hybrid seeds'], stamp: ['邮票', 'Stamps'],
    wood: ['木材', 'Wood'], pearl: ['珍珠', 'Pearls'], pollen: ['每种花粉', 'Each pollen'],
  }
  const perks = {
    1: ['每升一级获得 1 点技能点', 'Earn one skill point per level'],
    15: ['云港每单多得 1 枚邮票', 'One extra stamp per port order'],
    20: ['蜜橙、霜雪和星月岛开垦九折', '10% off clearing plots on the outer islands'],
    30: ['潜至 240 米多得 2 颗珍珠', 'Two more pearls at 240 m'],
    40: ['黄金与星空品质配方少用 2 份花粉', 'Golden and Cosmic recipes cost 2 less pollen'],
    50: ['装修 · 星冠城堡', 'Garden · Star Castle'],
    100: ['专属天空 · 极光花海', 'Sky theme · Aurora bloom'],
  }
  const icon = id => `<canvas data-micon="${id}" width="40" height="40" aria-hidden="true"></canvas>`
  const meter = percent => `<i class="mnMeter"><em style="width:${percent}%"></em></i>`
  let page = 0, skill = 'plant', asking = false, last = -1000, timer, badgeKey
  function badge(up = 0, xp = 0) {
    const { max, earned, need, percent } = m.progress()
    const lv = m.level(), points = m.points(), count = m.pending().length
    const key = [lv, points, count, earned, bookState.language].join('/')
    if (key === badgeKey) return
    badgeKey = key
    const name = t('庄园等级', 'Farm level') + ' ' + lv + ' · ' + t('技能点 ', 'Points ') + points
    door.title = name + (max ? ' · MAX' : ` · ${earned}/${need} XP`)
    door.setAttribute('aria-label', door.title)
    door.querySelector('b').textContent = 'Lv.' + lv + ' ' + t('技能', 'Skills')
    door.querySelector('em').style.width = percent + '%'
    door.querySelector('strong').hidden = !points && !count
    door.querySelector('strong').textContent = points ? '+' + points : '!'
    paintManorIcon(door.querySelector('canvas'), 'medal', lv)
    if (!xp) return
    if (room.open) render()
    const rise = $('manorRise')
    if (up) {
      rise.textContent = `★ Lv.${lv} · ${t('技能点', 'Points')} +${up}`
      rise.hidden = false
      clearTimeout(timer)
      timer = setTimeout(() => { rise.hidden = true }, 3000)
      if (!reduce) rise.animate([{ opacity:0, transform:'translateY(-8px) scale(.85)' },
        { transform:'translateY(3px) scale(1.06)' }, { opacity:1, transform:'none' }], 360)
    }
    if (!reduce) door.querySelector('canvas').animate([
      { transform:'none' }, { transform:up ? 'translateY(-5px) rotate(14deg) scale(1.25)' : 'scale(1.12)' },
      { transform:'none' },
    ], up ? 520 : 250)
  }
  function summary(id, r) {
    switch (id) {
      case 'plant': return t(`生长 +${2*r}% · 增产 +${r}%`, `Growth +${2*r}% · Yield +${r}%`)
      case 'research': return t(`变异 +${r/2}% · 花粉 −${Math.floor(r/10)}`, `Mutation +${r/2}% · Pollen −${Math.floor(r/10)}`)
      case 'ranch': return t(`蛋奶 +${r}% · 返料 ${r}%`, `Yield +${r}% · Feed refund ${r}%`)
      case 'trade': return t(`订单奖金 +${4*r}% · 货运 +${3*r}`, `Bonus +${4*r}% · Freight +${3*r}`)
      case 'explore': return t(`稀有权重 +${3*r}% · 氧气 +${Math.floor(r/4)} 秒`, `Rare weight +${3*r}% · Air +${Math.floor(r/4)}s`)
    }
  }
  function advice() {
    const r = m.rank(skill)
    switch (skill) {
      case 'plant': return t(`每次收获累积增产进度，满 100% 送一份同种普通果实入库。当前 ${m.state.fruit}%。`,
        `Each harvest fills the yield meter. At 100%, store an extra normal fruit. Now ${m.state.fruit}%.`)
      case 'research': {
        const chance = plantMutations.chance({ wet: true, region: s.isle })
        return t(`${isleName(s.isle)}浇水后自然变异率 ${chance}%。每 10 级温室少用 1 份花粉，首次免费，之后最低 1 份。`,
          `Watered mutation chance on ${isleName(s.isle)} · ${chance}%. Save 1 pollen per 10 ranks in the Lab. First use free, then at least 1.`)
      }
      case 'ranch': return t('每份蛋、奶和饲料分别累积进度，满 100% 多得 1 份。可在养殖手册查看进度。',
        'Eggs, milk and feed have separate meters. Each pays one extra unit at 100%. See the ranch guide.')
      case 'trade': return t('提高云港基础奖金与居民订单奖金，每级每件货运多得 3 金币。货值不变。',
        'Boosts port base bonuses and town order bonuses. Adds 3 coins per train item per rank.')
      case 'explore': return t('更容易钓到稀有及以上鱼种，每 4 级增加 1 秒潜水氧气。',
        'Increases the weight of rare and better fish. Every 4 ranks adds a second of dive time.')
    }
  }
  function skills() {
    const buttons = m.branches.map(id => {
      const r = m.rank(id)
      return `<button data-mn="pick ${id}" aria-pressed="${id === skill}">
        ${icon(id)}<span><b>${t(...labels[id])}</b><small>${r} / ${m.maxRank}</small>
        ${meter(r * 100 / m.maxRank)}</span></button>`
    })
    const r = m.rank(skill), full = r >= m.maxRank
    const available = m.level() - 1 - m.points()
    const next = full ? 'MAX' : summary(skill, r + 1)
    const price = m.resetFee()
    const cost = price ? num(price) + t(' 金币', ' coins') : t('首次免费', 'First reset free')
    return `<div class="mnSkills">${buttons.join('')}</div>
      <div class="mnDetail">
        <div class="mnFocus">${icon(skill)}<div><b>${t(...labels[skill])} · Lv.${r}</b>
          <small>${summary(skill, r)}</small></div></div>
        <p>${advice()}</p>
        <div class="mnNext">${full ? t('已满级', 'Max rank') : t('下一级', 'Next')} <strong>${next}</strong></div>
      </div>
      ${asking ? `<div class="mnReset">
        <b>${t(`重置全部技能，返还 ${available} 点？`, `Reset all skills for ${available} points back?`)}</b>
        <small>${cost} · ${t('现有金币 ', 'Balance ')}${num(s.cash)}</small>
        <div><button data-mn="cancel">${t('取消', 'Cancel')}</button>
        <button class="mnGo" data-mn="reset ${price}" ${price>s.cash?'disabled':''}>
        ${price>s.cash?t('金币不足','Need coins'):t('确定重置','Confirm reset')}</button></div></div>` :
      `<div class="mnActions">
        <button data-mn="ask" ${!available?'disabled':''}>${t('重置技能','Reset skills')}</button>
        <button class="mnGo" data-mn="add ${skill}" ${full || !m.points()?'disabled':''}>
          ${full?'MAX':m.points() ? t('升级 · 1 点','Upgrade · 1 pt') : t('升级庄园获得技能点','Level up for points')}</button>
      </div>`}`
  }
  function milestones() {
    const ready = m.pending().length
    const rows = m.milestones.map(([lv, zh, en, id, n]) => {
      const earned = m.level() >= lv
      const text = [id ? t(...gifts[id]) + ' ×' + n : '', perks[lv] ? t(...perks[lv]) : ''].filter(Boolean)
      const status = !earned ? t('未达到','Locked') : id && m.state.claimed < lv ? t('可领取','Ready') :
        id ? t('已领取','Claimed') : t('已解锁','Unlocked')
      return `<div class="mnPrize ${earned?'won':''}">
        <b>Lv.${lv}</b><span><strong>${t(zh,en)}</strong><small>${text.join(' · ')}</small></span>
        ${lv===100 && earned ? `<button class="mnGo" data-mn="sky">${m.state.aurora ? t('卸下','Remove') : t('使用','Equip')}</button>` :
          `<em>${status}</em>`}
      </div>`
    })
    return `<div class="mnPrizes"><b>${t('称号与特权自动解锁', 'Perks unlock automatically')}</b>
      <button data-mn="claim" class="mnGo" ${ready?'':'disabled'}>${ready ? t('领取奖励','Claim')+' ×'+ready : t('暂无可领','Up to date')}</button></div>
      ${rows.join('')}`
  }
  function guide() {
    return `<div class="mnTotal">${t('累计经验','Total experience')} <b>${num(m.state.xp)} XP</b></div>
      <p class="mnIntro">${t('按存档中的累计记录计算，四座岛共享，换季保留。每升一级获得 1 点技能点，最高 100 级。',
        'Earn XP from lifetime records across all four islands. Gain one point per level up to level 100. Progress lasts across seasons.')}</p>
      <p class="mnIntro">${adventureLoot.repeatStatus()}</p>
      ${m.sources().map(([zh,en,n,value]) => `<div class="mnSource"><b>${t(zh,en)}</b>
      <span>${num(n)} × ${value}</span><strong>${num(n*value)} XP</strong></div>`).join('')}`
  }
  function render(message = '', keepScroll = true) {
    const top = keepScroll ? room.querySelector('.mnScroll')?.scrollTop || 0 : 0
    const { max, earned, need, percent } = m.progress()
    const [,zh,en] = m.title()
    room.innerHTML = `<header>
      <div class="mnHero">
        <h2 id="manorTitle">${t('庄园等级','Farm level')} <b>Lv.${m.level()}</b></h2>
        <strong>${t(zh,en)}</strong>
        ${meter(percent)}
        <small>${max ? t('最高等级','Level cap') : num(earned) + ' / ' + num(need) + ' XP'}</small>
      </div>
      <canvas id="manorArt" width="200" height="100" aria-hidden="true"></canvas>
      <button class="journalX" aria-label="${t('关闭','Close')}" data-mn="close">×</button>
    </header>
    <nav>${pages.map((row, i) => `<button data-mn="tab ${i}" aria-pressed="${page===i}">
      ${t(...row)}${i===1 && m.pending().length ? '<i></i>' : ''}</button>`).join('')}</nav>
    <div class="mnScroll">${page===0 ? `<div class="mnWallet"><span>${t('选择技能分配点数','Choose a skill')}</span>
      <b>${t('可用技能点','Points left')} <strong>${m.points()}</strong></b></div>` + skills() : page===1 ? milestones() : guide()}</div>
    <div class="mnNotice" role="status" ${message?'':'hidden'}>${message}</div>`
    for (const el of room.querySelectorAll('[data-micon]')) paintManorIcon(el, el.dataset.micon, m.rank(el.dataset.micon))
    if (!room.open) room.showModal()
    room.querySelector('.mnScroll').scrollTop = top
    last = -1000
    paint(performance.now())
  }
  function paint(ms) {
    if (!room.open || ms - last < (reduce ? 200 : 70)) return
    last = ms
    paintManor($('manorArt'), sceneClock(ms) * 1000, m.level())
  }
  function open() {
    page = 0
    asking = false
    render('', false)
  }
  function close() {
    room.close()
    if (location.hash === '#manor')
      history.replaceState(null, '', '#' + bookState.scene)
  }
  function modify(action, arg) {
    if (staleBook || olderJournal()) return t('其他页面已更新存档，请刷新。','Save changed in another tab. Reload to continue.')
    advance(gameTime())
    let message
    if (action === 'add' && arg === skill && m.upgrade(skill)) message = t(...labels[skill]) + ' Lv.' + m.rank(skill) + ' ↑'
    if (action === 'reset' && asking && m.reset(Number(arg))) message = t('技能点已全部返还','All skill points returned')
    if (action === 'claim' && m.claim()) message = t('等级奖励已领取','Rewards collected')
    if (action === 'sky' && m.level() === 100) {
      m.state.aurora = !m.state.aurora
      if (m.state.aurora) delete s.club.wear.theme
      message = m.state.aurora ? t('已使用极光花海','Aurora bloom equipped') : t('已卸下极光花海','Aurora bloom removed')
    }
    asking = false
    if (!message) return ''
    if (action === 'add') cloudFarm?.record('skill', arg)
    if (action === 'reset') cloudFarm?.record('resetSkills', Number(arg))
    if (action === 'claim') cloudFarm?.record('manorRewards')
    bookState.revision++
    refresh()
    chime([523,659,784,1046])
    return canStore ? message : t('本机无法保存，请导出存档。','Storage unavailable. Export your save.')
  }
  room.onclick = event => {
    const el = event.target.closest('[data-mn]')
    if (!el || el.disabled) return
    const [action, arg] = el.dataset.mn.split(' ')
    if (action === 'close') return close()
    if (action === 'tab') { page = Number(arg); asking = false }
    else if (action === 'pick') { skill = arg; asking = false }
    else if (action === 'ask' || action === 'cancel') asking = action === 'ask'
    const message = ['add','claim','reset','sky'].includes(action) ? modify(action, arg) : ''
    render(message, action !== 'tab')
    const focus = room.querySelector('[data-mn="' + el.dataset.mn + '"]:enabled')
    if (event.detail === 0) (focus || room.querySelector('[data-mn^="tab"][aria-pressed=true]')).focus({ preventScroll:true })
    if (asking) room.querySelector('.mnReset').scrollIntoView({block:'nearest'})
  }
  room.oncancel = event => { event.preventDefault(); close() }
  door.onclick = open
  m.listen(badge)
  badge()
  function land() { if (location.hash === '#manor') open() }
  window.addEventListener('hashchange', land)
  return { paint, land }
})()
