const fifthFishing = (() => {
  const t = labelOf
  const rules = fifthFishingRules
  const art = fifthFishingArt
  const { shoals } = fifthCatalog
  const { name, icon, paint } = fifthUI
  const roles = ['helm', 'rod']
  const arrows = { left: '←', right: '→', up: '↑', down: '↓' }
  const helm = direction => direction === 'left' || direction === 'right'
  const places = [
    ['睡莲湾', 'Lotus Inlet'], ['晚霞礁', 'Sunset Reef'],
    ['风暴海峡', 'Storm Strait'], ['极光海', 'Aurora Sea'],
  ]
  const roleName = role => role === 'helm' ? t('船长', 'Captain') : t('钓手', 'Angler')
  const species = index => t(...shoals[index].name)
  let active

  function station(role) {
    const captain = role === 'helm'
    const keys = captain ? ['left', 'right'] : ['up', 'down']
    const directions = t({ left: '左', right: '右', up: '上', down: '下' },
      { left: 'Left', right: 'Right', up: 'Up', down: 'Down' })
    const pad = keys.map(direction => `<button class="fiBtn" data-swim="${direction}"
      aria-label="${directions[direction]}">${arrows[direction]}</button>`).join('')
    return `<div class="ffStation" data-station="${role}">
      <div class="ffRole"><b>${roleName(role)}</b><bdi></bdi></div>
      <div class="ffScore" hidden><progress aria-label="${roleName(role)}"></progress><span></span></div>
      <div class="ffPad">${pad}</div>
      <button class="fiBtn fiMain ffStart" data-swim="${role}" hidden></button>
      ${captain ? '' : `<button class="fiBtn fiMain ffHold" data-swim="hold" hidden>${t('按住收线', 'Hold to reel')}</button>`}
    </div>`
  }

  function play(root, api) {
    root.innerHTML = `<div class="ffHeader"><b></b><div class="ffRoute"></div></div>
      <canvas class="ffWater" tabindex="0" width="${art.width}" height="${art.height}"
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Space" aria-describedby="ffHint"></canvas>
      <div class="ffDeck">
        <div class="ffTitle"><strong></strong><span></span></div>
        <p class="ffPrompt" id="ffHint" role="status"></p>
        <div class="ffStations">${roles.map(station).join('')}</div>
        <div class="ffActions">
          <button class="fiBtn ffSwitch" data-swim="switch"></button>
          <button class="fiBtn fiMain ffGo" data-swim="go"></button>
        </div>
      </div>`
    const find = query => root.querySelector(query)
    const canvas = find('.ffWater')
    const g = canvas.getContext('2d')
    const prompt = find('.ffPrompt')
    const go = find('.ffGo')
    const swap = find('.ffSwitch')
    const hold = find('.ffHold')
    const pads = {}
    for (const role of roles) {
      const panel = find(`[data-station="${role}"]`)
      pads[role] = {
        panel, actor: panel.querySelector('bdi'), pad: panel.querySelector('.ffPad'),
        start: panel.querySelector('.ffStart'), score: panel.querySelector('.ffScore'),
        progress: panel.querySelector('progress'), count: panel.querySelector('.ffScore span'),
      }
    }

    let trip, phase, key, wave, run
    let assigned, cover, suggested
    let previous, changedAt, previousLane, steeredAt
    let lastDraw = -1000
    let lastGate = 0
    let ready = false

    function text(el, value) {
      if (el.textContent !== value) el.textContent = value
    }

    function route(fish) {
      text(find('.ffHeader b'), t(...places[fish]))
      const chart = find('.ffRoute')
      const records = rules.records(api.game)
      chart.replaceChildren()
      for (const [i, info] of shoals.entries()) {
        const badge = document.createElement('canvas')
        badge.width = 64
        badge.height = 42
        const record = records[i]
        badge.title = species(i) + (record ? ' · ' + record.toFixed(2) + ' kg' : '')
        badge.setAttribute('aria-label', badge.title)
        badge.className = i === fish ? 'ffHere' : record ? '' : 'ffLater'
        chart.append(badge)
        drawOceanFish(badge.getContext('2d'), info.sprite, 32, 22, 52)
      }
    }

    function describe() {
      const tile = n => String.fromCharCode(65 + n % rules.columns) + (1 + Math.floor(n / rules.columns))
      const description = [species(trip?.fish ?? 0)]
      if (phase === 'reef') {
        const { position, goal, floats, rocks } = trip.board
        description.push(t('鱼 ', 'Fish ') + tile(position), t('网 ', 'Net ') + tile(goal),
          t('金浮标 ', 'Floats ') + floats.map(tile).join(', '), t('岩石 ', 'Rocks ') + rocks.map(tile).join(', '))
      } else if (phase === 'survey' || phase === 'chase') {
        description.push(t('浮标 ', 'Lure ') + tile(rules.cell(trip)))
        if (phase === 'survey' && trip.readings.length) {
          description.push(t('可能的位置 ', 'Possible spots ') + rules.candidates(trip.readings).map(tile).join(', '))
        }
      } else if (phase === 'fight') {
        description.push(t('方向键掌舵。按住空格收线。', 'Steer with the arrow keys. Hold Space to reel.'))
      }
      canvas.setAttribute('aria-label', description.join(' · '))
    }

    function objective() {
      const fish = trip?.fish ?? 0
      const water = rules.waters[fish]
      const title = find('.ffTitle strong')
      const subtitle = find('.ffTitle span')
      text(title, species(fish))
      text(subtitle, '')
      if (phase === 'welcome') {
        text(subtitle, t('四片水域', '4 waters'))
        text(prompt, t('一起掌舵、探鱼、收线，去极光海寻找星海龙鱼。每一步都会保存。',
          'Share the helm and rod on a hunt for the astral dragonfish. Each stage saves as you go.'))
        text(go, t('出发', 'Cast off'))
      } else if (phase === 'landed') {
        text(subtitle, trip.weight.toFixed(2) + ' kg' + (trip.best ? t(' · 新纪录', ' · Record') : ''))
        const bonus = trip.sync ? ` · ${t('默契', 'In sync')} ×${trip.sync}` : ''
        prompt.innerHTML = icon('iceLotus') + name('iceLotus') + ' +' + trip.reward +
          ' · ' + icon('timber') + name('timber') + ' +1' + bonus
        paint(prompt)
        text(go, fish === 3 ? t('再探四海', 'Sail again') : t('下一站 · ', 'Sail to ') + t(...places[fish + 1]))
      } else if (phase === 'survey') {
        const clues = trip.readings
        text(subtitle, t('声呐探鱼', 'Sonar'))
        if (clues.length === 0) {
          text(prompt, t('先探测。数字表示鱼离浮标几格。船长左右掌舵，钓手调整深度。',
            'Ping to measure distance in squares. Steer left or right and raise or lower the lure.'))
        } else {
          const count = rules.candidates(clues).length
          text(prompt, t('金圈是可能的位置。把浮标移到金圈里再探测。剩余 ',
            'Move the lure to a gold ring and ping again. Possible spots · ') + count)
        }
        text(go, t('探测', 'Ping'))
      } else if (phase === 'chase') {
        text(subtitle, t('引鱼 ', 'Bites ') + trip.leg + '/' + water.hooks)
        text(prompt, t('金圈指向鱼的下一站。提前移动浮标，白圈变绿时提竿。',
          'The gold ring marks the next stop. Aim ahead and hook when the white ring turns green.'))
      } else if (phase === 'fight') {
        text(title, t('遛鱼', 'Fight the current'))
        const sync = trip.sync ? ' · +' + (trip.sync * 0.25).toFixed(2) + ' kg' : ''
        text(subtitle, t('第 ', 'Wave ') + (trip.leg + 1) + '/' + water.waves + sync)
        if (trip.cleared.helm) {
          text(prompt, t('船身稳住了，绿区变宽了！按住收线，松手放线。',
            'The captain steadied the boat. The green zone is wider. Hold and release to reel.'))
        } else if (trip.cleared.rod) {
          text(prompt, t('鱼线稳住了！船长现在可以错过两道金门。',
            'The angler secured the line. The captain can now miss two gates.'))
        } else {
          text(prompt, t('船长穿过金门。钓手按住收线，松手放线，让浮标留在绿区。一起开始可加重。',
            'Steer through the gold gates. Hold and release to keep tension in green. Start together for extra weight.'))
        }
      } else {
        const total = fish < 2 ? 1 : 2
        text(title, t('引鱼入网', 'Into the net'))
        text(subtitle, t('礁石 ', 'Reef ') + (trip.leg + 1) + '/' + total)
        text(prompt, trip.board.floats.length ? t('鱼会一直游到岩石或边缘。经过所有金浮标，再停在网中。',
          'Slide to a rock or edge. Brush every gold float, then stop in the net.') :
          t('所有浮标已收集！让鱼停在绿色渔网中。', 'All floats collected! Stop inside the green net.'))
        text(go, t('提示一步', 'Hint'))
      }
    }

    function stationNames() {
      const crew = api.members.filter(p => p.id === api.me || api.crew?.includes(p.id))
      // With three or four pals, pass the two stations around the boat.
      const offset = crew.length > 2 ? (trip.round - 1 + trip.leg) * 2 % crew.length : 0
      const pair = [crew[offset], crew[(offset + 1) % crew.length]]
      assigned = crew.length > 1 ? roles[pair.findIndex(p => p.id === api.me)] || 'reserve' : null
      if (!assigned) cover = false
      swap.hidden = !assigned
      swap.setAttribute('aria-pressed', String(!!cover))
      text(swap, cover ? t('结束代班', 'Stop covering') : t('代班', 'Cover both'))

      for (const [i, role] of roles.entries()) {
        const actor = trip.cleared?.[role]?.id || trip.starts?.[role]?.id || (assigned ? pair[i].id : trip[role])
        const member = api.members.find(p => p.id === actor)
        text(pads[role].actor, actor === api.me ? t('你', 'You') : member?.name || '')
        pads[role].panel.classList.toggle('ffMine', role === assigned)
      }
    }

    function permitted(role) {
      return !assigned || assigned === role || cover
    }

    function step(direction) {
      if (phase === 'reef') {
        if (!rules.slide(trip.board, direction)) return null
        return { action: 'slide', turn: trip.turn, direction }
      }
      const horizontal = helm(direction)
      const from = horizontal ? trip.lane : trip.depth
      const to = from + (direction === 'up' || direction === 'left' ? -1 : 1)
      if (to < 0 || to >= (horizontal ? rules.columns : rules.rows)) return null
      return { action: horizontal ? 'steer' : 'lower', from, to }
    }

    function controls() {
      const finished = phase === 'landed' || phase === 'welcome'
      find('.ffStations').hidden = finished
      swap.hidden = true
      go.hidden = phase === 'fight'
      go.disabled = false
      go.classList.toggle('fiMain', phase !== 'reef')
      if (phase !== 'fight') hold.hidden = true
      if (finished) return

      stationNames()
      if (phase === 'survey') go.disabled = trip.readings.some(ping => ping.cell === rules.cell(trip))
      for (const role of roles) {
        const { score, start, pad } = pads[role]
        score.hidden = phase !== 'fight'
        if (phase !== 'fight') {
          start.hidden = true
          pad.hidden = false
        }

        for (const button of pad.children) {
          const direction = button.dataset.swim
          button.disabled = phase !== 'fight' && (!permitted(role) || !step(direction))
          button.classList.toggle('fiOn', direction === suggested)
        }
      }
    }

    function update() {
      const latest = api.game.fishing
      const next = latest ? latest.weight ? 'landed' : latest.phase : 'welcome'
      if (!next) return open(root.parentNode, 'fishing', api)
      const stage = [latest?.round, next, latest?.leg].join('/')
      const changed = key !== stage
      if (changed) {
        if (key) chime(next === 'landed' ? [392, 523, 659, 784, 1047] : [523, 784])
        if (phase !== next) cover = false
        run = null
        key = stage
        root.dataset.phase = next
      }
      wave = next === 'fight' ? rules.wave(latest) : null
      if (changed || latest?.lane !== trip?.lane) {
        previousLane = changed ? latest?.lane : trip?.lane
        steeredAt = performance.now()
      }
      if (changed || latest?.turn !== trip?.turn) {
        previous = changed ? latest?.board?.position : trip?.board?.position
        changedAt = performance.now()
        suggested = null
      }
      if (run && (latest.cleared[run.role] || latest.starts[run.role]?.at !== run.at)) run = null
      trip = latest
      phase = next
      if (changed) route(latest?.fish ?? 0)
      objective()
      describe()
      controls()
      lastDraw = -1000
      frame(performance.now())
      if (changed && !root.contains(document.activeElement)) canvas.focus({ preventScroll: true })
    }

    function send(move) {
      return api.send({
        type: 'fishing', round: trip?.round ?? 0, phase: trip?.phase, leg: trip?.leg, ...move,
      })
    }

    async function launch(role) {
      if (run?.status === 'retry' && run.role === role) return submit(run)
      if (!permitted(role) || pads[role].start.disabled || run && run.status !== 'failed') return
      if (!await send({ action: 'ready', role })) return
      const attempt = trip.starts?.[role]
      if (attempt?.id !== api.me || trip.cleared[role]) return
      run = { at: attempt.at, role, inputs: [], status: 'running' }
      lastGate = 0
      ding(523)
      canvas.focus({ preventScroll: true })
    }

    async function submit(attempt) {
      attempt.status = 'sending'
      const { at, role, inputs } = attempt
      if (!await send({ action: 'burst', at, role, inputs })) attempt.status = 'retry'
    }

    function input(role, value) {
      if (run?.role !== role || run.status !== 'running') return
      const tick = Math.floor((gameTime() - run.at) / rules.tickMs)
      if (tick < 0 || tick >= wave.duration) return
      const last = run.inputs.at(-1)
      if (role === 'rod' && (last?.[1] ?? 0) === value) return
      if (last?.[0] === tick) last[1] = value
      else if (run.inputs.length < 96) run.inputs.push([tick, value])
    }

    function primary() {
      if (phase === 'landed' || phase === 'welcome') return send({ action: 'depart' })
      if (phase === 'survey' && !go.disabled) {
        ding(784)
        return send({ action: 'ping', cell: rules.cell(trip) })
      }
      if (phase === 'chase') {
        const at = gameTime()
        if (rules.swim(trip, at).ready) return send({ action: 'hook', at, cell: rules.cell(trip) })
      }
      if (phase === 'reef') {
        suggested = rules.hint(trip.board)
        controls()
        text(go, t('提示 ', 'Hint ') + arrows[suggested])
      }
    }

    function action(code) {
      if (code === 'switch') {
        cover = !cover
        return controls()
      }
      if (phase === 'fight' && (code === 'left' || code === 'right')) {
        return input('helm', code === 'left' ? -1 : 1)
      }
      if (api.busy) return
      if (code === 'go') return primary()
      if (roles.includes(code)) return launch(code)
      if (!Object.hasOwn(arrows, code) || !permitted(helm(code) ? 'helm' : 'rod')) return
      if (!['survey', 'chase', 'reef'].includes(phase)) return
      const move = step(code)
      if (move) send(move)
    }

    function tap(event) {
      if (api.busy || !['survey', 'chase', 'reef'].includes(phase)) return
      const box = canvas.getBoundingClientRect()
      const x = Math.floor((event.clientX - box.left) * rules.columns / box.width)
      const y = Math.floor(((event.clientY - box.top) * art.height / box.height - art.surface) / 50)
      if (phase === 'reef') {
        const dx = x - trip.board.position % rules.columns
        const dy = y - Math.floor(trip.board.position / rules.columns)
        if (dx && !dy) action(dx < 0 ? 'left' : 'right')
        if (!dx && dy) action(dy < 0 ? 'up' : 'down')
      } else if (x === trip.lane && y === trip.depth) {
        primary()
      } else if (x !== trip.lane && permitted('helm')) {
        send({ action: 'steer', from: trip.lane, to: x })
      } else if (y >= 0 && y !== trip.depth && permitted('rod')) {
        send({ action: 'lower', from: trip.depth, to: y })
      }
    }

    function fight(now) {
      const result = {}
      const duration = wave.duration * rules.tickMs
      let running = false
      for (const role of roles) {
        const { score, start, pad, progress, count } = pads[role]
        const own = run?.role === role
        const elapsed = own ? now - run.at : 0
        const tick = Math.max(0, Math.floor(elapsed / rules.tickMs))
        const state = rules.run(wave, role, own ? run.inputs : [], tick)
        result[role] = state
        if (own && run.status === 'running') {
          if (state.done) {
            if (!state.won) {
              run.status = 'failed'
              ding(294)
            } else if (!api.busy) submit(run)
          } else if (role === 'helm' && Math.floor(tick / wave.ticks) !== lastGate) {
            ding(state.passed ? 784 : 294)
            lastGate = Math.floor(tick / wave.ticks)
          }
        }

        const cleared = !!trip.cleared[role]
        const other = trip.starts[role]
        const remote = other && other.id !== api.me && other.at + duration > now
        const active = own && run.status === 'running' && elapsed >= 0
        const captain = role === 'helm'
        state.playing = active
        running ||= !!active
        pad.hidden = !active || !captain
        if (!captain) hold.hidden = !active
        start.hidden = !!active
        start.disabled = cleared || !permitted(role) || !!remote ||
          (run && run.status !== 'failed' && !(own && run.status === 'retry'))

        let label = captain ? t('准备掌舵', 'Take helm') : t('准备收线', 'Reel in')
        if (cleared) label = t('完成 ✓', 'Clear ✓')
        else if (remote) label = Math.ceil((other.at + duration - now) / 1000) + 's'
        else if (own) {
          if (run.status === 'failed') label = t('再试', 'Retry')
          else if (run.status === 'retry') label = t('重新保存', 'Save again')
          else if (run.status === 'sending') label = t('保存中…', 'Saving…')
          else if (elapsed < 0) label = Math.ceil(-elapsed / 1000) + '…'
        }
        text(start, label)
        score.hidden = cleared
        progress.max = remote ? duration : state.needed
        progress.value = remote ? Math.max(0, now - other.at) : state.hit
        const status = remote ? t('进行中', 'Playing') : captain ? Math.min(state.hit, state.needed) + '/' + state.needed :
          Math.min(100, Math.floor(state.hit * 100 / state.needed)) + '%'
        text(count, status)
      }

      if (running) {
        const left = Math.ceil((duration + run.at - now) / 1000)
        let task = t('按住向右，松手向左，保持在绿区', 'Hold to move right. Release to drift left. Stay in green')
        if (run.role === 'helm') {
          task = trip.fish < 2 ? t('跟随金门左右移动', 'Steer into each gold gate') :
            t('穿过金门。蓝箭头会把船冲向一侧', 'Steer into gold gates. Blue arrows push the boat sideways')
        }

        text(prompt, task + ' · ' + left + 's')
      } else if (run?.status === 'failed') {
        text(prompt, t('再试本次遛鱼。队友的进度已保留。', 'Try this wave again. Your pal keeps their progress.'))
      }

      return result
    }

    function frame(ms) {
      if (ms - lastDraw < (reduce ? 68 : 32)) return
      lastDraw = ms
      const now = gameTime()
      const reduced = motionPreference.matches
      const view = {
        now, reduced, previous, wave, time: reduced ? 0 : sceneClock(ms),
        progress: reduced ? 1 : Math.min(1, (ms - changedAt) / 320),
        previousLane, steering: reduced ? 1 : Math.min(1, (ms - steeredAt) / 200),
      }
      if (phase === 'chase') {
        const contact = rules.swim(trip, now).ready
        if (contact && !ready) ding(988)
        ready = contact
        go.disabled = !contact
        text(go, contact ? t('提竿！', 'Hook!') : t('瞄准鱼', 'Aim at the fish'))
      }
      if (phase === 'fight') Object.assign(view, fight(now))
      art.draw(g, trip, view)
    }

    root.onclick = event => {
      if (event.target === canvas) return tap(event)
      const button = event.target.closest('[data-swim]')
      if (button && !button.disabled) action(button.dataset.swim)
    }
    hold.onpointerdown = event => {
      hold.setPointerCapture(event.pointerId)
      input('rod', 1)
    }
    hold.onlostpointercapture = hold.onpointercancel = hold.onpointerup = () => input('rod', 0)
    root.onkeydown = event => {
      if (event.ctrlKey || event.altKey || event.metaKey) return
      const direction = {
        ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
        KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
      }[event.code]
      if (direction) {
        event.preventDefault()
        if (!event.repeat) action(direction)
      } else if (event.code === 'Space' && (event.target === canvas || event.target === hold)) {
        event.preventDefault()
        if (event.repeat) return
        if (phase !== 'fight') return action('go')
        if (!hold.hidden) return input('rod', 1)
        const first = roles.find(role => !pads[role].start.hidden && !pads[role].start.disabled)
        if (first) action(first)
      }
    }
    root.onkeyup = event => {
      if (event.code === 'Space') input('rod', 0)
    }
    root.onfocusout = event => {
      if (!root.contains(event.relatedTarget)) input('rod', 0)
    }
    update()
    return { update, frame }
  }

  function open(host, kind, api) {
    close()
    const oldTrip = () => api.game.fishing?.targets && !api.game.fishing.weight
    if (oldTrip()) {
      fifthParty.open(host, kind, api)
      active = {
        close: fifthParty.close,
        frame: fifthParty.frame,
        update() {
          if (oldTrip()) fifthParty.update()
          else open(host, kind, api)
        },
      }
      return
    }

    const root = document.createElement('section')
    root.className = 'fiFishing'
    host.replaceChildren(root)
    active = play(root, api)
  }

  function close() {
    active?.close?.()
    active = null
  }

  return {
    open, close,
    update() { active?.update() },
    frame(ms) { active?.frame(ms) },
  }
})()
