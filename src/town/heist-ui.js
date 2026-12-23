const heistUI = (() => {
  const game = heistGame, t = labelOf, box = $('heist')
  const actions = {
    grab: ['拿派', 'Grab pie'], spill: ['打翻牛奶', 'Spill milk'], hide: ['躲藏', 'Hide'],
    leave: ['出来', 'Come out'], stay: ['留守', 'Stay'], release: ['开栏', 'Open pen'],
  }
  const keys = {
    KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
    KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
  }
  const shortcuts = { KeyF: 'cluck', KeyR: 'rewind', Space: 'use' }
  const heldKeys = []
  const door = $('townHeist')
  heistCast.chicken(door.querySelector('canvas').getContext('2d'), 18, 22, 1, 0)
  const jobs = {}
  const title = place => place === 'ranch' ? t('牧场', 'Ranch') : t('面包房', 'Bakery')
  const levelName = level => t('第 ' + level + ' 关', 'Lv. ' + level)
  const { places, best, latest, canPlay } = heistProgress
  let h, field, ctx, stick, paused, replay, last, elapsed, direction, pointer, tap
  let notice = '', until = 0

  function clearInput() {
    direction = pointer = null
    heldKeys.length = 0
    box.querySelectorAll('.pressed').forEach(button => button.classList.remove('pressed'))
    if (stick) stick.firstElementChild.style.translate = ''
    last = 0
  }
  function message(text) {
    notice = text
    until = performance.now() + 1650
  }
  function ranchHint(a) {
    if (a === 'stay') return t('选择留守，让这只鸡下回继续踩住踏板。', 'Choose Stay to hold this switch next turn.')
    if (a === 'release') return t('打开围栏！冲出来的牛能撞晕狗。', 'Open the pen! Charging cows can topple dogs.')
    const posts = h.map.plates.filter(p => ranchHeist.posted(h, p)).length
    if (!posts) return t('点击一个金色踏板，再选择留守。', 'Tap a gold switch, then choose Stay.')
    if (posts === 1) return t('派这只鸡留守另一个金色踏板。', 'Send this chicken to the other gold switch.')
    const loose = h.cows.filter(c => c.free && !c.escaped && !c.leader)
    if (loose.some(c => ranchHeist.inRange(h.player, c)))
      return t('摇铃召唤附近的牛，小心狗也会来！', 'Ring the bell to call nearby cows. Dogs hear it too!')
    const others = h.cows.filter(c => !c.escaped && c.leader && c.leader !== h.player.id)
    const led = others.find(c => ranchHeist.inRange(h.player, c))
    if (led) return t('摇铃就能接替 ' + led.leader + ' 号鸡带牛。', 'Ring to take the lead from chicken ' + led.leader + '.')
    if (loose.length) return t('靠近落单的牛，等铃铛出现再摇铃。', 'Move closer to a stray until you see a bell.')
    if (h.open && others.length) return t('靠近蓝色数字下的牛，摇铃接手。', 'Get closer to the numbered cows and ring to take over.')
    if (h.open) return t('带牛群穿过绿色大门！', 'Lead the herd through the green gate!')
    if (h.cows.some(c => c.free)) return t('点击下一个牛栏，再摇铃。', 'Tap another pen, then ring again.')
    return t('点击牛栏放牛。冲出来的牛能撞晕狗！', 'Tap a pen. Charging cows can knock dogs over!')
  }
  function hint() {
    if (performance.now() < until) return notice
    const a = game.action(h)
    if (h.player.hidden) return t('你已藏好。移动即可出来。', 'Hidden in the hay. Move to come out.')
    if (h.place === 'ranch') return ranchHint(a)
    if (h.player.pie) return t('带着派回到绿色地窖口！', 'Get the pie back to the green hatch!')
    if (a === 'stay') return t('选择留守，让下一只鸡通过。', 'Choose Stay to hold the gate for your next chicken.')
    if (a === 'grab') return t('拿走草莓派，别让面包师抓到。', 'Grab the pie and outrun the baker.')
    if (a === 'spill') return t('打翻牛奶可以滑倒面包师。', 'Spill the milk to trip the baker.')
    if (!h.open && !h.records.some(r => r.stay))
      return t('点击金色踏板，打开通往厨房的门。', 'Tap the gold switch to open the kitchen gate.')
    if (h.player.x < 7 && !h.dog.stun)
      return t('鸣叫引开狗，让下一只鸡溜过去。', 'Cluck to lure the dog away for the next chicken.')
    return t('拿到草莓派，再回到地窖口。', 'Steal the strawberry pie and return to the hatch.')
  }
  function text(el, value) {
    if (el.textContent !== value) el.textContent = value
  }
  function disable(button, disabled) {
    // Disabling the focused button sends subsequent keystrokes outside the dialog.
    if (disabled && document.activeElement === button) field.focus({ preventScroll: true })
    button.disabled = disabled
  }
  function hud() {
    const tick = replay ?? h.tick
    const remaining = Math.ceil((game.limit - tick) / game.hz)
    const count = h.records.length + (['next', 'lost'].includes(h.phase) ? 0 : 1)
    text($('heistTime'), remaining + t('秒', 's'))
    $('heistTime').classList.toggle('urgent', remaining <= 5)
    text($('heistCount'), count + '/5')
    if (h.place === 'ranch') text($('heistRescued'), (replay == null ? h : h.frames[replay]).rescued + '/3')
    if (paused || replay != null || !['play', 'ready'].includes(h.phase)) return
    text($('heistHint'), hint())
    const a = game.action(h)
    text($('heistUse').lastElementChild, a ? t(...actions[a]) : t('互动', 'Use'))
    disable($('heistUse'), !a)
    disable($('heistCluck'), !!h.noise || !!h.player.hidden)
    const ready = h.phase === 'ready'
    text($('heistRewind').lastElementChild, ready ? t('撤销', 'Undo') : t('回溯', 'Rewind'))
    disable($('heistRewind'), ready ? !h.records.length : !h.frames.length || a === 'stay')
  }

  function button(id, zh, en) {
    return `<button data-heist="${id}">${t(zh, en)}</button>`
  }
  function help(ranch) {
    const objective = ranch
      ? t('带三头牛穿过绿色大门', 'Lead 3 cows through the green gate')
      : t('把草莓派带回绿色地窖口', 'Bring the pie back to the green hatch')
    const tactic = ranch
      ? t('两个踏板各留守一只鸡，打开三个牛栏。摇铃召唤牛，也会引来狗。让牛撞晕它们！',
          'Use Stay on both switches. Open 3 pens. Ring to call cows and lure dogs into their path!')
      : t('让一只鸡留守金色踏板。鸣叫引开狗，打翻牛奶滑倒面包师。',
          'Choose Stay on the gold switch. Cluck to lure the dog away. Spill milk to trip the baker.')
    return `<h3>${objective}</h3><p>${tactic}</p>
      <p>${t('五只鸡，每只 30 秒。回溯可提前结束本轮。之前的小鸡会重复动作。',
        '5 chickens, 30s each. Rewind ends a turn early. Past chickens repeat their moves.')}</p>
      <p>${t('点击画面、拖动摇杆或用 WASD / 方向键移动。', 'Tap, drag the stick or use WASD or arrows.')}</p>
      <footer>
        <span role="img" aria-label="${t('用 1–3 只鸡通关得三星，4 只得两星，5 只得一星。', 'Win with up to 3 chickens for 3 stars, 4 for 2, or 5 for 1.')}">
          ${t('1–3 只鸡', '1–3 chickens')} <b>★★★</b> 4 <b>★★</b> 5 <b>★</b>
        </span>
        ${paused === 'intro' ? button('start', '开始', 'Start') : button('resume', '继续', 'Continue')}
      </footer>`
  }
  function sheet() {
    const ranch = h.place === 'ranch'
    if (paused) return help(ranch)
    if (replay != null) return ''
    const undo = button('undo', '撤销上一只', 'Undo last chicken')
    const cause = {
      stay: t('分身就位', 'Helper ready'), dog: t('被狗抓住了！', 'Caught by the dog!'),
      baker: t('被面包师抓住了！', 'Caught by the baker!'), timeout: t('时间到！', 'Time’s up!'),
    }
    if (h.phase === 'next') {
      const note = h.reason === 'stay' ? t('这只鸡会重复路线，并留在原地。', 'This chicken will repeat its route and stay at the end.') :
        ranch ? t('这只鸡会再次开栏、摇铃。趁狗被引开时带牛逃跑！', 'This chicken will repeat its moves, even opening pens and ringing the bell. Use the distraction!') :
        h.reason === 'baker' ? t('试试先打翻牛奶，让面包师滑倒。', 'Try spilling the milk before you take the pie.') :
          t('这只鸡会重复刚才的动作。趁它引开守卫时溜过去！', 'That chicken will repeat its moves. Slip past while it distracts the guards!')
      return `<h3>${cause[h.reason]}</h3><p>${note}</p>
        <footer>${button('next', '下一只鸡', 'Next chicken')}${undo}</footer>`
    }
    if (!['lost', 'won'].includes(h.phase)) return ''
    const won = h.phase === 'won', n = h.records.length + 1
    let headline, story
    if (ranch) {
      headline = won ? t('三头牛连夜出逃！', 'Three cows on the loose!') : t('牧场封锁大门！', 'Ranch goes into lockdown!')
      story = won ? t('两只看门狗拒绝解释背上的蹄印。', 'Both dogs decline to comment on the hoofprints on their backs.') :
        t('五只鸡接受问询。奶牛们一致保持沉默。', 'Five chickens questioned. The cows refuse to talk.')
    } else {
      headline = won ? t('草莓派离奇失踪！', 'Pie vanishes in midnight raid!') :
        t('面包房保住了派！', 'Bakery foils five chickens!')
      story = won ? (h.baker.slipped ?
        t('面包师坚称，打败他的只是一桶牛奶。', 'The baker insists he was outsmarted by a bucket of milk.') :
        t('现场发现 ' + n + ' 只鸡。看门狗已被安排休假。', n + ' chickens spotted. Guard dog placed on leave.')) :
        t('草莓派安然无恙。看门狗将获加餐。', 'The pie is safe. The guard dog gets a second breakfast.')
    }
    return `${won ? heistView.stars(h.stars) : ''}
      <article><b>${t('风铃日报', 'The Windbell Times')}</b><h3>${headline}</h3><p>${story}</p>
        ${won ? `<strong>${adventureLoot.describe(h.farmReward)}</strong>` : ''}
        ${won && h.farmReward?.first ? `<p>${adventureLoot.repeatStatus()}</p>` : ''}</article>
      <footer>
        ${won ? (canPlay(h.place, h.map.level + 1) ? button('advance', '下一关', 'Next level') : '') : undo}
        ${button('retry', '再来一次', 'Rematch')}${won ? button('watch', '观看回放', 'Watch replay') : ''}${button('levels', '关卡', 'Levels')}
      </footer>`
  }
  function show() {
    clearInput()
    elapsed = 0
    if (h.phase === 'won') heistProgress.win(h)
    text($('heistLevel'), levelName(h.map.level))
    const panel = $('heistSheet')
    panel.innerHTML = sheet()
    panel.hidden = !panel.innerHTML
    $('heistHelp').hidden = !!paused || replay != null || !['ready', 'play'].includes(h.phase)
    $('heistControls').hidden = !panel.hidden || replay != null
    $('heistFilm').hidden = replay == null
    field.inert = !panel.hidden || replay != null
    hud()
    if (box.open) (panel.querySelector('button') || (replay != null ? $('heistStop') : field)).focus({ preventScroll: true })
  }
  function command(id) {
    if (id === 'audio') return toggleSound()
    if (id === 'jobs') return picker()
    if (id === 'levels') return roadmap(h.place, h.map.level)
    if (id === 'close') return box.close()
    if (id === 'help') paused = 'help'
    else if (id === 'resume' || id === 'start') paused = false
    else if (id === 'watch') replay = 0
    else if (id === 'stop') replay = null
    else if (id === 'retry') h = game.start(h.map.level, h.place)
    else if (id === 'advance' && h.phase === 'won') return open(h.place, h.map.level + 1)
    else if (id === 'undo') game.undo(h)
    else if (id === 'next') game.next(h)
    else {
      if (paused || replay != null || !['ready', 'play'].includes(h.phase)) return
      const phase = h.phase
      if (id === 'use') game.use(h)
      if (id === 'cluck') game.cluck(h)
      if (id === 'rewind') {
        if (h.phase === 'ready') game.undo(h)
        else game.park(h)
      }
      // Calling on the first frame starts the clock without cancelling a held direction.
      if (id !== 'rewind' && (phase === h.phase || h.phase === 'play')) return hud()
    }
    until = 0
    if (id !== 'help' && id !== 'resume') tap = null
    show()
  }

  function takeControl() {
    if (!tap) return
    game.cancelWalk(h)
    tap = null
  }
  function steerKeys() {
    if (pointer != null) return
    const down = (axis, sign) => heldKeys.some(code => keys[code][axis] === sign)
    const x = down(0, 1) - down(0, -1), y = down(1, 1) - down(1, -1)
    direction = x || y ? { x, y } : null
    const offset = x && y ? 32 * Math.SQRT1_2 : 32
    stick.firstElementChild.style.translate = direction ? x * offset + '% ' + y * offset + '%' : ''
  }
  function steer(e) {
    const rect = stick.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2, y = e.clientY - rect.top - rect.height / 2
    const length = Math.hypot(x, y)
    const scale = Math.min(1, rect.width * .26 / length)
    stick.firstElementChild.style.translate = x * scale + 'px ' + y * scale + 'px'
    // The cap follows the thumb freely. Split the circle into eight equal sectors.
    const threshold = length * Math.sin(Math.PI / 8)
    direction = length < 6 ? null : {
      x: Math.abs(x) < threshold ? 0 : Math.sign(x),
      y: Math.abs(y) < threshold ? 0 : Math.sign(y),
    }
  }
  function controls() {
    stick.onpointerdown = e => {
      if (e.button || pointer != null) return
      e.preventDefault()
      field.focus({ preventScroll: true })
      pointer = e.pointerId
      stick.setPointerCapture(e.pointerId)
      takeControl()
      steer(e)
    }
    stick.onpointermove = e => { if (pointer === e.pointerId) steer(e) }
    stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = e => {
      if (pointer !== e.pointerId) return
      pointer = null
      steerKeys()
    }
    // A second thumb doesn't produce a click while the first one is dragging the pad.
    $('heistButtons').onpointerdown = e => {
      if (e.pointerType !== 'touch' || e.isPrimary) return
      const button = e.target.closest('button:enabled')
      if (!button) return
      e.preventDefault()
      command(button.dataset.heist)
    }
    field.onclick = e => {
      const rect = field.getBoundingClientRect()
      const point = { x: Math.floor((e.clientX - rect.left) * 15 / rect.width),
        y: Math.floor((e.clientY - rect.top) * 11 / rect.height) }
      const tile = h.place === 'ranch' ? ranchHeist.destination(h, point) : point
      until = 0
      if (game.go(h, tile)) tap = tile
      else if (game.action(h) && Math.hypot(tile.x - h.player.x, tile.y - h.player.y) < 1.1) command('use')
      else if (h.place === 'bakery' && !h.open && tile.x >= 7) message(t('需要一只鸡留在金色踏板上。', 'Leave a chicken on the gold switch first.'))
    }
    box.onkeydown = e => {
      if (e.key === 'Escape' && (paused || replay != null)) {
        e.preventDefault()
        return command(paused === 'intro' ? 'levels' : paused ? 'resume' : 'stop')
      }
      if (paused || replay != null || !['ready', 'play'].includes(h.phase) || e.altKey || e.ctrlKey || e.metaKey) return
      const move = keys[e.code]
      const id = shortcuts[e.code]
      if (!move && !id || (e.code === 'Space' && e.target.tagName === 'BUTTON')) return
      e.preventDefault()
      if (e.repeat) return
      if (id) {
        const button = box.querySelector('[data-heist="' + id + '"]')
        if (!button.disabled) {
          button.classList.add('pressed')
          command(id)
        }
      }
      else {
        takeControl()
        heldKeys.push(e.code)
        steerKeys()
      }
    }
    box.onkeyup = e => {
      const index = heldKeys.indexOf(e.code)
      if (index >= 0) {
        heldKeys.splice(index, 1)
        steerKeys()
      }
      const id = shortcuts[e.code]
      if (id) box.querySelector('[data-heist="' + id + '"]').classList.remove('pressed')
    }
  }

  function closeButton() {
    return `<button id="heistClose" data-heist="close" aria-label="${t('关闭', 'Close')}">×</button>`
  }
  function leaveRun() {
    heistMusic.pause()
    if (h && h.phase !== 'won' && (h.tick || h.records.length || h.phase === 'play')) jobs[h.place] = { h, tap }
    clearInput()
    h = field = ctx = stick = null
    box.onkeydown = box.onkeyup = null
  }
  function picker() {
    leaveRun()
    box.innerHTML = `<header><h2 id="heistTitle">${t('农场大盗', 'The Great Farm Heist')}</h2>${closeButton()}</header>
      <div id="heistPicker">${places.map(place =>
        `<button data-job="${place}"><canvas width="160" height="100" aria-hidden="true"></canvas>
          ${title(place)} <small>${levelName(latest(place))}</small></button>`
      ).join('')}</div>`
    for (const btn of box.querySelectorAll('[data-job]')) heistView.preview(btn.firstElementChild, btn.dataset.job)
    if (!box.open) box.showModal()
    box.querySelector('[data-job]').focus({ preventScroll: true })
  }
  function roadmap(place, focus = latest(place)) {
    leaveRun()
    const saved = jobs[place]
    box.innerHTML = `<header>
      <button data-heist="jobs" aria-label="${t('选择行动', 'Choose heist')}">‹</button>
      <h2 id="heistTitle">${title(place)}${t('关卡', ' levels')}</h2>
      ${saved ? `<button id="heistResume">${t('继续', 'Resume')} ${levelName(saved.h.map.level)}</button>` : ''}
      ${closeButton()}</header><div id="heistMap"></div>`
    if (saved) $('heistResume').onclick = () => open(place, saved.h.map.level, saved)
    box.onkeydown = e => {
      if (e.key === 'Escape') {
        e.preventDefault()
        picker()
      }
    }
    heistLevelMap($('heistMap'), place, focus, keys, level => open(place, level))
  }
  function control(id, command, key, label = '') {
    return `<button id="${id}" data-heist="${command}" aria-keyshortcuts="${key}">
      <kbd aria-hidden="true">${key === 'Space' ? t('空格', 'Space') : key}</kbd><span>${label}</span></button>`
  }
  function open(place, level, saved) {
    if (!canPlay(place, level)) return
    silenceTones()
    const ranch = place === 'ranch'
    // Only the explicit Resume action restores a run. Picking any stop starts fresh.
    delete jobs[place]
    h = saved?.h || game.start(level, place)
    tap = saved?.tap
    until = 0
    if (!saved && adventureLoot.levelClaimed(place, level)) {
      message(t('本关今日交付券已领。试试其他关卡。', 'Pass already earned here today. Try another level.'))
    }
    paused = !saved && !best[place] && level === 1 ? 'intro' : false
    replay = null
    box.innerHTML = `<header id="heistHud">
      <div>
        <button data-heist="levels" aria-label="${t('关卡地图', 'Level map')}">‹</button>
        <h2 id="heistTitle">${title(place)} <small id="heistLevel"></small></h2>
        <button id="heistAudio" class="sq" data-heist="audio" aria-label="${t('音乐与音效', 'Music and sound effects')}"></button>
      </div>
      <b id="heistTime" role="timer" aria-label="${t('剩余时间', 'Time left')}"></b>
      <div>
        <div id="heistTallies">
          <span><canvas width="36" height="36" role="img" aria-label="${t('小鸡', 'Chicken')}"></canvas><b id="heistCount"></b></span>
          ${ranch ? `<span><canvas width="44" height="36" role="img" aria-label="${t('获救的牛', 'Cows rescued')}"></canvas><b id="heistRescued"></b></span>` : ''}
        </div>
        <button id="heistHelp" data-heist="help" aria-label="${t('玩法', 'How to play')}">?</button>
        ${closeButton()}
      </div></header>
      <div id="heistRoom">
        <canvas id="heistField" width="480" height="352" tabindex="0" aria-label="${title(place)}" aria-describedby="heistHint"></canvas>
      </div>
      <section id="heistSheet" hidden></section>
      <footer id="heistControls">
        <div id="heistStick" aria-hidden="true"><i></i><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div>
        <p id="heistHint" role="status"></p>
        <div id="heistButtons">
          ${control('heistRewind', 'rewind', 'R')}
          ${control('heistCluck', 'cluck', 'F', ranch ? t('摇铃', 'Bell') : t('鸣叫', 'Cluck'))}
          ${control('heistUse', 'use', 'Space')}
        </div>
      </footer>
      <footer id="heistFilm" hidden>${t('回放', 'Replay')}<progress max="${game.limit}"></progress>
        <button id="heistStop" data-heist="stop">${t('结束回放', 'End replay')}</button></footer>`
    heistCast.chicken(box.querySelector('header canvas').getContext('2d'), 18, 22, 1, 0)
    if (ranch) heistRanchArt.cow($('heistRescued').previousElementSibling.getContext('2d'), 22, 21, 0, 1, 0)
    field = $('heistField')
    ctx = field.getContext('2d')
    stick = $('heistStick')
    soundUI()
    controls()
    show()
  }
  function tick() {
    const wasOpen = h.open, slipping = h.baker?.slipped, phase = h.phase, rescued = h.rescued
    if (direction) tap = null
    game.step(h, direction)
    if (tap && !h.player.left && !h.path.length && tap.x === h.player.x && tap.y === h.player.y) {
      if (['grab', 'spill', 'hide', 'release'].includes(game.action(h))) game.use(h)
      tap = null
    }
    if (h.player.shout) chime(h.place === 'ranch' ? [988, 1319] : [523, 784, 523])
    if (h.cows?.some(c => c.openAt === h.tick - 1)) {
      ding(180, .035, .12)
      ding(135, .035, .14, .1)
    }
    if (!wasOpen && h.open) chime([392, 659])
    if (!slipping && h.baker?.slipped) chime([784, 523, 330])
    if (h.dogs?.some(d => d.tumbled === h.tick - 1)) chime([294, 196, 147])
    if (rescued < h.rescued && h.phase === 'play') chime([659, 988])
    if (h.phase !== phase && h.phase !== 'play') {
      if (h.phase === 'won') chime([523, 659, 784, 1047])
      else chime([392, 294, 220])
      show()
    }
  }
  function frame(ms) {
    if (!box.open) return false
    if (!h) return true
    const delta = last ? Math.min(.15, (ms - last) / 1000) : 0
    last = ms
    if (!paused && !document.hidden && !globalThis.farmCloud?.paused) {
      elapsed += delta
      while (elapsed >= 1 / game.hz) {
        elapsed -= 1 / game.hz
        if (replay != null) {
          replay++
          if (replay >= h.frames.length) command('stop')
          else box.querySelector('progress').value = replay / h.frames.length * game.limit
        } else if (h.phase === 'play' || h.phase === 'ready') tick()
      }
      hud()
    }
    if (paused !== 'help' && (replay != null || h.phase === 'play' || h.phase === 'ready')) {
      heistMusic.play(h.place, (game.limit - (replay ?? h.tick)) / game.hz)
    } else heistMusic.pause()
    heistView.draw(ctx, h, replay, ms / 1000)
    return true
  }
  box.onclick = e => {
    const btn = e.target.closest('[data-job], [data-heist]')
    if (btn?.dataset.job) roadmap(btn.dataset.job)
    else if (btn) {
      if (e.detail && (btn.closest('#heistButtons') || btn.id === 'heistAudio')) field.focus({ preventScroll: true })
      command(btn.dataset.heist)
    }
  }
  door.onclick = picker
  box.onclose = clearInput
  window.addEventListener('blur', clearInput)
  document.addEventListener('visibilitychange', clearInput)
  return { frame, picker }
})()
