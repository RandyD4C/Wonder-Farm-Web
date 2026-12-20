function fifthHeist(session) {
  const { root, t, name, send } = session
  const game = heistGame
  const places = { bakery: t('面包房', 'Bakery'), ranch: t('牧场', 'Ranch') }
  const actions = {
    grab: t('拿派', 'Grab pie'), spill: t('打翻牛奶', 'Spill milk'), hide: t('躲藏', 'Hide'),
    leave: t('出来', 'Come out'), stay: t('留守', 'Stay'), release: t('开栏', 'Open pen'),
  }
  const results = {
    dog: t('被狗抓住了', 'Caught by the dog'),
    baker: t('被面包师抓住了', 'Caught by the baker'),
    timeout: t('时间到', 'Time’s up'),
    stay: t('小鸡已就位', 'Chicken in place'),
    escape: t('逃脱成功！', 'Made it out!'),
  }
  const shortcuts = { KeyF: 'cluck', KeyR: 'park', Space: 'use' }
  const directions = {
    KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
    KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
  }
  const held = new Set()
  let place = session.state?.ranch && !session.state?.bakery ? 'ranch' : 'bakery'
  let job, run, field, ctx, tap, panel, film, last, elapsed
  const find = selector => root.querySelector(selector)
  const current = () => session.state?.[place] || { level: 1, routes: [], status: 'ready', revision: 0 }
  const playing = () => !panel && job.status === 'ready'
  const level = n => t('第 ' + n + ' 关', 'Lv. ' + n)
  const ranch = () => place === 'ranch'

  function start(mode = '') {
    job = current()
    run = heistRelay.replay(place, job.level, job.routes)
    game.next(run)
    film = tap = null
    show(mode)
  }

  function watch(record, count) {
    const routes = record.routes.slice(0, count)
    run = heistRelay.replay(place, record.level, routes)
    // On a failed turn the engine also stores the current chicken as a helper.
    // The film already paints that chicken in the foreground.
    if (run.phase !== 'won') run.records.pop()
    film = { tick: 0, paused: false, id: routes.at(-1).id, count }
    show('watch')
  }

  function hint() {
    const action = game.action(run)
    if (action === 'stay') return t('选择留守，让下只鸡通过。', 'Choose Stay to hold the switch next turn.')
    if (run.player.hidden) return t('已藏好。移动即可出来。', 'Hidden in the hay. Move to come out.')
    if (ranch()) {
      const switches = run.map.plates.filter(tile => ranchHeist.posted(run, tile)).length
      if (!switches) return t('点金色踏板，选择留守。', 'Tap a gold switch, then choose Stay.')
      if (switches === 1) return t('踩住另一个金色踏板。', 'Hold the other gold switch.')
      if (action === 'release') return t('打开牛栏，摇铃召唤奶牛。', 'Open the pen, then ring the bell.')
      if (run.open) return t('靠近奶牛摇铃，带牛群穿过绿色大门。', 'Ring near the cows and lead them through the green gate.')
      return t('点击牛栏，摇铃召唤附近的牛。', 'Tap each pen. Ring the bell to call nearby cows.')
    }

    if (run.player.pie) return t('把草莓派带回绿色地窖口。', 'Bring the pie back to the green hatch.')
    if (action === 'grab') return t('快拿草莓派！', 'Grab the pie!')
    if (action === 'spill') return t('打翻牛奶滑倒面包师。', 'Spill the milk to trip the baker.')
    const posted = run.records.some(record => record.stay &&
      heistGrid.distance(record.frames.at(-1).player, run.map.plate) < .5)
    if (!posted) return t('点金色踏板，选择留守。', 'Tap the gold switch, then choose Stay.')
    if (!run.dog.stun && run.player.x < 7 && !run.records.some(record => !record.stay)) {
      return t('鸣叫引开狗。即使被抓住，下只鸡也能借机溜进厨房。', 'Cluck to distract the dog. Even a caught chicken can help next turn.')
    }

    return t('打翻牛奶，偷走草莓派，再回到地窖口。', 'Spill the milk, steal the pie and return to the hatch.')
  }

  function button(cmd, label, primary = false) {
    return `<button data-act="${cmd}" class="${primary ? 'fa-primary' : ''}">${label}</button>`
  }

  function recordings() {
    if (film && run.map.level !== job.level) return ''
    const routes = job.routes.map(({ id, reason }, i) => {
      const label = t('回放第 ' + (i + 1) + ' 只鸡', 'Replay chicken ' + (i + 1))
      return `<button data-route="${i + 1}" title="${results[reason]}">
        <b aria-label="${label}">▶ ${i + 1}</b> ${name(id)}</button>`
    })
    if (job.last && job.status === 'ready' && !film) {
      routes.push(button('previous', level(job.last.level) + ' · ' + t('团队回放', 'Team replay')))
    }

    return routes.join('')
  }

  function commands() {
    const undo = button('undo', t('撤销上一只', 'Undo last'))
    const retry = button('retry', t('重来', 'Restart'))
    const resume = button('resume', t('继续', 'Resume'), true)
    if (panel === 'watch') {
      return `<b>${level(run.map.level)} · #${film.count} <span class="fa-owner">${name(film.id)}</span></b>
        <input class="fa-scrub" aria-label="${t('回放进度', 'Replay position')}"
          type="range" value="0" min="0" max="${run.frames.length - 1}">
        <div class="fa-row">${button('pauseFilm', t('暂停', 'Pause'))}${button('stop', t('结束回放', 'End replay'))}</div>`
    }

    if (panel === 'changed') {
      return `<p role="status">${t('队友已更新路线，请按新路线接力。', 'A teammate changed the routes. Continue from the new lineup.')}</p>
        ${button('stop', t('继续接力', 'Continue relay'), true)}`
    }

    if (panel === 'undo' || panel === 'retry') {
      const prompt = panel === 'undo'
        ? t('移除队伍的上一只鸡？', 'Remove the team’s last chicken?')
        : t('清除本关的队伍路线？', 'Clear all team routes for this level?')
      return `<b>${prompt}</b><div class="fa-row">${button('confirm', t('确认', 'Confirm'), true)}
        ${button('resume', t('取消', 'Cancel'))}</div>`
    }

    if (panel === 'guide') {
      const goal = ranch()
        ? t('两只鸡分别留守金色踏板。打开三个牛栏，摇铃带牛穿过绿色大门。', 'Leave a chicken on each switch. Open all three pens and ring the bell to lead the cows through the green gate.')
        : t('留一只鸡踩踏板，再鸣叫引开狗。打翻牛奶，拿走草莓派，回到绿色地窖口。', 'Hold the switch and lure the dog with a cluck. Spill milk, grab the pie and return to the green hatch.')
      return `<p>${goal}</p><p>${t('点击地图或用方向键、WASD 移动。每只鸡有 30 秒。', 'Tap the map or use arrows or WASD. Each chicken gets 30 seconds.')}</p>
        <p>${t('分享后，队友接力时会看到你的小鸡重复动作。', 'Share a turn so your chicken repeats its moves alongside the next player.')}</p>
        ${resume}`
    }

    if (panel === 'share') {
      const won = run.phase === 'won'
      const help = run.phase === 'lost'
        ? t('这是最后一只鸡。可以先重试再分享。', 'Last chicken. You can retry before sharing.')
        : t('下一只鸡出发时，这条路线会自动重播。', 'Your route will play alongside the next chicken.')
      return `<b role="status">${results[run.reason]}</b>${won ? heistView.stars(run.stars) : `<p>${help}</p>`}
        ${button('record', won ? t('分享胜利', 'Share win') : t('分享路线', 'Share turn'), true)}
        ${button('stop', t('重试本轮', 'Retry turn'))}`
    }

    if (job.status === 'won') {
      return `<b>${ranch() ? t('三头牛获救！', 'All three cows rescued!') : t('草莓派到手！', 'Pie recovered!')}</b>
        ${heistView.stars(job.stars)}
        ${button('advance', t('下一关', 'Next level'), true)}
        ${button('watch', t('观看团队回放', 'Team replay'))}`
    }

    if (job.status === 'lost') {
      return `<b>${t('五只鸡都已出发', 'All five chickens used')}</b><div class="fa-row">${undo}${retry}</div>`
    }

    return `<p class="fa-hint" role="status"></p>
      <div class="fa-actions">
        <button aria-keyshortcuts="Space" data-act="use" class="fa-primary"><span></span><kbd>${t('空格', 'Space')}</kbd></button>
        <button aria-keyshortcuts="F" data-act="cluck">${ranch() ? t('摇铃', 'Bell') : t('鸣叫', 'Cluck')}<kbd>F</kbd></button>
        <button aria-keyshortcuts="R" data-act="park">${t('结束本轮', 'End turn')}<kbd>R</kbd></button>
      </div>
      <div class="fa-row">${button('guide', run.phase === 'play' ? t('暂停', 'Pause') : t('玩法', 'How to play'))}
        ${job.routes.length ? undo : ''}${job.routes.length > 1 ? retry : ''}</div>`
  }

  function show(mode) {
    panel = mode
    held.clear()
    elapsed = last = 0
    const tabs = Object.keys(places).map(key => `<button data-job="${key}" aria-pressed="${key === place}">
      <canvas width="160" height="100" aria-hidden="true"></canvas>
      ${places[key]} · ${level(session.state?.[key]?.level ?? 1)}</button>`)
    const n = film?.count ?? Math.min(5, job.routes.length + (job.status === 'ready' ? 1 : 0))

    root.innerHTML = `<div class="fa-jobs">${tabs.join('')}</div>
      <div class="fa-relay">
        <canvas class="fa-board" width="480" height="352" tabindex="0" aria-label="${places[place]}" aria-describedby="fa-play"></canvas>
        <div class="fa-commands" id="fa-play">
          <div class="fa-stats">
            <b>${t('小鸡', 'Chicken')} ${n}/5</b>
            ${ranch() ? '<b class="fa-cows"></b>' : ''}
            <b class="fa-time" role="timer"></b>
          </div>
          ${commands()}
          <div class="fa-records">${recordings()}</div>
        </div>
      </div>`
    for (const tab of root.querySelectorAll('[data-job]')) heistView.preview(tab.firstElementChild, tab.dataset.job)
    field = find('.fa-board')
    ctx = field.getContext('2d')
    field.tabIndex = playing() ? 0 : -1
    const slider = find('input')
    if (slider) slider.oninput = () => {
      film.tick = Number(slider.value)
      pauseFilm(true)
    }

    hud()
    frame(performance.now())
    const focus = playing() ? field : find('.fa-commands button')
    focus?.focus({ preventScroll: true })
  }

  function text(el, value) {
    if (el.textContent !== value) el.textContent = value
  }

  function hud() {
    const tick = film?.tick ?? run.tick
    text(find('.fa-time'), Math.ceil((game.limit - tick) / game.hz) + t('秒', 's'))
    if (ranch()) {
      const rescued = film ? run.frames[tick].rescued : run.rescued
      text(find('.fa-cows'), t('牛 ', 'Cows ') + rescued + '/3')
    }

    const active = run.phase === 'play' || panel === 'share'
    for (const control of root.querySelectorAll('[data-job], [data-route], [data-act="undo"], [data-act="retry"], [data-act="previous"]')) {
      if (control.disabled !== active) control.disabled = active
    }

    if (!playing()) return
    const action = game.action(run)
    text(find('.fa-hint'), hint())
    text(find('[data-act="use"] span'), actions[action] || t('互动', 'Use'))
    find('[data-act="use"]').disabled = !action
    find('[data-act="cluck"]').disabled = !!run.noise || !!run.player.hidden
    find('[data-act="park"]').disabled = !run.frames.length || action === 'stay'
    text(find('[data-act="guide"]'), active ? t('暂停', 'Pause') : t('玩法', 'How to play'))
  }

  function checkTurn() {
    if (run.phase === 'ready' || run.phase === 'play') return
    chime(run.phase === 'won' ? [523, 659, 784, 1047] : [392, 294, 220])
    show('share')
  }

  function pauseFilm(paused) {
    film.paused = paused
    text(find('[data-act="pauseFilm"]'), paused ? t('播放', 'Play') : t('暂停', 'Pause'))
  }

  function command(action) {
    if (action === 'stop') return start()
    if (action === 'resume') return show('')
    if (action === 'watch') return watch(job, job.routes.length)
    if (action === 'previous') return watch(job.last, job.last.routes.length)
    if (action === 'pauseFilm') {
      if (film.tick === run.frames.length - 1) film.tick = 0
      return pauseFilm(!film.paused)
    }

    if (['undo', 'retry', 'guide'].includes(action)) return show(action)
    const move = { action, place, revision: job.revision }
    if (action === 'record') {
      move.route = heistRelay.encode(run.inputs)
      return send(move)
    }

    if (action === 'advance') return send(move)
    if (action === 'confirm') return send({ ...move, action: panel })
    if (!playing()) return
    field.focus({ preventScroll: true })
    game[action](run)
    checkTurn()
    hud()
  }

  root.onclick = event => {
    if (root.hasAttribute('aria-busy')) return
    const button = event.target.closest('button')
    if (button?.dataset.job) {
      place = button.dataset.job
      return start()
    }

    if (button?.dataset.route) return watch(job, Number(button.dataset.route))
    if (button?.dataset.act) return command(button.dataset.act)
    if (event.target !== field || !playing()) return
    const rect = field.getBoundingClientRect()
    const point = {
      x: Math.floor((event.clientX - rect.left) * 15 / rect.width),
      y: Math.floor((event.clientY - rect.top) * 11 / rect.height),
    }
    const tile = ranch() ? ranchHeist.destination(run, point) : point
    if (game.go(run, tile)) tap = tile
    else if (game.action(run) && heistGrid.distance(tile, run.player) < 1.1) command('use')
    hud()
  }

  root.onkeydown = event => {
    if (!playing() || event.altKey || event.ctrlKey || event.metaKey || root.hasAttribute('aria-busy')) return
    const action = shortcuts[event.code]
    if (!directions[event.code] && !action) return
    if (event.code === 'Space' && event.target !== field) return
    event.preventDefault()
    if (event.repeat) return

    if (action) {
      if (!find(`[data-act="${action}"]`).disabled) command(action)
      return
    }

    field.focus({ preventScroll: true })
    held.add(event.code)
    tap = null
  }
  root.onkeyup = event => held.delete(event.code)

  function step() {
    let x = 0
    let y = 0
    for (const key of held) {
      x += directions[key][0]
      y += directions[key][1]
    }

    const open = run.open
    game.step(run, x || y ? { x: Math.sign(x), y: Math.sign(y) } : null)
    if (run.phase === 'play' && tap && !run.player.left && !run.path.length) {
      const action = game.action(run)
      if (heistGrid.distance(tap, run.player) < .1 && ['grab', 'spill', 'hide', 'release'].includes(action)) game.use(run)
      tap = null
    }

    if (!open && run.open) chime([392, 659])
    if (run.player.shout) chime(ranch() ? [988, 1319] : [523, 784, 523])
    checkTurn()
  }

  function frame(ms) {
    const delta = last ? Math.max(0, Math.min(150, ms - last)) : 0
    last = ms
    if (!document.hidden && (playing() || (film && !film.paused))) {
      elapsed += delta
      while (elapsed >= 1000 / game.hz) {
        elapsed -= 1000 / game.hz
        if (film) {
          film.tick = Math.min(film.tick + 1, run.frames.length - 1)
          find('input').value = film.tick
          if (film.tick === run.frames.length - 1) pauseFilm(true)
        } else if (run.phase === 'play' || held.size) step()
      }

      if (run.phase !== 'ready') hud()
    }

    const tick = film?.tick ?? (run.phase === 'won' ? run.frames.length - 1 : null)
    heistView.draw(ctx, run, tick, motionPreference.matches ? 0 : sceneClock(ms))
  }

  let roster
  function update() {
    const members = JSON.stringify(session.api.members)
    const renamed = roster !== members
    roster = members
    if (job && current().revision === job.revision) {
      const other = ranch() ? 'bakery' : 'ranch'
      const tab = find(`[data-job="${other}"]`)
      text(tab.lastChild, places[other] + ' · ' + level(session.state?.[other]?.level ?? 1))
      if (renamed) {
        find('.fa-records').innerHTML = recordings()
        if (film) find('.fa-owner').innerHTML = name(film.id)
        hud()
      }

      return
    }

    const interrupted = (run?.phase === 'play' || panel === 'share') && !root.hasAttribute('aria-busy')
    start(interrupted ? 'changed' : '')
  }

  function blur() {
    held.clear()
    if (playing() && run.phase === 'play') show('guide')
    else if (film) pauseFilm(true)
  }

  window.addEventListener('blur', blur)
  return { update, frame, close: () => window.removeEventListener('blur', blur) }
}
