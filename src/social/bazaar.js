const playerBazaar = (() => {
  const room=$('bazaarRoom'), door=$('bazaarDoor'), players=farmPlayers, t=labelOf
  const practice=createPracticeMarket()
  const current = () => !staleBook && !olderJournal()
  const exchange=createExchange(s,{
    request: target=>players.request('exchange',target),
    freshId: ()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join(''),
    persist(next) {
      if (!current()) throw Error('changed')
      try { localStorage.setItem(key,JSON.stringify(next)) }
      catch { throw Error('storage') }
    },
  })
  function locked(fn) {
    return navigator.locks ? navigator.locks.request(key+':bazaar',fn) : fn()
  }
  let data=null, demo=false, tab='market', category='all', sort='new', page=0
  let detail=null, busy=false, message='', failed=false, clock=0, timer
  const me = () => data?.me
  const bag = () => demo ? practice.wallet.store : P.store
  const cash = () => demo ? practice.wallet.cash : s.cash
  const text = value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const htmlName = q=>text(exchangeName(q,bookState.language==='en'))
  const btn=(cmd,label,kind='',disabled=false)=>
    `<button type="button" data-bz="${cmd}" class="bzBtn ${kind}" ${disabled?'disabled':''}>${label}</button>`
  const money=v=>`<span class="bzMoney"><i></i>${num(v)}</span>`
  const pic=q=>`<span class="bzPic quality${q.k||0}">${goodPic(q)}</span>`
  const product=q=>q.n<6?'crop':q.n===10||q.n===11?'ranch':q.n>=12?'town':'jam'
  const categories=()=>({all:t('全部','All'),crop:t('作物','Crops'),ranch:t('蛋奶','Dairy'),jam:t('工坊','Kitchen'),town:t('小镇','Town')})
  function seller(row) {
    const name=row.seller===me()?t('我的摊位','My stall'):demo?
      t(row.name,['Star orchard','Milk farm','Cloud kitchen','Light town'][row.avatar===4?3:[2,1,0].indexOf(row.avatar)]):
      row.name||t('已离开的玩家','Former player')
    return `<span class="bzSeller"><canvas width="48" height="48" data-face="${row.avatar}"></canvas><b>${text(name)}</b></span>`
  }
  function subtitle(q) {
    return q.n<6?isleName(q.region||0)+' · '+q.mass.toFixed(2)+' kg':categories()[product(q)]+' · '+t('1 件','1 item')
  }
  function line(q,description,controls) {
    return `<div class="bzLine">${pic(q)}<div class="bzName"><b>${htmlName(q)}</b><small>${description}</small></div>${controls}</div>`
  }
  function problem(reason) {
    return ({
      gone:t('这件商品已售出或已撤回，预留款已退回。','This offer is gone. Any reserved coins were returned.'),
      self:t('不能购买自己的商品。','You cannot buy your own listing.'),
      limit:t('同时最多上架 10 件，请先整理摊位。','You can have up to 10 active listings.'),
      price:t('请输入 1 到 99,999,999 的整数价格。','Enter a whole price from 1 to 99,999,999.'),
      cash:t('金币不足，先卖出一些货物吧。','You need more coins.'),
      invalid:t('这件商品的信息有误，未成交。','Invalid item. No trade was made.'),
      forbidden:t('只能管理自己的摊位。','Only the seller can do that.'),
      missing:t('货物已不在仓库，请重新选择。','That item has left the warehouse.'),
      storage:t('本机存储不足，请释放空间再重试。','Free some device storage and retry.'),
      changed:t('另一页面更新了存档或身份，请刷新页面。','Your save or profile changed. Reload the page.'),
      unknown_player:t('此服务器找不到你的联网身份，请检查服务器。','This server does not recognize your profile.'),
    })[reason] || t('暂时连不上交易服务器，请检查网络后重试。','Market unavailable. Check the connection and retry.')
  }
  function status(op,receipt) {
    const n=receipt?.coins
    return ({
      post:t('上架成功，成交后在我的摊位收款。','Listed. Collect the proceeds at My stall.'),
      buy:t('购买成功，货物已送到仓库。','Purchased and sent to your warehouse.'),
      claim:t('货款到账','Coins collected')+(n?' +'+num(n):''),
      cancel:t('已撤回，货物已放回仓库。','Listing withdrawn. Item returned to storage.'),
      simulate:t('练习买家已购买，可以收款了。','A practice buyer purchased your item.'),
    })[op]
  }
  function intro() {
    const p=players.profile()
    return `<div class="bzFocus"><h3>${t('加入联网集市','Join the player market')}</h3>
      <b>${text(p.name)}</b>
      <p>${t('集市与全服榜共用身份。加入后，同一服务器的玩家能看到昵称、头像、好友码、最重作物和图鉴进度，收获后成绩会更新。','The market shares your leaderboard profile. Players on this server can see your name, avatar, friend code, best crop and album counts. Scores update after harvest.')}</p>
      <p>${t('上架时会公开该件货物和标价。仅使用游戏金币，练习进度不会带入。清除浏览器数据会丢失联网身份。','Listings show the item and asking price. Only farm coins are used. Practice progress stays separate. Clearing browser data loses your profile.')}</p>
      <div class="bzPair">${btn('back',t('返回','Back'))}${btn('enroll',t('同意并加入','Agree and join'),'go')}</div></div>`
  }
  function focus() {
    if (detail.kind==='join') return intro()
    const {row,kind}=detail, selling=kind==='post', q=row.good
    const low=!selling && cash()<row.price
    return `<div class="bzFocus">
      <h3>${selling?t('设置售价','Set your price'):t('确认购买','Review purchase')}</h3>
      ${pic(q)}<strong>${htmlName(q)}</strong><small>${subtitle(q)}</small>
      ${q.mutation==null?'':`<small>${t('货值已含变异加成','Sale value includes mutation bonus')} ×${plantMutations.factor(q.mutation)}</small>`}
      ${selling?'':seller(row)}
      <div class="bzQuote">${t('仓库出售参考价','Warehouse sale value')} ${money(q.v)}</div>
      ${selling?`<label class="bzPrice">${t('售价','Price')}<input id="bzPrice" type="text" inputmode="numeric" maxlength="8" autocomplete="off" value="${Math.min(99999999,Math.max(1,q.v))}">${t('金币','coins')}</label>
        <div class="bzSteps">${[90,100,110].map(n=>btn('price '+n,n===100?t('参考价','Base'):(n-100>0?'+':'')+(n-100)+'%')).join('')}</div>
        <p>${t('上架后这件货物会移出仓库。售出后可领取全部货款，无手续费。','This item leaves storage until withdrawn. Collect the full price when sold. No fees.')}</p>`:
        `<div class="bzTotal">${t('支付','Pay')} ${money(row.price)}</div><p>${low?t('金币还差 ','Short by ')+num(row.price-cash()):t('购买后送入仓库，余额 ','Delivered to storage. Remaining coins ')+num(cash()-row.price)}</p>`}
      <div class="bzPair">${btn('back',t('返回','Back'))}${selling?btn('post',t('确认上架','List item'),'go'):btn('buy',t('确认购买','Buy now'),'go',low)}</div>
    </div>`
  }
  function pages(rows,render,kind='') {
    const size=8, count=Math.ceil(rows.length/size)
    page=Math.max(0,Math.min(page,count-1))
    return `<div class="${kind}">${rows.slice(page*size,(page+1)*size).map(render).join('')}</div>`+(count>1?
      `<div class="bzPages">${btn('prev','‹ '+t('上一页','Prev'),'',!page)} ${page+1} / ${count} ${btn('next',t('下页','Next')+' ›','',page>=count-1)}</div>`:'')
  }
  function empty(title,hint,action) {
    return `<div class="bzEmpty"><canvas width="48" height="48" data-bzstall></canvas><b>${title}</b><small>${hint}</small>${action}</div>`
  }
  function market() {
    const rows=data.offers.filter(row=>category==='all'||product(row.good)===category)
    if (sort==='low') rows.sort((a,b)=>a.price-b.price)
    if (sort==='high') rows.sort((a,b)=>b.price-a.price)
    const top=`<div class="bzFilters">
      <div>${Object.entries(categories()).map(([id,title])=>btn('filter '+id,title,id===category?'selected':'')).join('')}</div>
      <select id="bzSort" aria-label="${t('排序','Sort')}"><option value="new">${t('最新','Newest')}</option>
        <option value="low" ${sort==='low'?'selected':''}>${t('低价','Lowest')}</option>
        <option value="high" ${sort==='high'?'selected':''}>${t('高价','Highest')}</option>
      </select></div>`
    if (!rows.length) return top+empty(t('还没有商品','No offers here'),t('把收获的农产品存入仓库，来摆第一个摊吧。','Store a harvest and put it up for sale.'),btn('tab sell',t('去上架','List goods'),'go'))
    return top+pages(rows,row=>{
      const q=row.good, mine=row.seller===me()
      return `<article class="bzCard">
        <div class="bzProduct">${pic(q)}<div class="bzName"><b>${htmlName(q)}</b><small>${q.n<6?q.mass.toFixed(2)+' kg':categories()[product(q)]}</small></div></div>
        ${seller(row)}
        <div class="bzBuy">${money(row.price)}${mine?btn('tab mine',t('管理','Edit')):btn('view '+row.id,t('购买','Buy'),'go')}</div>
      </article>`
    },'bzGrid')
  }
  function stock() {
    const rows=bag().slice().reverse()
    if (!rows.length) return empty(t('仓库空空','Empty warehouse'),
      demo?t('买件练习商品，再试试转卖。','Buy a practice item to sell it here.'):
      t('成熟作物选「收进仓库」，蛋奶和工坊成品也能上架。','Store a ripe crop, animal product or crafted item to list it here.'),
      demo?btn('tab market',t('去逛逛','Browse'),'go'):btn('harvest',t('去收获','Harvest'),'go'))
    return `<p class="bzSub">${t('选择仓库货物 · 每件单独定价','Choose a stored item to price individually')} · ${rows.length}</p>`+
      pages(rows,item=>{
        const q=demo?item:exchangeGood(item)
        return line(q,subtitle(q)+' · '+num(q.v)+t(' 金币',' coins'),btn('offer '+item.id,t('上架','List'),'go'))
      })
  }
  function mine() {
    const active=data.mine.filter(r=>r.status==='open'), sold=data.mine.filter(r=>r.status==='sold')
    const rows=sold.concat(active)
    if (!rows.length) return empty(t('摊位空着呢','Your stall is empty'),t('每人可以同时上架 10 件商品。','List up to ten items at a time.'),btn('tab sell',t('选择货物','Choose goods'),'go'))
    return `<p class="bzSub">${t('在售 ','Active ')}${active.length}/10　${t('待收款 ','Ready ')}${money(sold.reduce((n,q)=>n+q.price,0))}</p>`+
      pages(rows,r=>line(r.good,(r.status==='sold'?t('已售出','Sold'):t('在售','Listed'))+' · '+num(r.price)+t(' 金币',' coins'),
        r.status==='sold'?btn('claim '+r.id,t('收款','Collect'),'go'):
        (demo?btn('simulate '+r.id,t('模拟售出','Test sale'),'go'):'')+btn('cancel '+r.id,t('撤回','Cancel'))))
  }
  function historyList() {
    const rows=data.mine.filter(r=>r.status==='claimed'||r.status==='cancelled').concat(data.purchases.map(r=>({...r,status:'bought'}))).sort((a,b)=>b.id-a.id)
    const labels={claimed:t('已收款','Collected'),cancelled:t('已撤回','Withdrawn'),bought:t('已买入','Purchased')}
    if (!rows.length) return empty(t('暂无记录','No trades yet'),t('购买、收款和撤回的商品会出现在这里。','Purchases, payouts and withdrawals appear here.'),btn('tab market',t('逛集市','Browse'),'go'))
    return pages(rows,r=>line(r.good,'#'+r.id+' · '+labels[r.status],r.status==='cancelled'?'':`<b>${r.status==='bought'?'−':'+'}${money(r.price)}</b>`))
  }
  function paint() {
    if (!room.open || document.hidden) return
    const t=sceneClock(performance.now())
    const strip=$('bzStrip')
    if (strip) drawBazaar(strip.getContext('2d'),t)
    for (const el of room.querySelectorAll('[data-bzstall]')) drawBazaarIcon(el.getContext('2d'),t)
  }
  function modeLine() {
    if (!demo) return `<div class="bzMode live"><div><b>${t('联网集市','Live market')}</b>
      <small>${text(data?.me||'')}</small></div>
      ${data && !s.pendingTrade ? btn('practice',t('练习','Practice')) : ''}${btn('refresh','↻ '+t('刷新','Refresh'))}</div>`
    return `<div class="bzMode"><div><b>${t('练习集市','Practice market')}</b>
      <small>${t('模拟买卖，不影响庄园存档','Simulated trades. Your farm stays unchanged.')}</small></div>
      ${players.web?btn('join',t('联网交易','Go online'),'go'):btn('why',t('如何联网','Online?'))}</div>`
  }
  function show(keep=false) {
    if (!room.open) return
    const prev=keep?$('bzScroll')?.scrollTop:0
    const owed=data?.mine?.filter(row=>row.status==='sold').length
    const opts={market:t('逛集市','Browse'),sell:t('我要卖','Sell'),mine:t('我的摊位','My stall')+(owed?' · '+owed:''),history:t('记录','History')}
    room.dataset.mode=demo?'practice':data?'online':'connecting'
    const showTabs=!detail && data && (demo || !s.pendingTrade)
    const banner=showTabs && tab==='market'
    let content=''
    if (busy && !data) content=`<div class="bzEmpty">${t('正在连接集市…','Connecting…')}</div>`
    else if (!demo && s.pendingTrade) content=empty(t('正在核对交易','Checking a trade'),
      t('预留的货物或金币会在服务器确认后结算。重试不会重复扣款。','Held goods or coins settle after confirmation. Retrying won’t double-charge you.'),btn('refresh',t('核对结果','Check receipt'),'go'))
    else if (detail) content=focus()
    else if (!data) content=empty(t('尚未连接','Not connected'),t('重试联网，或前往练习集市。','Retry or visit the practice market.'),btn('practice',t('进入练习','Practice')))
    else content=({market,sell:stock,mine,history:historyList})[tab]()
    room.innerHTML=`<header class="bzHeader">
      <h2 id="bzTitle">${t('玩家交易市场','Player market')}</h2>
      <div class="bzBalance">${money(cash())}</div>
      <button aria-label="${t('关闭','Close')}" data-bz="close">×</button>
    </header>
    ${detail?'':modeLine()}
    ${showTabs?`<nav class="bzTabs">${Object.entries(opts).map(([id,title])=>btn('tab '+id,title,id===tab?'go':'')).join('')}</nav>`:''}
    ${message?`<div role="status" class="bzMessage ${failed?'error':''}">${text(message)}</div>`:''}
    <div id="bzScroll">${banner?'<canvas id="bzStrip" width="408" height="106" aria-hidden="true"></canvas>':''}${content}</div>
    ${detail&&demo&&detail.kind!=='join'?`<small class="bzSub">${t('练习交易 · 不影响实际金币和库存','Practice only · Farm coins and storage stay unchanged')}</small>`:''}`
    if (busy) for (const b of room.querySelectorAll('button,input,select')) b.disabled=true
    for (const cv of room.querySelectorAll('[data-face]')) drawFarmBadge(cv.getContext('2d'),'avatar',Number(cv.dataset.face))
    icons(room)
    room.querySelectorAll('[data-jar]').forEach(jarPic)
    ranchDrawIcons(room)
    tIcons(room)
    $('bzScroll').scrollTop=prev||0
    paint()
  }
  function inform(str,error=false) {
    message=str
    failed=error
  }
  function changeTab(id) {
    tab=id
    page=0
    detail=null
    if (id==='market') category='all'
  }
  function settled(result,op) {
    data=result
    const receipt=result.receipt
    if (receipt && !receipt.ok) {
      detail=null
      inform(problem(receipt.error),true)
    } else if (op) {
      changeTab(op==='buy'?'market':'mine')
      inform(status(op,receipt))
      chime([523,659,784])
    }
  }
  // Poll without blocking the close button or replacing an active price form.
  async function poll() {
    const old=data
    try {
      const latest=await players.request('exchange',{op:'browse'})
      if (room.open && !demo && data===old && !busy && !detail && latest?.me===old.me &&
          JSON.stringify(old)!==JSON.stringify(latest)) {
        data=latest
        show(true)
      }
    } catch {}
  }
  async function sync(enroll=false) {
    if (busy || (demo && !enroll)) return
    const recovery=s.pendingTrade?.target.op
    busy=true
    inform('')
    if (enroll) { detail=null; demo=false; data=null }
    show(true)
    try {
      if (enroll && !players.member) await players.request('join')
      const result=await locked(()=>{
        if (s.pendingTrade && !current()) throw Error('changed')
        return exchange.read()
      })
      if (recovery) refresh()
      settled(result,recovery)
      if (!recovery && enroll) inform(t('已连接全服集市，使用庄园金币。','Connected. Trades now use farm coins.'))
    } catch (e) {
      if (enroll && !players.member) { demo=true; data=practice.read() }
      inform(problem(e.message),true)
    } finally {
      busy=false
      show(true)
    }
  }
  async function transact(op,input) {
    if (busy || !data) return
    if (op==='post' && data.mine.filter(r=>r.status==='open').length>=10) {
      inform(problem('limit'),true)
      return show()
    }
    busy=true
    inform(t('正在结算…','Processing…'))
    show(true)
    try {
      if (demo) settled(practice.trade(op,input),op)
      else {
        const result=await locked(()=>{
          if (!current()) throw Error('changed')
          return exchange.trade(data.me,op,input)
        })
        settled(result,op)
      }
    } catch (e) {
      detail=null
      inform(problem(e.message),true)
    } finally {
      if (!demo && current()) refresh()
      busy=false
      show()
    }
  }
  function close() {
    if (busy) return
    clearInterval(timer)
    room.close()
    room.replaceChildren()
    if (location.hash==='#bazaar') {
      try { history.replaceState(null,'',sailing?'#ocean':inTown?'#town':grazing?'#ranch':'#farm') } catch {}
    }
  }
  function act(cmd,arg) {
    if (busy) return
    inform('')
    const id=Number(arg)
    if (cmd==='close') return close()
    if (cmd==='back') detail=null
    if (cmd==='join') {
      if (players.member) { demo=false;data=null;changeTab('market');return sync() }
      detail={kind:'join'}
    }
    if (cmd==='enroll') { changeTab('market');return sync(true) }
    if (cmd==='why') inform(t('离线副本只提供练习。用浏览器打开同一台庄园服务器，加入全服榜后即可交易。','Offline copies support practice. Open the same farm server in your browsers and join to trade.'))
    if (cmd==='practice') { demo=true;data=practice.read();changeTab('market') }
    if (cmd==='refresh') return sync()
    if (cmd==='tab') changeTab(arg)
    if (cmd==='filter') { category=arg; page=0 }
    if (cmd==='prev') page--
    if (cmd==='next') page++
    if (cmd==='harvest') { close();return seek(-1) }
    if (cmd==='view') {
      const row=data.offers.find(q=>q.id===id)
      if (row && row.seller!==me()) detail={kind:'buy',row}
    }
    if (cmd==='offer') {
      const item=bag().find(q=>q.id===id)
      if (item) detail={kind:'post',row:{good:demo?item:exchangeGood(item),id}}
    }
    if (cmd==='price') {
      $('bzPrice').value=Math.min(99999999,Math.max(1,Math.round(detail.row.good.v*id/100)))
      return
    }
    if (cmd==='buy') return transact(cmd,{id:detail.row.id,price:detail.row.price})
    if (cmd==='post') {
      const raw=$('bzPrice').value.trim()
      if (!/^[1-9]\d{0,7}$/.test(raw)) {
        $('bzPrice').setCustomValidity(problem('price'))
        $('bzPrice').reportValidity()
        return
      }
      return transact(cmd,{id:detail.row.id,price:Number(raw)})
    }
    if (['claim','cancel','simulate'].includes(cmd)) return transact(cmd,{id})
    show()
  }
  function open() {
    if (room.open || journey.home()) return
    sceneDetails.close()
    changeTab('market')
    sort='new'
    inform('')
    demo=!players.member
    data=demo?practice.read():null
    room.showModal()
    show()
    if (!demo) sync()
    clock=performance.now()
    timer=setInterval(()=>{
      if (!room.open || document.hidden) return
      paint()
      if (!busy && !detail && !demo && data && !s.pendingTrade && performance.now()-clock>12000) {
        clock=performance.now()
        poll()
      }
    },115)
  }
  function land() { if (location.hash==='#bazaar') open() }
  window.addEventListener('hashchange',()=>{
    if (room.open && location.hash!=='#bazaar') close()
    land()
  })
  room.addEventListener('cancel',e=>{e.preventDefault();if (detail) act('back');else close()})
  room.addEventListener('click',e=>{
    const b=e.target.closest('[data-bz]')
    if (b && !b.disabled) act(...b.dataset.bz.split(' '))
  })
  room.addEventListener('change',e=>{
    if (e.target.id==='bzSort') {sort=e.target.value;page=0;show()}
  })
  room.addEventListener('input',e=>{if(e.target.id==='bzPrice') e.target.setCustomValidity('')})
  door.onclick=open
  drawBazaarIcon(door.querySelector('canvas').getContext('2d'),0)
  return { open, land }
})()
