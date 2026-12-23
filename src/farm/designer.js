const gardenStudio = (() => {
  const model = createGarden(s, fieldsIn, plotPoint)
  const { items, tiles, layout, unlocked } = model
  const room = $('gardenRoom'), door = $('gardenDoor'), tr = labelOf
  const state = { draft:null, from:null, plan:null, chain:null, sparkEnd:0 }
  const wide = matchMedia('(min-width:901px) and (min-height:661px)')
  wide.addEventListener('change',()=>{ if (room.open) controls() })
  const view = gardenView(model,state)
  const info = id => items.find(item=>item.id===id)
  const label = item => tr(item.zh,item.en)
  const unchanged = () => state.from!==null && state.from===state.draft.tile &&
    layout().some(p=>p.tile===state.from && p.turn===state.draft.turn)
  const icon = id => `<canvas width="56" height="58" data-gart="${id}" aria-hidden="true"></canvas>`
  const at = (x,y) => tiles.findIndex(pt=>pt.x===x && pt.y===y)
  const button = (cmd,text,style='',disabled=false) =>
    `<button type="button" data-gd="${cmd}" class="${style}" ${disabled?'disabled':''}>${text}</button>`
  let page=0, planId=0, clearing=false, pointer=null, msgTimer
  // Plans skip any newly expanded plots and never require a premium design.
  const plans = [
    [
      ['fountain',112,184],['roses',80,200],['roses',144,200],['lamp',80,168],
      ['hedge',112,152],['hedge',144,136],['bench',160,224,1],
      ['pond',352,192],['roses',368,168],['lamp',368,216],['roses',320,224],
      ['fence',112,216],['fence',144,232],['fence',336,232,1],['fence',304,248,1],
      ['path',240,232],['path',224,240],['path',240,248],['path',256,256],['path',240,264],
      ['lamp',192,256],['lamp',272,264],['roses',208,264],['roses',288,256],
    ],
    [
      ['pond',96,192],['bench',128,160],['roses',64,176],['roses',112,216],['lamp',144,136],
      ['path',144,200],['path',160,208],['path',176,216],['path',192,224],['path',208,232],
      ['path',224,240],['path',256,240],['path',272,232],['path',288,224],['path',304,216],
      ['path',320,208],['path',336,200],['bench',352,176,1],['lamp',368,152],['lamp',384,208],
      ['roses',336,152],['roses',368,216],['hedge',144,232],['hedge',176,248],
      ['hedge',336,232],['hedge',304,248],['fountain',240,264],['roses',208,264],['roses',272,264],
    ],
  ]
  function proposal(n) {
    resetChoice()
    planId = n
    state.plan = plans[n].map(([id,x,y,turn=0])=>({id,tile:at(x,y),turn})).filter(p=>!model.blocked(p.tile))
    controls()
  }
  function resetChoice() {
    state.from = state.draft = state.plan = state.chain = null
    clearing=false
  }
  function notice(text) {
    clearTimeout(msgTimer)
    const el = $('gardenTip')
    if (!el) return
    el.textContent = text
    el.hidden = false
    msgTimer = setTimeout(()=>el.hidden=true,1900)
  }
  function safe() {
    if (!staleBook && !olderJournal()) return true
    notice(tr('存档已在其他页面更新，请刷新。','Your save changed. Please reload.'))
    return false
  }
  function commit(text, tile) {
    bookState.revision++
    refresh()
    resetChoice()
    if (tiles[tile]) {
      state.sparkEnd=performance.now()+560
      state.sparkTile=tile
    }
    chime([554,740,880])
    controls()
    notice(canStore ? text : tr('本机无法保存，请导出存档。','Storage unavailable. Export a copy.'))
  }
  function controls() {
    const {draft,from,plan,chain}=state, moving=from!==null
    const group=[tr('花木','Garden'),tr('庭院','Patio'),tr('特色','Special'),tr('远航','Tours'),tr('灯会','Lights'),tr('等级','Level')]
    $('gardenCount').textContent = isleName(s.isle)+' · '+tr('已摆 ','Placed ')+layout().length
    $('gardenBalance').innerHTML = walletBalance('cash')
    $('gardenUndo').disabled = !model.canUndo()
    $('gardenRedo').disabled = !model.canRedo()
    $('gardenClear').disabled = !layout().length
    room.querySelector('[data-gd="done"]').textContent = draft || plan ? tr('退出','Exit') : tr('完成','Done')
    $('gardenNext').textContent = plan?tr('换个方案','Next idea'):tr('灵感方案','Ideas')
    $('gardenTabs').innerHTML = group.map((text,i)=>button('tab '+i,text,page===i?'active':'')).join('')
    $('gardenItems').innerHTML = (wide.matches ? items : items.slice(4*page,4*page+4)).map(item=>{
      const count = layout().filter(p=>p.id===item.id).length
      const ready = unlocked(item.id)
      const caption = ready ? (count?tr('已摆 ','Placed ')+count:tr('可摆放','Available')) :
        item.marks ? tourMarks(P)+'/'+item.marks+tr(' 枚印记',' marks') :
        item.host != null ? isleName(item.host) + tr('节庆',' festival') :
        item.level ? tr('庄园 Lv.'+item.level+' 解锁','Lv.'+item.level+' required') : '<i class="gdCoin"></i>'+num(item.cost)
      return button('pick '+item.id,icon(item.id)+'<b>'+label(item)+'</b><small>'+caption+'</small>',
        (draft?.id===item.id?'active ':'')+(item.level?'award ':'')+(ready?'':'locked'))
    }).join('')
    let title, help, actions
    const cancel=button('cancel',tr('取消','Cancel'))
    if (clearing) {
      title=tr('收回本岛全部装饰？','Clear this island?')
      help=tr('保留所有已解锁款式，随时可以重新摆放。','All designs stay unlocked. You can undo this.')
      actions=cancel+button('clearNow',tr('全部收回','Clear island'),'danger')
    } else if (plan) {
      title=tr(['花溪小院','玫瑰花径'][planId],['Fountain garden','Rose promenade'][planId])+' · '+tr('预览','Preview')
      help=layout().length ? tr('应用后替换本岛的布置，可撤销。','Replaces the current layout. You can undo this.') :
        tr('免费套用，也可以从下方挑一件自己摆。','Apply for free or choose a piece below.')
      actions=button('cancel',tr('自己摆','Custom'))+button('apply',tr('采用布置','Apply layout'),'go')
    } else if (draft) {
      const item=info(draft.id), locked=!unlocked(item.id)
      title=label(item)+(moving?tr(' · 移动中',' · Move'):tr(' · 预览',' · Preview'))
      const gated = locked && (item.level || item.marks || item.host != null), lack = locked && item.cost>s.cash
      help=locked && item.marks ? tr('完成四趟环岛远航后，继续交付可获得远航印记。','After four Grand Tours, earn marks with each further tour.') :
        locked && item.host != null ? tr('解锁月牙飞船后，完成'+isleName(item.host)+'节庆。','After Moonship, finish the '+isleName(item.host)+' festival.') :
        gated ? tr('庄园升到 '+item.level+' 级后，所有岛屿都可免费摆放。','Reach manor level '+item.level+' to place free copies on all islands.') :
        lack ? tr('还差 '+num(item.cost-s.cash)+' 金币。','Need '+num(item.cost-s.cash)+' more coins.') :
        locked ? tr('一次解锁，所有岛不限次摆放。','Unlock once for unlimited use on every island.') :
        tr('点空地或拖动换位置，点旋转调整方向。','Tap grass or drag to move. Rotate to turn.')
      if (chain) {
        title=label(item)+tr(' · 连铺 ',' · Trail ')+chain.size
        help=tr('在空地上划动，点预览格可取消该格。','Swipe over grass. Tap a preview tile to remove it.')
      }
      const canChain = ['path','fence','hedge'].includes(item.id)
      const extra = moving ? button('remove',tr('收回','Store'),'danger') :
        canChain ? button('chain',chain?tr('单放','Single'):tr('连铺','Trail'),chain?'active':'') : ''
      const action=gated && item.marks ? tourMarks(P)+'/'+item.marks+tr(' 枚印记',' marks') :
        gated && item.host != null ? tr('节庆解锁','Festival') :
        gated?tr('Lv.'+item.level+' 解锁','Lv.'+item.level+' required'):
        locked?tr('解锁并摆放 ','Unlock & place ')+num(item.cost):moving?tr('确定','Set'):tr('摆放','Place')
      actions=cancel+button('rotate','↻ '+tr('旋转','Turn'))+extra+
        button('apply',action,'go',gated || lack || unchanged() || (chain ? !chain.size : draft.tile===null))
    } else {
      title=tr('自由布置','Free placement')
      help=tr('挑选装饰，或点岛上的装饰移动、旋转和收回。','Pick a design or tap a placed piece to move, turn or store it.')
      actions=button('plan',tr('试试灵感方案','Try a layout'),'go')
    }
    $('gardenPrompt').innerHTML = `<strong>${title}</strong><span>${help}</span>`
    $('gardenActions').innerHTML = actions
    $('gardenTip').hidden = true
    view.rebuild()
  }
  function choose(id,existing) {
    resetChoice()
    page = Math.floor(items.findIndex(item=>item.id===id)/4)
    state.from=existing?.tile??null
    let tile=state.from
    if (!existing) {
      // Prefer room for the whole sprite, even if its suggested spot was taken.
      const spot = info(id).spot
      const [x,y] = spot ?? [128,192]
      const free = tiles.map((_,i)=>i).filter(i=>model.canPlace(i))
      const clear = spot ? free.filter(i=>!layout().some(p=>p.id!=='path' &&
        Math.abs(tiles[p.tile].x-tiles[i].x)<40 && Math.abs(tiles[p.tile].y-tiles[i].y)<36)) : free
      let best=Infinity
      for (const i of clear.length ? clear : free) {
        const d=Math.abs(tiles[i].x-x)+2*Math.abs(tiles[i].y-y)
        if (d<best) { best=d; tile=i }
      }
    }
    state.draft={id,tile,turn:existing?.turn??0}
    if (tile!==null) view.reveal(tiles[tile])
    controls()
    if (tile===null) notice(tr('没有空位了，请先收回一件装饰。','Store a piece first to make space.'))
  }
  function apply() {
    if (!safe()) return
    if (state.plan) {
      if (!model.replace(state.plan)) {
        resetChoice()
        controls()
        return notice(tr('已经是这套布置了。','This layout is already in use.'))
      }
      return commit(tr('布置已保存，可点装饰微调。','Layout saved. Tap any piece to edit.'))
    }
    const item=state.draft
    if (item && state.chain?.size) {
      const pieces = [...state.chain].map(tile=>({ ...item, tile }))
      if (model.replace([...layout(),...pieces]))
        commit(tr('已连铺 '+pieces.length+' 件，可整排撤销。',pieces.length+' pieces placed. Undo as a group.'),pieces[pieces.length-1].tile)
      return
    }
    if (!item || !model.canPlace(item.tile,state.from)) return
    if (!unlocked(item.id) && !model.unlock(item.id)) return
    if (model.edit(state.from,item)) commit(label(info(item.id))+tr('已放好',' placed'),item.tile)
  }
  function finish() {
    if (!room.open) return
    const preview=state.draft || state.plan
    resetChoice()
    pointer=null
    clearTimeout(msgTimer)
    room.close()
    room.replaceChildren()
    if (preview) note(tr('已退出预览，保留已确认的布置。','Preview closed. Confirmed changes are saved.'))
    if (location.hash==='#garden') {
      try { history.replaceState(null,'','#farm') } catch {}
    }
  }
  function act(cmd,arg) {
    if (cmd==='done') return finish()
    if (cmd==='in' || cmd==='out' || cmd==='fit') return view.enlarge(cmd==='in' ? .25 : cmd==='out' ? -.25 : 0)
    if (cmd==='pick') return choose(arg)
    if (cmd==='chain' && state.draft && state.from===null) {
      if (state.chain) return choose(state.draft.id)
      state.chain=new Set()
    }
    if (cmd==='plan') return proposal(state.plan ? (planId+1)%plans.length : 0)
    if (cmd==='apply') return apply()
    if (cmd==='cancel') resetChoice()
    if (cmd==='tab') page=+arg
    if (cmd==='rotate' && state.draft) state.draft.turn=(state.draft.turn+1)%4
    if (cmd==='clear') { resetChoice(); clearing=true }
    if (cmd==='clearNow' && clearing && safe() && model.clear()) return commit(tr('已全部收回','All pieces stored'))
    if (cmd==='remove' && state.from!==null && safe() && model.edit(state.from,null)) return commit(tr('已收回，可以再次摆放。','Stored. Place it again anytime.'))
    if ((cmd==='undo'||cmd==='redo') && safe() && model[cmd]()) return commit(cmd==='undo'?tr('已撤销','Undone'):tr('已重做','Redone'))
    controls()
  }
  function placeAt(pos,dragging=false) {
    const tile=view.nearest(pos)
    if (state.draft && model.canPlace(tile,state.from)) {
      state.draft.tile=tile
      if (state.from!==null) room.querySelector('[data-gd="apply"]').disabled=unchanged()
      return true
    }
    if (dragging) return false
    if (state.draft) return notice(tr('这里放不下，试试亮起的草地。','Choose an open, highlighted tile.'))
    const item=view.findItem(pos)
    if (item) return choose(item.id,item)
    notice(tr('请先选择一件装饰。','Choose a design first.'))
  }
  // Sample between pointer events so a fast swipe doesn't skip small isometric tiles.
  function trail(pos) {
    const start = pointer.pos, dx=pos.x-start.x, dy=pos.y-start.y
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/5))
    for (let k=1;k<=steps;k++) {
      const tile=view.nearest({x:start.x+dx*k/steps,y:start.y+dy*k/steps})
      if (!model.canPlace(tile)) continue
      if (pointer.erase) state.chain.delete(tile)
      else state.chain.add(tile)
    }
    pointer.pos=pos
  }
  function bindMap() {
    const cv=$('gardenCanvas')
    cv.onpointerdown=e=>{
      if (e.button!==0 || !e.isPrimary) return
      cv.setPointerCapture(e.pointerId)
      const pos=view.point(e)
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,pos,hit:view.findItem(pos),drag:false}
      if (state.chain && view.nearest(pos)!==null) {
        pointer.chain=true
        pointer.erase=state.chain.has(view.nearest(pos))
        trail(pos)
      }
    }
    cv.onpointermove=e=>{
      if (pointer?.id!==e.pointerId) return
      if (pointer.chain && state.chain) return trail(view.point(e))
      const dx=e.clientX-pointer.x, dy=e.clientY-pointer.y
      if (!pointer.drag) {
        if (Math.hypot(dx,dy)<5) return
        pointer.drag=true
        if (!state.draft && pointer.hit && !state.plan) choose(pointer.hit.id,pointer.hit)
        pointer.pan=!state.draft || view.nearest(pointer.pos)===null && !pointer.hit
      }
      if (pointer.pan) view.pan(dx,dy)
      else placeAt(view.point(e),true)
      pointer.x=e.clientX
      pointer.y=e.clientY
    }
    cv.onpointerup=e=>{
      if (pointer?.id!==e.pointerId) return
      if (pointer.chain && state.chain) {
        trail(view.point(e))
        controls()
      } else if (!pointer.drag) {
        if (state.plan) notice(tr('先采用布置，或点「自己摆」。','Apply this layout or choose Custom first.'))
        else if (!clearing) placeAt(view.point(e))
      } else if (!pointer.pan && !placeAt(view.point(e),true)) {
        notice(tr('已停在最近的可用位置。','Kept the last valid position.'))
      }
      pointer=null
    }
    cv.onlostpointercapture=()=>{
      if (pointer?.chain && state.chain) controls()
      pointer=null
    }
    cv.onwheel=e=>{e.preventDefault();view.enlarge(e.deltaY<0 ? .25 : -.25)}
  }
  function show(design) {
    if (room.open || inTown || grazing || sailing || journey.home()) return
    sceneDetails.close()
    resetChoice()
    view.reset()
    page=0
    room.innerHTML=`<header class="gdHead">
      ${icon('mill')}<div><h2 id="gardenTitle">${tr('庄园装修','Garden studio')}</h2><small id="gardenCount"></small></div>
      <div class="gdCash"><canvas id="gdCoin"></canvas><b id="gardenBalance"></b></div>
      ${button('done',tr('完成','Done'),'go')}</header>
      <div class="gdStage">
        <canvas id="gardenSky" aria-hidden="true"></canvas>
        <div class="gdTools">
          <button data-gd="plan" id="gardenNext"></button>
          <button data-gd="undo" id="gardenUndo" aria-label="${tr('撤销','Undo')}">↶</button>
          <button data-gd="redo" id="gardenRedo" aria-label="${tr('重做','Redo')}">↷</button>
          <button data-gd="clear" id="gardenClear">${tr('全收回','Clear')}</button>
        </div>
        <canvas id="gardenCanvas" width="480" height="380" aria-label="${tr('点草地摆放，拖动装饰','Tap grass to place or drag a piece')}"></canvas>
        <div id="gardenTip" role="status" hidden></div>
        <div class="gdScale">
          <button data-gd="out" aria-label="${tr('缩小','Zoom out')}">−</button>
          <button data-gd="fit" id="gardenZoom" aria-label="${tr('重置视角','Reset zoom')}">100%</button>
          <button data-gd="in" aria-label="${tr('放大','Zoom in')}">+</button>
        </div>
      </div>
      <section class="gdDesk">
        <div id="gardenPrompt" aria-live="polite"></div><div id="gardenActions"></div>
        <div id="gardenTabs"></div><div id="gardenItems"></div>
      </section>`
    drawIcon($('gdCoin'),'coin')
    bindMap()
    if (design) choose(design)
    else if (!layout().length) proposal(0)
    else controls()
    room.showModal()
    view.fit()
    if (design) $('gardenItems').querySelector('.active')?.scrollIntoView({ block:'nearest' })
    render(performance.now())
  }
  room.onclick=e=>{
    const b=e.target.closest('[data-gd]')
    if (b && !b.disabled) act(...b.dataset.gd.split(' '))
  }
  room.addEventListener('cancel',e=>{
    e.preventDefault()
    if (state.draft || state.plan || clearing) act('cancel')
    else finish()
  })
  room.addEventListener('keydown',e=>{
    if ((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z') {
      e.preventDefault()
      act(e.shiftKey?'redo':'undo')
    }
    if (state.draft && e.key.toLowerCase()==='r' && !e.metaKey && !e.ctrlKey) act('rotate')
  })
  door.onclick=()=>show()
  function land() {
    if (location.hash!=='#garden') return
    if (grazing || inTown || sailing) {
      ranchSwitch(false,false)
      bookState.scene='farm'
    }
    show()
  }
  window.addEventListener('hashchange',()=>{
    if (room.open && location.hash!=='#garden') finish()
    land()
  })
  drawGardenItem(door.querySelector('canvas').getContext('2d'),'gazebo',28,48,0)
  return { painter:view.painter, paint:view.paint, annex:model.annex, land, show }
})()
