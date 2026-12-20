const fifthIsland = (() => {
  const { button, tile, name, icon, timeLeft, paint, hint } = fifthUI
  const panel = $('fifthIsland')
  const t = labelOf
  const garden = ['plots', 'plot', 'lots', 'lot', 'decor', 'chest']
  const pals = ['members', 'leave', 'kick', 'player', 'gift']
  const album = ['album', 'memory', 'photo', 'discard']
  const { together, adventures } = fifthCatalog
  const outings = ['herd', 'sky']
  const activities = [...together, ...adventures]
  const stack = []
  let session, map, content, currentGame, messageTimer
  let page = 'island'
  let id = ''
  let painted = -1000
  let checked = -1000
  let seasonEnds = 0
  let navigation = 0

  const api = {
    get game() { return session.data.island.game },
    get members() { return session.data.island.members },
    get me() { return session.data.me },
    get busy() { return session.busy },
    get online() { return session.presence.map(p => p.id) },
    get crew() {
      const { presence } = session
      return api.members
        .filter(member => member.id === api.me || presence.some(p => p.id === member.id && p.playing === page))
        .map(member => member.id)
    },
    send,
    back, open: go, replace: navigate, flash,
  }

  async function send(move) {
    const from = navigation
    const accepted = await session.command('play', { move })
    return accepted && navigation === from
  }

  function flash(text) {
    const box = $('fiNotice')
    if (!box) return
    clearTimeout(messageTimer)
    box.textContent = text
    box.hidden = !text
    if (text) messageTimer = setTimeout(() => { box.hidden = true }, 4000)
  }

  function error(code) {
    const message = {
      not_member: t('你已不在这座岛上。', 'You’re no longer on this island.'),
      not_owner: t('只有岛主可以管理邀请。', 'Only the owner can manage invitations.'),
      already_joined: t('这位玩家已有岛屿。', 'This player already has an island.'),
      not_friends: t('请先在好友列表中成为好友。', 'Become pals first.'),
      not_found: t('邀请已失效。', 'This invitation is no longer available.'),
      exists: t('已邀请。', 'Already invited.'),
      full: t('岛屿已满。', 'This island is full.'),
      changed: t('岛友已更新进度，请再试一次。', 'A pal just made a change. Try again.'),
      need_friend: t('请另一位岛友完成建造。', 'A different pal needs to finish this building.'),
      supplies: t('共享仓库材料不足。', 'You need more supplies in the chest.'),
      limit: t('请稍后再试。', 'Please wait a moment and try again.'),
      invalid: t('操作无效，请重试。', 'That move isn’t available. Try again.'),
    }
    flash(message[code] || t('连接中断，请检查网络后重试。', 'Connection lost. Check your network and retry.'))
  }

  function title() {
    if (page === 'plot') return t('农田 ', 'Field ') + (Number(id) + 1)
    if (page === 'lot') return t('地块 ', 'Lot ') + (Number(id) + 1)
    if (page === 'player') return id === api.me ? name('activity') : name('members')
    if (page === 'leave' || page === 'kick') return name('members')
    if (page === 'villager' || page === 'ritual') return name(id)
    if (page === 'memory' || page === 'discard') return name('album')
    return name(page)
  }

  function header() {
    const { island, me } = session.data || {}
    $('fiTitle').textContent = title()
    $('fiBack').hidden = page === 'island' && !!island
    $('fiMine').hidden = !island || page !== 'island'
    $('fiStatus').hidden = !session.offline
    const bar = $('fiBar')
    const join = $('fiJoin')
    join.hidden = true
    if (!island || page !== 'island') {
      if (island && activities.includes(page)) {
        const crew = api.crew
        bar.innerHTML = api.members.filter(person => crew.includes(person.id)).map(person =>
          `<span title="${fifthUI.safe(person.name)}">${fifthUI.face(person)}</span>`).join('')
        paint(bar)
      } else bar.replaceChildren()

      return
    }

    const mine = $('fiMine')
    mine.dataset.fi = 'open player ' + me
    const avatar = 'avatar' + api.members.find(p => p.id === me).avatar
    if (mine.firstElementChild.dataset.fiIcon !== avatar) {
      mine.innerHTML = icon(avatar)
      paint(mine)
    }
    const gifts = api.game.gifts.filter(present => present.to === me).length
    const label = t('岛友', 'Pals')
    const roster = icon('pals') + `<span>${label}</span> ${api.online.length}/${api.members.length}`
    const badge = gifts ? `<mark>${gifts}</mark>` : ''
    bar.innerHTML = button('open chest', icon('chest') + `<span>${t('仓库', 'Chest')}</span>`) +
      button('open members', roster + badge, island.members.length < 2 ? 'fiMain' : '')
    bar.firstElementChild.setAttribute('aria-label', name('chest'))
    bar.lastElementChild.setAttribute('aria-label', name('members') + ' ' + api.online.length + '/' + api.members.length)
    paint(bar)

    const playing = session.presence.find(person => person.id !== me && activities.includes(person.playing))
    if (playing) {
      const pal = api.members.find(person => person.id === playing.id)
      join.dataset.fi = 'open ' + playing.playing
      join.innerHTML = fifthUI.face(pal) + t('加入', 'Join ') + fifthUI.nickname(pal) +
        ' · ' + name(playing.playing) + ' ›'
      join.hidden = false
      paint(join)
    }
  }

  function toolbar() {
    const items = [
      ['plots', 'water', name('fields')], ['lots', 'pumpkinBakery', name('build')],
      ['decor', 'cherry', name('decor')], ['together', 'pals', name('together')],
      ['adventures', 'ocean', name('adventures')],
      ['village', 'chestnut', name('village')], ['album', 'book', t('相册', 'Album')],
    ]
    return `<nav class="fiNav">${items.map(([page, sprite, label]) =>
      tile('open ' + page, sprite, label)).join('')}</nav>`
  }

  function checkpoint(kind) {
    const { kitchen, fishing, outings, adventures } = api.game
    const { ocean, ufo, heist } = adventures
    if (kind === 'ocean' && ocean?.status === 'ready' && ocean.cleared != null) {
      return t('航程 ', 'Voyage ') + Math.min(ocean.cleared + 1, fifthOcean.length) + '/' + fifthOcean.length
    }
    if (kind === 'kitchen' && kitchen && !kitchen.finished) {
      if (kitchen.plates) return t(...fifthCatalog.dishes[kitchen.recipe])
      return t('第 ', 'Course ') + (kitchen.course + 1) + '/' + fifthKitchenRules.courses.length
    }
    if (kind === 'fishing' && fishing && !fishing.weight) return t(...fifthCatalog.shoals[fishing.fish].name)
    if (kind === 'ufo' && ufo?.status === 'ready') return t('第 ', 'Wave ') + ufo.level + t(' 波', '')
    if (kind === 'heist' && heist) {
      const job = [heist.bakery, heist.ranch].find(entry => entry?.status === 'ready' && entry.routes.length)
      if (job) return t('第 ', 'Level ') + job.level + t(' 关', '')
    }
    if (outings?.[kind]) {
      const stage = (outings[kind].round - 1) % fifthOutingRules.stages + 1
      return t('第 ', 'Stage ') + stage + '/' + fifthOutingRules.stages
    }
    return ''
  }

  function games(kinds) {
    const roles = {
      kitchen: t('备料与烹饪', 'Prep and cook'),
      fishing: t('掌舵与收线', 'Steer and reel'),
      herd: t('赶牛与套索', 'Herd and lasso'),
      sky: t('飞行与接货', 'Pilot and catch'),
      ocean: t('驾驶帆船与引导鳐鱼', 'Sail and guide the manta'),
      heist: t('记录路线与接力潜入', 'Record and sneak'),
      ufo: t('组队回合战', 'Turn-based squad battles'),
    }
    return `<nav class="fiGames">` + kinds.map(kind => {
      const players = session.presence.filter(p => p.playing === kind && p.id !== api.me)
      let status = roles[kind]
      const saved = checkpoint(kind)
      if (saved) status = t('继续 · ', 'Resume · ') + saved
      if (players.length) {
        status = t('加入', 'Join ') + players.map(p =>
          fifthUI.nickname(api.members.find(member => member.id === p.id))).join(' · ')
      }
      return button('open ' + kind, icon(kind) + `<span><b>${name(kind)}</b><small>${status}</small></span>›`,
        players.length ? 'fiMain' : '')
    }).join('') + '</nav>'
  }

  function preview() {
    const canvas = $('fiPreview')
    if (!canvas) return
    const lots = ['pumpkinBakery', 'berryCreamery', 'cafe', null, null, null, null]
    const plots = ['berry', 'wheat', 'pumpkin', null, 'starfruit', null]
    const game = {
      plots: plots.map(crop => crop && { crop, readyAt: 1, sownAt: 0 }),
      lots: lots.map(building => building && { building, crop: fifthCatalog.buildings[building][0] }),
      villagers: {}, decor: {}, away: {},
    }
    const me = farmPlayers.me()
    fifthScene.draw(canvas.getContext('2d'), {
      game, members: [me], presence: [], me: me.id, now: 1000,
      night: false, weather: 0, season: 'spring', celebrating: true,
    }, 0)
  }

  function body() {
    const data = session.data
    if (!data?.island || pals.includes(page)) return fifthPals.view(page, id, data, api.online)
    if (garden.includes(page)) return fifthGarden.view(page, id, data)
    if (page === 'island') return toolbar()
    if (page === 'together') return games(together)
    if (page === 'adventures') return games(adventures)
    if (page === 'ferry') {
      return `<div class="fiSail">${icon('ocean')}<h3>${t('乘船回农场？', 'Sail home to your farm?')}</h3>
        ${hint(t('保留岛友身份和共同进度。', 'Your place on the island and shared progress are saved.'))}
        <div class="fiActions">
          ${button('back', t('留在岛上', 'Stay here'), 'fiMain')}
          ${button('sailHome', t('回农场', 'Sail home'))}
        </div></div>`
    }
    if (album.includes(page)) return fifthAlbum.view(page, id, api)
    if (page === 'festival') return fifthFestival.view(api)
    return fifthVillage.view(page, id, api)
  }

  function render(change = 'page') {
    if (change === 'pending') {
      content.setAttribute('aria-busy', String(session.busy))
      return
    }
    const data = session.data
    if (change === 'membership') {
      stack.length = 0
      page = 'island'
      id = ''
      closeGame()
      farmPlayers.request('status').catch(() => {})
    }

    session.activity(activities.includes(page) ? page : undefined)
    header()
    if (change === 'connection') return
    if (currentGame) {
      currentGame.update()
      return
    }
    if (change === 'roster' && !pals.includes(page) && !['together', 'adventures'].includes(page)) return
    const showMap = !!data?.island && !activities.includes(page) && !album.includes(page)
    $('fiWorld').hidden = !showMap
    $('fiWorld').inert = ['leave', 'kick', 'ferry'].includes(page)
    $('fiFerry').hidden = page !== 'island'
    panel.classList.toggle('fiHome', showMap && page === 'island')
    panel.classList.toggle('fiSplit', showMap && page !== 'island')
    panel.classList.toggle('fiFull', activities.includes(page))
    if (activities.includes(page)) {
      if (adventures.includes(page)) currentGame = fifthAdventures
      else if (outings.includes(page)) currentGame = fifthOutings
      else currentGame = page === 'kitchen' ? fifthKitchen : fifthFishing
      content.scrollTop = 0
      content.focus({ preventScroll: true })
      currentGame.open(content, page, api, id)
      return
    }

    const top = change === 'page' ? 0 : content.scrollTop
    const focus = document.activeElement?.dataset.fi
    seasonEnds = fifthCatalog.seasonAt(gameTime()).end
    content.innerHTML = body()
    paint(content)
    if (showMap) map.draw(page, id, performance.now())
    if (!data?.island) preview()
    if (album.includes(page)) fifthAlbum.paint(content, page, id, api)
    if (page === 'festival') fifthFestival.paint(content, api, performance.now())
    const fallback = page === 'island' && showMap ? $('fiMap') : content
    if (change === 'page' || change === 'membership') {
      fallback.focus({ preventScroll: true })
    } else if (focus) {
      const buttons = content.querySelectorAll('[data-fi]:enabled')
      const target = [...buttons].find(el => el.dataset.fi === focus) || fallback
      target.focus({ preventScroll: true })
    }
    content.scrollTop = top
  }

  function closeGame() {
    currentGame?.close()
    currentGame = null
  }

  function navigate(next, key = '') {
    navigation++
    closeGame()
    page = next
    id = key
    flash('')
    render()
  }

  function go(next, key = next === 'decor' ? 'path' : '') {
    if (next === page && key === id) return
    stack.push({ page, id })
    navigate(next, key)
  }

  function back() {
    if (page === 'island') {
      if (!session.data?.island && !session.busy) close()
      return
    }
    const previous = stack.pop()
    navigate(previous?.page || 'island', previous?.id)
  }

  async function handle(action, arg, ...args) {
    if (action === 'sailHome' && page === 'ferry') return close()
    if (action === 'back') return back()
    if (action === 'zoom') return map.turn(arg)
    if (action === 'pals') {
      $('social').addEventListener('close', () => {
        if (session && !session.busy) session.command('read')
      }, { once: true })
      return $('friends').click()
    }
    if (session.busy) return
    if (action === 'refresh') return session.command('read')
    if (action === 'open') return go(arg, args[0])
    if (action === 'piece') return navigate('decor', arg)
    if (action === 'join') {
      if (map.join(arg)) {
        stack.length = 0
        navigate('island')
      } else flash(t('暂时没有空位。', 'No free spot beside this pal right now.'))
      return
    }
    if (action === 'emote') {
      session.emote(Number(arg))
      return back()
    }
    if (action === 'create' || action === 'leave') {
      const confirmation = action === 'leave' ? { last: arg === 'last' } : {}
      if (await session.command(action, confirmation) && action === 'create') go('members')
      return
    }
    if (action === 'accept') return session.command('accept', { islandId: arg })
    if (action === 'decline') {
      if (await session.command('decline', { islandId: arg })) farmPlayers.request('status').catch(() => {})
      return
    }
    if (['invite', 'revoke', 'kick'].includes(action)) {
      const from = navigation
      if (await session.command(action, { target: arg }) && action === 'kick' && navigation === from) {
        stack.length = 0
        navigate('island')
      }
      return
    }
    if (action === 'gift' || action === 'openGift') {
      const move = action === 'gift' ? { type: action, target: arg, item: args[0] } :
        { type: action, target: arg, at: Number(args[0]) }
      if (await api.send(move)) {
        if (action === 'gift') back()
        flash(action === 'gift' ? t('礼物已送到！', 'Gift delivered!') : t('礼物已拆开 · 木材 +1', 'Gift opened · +1 timber'))
        chime([523, 659, 784])
      }
      return
    }
    if (action === 'away') return api.send({ type: 'away', activity: arg })
    if (['sow', 'water', 'harvest', 'plantLot', 'build', 'reclaim'].includes(action)) {
      const move = fifthGarden.move(action, [arg, ...args])
      if (await api.send(move)) {
        if (action === 'build') chime([392, 523, 659, 784, 1047])
        else ding(659)
        if (action === 'harvest') {
          const harvest = api.game.lastHarvest
          back()
          if (harvest.by !== api.me || harvest.index !== move.index || harvest.sownAt !== move.sownAt) {
            return flash(t('收获已存入共享仓库。', 'Harvest added to the shared chest.'))
          }
          const { crop, weight, quantity } = harvest
          flash(`${name(crop)} +${quantity} · ${(weight / 100).toFixed(2)} kg · ${name('timber')} +1`)
        }
      }
      return
    }
    if (album.includes(page)) return fifthAlbum.handle(api, action, arg)
    if (page === 'festival' || action === 'unwrap') return fifthFestival.handle(api, action, arg, ...args)
    return fifthVillage.handle(api, action, arg, ...args)
  }

  function choose(hit) {
    if (session.busy || $('fiWorld').inert) return
    if (page === 'decor') {
      const previous = api.game.decor[hit.index] || null
      const piece = id === 'erase' ? null : id
      if (previous !== piece) api.send({ type: 'decorate', index: hit.index, piece, previous })
      return
    }
    const next = { camp: 'kitchen', pond: 'fishing', dock: 'ocean' }[hit.kind] || hit.kind
    const key = hit.id || String(hit.index ?? '')
    if (page === next) return navigate(next, key)
    if (page !== 'island') {
      stack.length = 0
      page = 'island'
    }
    go(next, key)
  }

  function frame(ms) {
    if (panel.hidden) return false
    if (currentGame) currentGame.frame(ms)
    else if (session?.data?.island && !$('fiWorld').hidden && ms - painted > (reduce ? 110 : 35)) {
      map.draw(page, id, ms)
      if (page === 'festival') fifthFestival.paint(content, api, ms)
      painted = ms
    }
    if (ms - checked > 300) {
      checked = ms
      if ((page === 'festival' || page === 'village') && gameTime() >= seasonEnds) render('game')
      for (const clock of content.querySelectorAll('[data-ripe]')) {
        const left = Number(clock.dataset.ripe) - gameTime()
        if (left <= 0) {
          render('game')
          break
        }
        clock.textContent = timeLeft(left)
      }
    }
    return true
  }

  function open() {
    if (!cloudFarm || !panel.hidden) return
    stack.length = 0
    page = 'island'
    id = ''
    panel.innerHTML = `<div id="fiStatus" role="status" hidden>${t('正在重新连接…', 'Reconnecting…')}</div>
    <div id="fiNotice" role="status" hidden></div>
    <section id="fiWorld" hidden>
      <div id="fiViewport">
        <canvas id="fiMap" tabindex="0" width="640" height="416"></canvas>
      </div>
      <button id="fiFerry" data-fi="open ferry" hidden>
        <canvas width="80" height="55" aria-hidden="true"></canvas><b>${name('ferry')}</b>
      </button>
      <div class="fiZoom">
        <button data-fi="zoom in" aria-label="${t('放大', 'Zoom in')}">+</button>
        <button data-fi="zoom fit" aria-label="${t('全图', 'Fit map')}">◇</button>
        <button data-fi="zoom out" aria-label="${t('缩小', 'Zoom out')}">−</button>
      </div>
      <button id="fiJoin" class="fiBtn fiMain" hidden></button>
    </section>
    <div class="fiPage">
      <header class="fiHead">
        <button id="fiBack" class="fiBtn" data-fi="back" aria-label="${t('返回', 'Back')}" hidden>‹</button>
        <button id="fiMine" aria-label="${name('activity')}" hidden>${icon('avatar' + farmPlayers.me().avatar)}</button>
        <h2 id="fiTitle">${name('island')}</h2>
        <div id="fiBar"></div>
      </header>
      <div id="fiContent" tabindex="-1">${hint(t('正在前往岛屿…', 'Sailing to the island…'))}</div>
    </div>`
    content = $('fiContent')
    paint($('fiMine'))
    session = fifthSession(cloudFarm, render, error)
    map = fifthMap(panel, session, choose)
    history.replaceState(null, '', '#fifth')
    document.body.classList.add('onFifth')
    panel.hidden = false
    content.focus({ preventScroll: true })
    session.command('read')
  }

  panel.addEventListener('click', event => {
    const control = event.target.closest('[data-fi]')
    if (!control || control.disabled) return
    handle(...control.dataset.fi.split(' '))
  })
  // Focus can fall back to the body when a live update replaces a control.
  // Other surfaces, including the friends dialog, handle their own keys.
  document.addEventListener('keydown', event => {
    if (panel.hidden || (event.target !== document.body && !panel.contains(event.target))) return
    event.stopPropagation()
    if (event.key === 'Escape' && !event.defaultPrevented && !event.repeat) {
      event.preventDefault()
      back()
    }
  })

  function close() {
    navigation++
    closeGame()
    session?.close()
    session = null
    map = null
    clearTimeout(messageTimer)
    panel.hidden = true
    panel.replaceChildren()
    panel.className = ''
    document.body.classList.remove('onFifth')
    if (location.hash === '#fifth') {
      ranchSwitch(false)
      $('isleGo').focus({ preventScroll: true })
    }
    resize()
  }

  function land() {
    if (location.hash === '#fifth') open()
    else if (!panel.hidden) close()
  }
  window.addEventListener('hashchange', land)
  return { open, land, frame }
})()
