const oceanGame = (() => {
  const fishery = createFishery(s, Math.random, globalThis.farmCloud)
  const { data, species, pools, line, zone, found, bag } = fishery
  const boat = { dest:null, dir:data.x > 240 ? -1 : 1 }
  const t = labelOf, sheet = $('seaSheet'), rod = $('seaRod')
  const regions = [['贝壳浅滩','Shell Bay'],['珊瑚花园','Coral Reef'],['星落深海','Star Trench']]
  const rarities = [['常见','Common'],['少见','Uncommon'],['稀有','Rare'],['史诗','Epic'],['传说','Legendary']]
  const region = z => t(...regions[z])
  const name = id => t(species[id].zh,species[id].en)
  const weight = n => (n/100).toFixed(2) + ' kg'
  const rarity = id => `<b class="ocTier tier${species[id].tier}">${t(...rarities[species[id].tier])}</b>`
  const known = z => pools[z].filter(f=>data.records[f.id].count).length + '/' + pools[z].length
  const image = (id,hide=false) =>
    `<canvas width="96" height="96" aria-hidden="true" data-sea-fish="${id}" class="${hide?'ocShadow':''}"></canvas>`
  const icon = type => `<canvas width="52" height="52" aria-hidden="true" data-sea-icon="${type}"></canvas>`
  const button = (cmd,text,mode='') => `<button class="ocButton ${mode}" data-sea="${cmd}">${text}</button>`
  const active = () => ['casting','waiting','bite','reeling'].includes(line.phase)
  const setText = (el,text) => { if (el.textContent!==text) el.textContent=text }
  let last = 0, lastPaint = 0, pressing = false, pulse = 0, pointerId = null
  let previous = '', page = '', pick = 0, confirmation = '', receipt = ''
  function art(root,time) {
    for (const cv of root.querySelectorAll('[data-sea-icon]')) {
      const g = cv.getContext('2d')
      g.clearRect(0,0,52,52)
      drawOceanIcon(g,cv.dataset.seaIcon,26,26,52)
    }
    fishArt(root,time)
  }
  function fishArt(root,time) {
    for (const cv of root.querySelectorAll('[data-sea-fish]')) {
      const g = cv.getContext('2d')
      g.clearRect(0,0,96,96)
      drawOceanFish(g,+cv.dataset.seaFish,48,48,92,time)
    }
  }
  function stats() {
    hub.routes()
    const z = zone(), recent = data.latest, b = bag()
    const highlight = recent?.id ?? [1,11,18][z]
    const label = recent ? (recent.fresh ? t('新发现','New species') :
      recent.record ? t('新纪录','Best weight') : t('最近渔获','Latest catch')) : t('海洋大冒险','Ocean Adventure')
    $('seaLog').innerHTML = `<div class="ocCatch">${image(highlight)}</div>
      <div class="ocIntro"><div class="ocSub">${label} ${recent ? rarity(highlight) : ''}</div>
        <h3>${recent ? name(highlight)+' · '+weight(recent.weight) : t('小橘，出海啦！','Anchors away!')}</h3>
        ${recent ? (recent.sold ? `<small>${t('已出售','Sold')} · +${num(recent.price)} ${t('金币','coins')}</small>` :
          recent.displayed ? button('aquarium',t('海洋馆展出中 ›','On display ›')) :
          `<div class="ocQuick">${button('last',t('出售 +','Sell +')+num(recent.price),'gold')}
          ${hub.canAdd(recent.id) ? button('display',t('入馆','Exhibit'),'green') : ''}</div>`) :
          `<small>${t('点击海面开船，在闪光鱼群旁抛竿，稀有鱼更常出现。','Tap the sea to sail. Cast by sparkling shoals for rarer fish.')}</small>`}
      </div>`
    $('seaMap').innerHTML = `<div class="ocRow"><h3>${icon('compass')}${t('航海图','Sea chart')}</h3>
      <small>${t('选择海域自动航行','Select to sail')}</small></div>
      <div class="ocPorts">${pools.map((pool,i)=>`<button data-sea="sail ${i}" aria-pressed="${i===z}" class="ocPort port${i}">
        <span>${image([1,11,18][i])}</span><b>${region(i)}</b><small>${known(i)}</small></button>`).join('')}</div>`
    $('seaSpot').innerHTML = `<div class="ocRow"><h3>${region(z)} · ${known(z)}</h3>
      <button data-sea="book">${t('图鉴','Album')} ${found()}/20 ›</button></div>
      <div class="ocShelf">${pools[z].map(({id})=>`<button data-sea="fish ${id}" aria-label="${name(id)}">${image(id,!data.records[id].count)}</button>`).join('')}</div>
      <div class="ocFoot"><span>${t('累计钓获 ','Caught ')}${num(data.catches)}</span>
      <button data-sea="basket">${t('鱼篓价值 ','Basket value ')}${num(b.value)} ${t('金币','coins')} ›</button></div>`
    setText($('seaArea'),region(z)+'  ·  '+known(z))
    setText($('seaBasket').lastElementChild,t('鱼篓','Basket')+(b.count?' '+num(b.count):''))
    setText($('seaBook').lastElementChild,t('图鉴','Album')+' '+found()+'/20')
    setText($('seaGuide'),t('钓鱼指南','How to fish'))
    art(document.querySelector('.side'),sceneClock(performance.now()))
  }
  function album() {
    const f = species[pick], rec = data.records[pick]
    return `<div class="ocProfile"><div class="ocCatch">${image(pick,!rec.count)}</div>
      <div><h3>${name(pick)} ${rarity(pick)}</h3>
      <small>${region(f.zone)} · ${t('钓获 ','Caught ')}${rec.count}</small>
      <div>${rec.count ? t('最重 ','Best ')+weight(rec.best) : t('尚未钓获','Undiscovered')}</div></div></div>
      <div class="ocGrid">${species.map(({id,tier})=>`<button data-sea="fish ${id}" class="tier${tier}" aria-pressed="${id===pick}" aria-label="${name(id)}">
        ${image(id,!data.records[id].count)}<small>${data.records[id].count?name(id):'???'}</small>
      </button>`).join('')}</div>
      ${button('sail '+f.zone,t('前往','Sail to ')+region(f.zone),'green')}`
  }
  function basket() {
    const b = bag()
    if (!b.count) return `<div class="ocEmpty">${icon('basket')}<b>${t('鱼篓空空，去钓第一条鱼吧！','Your basket is empty.')}</b>
      <small>${t('钓到的鱼会自动放进鱼篓，出售不影响图鉴纪录。','Catches go here automatically. Selling keeps your album records.')}</small></div>
      <div class="ocPair">${button('aquarium',t('海洋馆','Aquarium'))}${button('close',t('回到海上','Back to sea'),'green')}</div>`
    if (confirmation==='all') return `<div class="ocEmpty">${icon('basket')}<h3>${t('出售全部 '+num(b.count)+' 条鱼？','Sell all '+num(b.count)+' catches?')}</h3>
        <strong>+${num(b.value)} ${t('金币','coins')}</strong>
        <small>${t('图鉴和最大重量纪录会保留。','Album and weight records will be kept.')}</small></div>
        <div class="ocPair">${button('basket',t('取消','Cancel'))}${button('confirm',t('确认出售','Confirm sale'),'green')}</div>`
    return `<div class="ocList">${species.filter(f=>data.records[f.id].kept).map(({id})=>{
      const r = data.records[id]
      return `<div>${image(id)}<div><b>${name(id)} ×${r.kept}</b><small>${rarity(id)}</small></div>
        ${button('sell '+id,t('卖出 +','Sell +')+num(r.value),'gold')}</div>`
    }).join('')}</div>
    <small class="ocHint">${t('出售不影响图鉴纪录和馆内展鱼。','Sales keep your album records and exhibits intact.')}</small>
    <div class="ocPair">${button('aquarium',t('布置海洋馆','Aquarium'))}
    ${button('all',t('全部出售 +','Sell all +')+num(b.value),'green')}</div>`
  }
  function guide() {
    const boost = fishery.rareBoost()
    const tips = [
      ['boat',t('选择钓点','Find a spot'),t('点击海面开船，也能用航海图自动前往鱼群。三个海域各有独特鱼种，闪光鱼群能提高稀有鱼出现的机会。','Tap water to sail or use the chart to reach a shoal. Each area has different fish. Sparkling shoals attract rarer species.')],
      ['compass',t('庄园探险技能','Exploration skill'),boost ? t(
        `稀有、史诗和传说鱼的出现权重 +${boost}%，可以和鱼群加成叠加。`,
        `Rare, epic and legendary fish get +${boost}% spawn weight. This stacks with the shoal bonus.`) :
        t('升级探险技能，每级增加 3% 稀有及以上鱼种的出现权重。','Each Exploration rank boosts the spawn weight of rare or better fish by 3%.')],
      ['rod',t('抛竿与提竿','Cast and hook'),t('点击抛竿，浮漂下沉、出现感叹号时，在 3 秒内点提竿。抛竿免费。','Cast for free. When the float dips and ! appears, hook within 3 seconds.')],
      ['compass',t('控制拉力','Control tension'),t('按住收线，指针右移。松开向左，用短按让指针停在绿区，进度满就能钓到。持续过松或过紧会跑鱼。也可用空格键操作。','Hold to pull right, release to drift left. Keep the pointer in green to fill the catch bar. Too much slack or strain loses the fish. The space bar works too.')],
      ['basket',t('收获与出售','Keep or sell'),t('渔获自动入篓。可以出售最新一条、某个品种或全部，已解锁图鉴与重量纪录会保留。','Fish go straight into the basket. Sell the latest, one species or everything. Album entries and weight records stay.')],
    ]
    return `<div class="ocGuide">${tips.map(([id,title,copy])=>`<div>${icon(id)}<div><b>${title}</b><p>${copy}</p></div></div>`).join('')}</div>
      ${button('close',t('明白了','Got it'),'green')}`
  }
  function show(next, keep=false) {
    const scroll = keep ? sheet.scrollTop : 0
    page = next
    release()
    const title = page==='book' ? t('海洋图鉴','Ocean album')+' · '+found()+'/20' :
      page==='basket' ? t('我的鱼篓','Fish basket')+' · '+num(bag().count) : t('钓鱼指南','Fishing guide')
    sheet.innerHTML = `<header><h2 id="seaTitle">${title}</h2>
      <button data-sea="close" aria-label="${t('关闭','Close')}">×</button></header>
      ${receipt?`<p class="ocReceipt" role="status">${receipt}</p>`:''}
      ${page==='book'?album():page==='basket'?basket():guide()}`
    if (!sheet.open) sheet.showModal()
    sheet.scrollTop = scroll
    art(sheet,sceneClock(performance.now()))
  }
  function validSave() {
    if (!staleBook && !olderJournal()) return true
    if (sheet.open) sheet.close()
    note(t('其他页面已更新存档，请刷新。','Save changed in another tab. Please reload.'))
    return false
  }
  function commit() {
    bookState.revision++
    refresh()
    stats()
  }
  function sell(which) {
    if (!validSave()) return
    const coins = fishery.sell(which)
    if (!coins) return
    chime([784,1046,1319])
    commit()
    receipt = t('已售出 · 金币 +','Sold · Coins +')+num(coins)
    confirmation = ''
    if (sheet.open) show('basket',true)
    else note(receipt)
  }
  function menu(cmd,arg) {
    receipt = ''
    if (cmd==='aquarium' || cmd==='display') {
      if (sheet.open) sheet.close()
      return hub.open('aquarium',cmd==='display' ? data.latest?.id : undefined)
    }
    if (cmd==='confirm' && confirmation==='all' && page==='basket') return sell('all')
    confirmation = ''
    if (cmd==='close') return sheet.close()
    if (cmd==='last') return sell('last')
    if (cmd==='sell') return sell(+arg)
    if (cmd==='all') {
      confirmation = 'all'
      return show('basket')
    }
    if (cmd==='sail') {
      if (sheet.open) sheet.close()
      sceneDetails.close()
      const {x,y} = oceanShoal(fishery,+arg)
      return move(x,y)
    }
    if (cmd==='fish' || cmd==='book') {
      pick = cmd==='fish' ? +arg : data.latest?.id ?? pools[zone()][0].id
      return show('book',cmd==='fish' && sheet.open)
    }
    if (cmd==='basket' || cmd==='guide') show(cmd)
  }
  function hud() {
    const p = line.phase
    const isHot = nearShoal(fishery)
    const reeling = p==='reeling'
    const gauge = $('seaGauge')
    if (reeling) {
      const band = gauge.querySelector('.lineForce span')
      band.style.left = 100*(line.target-line.radius)+'%'
      band.style.width = 200*line.radius+'%'
      gauge.querySelector('.lineForce i').style.left = 100*line.tension+'%'
      gauge.querySelector('.seaProgress i').style.width = 100*line.progress+'%'
      gauge.classList.toggle('critical',line.danger>.15)
    }
    let cue = '', action = t('抛竿','Cast')
    if (boat.dest) {
      action = t('航行中','Sailing')
      cue = t('正在驶向','Sailing to ')+region(Math.floor(boat.dest.x/160))
    } else if (p==='casting' || p==='waiting') {
      action = t('等咬钩…','Waiting…')
      cue = t('盯住浮漂，出现「!」时提竿','Watch the float. Hook on !')
    } else if (p==='bite') {
      action = t('提竿！','Hook!')
      cue = t('咬钩了！快提竿','A bite! Hook now')+' · '+Math.ceil(3-line.elapsed)+'s'
    } else if (reeling) {
      action = pressing ? t('松开降力','Release') : t('按住收线','Hold to reel')
      cue = line.tension<line.target-line.radius ? t('按住加力 →','Hold to pull →') :
        line.tension>line.target+line.radius ? t('← 松开降力','← Let go') : t('保持在绿区','Stay in green')
      cue += ' · '+Math.floor(line.progress*100)+'%'
    } else if (p==='caught') {
      action = t('继续钓','Cast again')
      const f = data.latest
      cue = (f.fresh?t('新发现！','New! '):'') + name(f.id)+' · '+weight(f.weight)
    } else if (p==='lost') {
      action = t('再抛一竿','Try again')
      cue = ({
        late:t('鱼溜了，下次看到「!」就提竿','Too late! Hook as soon as ! appears'),
        tight:t('线绷断了，记得松手','Line snapped! Release sooner'),
        loose:t('鱼线太松了，按住收线','Too loose! Hold to reel'),
        slow:t('鱼逃走了，试着保持在绿区','It escaped. Stay in green'),
      })[line.reason]
    } else cue = isHot ? t('已到鱼群 · 稀有鱼机会提升','At a shoal · Better rarity odds') :
      t('点击海面开船，或直接抛竿','Tap water to sail, or cast here')
    const key = [p,cue,action].join('|')
    if (key===previous) return
    previous = key
    gauge.hidden = !reeling
    setText($('seaCall'),cue)
    setText(rod.lastElementChild,action)
    rod.setAttribute('aria-label',action)
    rod.setAttribute('aria-disabled',!!boat.dest || p==='casting' || p==='waiting')
    $('seaHud').dataset.phase = rod.dataset.phase = p
    $('seaCall').classList.toggle('hot',isHot && p==='idle')
  }
  function enter(showing) {
    release()
    hub.close()
    if (sheet.open) sheet.close()
    sailing = showing
    boat.dest = null
    fishery.reset()
    last = lastPaint = 0
    previous = ''
    document.body.classList.toggle('atSea',showing)
    $('toOcean').setAttribute('aria-pressed',showing)
    if (!showing) return
    C.setAttribute('aria-label',t('海洋大冒险，点击海面开船，点击抛竿钓鱼','Ocean Adventure. Tap to sail and cast to fish.'))
    art($('seaDock'),0)
    stats()
    hud()
  }
  function move(x,y) {
    if (!sailing || !validSave()) return
    if (active()) return note(t('先完成本次钓鱼，再移动小船。','Finish fishing before moving.'))
    fishery.reset()
    const z = Math.max(0,Math.min(2,Math.floor(x/160)))
    const school = oceanShoal(fishery,z)
    boat.dest = Math.hypot(x-school.x,y-school.y)<36 ? school :
      { x:Math.max(46,Math.min(434,x)),y:Math.max(167,Math.min(283,y)) }
    boat.dir = boat.dest.x>=data.x ? 1 : -1
    ding(523,.035,.24)
    hud()
  }
  function sail(dt) {
    const dx = boat.dest.x-data.x, dy = boat.dest.y-data.y
    const d = Math.hypot(dx,dy)
    const before = zone()
    const step = 156*dt
    if (d<=step) {
      data.x = boat.dest.x
      data.y = boat.dest.y
      boat.dest = null
      boat.dir = data.x>240 ? -1 : 1
      save()
      ding(784,.04,.33)
    } else {
      data.x += dx*step/d
      data.y += dy*step/d
    }
    if (before!==zone()) stats()
  }
  function release() {
    pressing = false
    pointerId = null
    pulse = 0
  }
  function press() {
    if (boat.dest || !validSave()) return
    if (line.phase==='bite' && fishery.hook()) {
      chime([523,784])
    } else if (!active()) {
      fishery.cast(nearShoal(fishery))
      if (globalThis.farmCloud) save()
      boat.dir = data.x>240 ? -1 : 1
      chime([392,587])
    }
    if (line.phase==='reeling') {
      pressing = true
      pulse = .14
    }
    hud()
  }
  function pause() {
    release()
    last = 0
  }
  function frame(time,ms,night,weather) {
    if (!printing) hub.frame(time,ms)
    const dt = last ? Math.min(.075,Math.max(0,(ms-last)/1000)) : 0
    last = ms
    if (!printing && !document.hidden && !globalThis.farmCloud?.paused &&
        !sceneDetails.open() && !document.querySelector('dialog[open]')) {
      if (boat.dest) sail(dt)
      const phase = line.phase
      fishery.tick(dt,pressing || pulse>0)
      pulse = Math.max(0,pulse-dt)
      if (phase!==line.phase) {
        if (line.phase==='waiting') ding(295,.046,.19)
        if (line.phase==='bite') chime([880,1175,1568])
        if (line.phase==='lost') { release(); chime([392,294,220]) }
        if (line.phase==='caught') {
          release()
          if (validSave()) {
            commit()
            chime(data.latest.fresh ? [523,659,784,1046,1318] : [523,659,880])
          }
        }
      }
      hud()
    }
    oceanScene(c,time,night,fishery,boat,weather)
    if (ms-lastPaint>(reduce?185:110)) {
      lastPaint = ms
      fishArt(sheet.open ? sheet : document.querySelector('.side'),time)
    }
  }
  $('toOcean').onclick = () => ranchSwitch(false,true,false,true)
  $('seaBasket').onclick = () => menu('basket')
  $('seaBook').onclick = () => menu('book')
  $('seaGuide').onclick = () => menu('guide')
  const farmHelp = $('help').onclick
  $('help').onclick = () => sailing ? menu('guide') : farmHelp()
  for (const el of [$('seaLog'),$('seaMap'),$('seaSpot'),sheet]) {
    el.addEventListener('click',e=>{
      const b = e.target.closest('[data-sea]')
      if (b) menu(...b.dataset.sea.split(' '))
    })
  }
  rod.addEventListener('pointerdown',e=>{
    if (e.button!==0 || pointerId!==null) return
    pointerId = e.pointerId
    rod.setPointerCapture(pointerId)
    press()
  })
  function lift() {
    pointerId = null
    pressing = false
  }
  for (const ev of ['pointerup','pointercancel','lostpointercapture']) {
    rod.addEventListener(ev,e=>{ if (e.pointerId===pointerId) lift() })
  }
  rod.addEventListener('contextmenu',e=>e.preventDefault())
  rod.addEventListener('click',e=>{
    if (e.detail===0) {
      press()
      lift()
    }
  })
  window.addEventListener('keydown',e=>{
    if (!sailing || journey.home() || sceneDetails.open() || document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.code!=='Space' && !(e.key==='Enter' && e.target===rod)) return
    e.preventDefault()
    if (!e.repeat) press()
  })
  window.addEventListener('keyup',e=>{
    if (sailing && (e.code==='Space' || e.key==='Enter')) lift()
  })
  window.addEventListener('blur',pause)
  document.addEventListener('visibilitychange',pause)
  const hub = createOceanHub(fishery, { name, commit, release })
  art($('toOcean'),0)
  function landAtHub() {
    const dest = location.hash.slice(1)
    if (!['aquarium','archipelago','dive'].includes(dest)) return
    ranchSwitch(false,true,false,true)
    hub.open(dest)
  }
  window.addEventListener('hashchange', landAtHub)
  return { enter, frame, move, landAtHub }
})()
