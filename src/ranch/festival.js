const pastureUI = (() => {
  const fair = pastureFair, state = fair.state, box = $('pasture'), t = labelOf
  const names = [
    ['蛋黄鸭','Ducky'], ['绵绵羊','Woolly'], ['桃桃猪','Peaches'], ['斑点鹿','Fawn'],
    ['芋泥驼','Taro'], ['枫叶狐','Maple'], ['糯米熊猫','Mochi'], ['星翼独角兽','Starlight'],
  ]
  const stages = [['晨光草场','Meadow'], ['落日果园','Orchard'], ['星夜山谷','Starlight']]
  const resources = {
    feed:['饲料','Feed'], coin:['金币','Coins'], wood:['木材','Wood'], brick:['砖块','Bricks'],
    clover:['四叶草','Clovers'], snack:['点心','Treats'], xp:['赛季经验','Season XP'], gem:['钻石','Gems'],
  }
  const pal = id => t(...names[id])
  const stage = id => t(...stages[id])
  const gift = id => t(...resources[fair.pals[id].gift]) + ' +' + fair.pals[id].amount
  const icon = (snack = false) => `<svg class="pfIcon" viewBox="0 0 20 20" aria-hidden="true" shape-rendering="crispEdges">${snack ?
    '<path fill="#763832" d="M6 1h8v2h3v3h2v8h-2v3h-3v2H6v-2H3v-3H1V6h2V3h3z"/><path fill="#ec8c3a" d="M6 3h8v2h2v2h1v6h-2v2h-2v2H7v-2H5v-2H3V7h1V5h2z"/><path fill="#ffda74" d="M6 3h8v2h1v7h-2v2H6v-2H3V7h2V5h1z"/><path fill="#974636" d="M6 6h3v3H6zM12 8h3v3h-3zM8 12h3v3H8z"/>' :
    '<path fill="#145846" d="M4 1h5v3h2V1h5v2h2v5h-2v2h3v5h-3v2h-4v-3h-1v5H8v-5H7v3H3v-2H1v-5h3V8H2V3h2z"/><path fill="#5ada72" d="M4 3h4v2h1v4H6V7H4zm8 0h4v4h-2v2h-3V5h1zM3 11h5v2H6v2H3zm9 0h5v4h-3v-2h-2z"/><path fill="#c8ff89" d="M4 3h4v2H4zm8 0h4v2h-4z"/><path fill="#ffe269" d="M9 9h2v2H9z"/>'}</svg>`
  const stars = n => `<span class="pfStars">${'★'.repeat(n)}<i>${'★'.repeat(3-n)}</i></span>`
  const sprite = (id, mood = 'idle') =>
    `<canvas width="54" height="54" aria-hidden="true" data-pal="${id}" data-mood="${mood}"></canvas>`
  const button = (cmd, text, mode = '', disabled = false) =>
    `<button data-fair="${cmd}" class="pfBtn ${mode}" ${disabled?'disabled':''}>${text}</button>`
  let page = 'home', course = 0, guide = 0, selectedPal = 0, hint = '', timer = 0, last = -1000
  let happyUntil = 0, stripKey = ''
  const total = () => state.pals.filter(n => n >= 0).length
  function current() {
    if (!staleBook && !olderJournal()) return true
    const text = t('其他页面已更新存档，请刷新。','Save changed in another tab. Please reload.')
    if (box.open) box.querySelector('.pfMessage').textContent = text
    else note(text)
    return false
  }
  function commit() {
    bookState.revision++
    save()
    status()
  }
  function status() {
    const id = state.active, count = state.pals[id] || 0
    const key = [bookState.language, id, count, total(), state.snacks, state.clovers, !!state.round].join('/')
    if (key === stripKey) return
    stripKey = key
    const strip = $('pasturePals')
    $('fairDoor').lastElementChild.textContent = state.round ? t('继续配对','Resume') : t('游园会','Fair')
    const title = id >= 0 ? pal(id) + ' · ' + gift(id) : t('领养牧场伙伴','Adopt a ranch pal')
    const desc = id < 0 ? t('配对赢四叶草，解锁 8 种伙伴','Win clovers for 8 pals') :
      t('再收 '+(4-count%4)+' 份蛋奶有回礼','Gift in '+(4-count%4)+' products')
    strip.querySelector('span').innerHTML = `<strong>${title}</strong><small>${desc}</small>`
    strip.lastElementChild.innerHTML = `${icon(true)} ${state.snacks} &nbsp;${icon()} ${state.clovers} <i>›</i>`
    strip.title = t('点心可翻倍，四叶草可领养伙伴。','Use treats to double yields and clovers to adopt pals.')
  }
  function collect(units) {
    const bonus = fair.collect(units)
    if (!bonus) return ''
    happyUntil = performance.now() + 1900
    return ' · ' + pal(state.active) + t('送来', ' gave ') + t(...resources[bonus.gift]) + ' +' + bonus.count
  }
  function position(time) {
    const u = time * .68
    // Walk inside the east paddock, leaving the far stall clear when a cow moves in.
    const [mid, span] = barn.pens[5] ? [235, 10] : [269, 43]
    const x = Math.round(mid + span * Math.sin(u))
    return [x, Math.round(252 - (x - 225) * .21 + 4 * Math.sin(u * 2)), Math.cos(u)]
  }
  function drawPal(time, ms) {
    if (state.active < 0) return
    const [x,y,dir] = position(time)
    const mood = ms < happyUntil ? 'happy' : Math.abs(dir) < .35 ? 'idle' : 'walk'
    drawPasturePal(c,state.active,x,y,43,time,mood,dir)
  }
  function petAt(x,y,time) {
    if (state.active < 0) return false
    const [u,v] = position(time)
    if (Math.abs(x-u)>20 || y>v || y<v-35) return false
    happyUntil = performance.now() + 1500
    chime([659,784,988])
    note(pal(state.active) + t('很开心！再收 ',' is happy! ') + (4-state.pals[state.active]%4) +
      t(' 份蛋奶就有回礼。',' more products until a gift.'))
    return true
  }
  function doubleBadge(x,y) {
    c.save()
    c.fillStyle = '#6f382a'
    c.fillRect(x,y,18,13)
    c.fillStyle = '#ffe377'
    c.fillRect(x+1,y+1,16,11)
    c.font = 'bold 10px system-ui'
    c.fillStyle = '#80342c'
    c.textAlign = 'center'
    c.fillText('×2',x+9,y+10)
    c.restore()
  }
  function lobby() {
    const spec = fair.courses[course], turns = spec.turns + guide * 2
    return `<div class="pfOptions pfLevels">${fair.courses.map((s,i)=>
      `<button data-fair="level ${i}" aria-pressed="${i===course}" ${fair.unlocked(i)?'':'disabled'}>
        <b>${stage(i)}</b><small>${s.pairs}${t(' 对',' pairs')}</small>
        ${fair.unlocked(i) ? stars(state.stars[i]) : '<span>'+t('过上关解锁','Clear prior')+'</span>'}</button>`).join('')}</div>
      <div class="pfRow"><b>${t('选择领队','Guide')}</b>
        <span>${t('基础奖励','Base prizes')} ${icon()} ×${spec.clovers} ${icon(true)} ×${spec.snacks}</span></div>
      <div class="pfOptions pfGuides">${[0,1].map(i=>`<button data-fair="guide ${i}" aria-pressed="${i===guide}">
        <canvas width="64" height="52" data-guide="${i}"></canvas>
        <span><b>${i?t('奶糖','Taffy'):t('米粒','Rice')}</b>
        <small>${i?t('多 2 次机会','+2 turns'):t('再看牌 1 次','1 extra peek')}</small></span></button>`).join('')}</div>
      <div class="pfTip">${t('每次翻两张，找出所有相同的伙伴。喂饱鸡牛后，用 1 块点心让本轮产量翻倍。','Match all the pairs. After feeding, use 1 treat for double the eggs or milk.')}</div>
      ${button('start',t('开始配对 · '+turns+' 次机会','Play · '+turns+' turns'),'pfGo')}`
  }
  function cabin() {
    const id = selectedPal, owned = fair.owned(id), cost = fair.pals[id].cost
    const short = cost - state.clovers
    const action = owned ? (state.active === id ? t('回小屋休息','Let rest') : t('带去牧场','Bring along')) :
      short > 0 ? t('去配对 · 还差 ','Play · Need ') + short + ' ' + icon() :
        t('领养并带出 · ','Adopt · ') + icon() + ' ' + cost
    return `<div class="pfOptions pfPets">${fair.pals.map(({cost},i)=>
      `<button data-fair="pick ${i}" aria-pressed="${id===i}">${sprite(i,state.active===i?'happy':'idle')}
      <b>${pal(i)}</b><small>${state.active===i?t('陪伴中','Active'):fair.owned(i)?t('已领养','Adopted'):icon()+' '+cost}</small></button>`).join('')}</div>
      <div class="pfBio"><strong>${pal(id)} · ${gift(id)}</strong>
        <div>${t('带去牧场后，每收取 4 份蛋奶送一次回礼。','Bring this pal along for a gift every 4 eggs or milk.')}</div>
        ${owned ? `<div class="pfMeter"><progress value="${state.pals[id]%4}" max="4"></progress> ${state.pals[id]%4}/4</div>` : ''}</div>
      ${button(owned ? 'follow' : short>0 ? 'home' : 'adopt',action,'pfGo')}`
  }
  function result() {
    const r = state.result
    return `<div class="pfResult">
      ${stars(r.stars)}<h3>${r.won?t('全部配对成功！','Perfect team!'):t('找到 '+r.pairs+' 对伙伴','Found '+r.pairs+' pairs')}</h3>
      <div class="pfPrizes">${icon()} ${t('四叶草','Clovers')} +${r.clovers} ${icon(true)} ${t('点心','Treats')} +${r.snacks}</div>
      ${r.won ? `<b>${adventureLoot.describe(r.farmReward)}</b>` : ''}
      <div class="pfTip">${r.unlockedNext ? t('已解锁','Unlocked · ')+stage(r.course+1) :
        r.won?t('喂饱鸡牛后选择「点心翻倍」，一次收两份。','Choose Treat ×2 after feeding to double your harvest.') :
        t('先记住四角，翻错的牌也能变成线索。','Try remembering the corners first.')}</div></div>
      <div class="pfOptions">${button('home',r.unlockedNext?t('下一关','Next course'):t('再玩一局','Play again'))}
        ${button('cabin',t('去看伙伴','Meet pals'),'pfGo')}</div>`
  }
  function board() {
    const r = state.round, spec = fair.courses[r.course]
    return `<div class="pfRow pfStats"><b>${stage(r.course)}</b>
      <span id="pfPairs"></span><strong id="pfTurns"></strong></div>
      <div class="pfBoard grid${spec.pairs}" role="group" aria-label="${t('配对牌','Matching cards')}">
      ${r.cards.map((id,i)=>`<button data-fair="flip ${i}" class="pfCard"><span class="pfBack">
          <svg viewBox="0 0 26 24" aria-hidden="true" shape-rendering="crispEdges">
          <path d="M7 1h4v2h1v5H7V7H6V3h1zm8 0h4v2h1v4h-1v1h-5V3h1zM1 7h3v1h1v2h1v4H2v-1H1zm21 0h3v6h-1v1h-4v-4h1V8h1zM10 10h6v2h2v2h2v2h1v5h-2v1h-5v-1h-2v1H7v-1H5v-5h1v-2h2v-2h2z"/></svg>
          </span><span class="pfFace">${sprite(id)}<i>✓</i></span></button>`).join('')}</div>
      <div class="pfOptions pfControls">${button('pause',t('保存离开','Save & exit'))}
      ${r.guide ? `<b>${t('奶糖 · 已加 2 次','Taffy · +2 turns')}</b>` :
        button('peek',r.peek?t('米粒 · 再看一次','Rice · Peek'):t('已用过提示','Peek used'),'pfGo',!r.peek)}</div>`
  }
  function updateCards(r, reveal = [], msg = '') {
    const all = reveal === 'all'
    box.querySelectorAll('.pfCard').forEach((el,i)=>{
      const id = r.cards[i], found = r.matched.includes(id)
      const face = all || found || r.first === i || reveal.includes(i)
      el.classList.toggle('show',face)
      el.classList.toggle('found',found)
      el.classList.toggle('miss',!all && reveal.includes(i) && !found)
      el.setAttribute('aria-label',(i+1) + ' · ' + (face ? pal(id) : t('翻牌','Flip')) +
        (found ? t(' 已配对',' matched') : ''))
      el.setAttribute('aria-disabled',face || !!timer)
    })
    $('pfPairs').textContent = r.matched.length + '/' + fair.courses[r.course].pairs + t(' 对',' pairs')
    $('pfTurns').textContent = t('剩余 '+r.left+' 次',r.left+' turns left')
    const peek = box.querySelector('[data-fair="peek"]')
    if (peek) {
      peek.disabled = !r.peek || !!timer
      if (!r.peek) peek.textContent = t('已用过提示','Peek used')
    }
    box.querySelector('.pfMessage').textContent = msg || (r.first < 0 ?
      t('翻开两张牌，找出一样的伙伴。','Turn over two cards to find a pair.') :
      t('再翻一张，找到它的朋友。','Flip another card to find its friend.'))
  }
  function delay(r,reveal,msg,ms) {
    timer = setTimeout(()=>{
      timer = 0
      if (!box.open || page !== 'game') return
      if (state.round) updateCards(r)
      else {
        if (state.result.unlockedNext) course = r.course + 1
        page = 'result'
        render()
      }
    },ms)
    updateCards(r,reveal,msg)
  }
  function flip(i) {
    const r = state.round
    if (!r || timer) return
    const first = r.first, outcome = fair.flip(i)
    if (!outcome) return
    commit()
    if (outcome === 'first') {
      ding(493)
      updateCards(r)
    } else if (outcome === 'miss') {
      chime([392,330])
      delay(r,[first,i],t('不同的伙伴，记住它们的位置。','Different pals. Remember these spots.'),880)
    } else {
      chime(state.result ? [523,659,784,1046,1319] : [659,880])
      const msg = t(pal(r.cards[i])+'配对成功！',pal(r.cards[i])+' matched!')
      if (state.result) delay(r,[],msg,720)
      else updateCards(r,[],msg)
    }
  }
  function render() {
    const tab = page === 'home' || page === 'cabin'
    const message = `<div class="pfMessage" role="status">${hint}</div>`
    box.dataset.screen = page
    box.dataset.course = page==='game' ? state.round.course : page==='result' ? state.result.course : course
    box.innerHTML = `<header><h2 id="pastureTitle">${t('牧场游园会','Ranch Fair')}</h2>
      <span title="${t('四叶草','Clovers')}">${icon()} ${state.clovers}</span>
      <span title="${t('点心','Treats')}">${icon(true)} ${state.snacks}</span>
      <button data-fair="close" aria-label="${t('关闭','Close')}">×</button></header>
      ${tab?`<nav class="pfOptions">${button('home',t('翻牌配对','Pair game'),page==='home'?'pfGo':'')}
        ${button('cabin',t('伙伴小屋 ','Pals ')+total()+'/8',page==='cabin'?'pfGo':'')}</nav>`:''}
      <canvas id="pfView" width="300" height="78" aria-hidden="true"></canvas>
      ${page==='game' ? message+board() : page==='result' ? result()+message :
        page==='cabin' ? message+cabin() : message+lobby()}`
    if (!box.open) box.showModal()
    box.scrollTop = 0
    if (page==='game') updateCards(state.round)
    last = -1000
    paint(performance.now())
  }
  function open(dest = 'home') {
    page = dest === 'home' && state.round ? 'game' : dest
    selectedPal = state.active >= 0 ? state.active : 0
    if (state.round) {
      course = state.round.course
      guide = state.round.guide
    }
    hint = ''
    render()
  }
  function dismiss() {
    clearTimeout(timer)
    timer = 0
    box.close()
  }
  function action(cmd,n) {
    if (cmd==='close' || cmd==='pause') return dismiss()
    if (timer || !current()) return
    hint = ''
    if (cmd==='flip') return flip(n)
    if (cmd==='peek' && fair.peek()) {
      commit()
      chime([523,784])
      return delay(state.round,'all',t('米粒找到了线索，快看！','Rice found a clue!'),2000)
    }
    if (cmd==='start' && fair.start(course,guide)) {
      commit()
      page='game'
      chime([392,523,784])
      render()
      return delay(state.round,'all',t('记住位置，马上合牌…','Remember the cards…'),2000+course*600)
    }
    if (cmd==='home' || cmd==='cabin') return open(cmd)
    if (cmd==='guide') guide = n
    if (cmd==='level' && fair.unlocked(n)) course = n
    if (cmd==='pick') selectedPal = n
    if (cmd==='adopt' && fair.adopt(selectedPal)) {
      commit()
      hint = t(pal(selectedPal)+'入住啦！回牧场点它试试。',pal(selectedPal)+' joined! Tap your pal at the ranch.')
      happyUntil = performance.now() + 1750
      chime([523,659,784,1046])
    } else if (cmd==='follow' && fair.follow(selectedPal===state.active ? -1 : selectedPal)) {
      commit()
      hint = state.active < 0 ? t('伙伴回小屋休息了。','Resting in the lodge.') : t('伙伴已来到牧场。','Your pal is at the ranch.')
      chime([659,880])
    } else if (['pick','guide','level'].includes(cmd)) ding(622)
    render()
    box.querySelector('[data-fair="'+cmd+' '+n+'"]')?.focus({preventScroll:true})
  }
  function hero(g,time) {
    const landscape = +box.dataset.course
    drawPastureFair(g,time,landscape)
    const middle = page==='cabin' ? selectedPal : [0,3,7][landscape]
    const ids = [(middle+1)%8, middle, (middle+5)%8]
    ids.forEach((id,i)=>{
      const dance = page==='result' && state.result.won || page==='cabin' && i===1 && state.active===id
      drawPasturePal(g,id,150+(i-1)*47,i===1?74:69,i===1?53:44,time,dance?'happy':'idle',i===2?-1:1)
    })
  }
  function smallPal(canvas,id,time,mood='idle') {
    const g = canvas.getContext('2d')
    g.clearRect(0,0,canvas.width,canvas.height)
    drawPasturePal(g,id,canvas.width/2,canvas.height-1,canvas.width,time,mood)
  }
  function paint(ms) {
    if ((!grazing && !box.open) || ms-last < (reduce?160:85)) return
    last = ms
    const time = sceneClock(ms)
    if (grazing) {
      smallPal($('fairDoor').firstElementChild,0,time,'happy')
      smallPal($('pasturePals').firstElementChild,state.active < 0 ? 1 : state.active,time,ms<happyUntil?'happy':'idle')
    }
    if (!box.open) return
    hero($('pfView').getContext('2d'),time)
    for (const cv of box.querySelectorAll('[data-pal]')) {
      smallPal(cv,+cv.dataset.pal,time,cv.closest('.found')?'happy':cv.dataset.mood)
    }
    for (const cv of box.querySelectorAll('[data-guide]')) {
      const g = cv.getContext('2d'), id = +cv.dataset.guide
      g.clearRect(0,0,64,52)
      ranchAnimal(g,32,47,id,time,'hungry',id*3,id?-1:1)
    }
  }
  $('fairDoor').onclick = () => open()
  $('pasturePals').onclick = () => open('cabin')
  box.addEventListener('cancel',e=>{e.preventDefault(); dismiss()})
  box.addEventListener('click',e=>{
    const btn = e.target.closest('[data-fair]')
    if (!btn || btn.disabled) return
    const [cmd,arg] = btn.dataset.fair.split(' ')
    action(cmd,Number(arg))
  })
  return { current, status, collect, drawPal, petAt, doubleBadge, open, paint }
})()
