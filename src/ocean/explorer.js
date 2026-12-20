function createOceanHub(fishery, { name, commit, release }) {
  const game = createExpedition(s, Math.random, globalThis.farmCloud), log = game.log, t = labelOf
  const box = $('oceanHub'), doors = $('seaRoutes'), painter = oceanExhibits
  const tabs = ['aquarium','archipelago','dive']
  const titles = () => [t('海洋馆','Aquarium'),t('神秘岛屿','Islands'),t('深海探险','Deep dive')]
  const island = id => [t('珍珠屿','Pearl Cay'),t('日轮遗迹','Sun Ruins'),t('星晶岛','Star Isle')][id]
  const relic = id => [t('月光海螺','Moon conch'),t('太阳面具','Sun mask'),t('星之晶','Star gem')][id]
  const perk = id => [t('潜水氧气上限 +2 秒','Air capacity +2s'),t('水母伤害降至 3 秒','Jelly penalty drops to 3s'),t('深海珍珠拾取量翻倍','Double pearl pickups')][id]
  const button = (cmd,text,style='',disabled=false) =>
    `<button class="hubButton ${style}" data-hub="${cmd}" ${disabled?'disabled':''}>${text}</button>`
  const art = (id,size=42) => `<canvas width="${size}" height="${size}" data-exhibit="${id}" aria-hidden="true"></canvas>`
  let tab = 'aquarium', selected = log.island, digging = false, departure = 0
  let running = false, last = 0, lastSave = 0, lastIcons = 0, food = null, flash = null, message = ''
  const canAdd = id => !!fishery.data.records[id]?.kept && !game.has(id) && log.tank.length<6
  const current = () => !staleBook && !olderJournal()
  function icons(tick) {
    for (const canvas of box.querySelectorAll('[data-exhibit]')) {
      const g = canvas.getContext('2d'), id = canvas.dataset.exhibit, w = canvas.width
      g.clearRect(0,0,w,w)
      if (id.startsWith('relic')) drawIslandFind(g,Number(id.slice(-1)),w/2,w/2,w,tick)
      else if (id.startsWith('fish')) drawOceanFish(g,+id.slice(4),w/2,w/2,w,tick)
      else drawDiveSprite(g,id,w/2,w/2,w,tick)
    }
  }
  function routes() {
    const stats = [log.tank.length+'/6',game.total()+'/3',log.dive?t('继续','Resume'):log.best+' m']
    doors.innerHTML = tabs.map((dest,i)=>
      `<button data-hub="${dest}" aria-haspopup="dialog"><canvas width="120" height="60" aria-hidden="true"></canvas>
        <span>${titles()[i]}<small>${stats[i]}</small></span></button>`).join('')
    doors.querySelectorAll('canvas').forEach((cv,i)=>painter.preview(cv,tabs[i],sceneClock(performance.now())))
  }
  function aquarium() {
    const available = fishery.species.filter(f=>fishery.data.records[f.id].kept && !game.has(f.id))
    const empty = !log.tank.length
    const backgrounds = [t('珊瑚湾','Reef'),t('沉没神殿','Temple'),t('极光洞窟','Grotto')]
    const missing = [null,t('找到两件岛屿宝物','Find 2 relics'),t('下潜到 240 米','Reach 240 m')]
    return `<div class="hubPicture">
      <canvas id="tankView" width="360" height="200" aria-label="${t('点击水面投喂','Tap to feed')}"></canvas>
      <span>${empty ? t('示范缸 · 不计入图鉴','Demo tank · No album credit') : t('展出中 ','Exhibits ')+log.tank.length+'/6'}</span>
      <button data-hub="feed">${t('撒鱼食','Feed')}</button></div>
      <div class="hubThemes">${backgrounds.map((text,i)=>
        `<button data-hub="theme ${i}" aria-pressed="${log.theme===i}">${text}<small>${game.unlocked(i) ? log.theme===i?t('使用中','Active'):t('切换','Use') : missing[i]}</small></button>`).join('')}</div>
      ${notice()}
      <div class="hubLine"><b>${t('我的展鱼','On display')} · ${log.tank.length}/6</b>
        <small>${t('点鱼放回鱼篓','Tap to return to basket')}</small></div>
      <div class="hubSlots">${Array.from({length:6},(_,i)=>{
        const fish = log.tank[i]
        return fish ? `<button data-hub="return ${fish.id}" aria-label="${t('放回鱼篓 ','Return ')+name(fish.id)}">${art('fish'+fish.id,52)}</button>` :
          `<span aria-hidden="true">◇</span>`
      }).join('')}</div>
      <div class="hubLine"><b>${t('从鱼篓选鱼','Choose from basket')}</b>
        <small>${t('每种一条，展鱼不会被卖出','One per species · Safe from sales')}</small></div>
      ${available.length ? `<div class="hubFish">${available.map(({id})=>button('add '+id,
        art('fish'+id,46)+'<span>'+name(id)+'</span>', '',log.tank.length>=6)).join('')}</div>` :
        button('close',t('回海上钓新鱼','Go fishing'),'go')}`
  }
  function notice() {
    return message ? `<div class="hubNotice" role="status">${message}</div>` : ''
  }
  function atlas() {
    const id = selected
    const resume = log.digs[id] && !log.digs[id].result
    return `<div class="hubPicture hubChart">
      <canvas id="islandView" width="360" height="210"></canvas>
      ${painter.ports.map(([x,y],i)=>`<button class="hubPin" style="left:${x/3.6}%;top:${(y+40)/2.1}%"
        data-hub="island ${i}" aria-pressed="${i===id}">${log.relics[i]?'✓ ':''}${island(i)}</button>`).join('')}</div>
      <div class="hubLine"><b>${t('航海宝物','Island treasures')} · ${game.total()}/3</b>
        <small>${t('集齐两件解锁沉没神殿','2 relics unlock the Temple')}</small></div>
      <div class="hubRelics">${log.relics.map((got,i)=>`<button data-hub="island ${i}" aria-pressed="${i===id}">
        ${art('relic'+i,58)}<b>${relic(i)}</b><small>${got?t('已珍藏','Found'):game.sizes[i]+' × '+game.sizes[i]}</small></button>`).join('')}</div>
      <div class="hubInfo"><b>${island(id)} · ${relic(id)}</b>
        <p>${perk(id)} · ${log.relics[id]?t('再寻宝得珍珠 +','Replay for pearls +')+(id+1):t('首次找到得金币 +','First find +')+[120,200,300][id]+t('',' coins')}</p>
        <small>${t('上岛后，按距离线索挖出宝物。','Follow the distance clues to unearth the treasure.')}</small></div>
      ${button('depart',resume?t('继续寻宝','Resume dig'):t('出航 · ','Sail to ')+island(id),'go')}`
  }
  function treasure() {
    const id = log.island, size = game.sizes[id], hunt = log.digs[id], result = hunt.result
    const lastClue = hunt.clues[hunt.clues.length-1]
    const clue = lastClue ? t('相距 '+lastClue.distance+' 步，继续挖绿色地块。','Distance '+lastClue.distance+'. Try a green tile.') :
      t('选一格开挖，找到藏在岛上的宝物。','Choose a tile to start digging.')
    const info = !result ? `<b>${clue}</b><p>${t('数字是到宝物的横向加纵向步数。暗色格已排除。','Numbers count steps across and down. Dark tiles are ruled out.')}</p>` :
      result.won ? `<b>${relic(id)} · ${result.first?t('金币 +','Coins +')+result.coins+' · +'+manor.relicXP+' XP':t('珍珠 +','Pearls +')+result.pearls}</b><p>${perk(id)} · ${t('已陈列在海洋馆','Displayed in your aquarium')}</p>
        <b>${adventureLoot.describe(result.farmReward)}</b>` :
      `<b>${t('宝物就在这里！','Here it was!')}</b><p>${t('次数已用完，再试一次会刷新位置。','Out of digs. Retry for a new location.')}</p>`
    return `<div class="hubLine"><b>${island(id)} · ${relic(id)}</b>
      <small>${t('剩余 ','Digs left ')}${game.turns[id]-hunt.clues.length}${t(' 铲','')}</small></div>
      <div class="digBoard dig${id}" style="--cols:${size}">${Array.from({length:size*size},(_,i)=>{
        const seen = hunt.clues.find(c=>c.tile===i)
        const open = game.possible(i)
        const goal = result && hunt.goal===i
        return `<button data-hub="dig ${i}" class="${goal?'buried':seen?'clue':open?'':'excluded'}" ${open?'':'disabled'}
          aria-label="${t('地块 ','Tile ')+(i+1)}">${goal?art('relic'+id,44):seen?.distance??''}</button>`
      }).join('')}</div>
      <div class="hubInfo" role="status">${info}</div>
      <div class="hubPair">${button('map',t('返回海图','Back to map'))}
        ${result ? button('again',t('再挖一次','Dig again'),'go') : ''}</div>`
  }
  function dive() {
    const d = log.dive, report = log.report
    const cost = game.prices[log.airLevel], air = game.airBonus(), reward = game.clearBonus()
    const meta = d ? `<div class="hubLine diveStats"><b id="diveDepth"></b>
      <span>${art('pearl',24)}<b id="divePearl"></b> ${art('chest',24)}<b id="diveChest"></b></span></div>
      <div class="diveAir"><span>O₂</span><progress id="airbar" max="${d.maxAir}" value="${d.air}"></progress><b id="airNum"></b></div>` :
      `<div class="hubLine"><b>${t('最深纪录','Best depth')} · ${log.best} m</b><small>${t('目标 240 米','Goal 240 m')}</small></div>`
    const pic = `<div class="hubPicture"><canvas width="360" height="260" id="diveView"></canvas>
      ${d && !running?`<div class="divePause">${button('resume',t('继续下潜','Resume dive'),'go')}</div>`:''}
      ${!d?`<span>${t('氧气','Air')} · ${game.capacity()} s${air ? t(`（含探险 +${air} 秒）`,` (incl. +${air}s from Exploration)`) : ''}</span>`:''}</div>`
    if (d) return meta+pic+`<div class="hubPair diveKeys">
      ${button('left','◀ '+t('左移','Left'),'go',!running)}
      ${button(running?'pause':'resume',running?t('暂停','Pause'):t('继续','Resume'))}
      ${button('right',t('右移','Right')+' ▶','go',!running)}</div>
      <div class="hubLine"><small>${t('点击水域或用方向键移动','Tap a lane or use arrow keys')}</small>${button('surface',t('提前返航','Surface'))}</div>
      <small class="diveNote">${t('提前返航保留全部收获。缺氧只保留一半珍珠。','Surface early to keep all loot. No air means only half the pearls survive.')}</small>`
    const haul = report ? `<div class="hubInfo diveReport"><b>${report.empty?t('氧气耗尽','Out of air'):
      report.cleared?t('抵达海底！','Seabed reached!'):t('安全返航','Back safely')} · ${report.depth} m${report.depthXP ? ' · +'+report.depthXP+' XP' : ''}</b>
      <p>${t('珍珠 +','Pearls +')}${report.pearls} · ${t('金币 +','Coins +')}${report.coins}
      ${report.first?t(' · 已解锁极光洞窟',' · Grotto unlocked'):''}</p>
      ${report.cleared ? `<b>${adventureLoot.describe(report.farmReward)}</b>` : ''}</div>` : ''
    return meta+pic+haul+`<div class="diveLegend">
      <span>${art('pearl',30)}${t('珍珠','Pearl')} +${log.relics[2]?2:1}</span><span>${art('chest',30)}${t('金币','Coins')} +45</span>
      <span>${art('air',30)}${t('氧气','Air')} +6s</span><span>${art('jelly',30)}${t('氧气','Air')} −${log.relics[1]?3:5}s</span>
      </div>
      <div class="hubLine airUpgrade"><b>${t('氧气瓶','Air tank')} Lv.${log.airLevel+1}</b>
        ${cost ? button('upgrade',t('升级 +3 秒 · ','+3s · ')+cost+t(' 珍珠',' pearls'),'',log.pearls<cost) : '<b>'+t('已满级','Max level')+'</b>'}</div>
      ${button('launch',t('开始下潜','Start dive'),'go')}
      <small class="diveNote">${t(`点按水域左右移动，补氧并避开水母。抵达海底额外获得 ${reward} 颗珍珠。`,`Tap to steer. Collect air and dodge jellies. Earn ${reward} bonus pearls at 240 m.`)}</small>`
  }
  function draw(ms,time) {
    if (!box.open) return
    if ($('tankView')) painter.aquarium($('tankView').getContext('2d'),time,log,food)
    if ($('islandView')) painter.map($('islandView').getContext('2d'),time,selected,
      departure ? Math.max(0,Math.min(1,(ms-departure)/1350)) : 0)
    if ($('diveView')) {
      const d = log.dive
      if (d) {
        $('diveDepth').textContent = Math.floor(d.depth)+' / 240 m'
        $('airbar').value = d.air
        $('airbar').classList.toggle('warn',d.air<5)
        $('airNum').textContent = d.air.toFixed(1)+'s'
        $('divePearl').textContent = d.pearls
        $('diveChest').textContent = d.chests
      }
      painter.dive($('diveView').getContext('2d'),time,game,flash)
    }
    if (ms-lastIcons>120) {
      lastIcons = ms
      icons(time)
    }
  }
  function render(keep = false) {
    const pos = keep ? box.scrollTop : 0
    box.dataset.view = tab
    box.innerHTML = `<header><h2 id="hubTitle">${t('海洋大冒险','Ocean Adventure')}</h2>
      <span title="${t('珍珠','Pearls')}">${art('pearl',27)}${num(log.pearls)}</span>
      <button data-hub="close" aria-label="${t('关闭','Close')}">×</button></header>
      <nav>${tabs.map((item,i)=>`<button data-hub="${item}" aria-pressed="${tab===item}">${titles()[i]}</button>`).join('')}</nav>
      ${tab==='aquarium'?aquarium():tab==='archipelago'?(digging?treasure():atlas()):dive()}`
    if (!box.open) box.showModal()
    box.scrollTop = pos
    lastIcons = -1000
    const ms = performance.now()
    draw(ms,sceneClock(ms))
  }
  function pause() {
    if (!running) return
    running = false
    save()
  }
  function close() {
    if (!box.open) return
    pause()
    departure = 0
    box.close()
  }
  function safe() {
    if (current()) return true
    close()
    note(t('存档已更新，请刷新页面。','Your save changed. Please reload.'))
    return false
  }
  function open(next,id) {
    if (!safe()) return
    if (sceneDetails.open()) sceneDetails.close()
    pause()
    release()
    tab = next
    departure = 0
    digging = false
    food = flash = null
    message = ''
    if (tab==='aquarium' && canAdd(id) && game.exhibit(id)) {
      message = name(id)+t('已游进海洋馆！',' is on display!')
      commit()
      chime([523,659,784])
    }
    render()
  }
  function updateTank(cmd,id) {
    const changed = cmd==='add' ? game.exhibit(id) : game.retrieve(id)
    if (!changed) return
    message = name(id) + (cmd==='add'?t('已入馆，点水面投喂。',' added. Tap the water to feed.'):t('已放回鱼篓。',' returned to the basket.'))
    food = null
    commit()
    chime([523,784])
    render(true)
  }
  function feed(x,y) {
    food = {
      time:sceneClock(performance.now()),
      x:Math.max(46,Math.min(314,x)),y:Math.max(58,Math.min(128,y)),
    }
    chime([698,880])
  }
  function startDive(resume) {
    if (resume ? !log.dive : !game.launch()) return
    lastSave = last = performance.now()
    running = true
    flash = null
    commit()
    render()
    chime([523,392,330])
  }
  function finishDive() {
    running = false
    flash = null
    commit()
    render()
    chime(log.report.empty ? [440,330,262] : [523,659,784,1046])
  }
  function shift(direction) {
    if (!running || !log.dive) return
    game.steer(log.dive.lane+direction)
  }
  function act(cmd,n) {
    if (cmd==='close') return close()
    if (!safe()) return
    if (tabs.includes(cmd)) return open(cmd)
    if (departure) return
    if (cmd==='feed') return feed(180,75)
    if (cmd==='add' || cmd==='return') return updateTank(cmd,n)
    if (cmd==='theme') {
      if (game.decorate(n)) {
        message = ''
        commit()
        chime([523,784])
      } else message = n===1 ? t('在两座不同的岛上找到宝物后解锁。','Find relics on two different islands.') :
        t('抵达 240 米深的海底后解锁。','Reach the seabed at 240 m.')
      return render(true)
    }
    if (cmd==='island') {
      selected = n
      ding(660)
      return render(true)
    }
    if (cmd==='depart') {
      departure = performance.now()
      const b = box.querySelector('[data-hub="depart"]')
      b.textContent = t('航行中…','Sailing…')
      b.disabled = true
      chime([392,523,659])
      return
    }
    if (cmd==='map') { digging = false; return render() }
    if (cmd==='again' && game.visit(selected,true)) { commit(); return render() }
    if (cmd==='dig' && game.dig(n)) {
      const result = log.digs[log.island].result
      commit()
      if (result?.won) chime([523,659,784,1047,1318])
      else ding(result ? 233 : 392)
      return render(true)
    }
    if (cmd==='launch') return startDive(false)
    if (cmd==='resume') return startDive(true)
    if (cmd==='pause') { pause(); return render() }
    if (cmd==='left' || cmd==='right') return shift(cmd==='left'?-1:1)
    if (cmd==='upgrade' && game.upgrade()) {
      commit()
      chime([523,659,988])
      return render(true)
    }
    if (cmd==='surface' && game.surface()) finishDive()
  }
  function frame(time,ms) {
    if (!box.open || document.hidden) return
    if (staleBook) return safe()
    if (globalThis.farmCloud?.paused) {
      last = ms
      return
    }

    if (departure && ms-departure>=1350) {
      departure = 0
      if (!safe()) return
      game.visit(selected,true)
      digging = true
      commit()
      ding(880)
      render()
    }
    if (running) {
      const dt = (ms-last)/1000
      last = ms
      const event = game.advance(dt)
      if (event==='surface') return finishDive()
      if (event) {
        const d = log.dive
        const label = {
          jelly:d.guards[1]?'−3s':'−5s', air:'+O₂', chest:t('+45 金币','+45 coins'),
          pearl:(d.guards[2]?'+2':'+1')+t(' 珍珠',' pearl'),
        }[event]
        flash = { start:time, text:label, x:d.x, hit:event==='jelly' }
        ding(event==='jelly'?196:event==='chest'?988:784)
      }
      if (event || ms-lastSave>1500) { lastSave = ms; save() }
    }
    draw(ms,time)
  }
  function handle(e) {
    const control = e.target.closest('[data-hub]')
    if (control && !control.disabled) {
      const [cmd,n] = control.dataset.hub.split(' ')
      act(cmd,Number(n))
      return
    }
    if (e.target.id==='tankView') {
      const rect = e.target.getBoundingClientRect()
      feed((e.clientX-rect.left)*360/rect.width,(e.clientY-rect.top)*200/rect.height)
    }
  }
  box.addEventListener('pointerdown',e=>{
    if (!running || e.target.id!=='diveView' || e.button!==0) return
    const rect = e.target.getBoundingClientRect()
    game.steer(Math.min(4,Math.max(0,Math.round(((e.clientX-rect.left)*360/rect.width-60)/60))))
  })
  window.addEventListener('keydown',e=>{
    if (!box.open || !running || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault()
      shift(e.key==='ArrowLeft'?-1:1)
    }
  })
  box.addEventListener('cancel',e=>{ e.preventDefault(); close() })
  box.addEventListener('click',handle)
  doors.addEventListener('click',handle)
  function onHide() {
    if (running) { pause(); if (box.open) render() }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden) onHide()})
  window.addEventListener('blur',onHide)
  return { frame, routes, canAdd, open, close }
}
