const clubPanel = (() => {
  const box = $('clubSheet'), club = farmClub, state = club.state, t = labelOf
  let page = 'gift', step = '', group = 0, message = '', last = -1000, seasonNumber, returnPage
  const tabs = ['gift', 'member', 'pass', 'closet']
  const online = Boolean(globalThis.farmCloud)
  const checkout = globalThis.farmCloud?.checkout

  function currentSubscription() {
    const agreement = checkout?.club
    if (agreement?.renewal === 'stopped' && agreement.paidUntil <= gameTime()) return null
    return agreement
  }

  function forSale(id) {
    if (!online) return true
    if (checkout?.onHold || !checkout?.methods.length) return false
    if (id === 'gift') return checkout.sandbox !== false
    if (id === 'member') return !currentSubscription() && Boolean(checkout.subscriptions?.length)
    return true
  }

  function visibleTabs() {
    return tabs.filter(id => {
      if (id === 'gift') return state.gift || forSale(id)
      if (id === 'member') return club.active() || currentSubscription() || forSale(id)
      return true
    })
  }
  const art = (id) => {
    const size = id === 'gems' ? [94,62] : id === 'coin' || id === 'garland' ? [32,32] :
      ['wood','brick'].includes(id) ? [36,36] : [48,48]
    return `<canvas data-club-art="${id}" width="${size[0]}" height="${size[1]}" aria-hidden="true"></canvas>`
  }
  const button = (cmd, label, css = '', disabled = false) =>
    `<button class="cbButton ${css}" data-club="${cmd}" ${disabled ? 'disabled' : ''}>${label}</button>`
  const title = (id) => id === 'closet' ? t('活动装扮','Outfits') : club.name(id)
  const label = (id) => ({
    gems:t('钻石','Gems'), hay:t('饲料','Feed'), coin:t('金币','Coins'), wood:t('木材','Wood'), brick:t('砖块','Bricks'),
  })[id] || club.name(id)
  const price = (id) => 'RM ' + club.offers[id][2]
  const offer = (id) => id === 'pass' ? t('高级通行证','Premium pass') : title(id)
  const ids = (id) => Object.keys(club.items).filter((item) => club.items[item][3] === id)
  const dayText = (n) => t('剩余 ' + n + ' 天', n === 1 ? '1 day left' : n + ' days left')
  function paint(ms, force = false) {
    const parent = box.open ? box : $('mall')
    if (!force && (!parent.open || ms - last < (reduce ? 260 : 90))) return
    last = ms
    const time = sceneClock(ms)
    for (const el of parent.querySelectorAll('[data-club-art]')) {
      const id = el.dataset.clubArt, g = el.getContext('2d')
      if (id === 'gems') {
        g.clearRect(0,0,94,62)
        diamondArt(g,time,0)
      } else if (id === 'wood' || id === 'brick') tIcon(g,id)
      else if (id === 'coin' || id === 'garland') ghIcon(g,id === 'garland' ? 'bell' : 'coin')
      else if (id === 'hay') {
        g.clearRect(0,0,48,48)
        for (let i = 0; i < 3; i++) {
          const x = i === 2 ? 13 : 3 + 20 * i, y = i === 2 ? 10 : 25
          g.fillStyle = '#7d452f'; g.fillRect(x,y,22,15)
          g.fillStyle = '#ffbf43'; g.fillRect(x+2,y+2,18,11)
          g.fillStyle = '#ffe991'; g.fillRect(x+2,y+3,18,3)
          g.fillStyle = '#b37a36'; g.fillRect(x+6,y,2,15); g.fillRect(x+14,y,2,15)
        }
      } else drawClubArt(g,id,time)
    }
  }
  function promos() {
    const labels = {
      gift: state.gift ? t('已领取','Claimed') : t('招财猫 + 100 钻','Cat + 100 gems'),
      member: club.active() ? (club.ready() ? t('今日可领 10 钻','Claim 10 gems') : dayText(club.remaining()))
        : t('每日 10 钻','10 gems daily'),
      pass: 'Lv.' + club.level() + ' · ' + (club.readyLoot().length ? t('可领取','Claim') : dayText(club.seasonDays())),
    }
    return `<div class="cbPromos" data-intl-ignore>${visibleTabs().filter(id => id !== 'closet').map(id =>
      `<button data-m="club:${id}" class="cbPromo cb-${id}">
        ${art({ gift: 'lucky', member: 'bunny', pass: 'ufo' }[id])}<strong>${title(id)} ›</strong><span>${labels[id]}</span></button>`).join('')}</div>`
  }
  function wardrobeLink() {
    return `<button class="cbWardrobe" data-m="club:closet" data-intl-ignore>${art('pass')}${t('活动装扮 · 伙伴、头像框与主题','Event outfits, frames and themes')} ›</button>`
  }
  function ledger(at, type, delta, balance) {
    const id = type.slice(5)
    const text = { day: t('月卡每日奖励','Daily club gift'), loot: t('丰收季领奖','Pass rewards'),
      roll: t('赛季结算补领','Season settlement') }[id] || (t('模拟 · ','Demo · ') + offer(id) + ' ' + price(id))
    return `<div class="ledgerRow" data-intl-ignore>${art(club.offers[id] ? id : id==='day' ? 'member' : 'pass')}
      <div><strong>${text}</strong><small>${new Date(at).toLocaleString(t('zh-CN','en-GB'))}</small></div>
      <div class="income"><b>${delta ? '+'+delta+' '+label('gems') : t('已完成','Done')}</b>
      <small>${t('余额 ','Balance ')}${num(balance)}</small></div></div>`
  }
  function banner(id, headline, desc, overline, icon) {
    return `<div class="cbBanner cb-${id}"><div><small>${overline}</small><h3>${headline}</h3><p>${desc}</p></div>
      <span>${art(icon)}</span></div>`
  }
  function mini(id, amount = 1) {
    return `<div class="cbMini">${art(id)}<strong>${label(id)}${amount > 1 ? ' ×'+num(amount) : ''}</strong></div>`
  }
  function contents(id) {
    return `<div class="cbPrizes">${ids(id).map((item) => mini(item)).join('')}</div>`
  }
  function goBuy(id) {
    if (!forSale(id)) return ''
    if (checkout) {
      const buy = id === 'member' ? t('订阅', 'Subscribe') : t('购买', 'Buy')
      const label = checkout.sandbox !== false ? t('测试购买', 'Test purchase') : buy
      return button('pay', label + ' · ' + price(id), 'buy')
    }
    return button('ask',t('模拟购买','Simulate')+' · '+price(id),'buy')
  }
  function gift() {
    return banner('gift',t('招财猫的见面礼','Lucky cat welcome'),
      t('100 钻石和三款永久装扮','100 gems and 3 permanent cosmetics'),t('每份存档限购一次','Once per save'),'lucky') +
      contents('gift') +
      `<p class="cbCopy">${t('招财猫会坐在岛上挥手。金穗头像框可在排行榜展示，收获作物还会落下金币雨。','A waving cat, a gold profile frame and a shower of coins at harvest.')}</p>` +
      (state.gift ? button('closet',t('已领取 · 管理装扮','Claimed · Outfits'),'accept') : goBuy('gift'))
  }
  function billing(subscription) {
    if (!subscription) return ''
    const { renewal, paidUntil, provider, sen } = subscription
    const method = provider === 'stripe' ? 'Stripe' : 'PayPal'
    const date = paidUntil ? farmCheckout.date(paidUntil) : ''
    let text
    if (!paidUntil) {
      text = method + t(' · 正在确认首笔付款。', ' · Waiting for the first payment.')
    } else if (renewal === 'active' && !club.active()) {
      text = t('正在确认续费，请刷新查看。', 'Reload to check your renewal.')
    } else if (renewal === 'active') {
      text = method + ' · RM ' + (sen / 100).toFixed(2) + t(' 每 30 天续费，下次 ', ' every 30 days. Renews ') + date
    } else if (renewal === 'stopped') {
      text = t('已取消续费，权益保留至 ', 'Renewal cancelled. Access ends ') + date
    } else {
      text = t('续费未成功，请查看 ', 'Renewal failed. Check ') + method + t(' 账号。', '.')
      if (club.active()) text += t(' 权益保留至 ', ' Access ends ') + date
    }
    const stop = renewal === 'stopped' ? '' : button('stopRenewal', t('取消自动续费', 'Cancel renewal'))
    return `<p class="cbCopy">${text}</p>` + stop
  }

  function member() {
    const subscription = currentSubscription()
    const paid = club.active()
    const claim = state.month?.claims === 30 ? t('本期已领完', 'All gifts claimed') : t('今日已领取', 'Claimed today')
    const daily = club.ready() ? t('领取今日 10 钻','Claim 10 gems') : claim
    let heading = t('30 天 · 到期不续费', '30 days · No auto-renewal')
    if (paid) heading = dayText(club.remaining())
    else if (subscription) heading = t('续费待处理', 'Renewal pending')
    else if (online) heading = t('每 30 天自动续费', 'Renews every 30 days')

    return banner('member', t('月兔管家','Moon bunny club'),
      t('每天领取 10 钻，30 天共 300 钻','10 gems a day, up to 300 gems'),
      heading,'bunny') +
      contents('member') +
      `<div class="cbPerks"><b>${t('种植园','Farm')}</b><span>${t('一键出售、入库或播种，只用现有种子。','Sell, store or sow an island using stocked seeds.')}</span>
      <b>${t('牧场','Ranch')}</b><span>${t('可开启自动喂养，只用库存饲料。','Optional automatic feeding using your own feed.')}</span>
      <b>${t('有效期','Duration')}</b><span>${t('含开通当天，每日零点刷新。装扮和助手到期停用。','Starts today. Resets at local midnight. Club items and helpers expire together.')}</span></div>` +
      (paid ? `<div class="cbActions">${button('closet',title('closet'))}${button('daily',daily,'accept',!club.ready())}</div>` : goBuy('member')) + billing(subscription)
  }
  function prize(n, paid) {
    const [id, amount] = club.reward(n,paid)
    const taken = state.season.claimed.includes(n + (paid ? 50 : 0))
    const available = club.level() >= n && (!paid || state.season.premium)
    const caption = label(id) + (amount > 1 ? ' ×' + amount : '')
    return `<button data-club="prize ${n} ${+paid}" class="cbCell ${paid ? 'premium' : ''} ${taken ? 'taken' : available ? 'ready' : ''}"
        title="${caption}" aria-label="Lv.${n} · ${caption}">${art(id)}<b>${club.items[id] ? label(id) : '×' + amount}</b>
        ${taken || available ? '<i>' + (taken ? '✓' : '!') + '</i>' : ''}</button>`
  }
  function pass() {
    const paid = state.season.premium, level = club.level(), xp = level === 50 ? 100 : state.season.xp % 100
    const levels = Array.from({length:5},(_,i)=>group*5+i+1)
    const qty = club.readyLoot().length
    return banner('pass',t('星际丰收季','Starfall harvest'),t('高级路线 50 级 · 月球庄园主题','Premium Lv.50 · Moon farm'),
      t('第 '+state.season.number+' 季','Season '+state.season.number)+' · '+dayText(club.seasonDays()),
      group === 9 ? 'moon' : 'ufo') +
      `<div class="cbXp"><b>Lv.${level}</b><span><i style="width:${xp}%"></i></span>
      <strong>${level === 50 ? 'MAX' : xp+'/100 XP'}</strong>${button('help',t('赚经验','Earn XP'),'small')}</div>
      <div class="cbPager">${button('prev','‹','small',group===0)}
      <button data-club="current">${t('等级 ','Lv.')}${levels[0]} – ${levels[4]} / 50</button>
      ${button('next','›','small',group===9)}${button('end',group===9?t('当前','Now'):t('大奖','Final'),'small')}</div>
      <div class="cbTrack"><b>Lv.</b>${levels.map(n=>`<b class="${n===level?'here':''}">${n}</b>`).join('')}
        <strong>${t('免费','Free')}</strong>${levels.map(n=>prize(n,false)).join('')}
        <strong>${t('高级','Plus')}</strong>${levels.map(n=>prize(n,true)).join('')}
      </div>
      <div class="cbActions">${paid ? button('closet',t('高级已开 · 装扮','Premium · Outfits')) :
        online ? goBuy('pass') : button('ask',t('模拟解锁高级','Demo upgrade')+'<br>'+price('pass'),'buy')}
      ${button('claim',qty ? t('领取 '+qty+' 份奖励',qty === 1 ? 'Claim 1 reward' : 'Claim '+qty+' rewards') : t('暂无可领','Up to date'),'accept',!qty)}</div>`
  }
  function closet() {
    return `<p class="cbCopy">${t('点击装扮使用或卸下。高级赛季重复装扮折为 30 钻。','Tap an item to equip or remove it. Repeat season items award 30 gems.')}</p>
    <div class="cbCloset">${Object.entries(club.items).map(([id,[,,slot,src]])=>{
      const owned = club.available(id), using = club.worn(slot) === id
      const from = typeof src === 'number' ? t('高级 Lv.', 'Plus Lv.') + src : title(src)
      return `<button class="${using ? 'on' : owned ? 'have' : ''}" data-club="wear ${id}">
        ${art(id)}<strong>${title(id)}</strong><small>${using?t('使用中 ✓','On ✓'):owned?t('点击使用','Equip'):from+' ›'}</small></button>`
    }).join('')}</div>`
  }
  function confirm() {
    const description = {
      gift: t('立即获得 100 钻石、招财猫、金穗头像框和金雨丰收。每个存档限购一次。','100 gems, Lucky cat, gold frame and coin shower. Once per save.'),
      member: t('从今天起 30 天，每天手动领取 10 钻。助手、玉兔、头像框和灯串限有效期内使用。','30 days starting today. Claim 10 gems daily. Club outfits and helpers expire together.'),
      pass: t('本季还剩 '+club.seasonDays()+' 天。解锁高级路线，可补领已达等级的奖励，不直接提升等级。','Premium track for the remaining '+club.seasonDays()+' days of this season. Claim past levels. No level skip.'),
    }[page]
    return `<div class="cbConfirm">${art(page)}<h3>${offer(page)}</h3><strong>${price(page)}</strong>
      <p>${description}</p>${s.market.owned.includes('chick')?'':'<b>'+t('首次模拟充值另赠金冠小鸡','First demo purchase also grants a crowned chick')+'</b>'}
      <small>${t('仅模拟，不发起支付，不扣款，不续费。','Simulation only. No payment or renewal.')}</small></div>
      <div class="cbActions">${button('back',t('取消','Cancel'))}${button('confirm',t('确认模拟购买','Confirm demo'),'accept')}</div>`
  }
  function help() {
    const actions = [
      ['播种一株','Sow a crop',2], ['收获或入库一株','Harvest a crop',8], ['收取蛋或奶','Collect egg or milk',15],
      ['收取小镇产品','Collect town goods',10], ['交付订单','Deliver an order',25],
      ['火车卸货','Unload a train',40], ['每日签到','Check in',40], ['守卫小镇获胜','Win a UFO battle',60],
    ]
    return `<h3>${t('每 100 经验升一级','100 XP per level')}</h3>
      <div class="cbPerks">${actions.map(([zh,en,xp])=>'<b>+'+xp+' XP</b><span>'+t(zh,en)+'</span>').join('')}</div>
      <p class="cbCopy">${t('赛季从本存档首次进入新版起算，每 30 天换季。换季时自动补发已解锁的未领奖励，等级和高级资格重置。','Each save runs 30-day seasons. At rollover, earned rewards are collected automatically and level and premium reset.')}</p>
      ${button('back',t('返回通行证','Back to pass'),'accept')}`
  }
  function show(keep = false) {
    const scroll = keep ? $('clubScroll')?.scrollTop || 0 : 0
    const body = step === 'confirm' ? confirm() : step === 'help' ? help() :
      step === 'loot' ? `<div class="cbLoot"><h3>${t('已收入庄园','Rewards collected')}</h3><div class="cbPrizes">${message}</div></div>
        <div class="cbActions">${button('back',t('返回','Back'))}${button('closet',title('closet'),'accept')}</div>` :
      ({ gift, member, pass, closet })[page]()
    box.innerHTML = `<header class="cbHead">
      ${button(step?'back':'shop','‹','small')}<h2 id="clubTitle">${step==='confirm'?t('确认模拟购买','Preview purchase'):t('云岛礼遇','Island rewards')}</h2>
      <span>${art('gems')}${walletBalance('gems')}</span>
      <button data-club="close" class="mallX" aria-label="${t('关闭','Close')}">×</button></header>
      ${step ? '' : '<nav class="cbTabs">'+visibleTabs().map(id=>`<button data-club="${id}" aria-pressed="${id===page}">${title(id)}</button>`).join('')+'</nav>'}
      <div id="clubScroll">${body}</div>
      <div class="cbNote" role="status">${!step && message ? message : online ? '' : t('本地模拟 · 不会真实扣款或自动续费','Local demo · No real charges or renewals')}</div>`
    box.querySelector('.cbHead button').setAttribute('aria-label',step?t('返回','Back'):t('返回商城','Back to shop'))
    if (!box.open) box.showModal()
    $('clubScroll').scrollTop = scroll
    paint(performance.now(), true)
  }
  function current() { group = Math.floor((club.level() - 1) / 5) }
  function open(id) {
    if (!tabs.includes(id)) return
    club.tick()
    page = visibleTabs().includes(id) ? id : 'pass'
    step = message = ''
    seasonNumber = state.season.number
    current()
    show()
  }
  function blocked() {
    message = t('存档或权益已更新，请刷新后重试。','Progress changed. Reload to sync.')
    step = ''
  }
  function handle(e) {
    const control = e.target.closest('[data-club]')
    if (!control || control.disabled || !box.contains(control)) return
    const [cmd, arg, premium] = control.dataset.club.split(' ')
    if (cmd === 'close') return box.close()
    if (cmd === 'shop') {
      box.close()
      return market.page(returnPage || 'shop')
    }
    if (tabs.includes(cmd)) return open(cmd)
    if (club.tick() || seasonNumber !== state.season.number) return open(page)
    message = ''
    if (cmd === 'stopRenewal') return farmCheckout.stopRenewal()
    if (cmd === 'pay' && checkout && forSale(page) && club.eligible(page)) return farmCheckout.open(page)
    if (cmd === 'back') step = ''
    if (cmd === 'help') step = 'help'
    if (cmd === 'ask' && club.canBuy(page)) step = 'confirm'
    if (cmd === 'confirm' && step === 'confirm') {
      const wasFirst = !s.market.owned.includes('chick')
      step = ''
      if (club.purchase(page,seasonNumber)) {
        farmAssistant.tick()
        chime([523,659,784,1046,1319])
        message = t('模拟购买成功','Demo complete') + (wasFirst?t(' · 已赠金冠小鸡',' · Crowned chick added'):'')
        if (page !== 'pass') message += t(' · 已穿戴',' · Equipped')
      } else blocked()
    }
    if (cmd === 'daily') {
      if (club.daily()) {
        message = t('今日奖励到账 · 钻石 +10','Daily gift · +10 gems')
        chime([523,784,1046])
      } else blocked()
    }
    if (cmd === 'claim') {
      const haul = club.claim(seasonNumber)
      if (haul) {
        step = 'loot'
        message = Object.entries(haul).map(([id,n])=>mini(id,n)).join('')
        chime([523,659,784,1046])
      } else blocked()
    }
    if (cmd === 'next') group = Math.min(9,group+1)
    if (cmd === 'prev') group = Math.max(0,group-1)
    if (cmd === 'current' || cmd === 'end' && group===9) current()
    else if (cmd === 'end') group = 9
    if (cmd === 'prize') {
      const [id,n] = club.reward(+arg,!!+premium)
      const got = state.season.claimed.includes(Number(arg) + (Number(premium) ? 50 : 0))
      message = 'Lv.' + arg + ' · ' + label(id) + (n>1?' ×'+n:'') + ' · ' +
        (got?t('已领取','Claimed'):+premium&&!state.season.premium?t('需解锁高级','Premium required'):
         +arg>club.level()?t('等级未达成','Level locked'):t('可领取','Ready'))
    }
    if (cmd === 'wear') {
      const [,,slot,src] = club.items[arg]
      if (!club.available(arg)) {
        if (typeof src !== 'number') return open(src)
        page = 'pass'
        group = Math.floor((src-1)/5)
      } else if (club.equip(arg)) {
        message = title(arg) + (club.worn(slot) ? t(' · 已使用',' · Equipped') : t(' · 已卸下',' · Removed'))
        ding(784)
      } else blocked()
    }
    show(cmd === 'wear' && page==='closet' || cmd === 'prize')
  }
  function tick() {
    if (!club.tick()) return
    if (box.open) open(page)
  }
  function landing() {
    const dest = { '#starter':'gift', '#membership':'member', '#season':'pass', '#outfits':'closet' }[location.hash]
    if (!dest) return
    open(dest)
    try { history.replaceState(null,'','#farm') } catch {}
  }
  window.addEventListener('hashchange', landing)
  box.addEventListener('click',handle)
  box.addEventListener('cancel', (e) => {
    if (step) {
      e.preventDefault()
      step = message = ''
      show()
    }
  })
  return { open(id, from) { returnPage = from; open(id) }, ledger, paint, tick, promos, wardrobeLink, landing }
})()
