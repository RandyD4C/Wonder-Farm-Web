const fifthOutings = (() => {
  const { begin, progress, turn, aligned, drift, rhythm, stages, par, prizes, retryStage } = fifthOutingRules
  const { round, sin } = Math
  const ink = '#39223c'
  const cream = '#fffbd9'
  const gold = '#ffce38'
  const mint = '#6bffbe'
  const fruit = [1, 2, 5]
  const collars = ['#be3150', '#036f68', '#2758a3']
  const cowX = cell => 80 + cell % 5 * 80
  const cowY = cell => 64 + Math.floor(cell / 5) * 57
  const lane = column => 48 + column * 96
  const between = (a, b, part) => round(a + (b - a) * part)
  let current

  function pasture(g, state) {
    const pens = [2, 7, 12].map(x => ({ x }))
    const blocks = state.troughs.map(cell => ({
      x: cowX(cell) / 32 - 1,
      y: (cowY(cell) - 16) / 32,
    }))
    heistRanchArt.scene(g, {
      pens, level: state.round, exit: { x: 7 }, blocks: [null, ...blocks],
    }, { tilt: 1, sky: '#695090', lamp: '#ffb736', moon: '#ffda97', shade: '#67a547' })

    const { box, ball } = portPaint(g)
    for (const x of [80, 240, 400]) heistRanchArt.latch(g, x, true)
    if (state.pens) {
      g.textAlign = 'center'
      g.font = 'bold 17px system-ui'
      state.pens.forEach((column, index) => {
        const x = cowX(column)
        ball(x, 27, 15, 15, ink)
        ball(x, 27, 13, 13, cream)
        ball(x, 27, 11, 11, collars[index])
        g.fillStyle = cream
        g.fillText(String(index + 1), x, 33)
      })
    }
    for (let cell = 5; cell < 25; cell++) {
      if (state.troughs.includes(cell)) continue
      const x = cowX(cell)
      const y = cowY(cell)
      ball(x, y, 5, 3, '#203b4255')
      box(x - 2, y - 2, 5, 2, '#fff8b599')
    }
  }

  function tick(p, x, y) {
    p.ball(x, y, 13, 13, ink)
    p.ball(x, y, 11, 11, '#127661')
    p.line(x - 7, y - 2, x - 3, y + 2, cream, 3)
    p.line(x - 3, y + 2, x + 5, y - 6, cream, 3)
  }

  function herd(g, state, previous, part, t, ready) {
    const p = portPaint(g)
    const { box, ball, spark } = p
    for (const [i, cell] of state.cows.entries()) {
      const from = previous.cows[i]
      const moving = part < 1 && from !== cell
      const x = between(cowX(from), cowX(cell), part)
      const y = between(cowY(from), cowY(cell), part)
      const penned = cell < 5 && !moving
      if (ready[i] || (cell < 5 && moving)) {
        const gate = cowX(cell)
        for (let v = 80; v < y - 12; v += 10) {
          box(gate - 2, v, 5, 7, '#734337')
          box(gate - 1, v, 3, 5, gold)
          box(gate, v, 1, 4, cream)
        }

        spark(gate, 72, 5, gold)
        ball(x, y + 14, 32, 9, ink)
        ball(x, y + 14, 30, 8, gold)
        ball(x, y + 14, 24, 6, '#b9782d')
      }

      const dir = cowX(from) === cowX(cell) ? (x > 240 ? -1 : 1) : Math.sign(cowX(cell) - cowX(from))
      const hop = moving ? round(Math.abs(sin(part * Math.PI * 2)) * 4) : 0
      g.save()
      g.translate(x, y - hop)
      if (!penned) g.scale(1.5, 1.5)
      heistRanchArt.cow(g, 0, 0, i, dir, moving ? 1 : (t + i) % 3 < .25 ? 2 : 0)
      g.restore()

      if (state.held === i) {
        box(x - 21, y + 13, 42, 4, ink)
        box(x - 20, y + 14, 40, 2, gold)
        for (const side of [-1, 1]) {
          box(x + side * 20 - 3, y + 3, 7, 20, ink)
          box(x + side * 20 - 2, y + 4, 5, 17, '#ffad52')
          box(x + side * 20 - 1, y + 5, 2, 11, cream)
        }
      }

      if (penned) {
        tick(p, x, y + 19)
      } else {
        const tag = x - 25 * dir
        ball(tag, y - 16, 12, 12, ink)
        ball(tag, y - 16, 10, 10, collars[i])
        g.fillStyle = cream
        g.font = 'bold 16px system-ui'
        g.textAlign = 'center'
        g.fillText(String(i + 1), tag, y - 10)
      }
    }
  }

  function railway(g, state, previous, part, dropping) {
    const p = portPaint(g)
    const { box, ball } = p
    for (let x = 8; x < 480; x += 25) {
      box(x, 303, 15, 15, ink)
      box(x + 2, 305, 11, 11, '#b85f38')
    }

    box(0, 304, 480, 8, ink)
    box(0, 306, 480, 3, '#a5b8c0')
    const train = between(lane(previous.train), lane(state.train), part)
    box(train, 283, 192, 7, ink)
    box(train, 284, 192, 2, gold)
    for (const [i, crop] of fruit.entries()) {
      const x = train + i * 96
      const delivered = state.fruit[i] === null && !(dropping && previous.cargo === i)
      for (const dx of [-19, 19]) {
        ball(x + dx, 297, 9, 9, ink)
        ball(x + dx, 297, 6, 6, '#906151')
        ball(x + dx, 297, 3, 3, gold)
      }

      if (state.cargo === i) {
        ball(x, 264, 43, 13, ink)
        ball(x, 264, 41, 11, aligned(state) ? mint : gold)
      }

      if (delivered) gfIcon(g, x, 253, crop, 0, 0, 1.4)
      slingArt.basket(g, x, 266, 74)
      if (delivered) {
        tick(p, x, 281)
      } else {
        ball(x, 280, 18, 18, ink)
        ball(x, 280, 16, 16, cream)
        gfIcon(g, x, 280, crop)
      }
    }
  }

  function currents(g, state, t) {
    const { line, ball, box } = portPaint(g)
    for (let col = 0; col < 5; col++) {
      const x = lane(col)
      const y = 222
      if (state.storm?.includes(col)) {
        for (let i = -1; i <= 1; i++) {
          const v = y + Math.abs(i) * 4
          ball(x + 15 * i, v, 15, 10, ink)
          ball(x + 15 * i, v - 1, 14, 9, '#625687')
          ball(x + 15 * i, v - 4, 11, 4, '#9586bf')
        }
        line(x + 3, y - 8, x - 5, y + 3, gold, 5)
        line(x - 4, y + 3, x + 5, y + 3, gold, 5)
        line(x + 5, y + 3, x - 4, y + 16, gold, 4)
        continue
      }
      const wind = drift(state, col)
      const dx = wind * 14
      const color = state.balloon === col && aligned(state) ? mint : cream
      const sway = round(sin(t * 3) * 2)
      box(x - 20, y - 11, 41, 23, '#1c385ec7')
      line(x - dx + wind * sway, y - 6, x + dx, y + 6, color, 3)
      if (wind) {
        line(x + dx, y + 6, x + dx - wind * 5, y - 3, color, 3)
        line(x + dx, y + 6, x + dx - wind * 11, y + 8, color, 3)
      } else {
        for (const sign of [-1, 1]) line(x, y + 6, x + sign * 6, y, color, 3)
      }
    }
  }

  function flight(g, state, previous, part, t) {
    const { box, ball, line, spark } = portPaint(g)
    const { cargo, balloon, train, wind } = state
    const x = between(lane(previous.balloon), lane(balloon), part)
    const dropping = part < 1 && cargo === null && previous.cargo !== null
    const onCourse = aligned(state)
    railway(g, state, previous, part, dropping)
    if (cargo !== null) {
      for (let i = 1; i <= 14; i++) {
        const u = i / 14
        const dx = x + 96 * wind * u
        const dy = 130 + 125 * u * u
        ball(dx, dy, 3, 3, onCourse ? '#116757' : '#5a4768')
        ball(dx, dy, 2, 2, onCourse ? mint : cream)
      }
    }

    for (const [i, column] of state.fruit.entries()) {
      if (column === null || cargo === i) continue
      const u = lane(column)
      const v = 177 + round(3 * sin(2.2 * t + i))
      const ready = column === balloon && cargo === null
      ball(u, v, 25, 25, ready ? '#14635a' : '#426b9688')
      ball(u, v - 1, 23, 23, ready ? mint : '#fffcec')
      ball(u, v - 1, 20, 20, '#b7faff')
      gfIcon(g, u, v - 1, fruit[i], 0, 0, 1.4)
      spark(u - 15, v - 18, 4, '#fffef2')
    }

    if (state.winds && progress(state) < 3) currents(g, dropping ? previous : state, t)
    if (dropping) {
      gfIcon(g, x + 96 * previous.wind * part, 130 + 125 * part * part, fruit[previous.cargo], 0, 0, 1.3)
    }

    g.save()
    g.translate(x - 40, 4)
    portAir(g, t)
    g.restore()
    if (progress(state) === 3) return

    if (cargo === null) {
      for (const sign of [-1, 1]) {
        line(x - 2, 138, x - 2 + 10 * sign, 128, ink, 5)
        line(x - 1, 138, x - 1 + 10 * sign, 128, cream, 3)
      }
    } else {
      const y = previous.cargo === null ? between(177, 130, part) : 130
      box(x - 2, 104, 5, y - 104, ink)
      box(x - 1, 104, 2, y - 104, gold)
      gfIcon(g, x, y, fruit[cargo], 0, 0, 1.3)
    }
  }

  function close() {
    current?.root.remove()
    current = null
  }

  function open(host, kind, api) {
    close()
    const t = labelOf
    const cattle = kind === 'herd'
    const root = document.createElement('section')
    root.className = 'fiOuting'
    root.dataset.intlIgnore = ''
    const arrows = {
      up: ['↑', t('向上', 'Up')],
      down: ['↓', t('向下', 'Down')],
      left: ['←', t('向左', 'Left')],
      right: ['→', t('向右', 'Right')],
    }

    function arrow(action, direction = action) {
      const [symbol, label] = arrows[direction]
      const key = action === 'rollLeft' ? 'A' : action === 'rollRight' ? 'D' : ''
      const shortcut = key ? `<kbd>${key}</kbd>` : ''
      return `<button type="button" class="fiBtn foArrow" data-action="${action}" aria-label="${label}">
        ${symbol}${shortcut}</button>`
    }

    function role(label, actor, buttons) {
      return `<div class="foRole" role="group" aria-label="${label}">
        <div class="foLabel"><b>${label}</b><bdi data-actor="${actor}"></bdi></div>
        <div class="foActions${actor === 'rider' ? ' foWhistle' : ''}">${buttons}</div>
      </div>`
    }

    function controls() {
      if (cattle) {
        const cows = collars.map((color, i) =>
          `<button type="button" class="fiBtn" data-action="rope" data-cow="${i}"
            aria-label="${t('套住奶牛 ', 'Rope cow ')}${i + 1}">
            <span style="background:${color}">${i + 1}</span>
            <canvas width="48" height="36" aria-hidden="true"></canvas>
          </button>`)
        return role(t('吹口哨', 'Whistle'), 'rider',
          arrow('up') + arrow('left') + arrow('down') + arrow('right')) +
          role(t('套索', 'Lasso'), 'roper', cows.join(''))
      }

      const catchButton = `<button type="button" class="fiBtn" data-action="catch">${t('捞起', 'Catch')}</button>`
      const dropButton = `<button type="button" class="fiBtn" data-action="drop">${t('投放', 'Drop')}</button>`
      return role(t('热气球', 'Balloon'), 'pilot', arrow('left') + catchButton + arrow('right')) +
        role(t('果篮车', 'Basket train'), 'crew',
          arrow('rollLeft', 'left') + dropButton + arrow('rollRight', 'right'))
    }

    function tools() {
      if (cattle) {
        return '<div class="foActions foHold" hidden>' + collars.map((color, index) =>
          `<button class="fiBtn" data-action="hold" data-cow="${index}" aria-pressed="false">
            ${t('留住', 'Hold')} <span style="background:${color}">${index + 1}</span></button>`).join('') + '</div>'
      }
      return `<button class="fiBtn" data-action="reverse" hidden>${t('风车换向', 'Reverse wind')}</button>`
    }

    root.innerHTML = `<canvas class="foBoard" width="480" height="${cattle ? 352 : 320}" tabindex="0"
        role="img" aria-describedby="foHint"
        aria-keyshortcuts="${cattle ? 'ArrowUp ArrowDown ArrowLeft ArrowRight 1 2 3' : 'ArrowLeft ArrowRight A D Space'}">
      </canvas>
      <div class="foPanel">
        <div class="foStats"><b></b><span></span></div>
        <p id="foHint" role="status"></p>
        <div class="foGoal"><span></span><span></span></div>
        <div class="foBeat" hidden>
          <div class="foTrack"><i></i></div>
          <b></b>
        </div>
        <div class="foRoles">${controls()}${tools()}</div>
        <div class="foScore" hidden></div>
        <div class="foLoot" hidden></div>
        <div class="foTrail" hidden>
          <button type="button" class="fiBtn" data-fi="open decor ${prizes[kind]}">
            ${fifthUI.icon(prizes[kind])} ${t('布置', 'Place ')}${fifthUI.name(prizes[kind]).toLowerCase()}
          </button>
          <button type="button" class="fiBtn" data-action="retry"></button>
          <button type="button" class="fiBtn fiMain" data-action="next">
            ${cattle ? t('下一片牧场', 'Next pasture') : t('下一趟航班', 'Next flight')}
          </button>
        </div>
      </div>`
    host.replaceChildren(root)

    const board = root.querySelector('.foBoard')
    const g = board.getContext('2d')
    g.imageSmoothingEnabled = false
    const background = document.createElement('canvas')
    background.width = board.width
    background.height = board.height
    const buttons = root.querySelectorAll('.foRoles button')
    const beat = root.querySelector('.foBeat')
    const marker = beat.querySelector('i')
    const cue = beat.querySelector('b')
    const goal = root.querySelectorAll('.foGoal span')
    const score = root.querySelector('.foScore')
    const trail = root.querySelector('.foTrail')
    const retry = trail.querySelector('[data-action="retry"]')
    const place = trail.querySelector('[data-fi]')
    fifthUI.paint(trail)
    const next = root.querySelector('[data-action="next"]')
    for (const button of root.querySelectorAll('[data-action="rope"]')) {
      const ctx = button.querySelector('canvas').getContext('2d')
      ctx.imageSmoothingEnabled = false
      heistRanchArt.cow(ctx, 24, 20, Number(button.dataset.cow), 1, 0)
    }

    let previous
    let state
    let changedAt
    let painted
    let ready

    function describeBoard() {
      if (cattle) {
        function position(cell) {
          const column = cell % 5 + 1
          const row = Math.floor(cell / 5)
          return row ? t(`第${column}列第${row}行`, `column ${column}, row ${row}`) : t('已入栏', 'penned')
        }

        const cows = state.cows.map((cell, i) => t('奶牛 ', 'Cow ') + (i + 1) + ' ' + position(cell))
        const troughs = t('水槽 ', 'Troughs ') + state.troughs.map(position).join(', ')
        const pens = state.pens
          ? t('按牛编号，牛栏所在列 ', 'Pen columns by cow number ') + state.pens.map(col => col + 1).join(', ')
          : t('牛栏在第1、3、5列', 'Pens in columns 1, 3 and 5')
        return [pens, ...cows, troughs].join(' · ')
      }

      const items = ['berry', 'pumpkin', 'starfruit'].map((name, index) => {
        const item = fifthUI.name(name)
        if (state.fruit[index] === null) return item + t('已送达', ' delivered')
        const location = state.cargo === index ? t('已捞起', ' loaded') : t('在第', ' in lane ') +
          (state.fruit[index] + 1) + t('列', '')
        return item + location + t('，果篮在第', ', basket in lane ') + (state.train + index + 1) + t('列', '')
      })
      const balloon = t('热气球在第', 'Balloon in lane ') + (state.balloon + 1) + t('列', '')
      const wind = t('落点 ', 'Landing lane ') + (state.balloon + state.wind + 1)
      return [balloon, ...items, wind].join(' · ')
    }

    function hint(count) {
      if (count === 3) {
        if (api.game.celebrateUntil > gameTime() && state.records?.filter(stars => stars === 3).length === stages) {
          return t('满星！快回岛上看烟花吧。', 'All stars! Fireworks on the island.')
        }

        return cattle ? t('三头牛都回家啦！', 'All three cows are home!') : t('全部送达！', 'All fruit delivered!')
      }

      if (cattle) {
        if (state.pens) {
          return t('编号相同才能入栏。可以留住一头牛，再吹口哨让其他牛移动。',
            'Match each cow to its numbered pen. Hold one still while the others move.')
        }
        return t('吹口哨赶牛，点击有金圈的奶牛拉进牛栏。', 'Whistle to steer. Tap a marked cow to rope it in.')
      }

      if (state.cargo === null) return t('把热气球移到水果上方，再捞起水果。', 'Fly over a fruit to catch it.')
      if (state.storm?.includes(state.balloon)) {
        return t('雷云挡住了投放路线，飞到晴空再投放。', 'Storm ahead! Move to a clear lane to drop.')
      }
      if (aligned(state)) {
        return t('果篮已对准，投放吧！', 'The basket is lined up. Drop the fruit!')
      }

      if (state.winds) return t('每次投放后风向都会变化。地面队员可以改变风向。',
        'Wind shifts after each drop. The ground crew can reverse it.')
      if (state.wind > 0) return t('风往右吹，瞄准对应果篮左边一格。', 'Wind blows right. Aim one lane left.')
      if (state.wind < 0) return t('风往左吹，瞄准对应果篮右边一格。', 'Wind blows left. Aim one lane right.')
      return t('移动热气球或果篮车，对准相同的水果。', 'Line up the fruit with its basket.')
    }

    function rewards(finished) {
      const loot = root.querySelector('.foLoot')
      trail.hidden = !finished
      place.hidden = !api.game[prizes[kind]]
      const stage = retryStage(state.records)
      retry.hidden = !stage
      if (stage) {
        retry.textContent = t('再试第 ' + stage + ' 关', 'Retry stage ' + stage)
      }

      loot.hidden = !finished || !state.loot
      if (loot.hidden) return

      loot.innerHTML = Object.entries(state.loot).map(([item, amount]) =>
        `<span title="${fifthUI.name(item)}" aria-label="${fifthUI.name(item)} +${amount}">
          ${fifthUI.icon(item)} +${amount}</span>`).join('')
      fifthUI.paint(loot)
    }

    function frame(ms) {
      if (painted && ms - painted < 32) return
      if (!beat.hidden) {
        const { position, perfect } = rhythm(state, gameTime())
        marker.style.left = (position * 100) + '%'
        const label = perfect ? t('好时机！', 'Now!') : t('瞄准绿区', 'Aim for green')
        if (cue.textContent !== label) cue.textContent = label
        beat.classList.toggle('foNow', perfect)
      }
      if (painted && reduce) return
      painted = ms
      const part = reduce ? 1 : Math.min(1, Math.max(0, (ms - changedAt) / 320))
      const time = reduce ? 0 : sceneClock(ms)
      g.drawImage(background, 0, 0)
      if (cattle) herd(g, state, previous, part, time, ready)
      else flight(g, state, previous, part, time)
    }

    function update() {
      const latest = api.game.outings?.[kind] || begin(kind)
      const crew = api.crew
      const actors = root.querySelectorAll('[data-actor]')
      for (const [index, actor] of actors.entries()) {
        const last = latest[actor.dataset.actor]
        const id = crew.includes(last) ? last : crew[index % crew.length]
        const member = api.members.find(member => member.id === id)
        actor.textContent = id === api.me ? t('你', 'You') : member?.name || ''
      }

      if (state?.revision === latest.revision) return
      const focused = root.contains(document.activeElement)
      const count = progress(latest)
      const finished = count === 3
      const newRound = state?.round !== latest.round
      if (newRound) {
        const ctx = background.getContext('2d')
        if (cattle) pasture(ctx, latest)
        else drawSlingSky(ctx, (latest.round - 1) % 3)
      } else if (finished) chime([523, 659, 784, 1047])
      else if (count > progress(state)) chime([659, 988])
      else if (latest.cargo !== state.cargo) ding(784)

      previous = newRound ? latest : state
      state = latest
      changedAt = performance.now()
      painted = 0
      ready = []
      for (const button of buttons) {
        const { action, cow } = button.dataset
        const allowed = !!turn(state, kind, { action, cow: Number(cow) }, api.me)
        button.disabled = !allowed
        button.classList.toggle('fiMain', allowed && !button.classList.contains('foArrow'))
        if (action === 'rope') ready[Number(cow)] = allowed
        if (action === 'hold') {
          const held = state.held === Number(cow)
          button.setAttribute('aria-pressed', String(held))
          button.classList.toggle('fiMain', held)
          button.firstChild.textContent = held ? t('放开 ', 'Free ') : t('留住 ', 'Hold ')
        }
        if (action === 'reverse') {
          button.hidden = !state.winds
          button.classList.toggle('fiMain', !!state.reverse)
          button.setAttribute('aria-pressed', String(!!state.reverse))
        }
      }

      if (cattle) root.querySelector('.foHold').hidden = !state.pens
      const stage = (state.round - 1) % stages + 1
      root.querySelector('.foStats b').textContent = t('第 ', 'Stage ') + stage + '/' + stages
      root.querySelector('.foStats span').textContent =
        (cattle ? t('已入栏 ', 'Penned ') : t('已送达 ', 'Delivered ')) + count + '/3'
      goal[0].textContent = t('步数 ', 'Moves ') + state.turns + '/' + par(kind, state.round)
      goal[1].textContent = t('精准 ', 'Perfect ') + Math.min(2, state.perfect || 0) + '/2'
      beat.hidden = finished || state.beatAt == null || !(cattle ? ready.some(Boolean) : aligned(state))
      score.hidden = !finished || !state.stars
      if (!score.hidden) {
        const stars = '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars)
        const total = state.records.reduce((sum, value) => sum + value, 0)
        score.textContent = stars + ' · ' + t('总星数 ', 'Trail stars ') + total + '/' + stages * 3
      }
      board.setAttribute('aria-label', describeBoard())
      const help = root.querySelector('#foHint')
      const message = hint(count)
      if (help.textContent !== message) help.textContent = message
      root.querySelector('.foRoles').hidden = finished
      rewards(finished)
      frame(changedAt)
      if (newRound || (focused && (finished || !root.contains(document.activeElement)))) {
        const target = finished ? next : board
        target.focus({ preventScroll: true })
      }
    }

    async function send(action, cow) {
      if (api.busy || root.hasAttribute('aria-busy')) return
      const move = { type: 'outing', kind, revision: state.revision, action }
      if (action === 'rope' || action === 'hold') move.cow = cow
      if (action === 'rope' || action === 'drop') move.at = Math.round(gameTime())
      if (!turn(state, kind, move, api.me)) return

      root.setAttribute('aria-busy', 'true')
      try {
        await api.send(move)
      } finally {
        root.removeAttribute('aria-busy')
      }
    }

    root.onclick = event => {
      const button = event.target.closest('[data-action]')
      if (button) return send(button.dataset.action, Number(button.dataset.cow))
      if (event.target !== board) return
      const rect = board.getBoundingClientRect()
      const x = (event.clientX - rect.left) * board.width / rect.width
      const y = (event.clientY - rect.top) * board.height / rect.height
      if (cattle) {
        const cow = state.cows.findIndex(cell =>
          Math.abs(x - cowX(cell)) <= 39 && Math.abs(y - cowY(cell)) <= 28)
        return send('rope', cow)
      }

      const column = Math.floor(x / 96)
      if (y < 220) {
        if (column === state.balloon) return send('catch')
        return send(column < state.balloon ? 'left' : 'right')
      }

      if (state.cargo !== null && column === state.train + state.cargo) return send('drop')
      return send(column < state.train + 1 ? 'rollLeft' : 'rollRight')
    }

    root.onkeydown = event => {
      if (event.altKey || event.ctrlKey || event.metaKey || !trail.hidden) return
      const keys = cattle
        ? { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
        : { ArrowLeft: 'left', ArrowRight: 'right', KeyA: 'rollLeft', KeyD: 'rollRight' }
      let action = keys[event.code]
      if (cattle && /^(Digit|Numpad)[123]$/.test(event.code)) action = event.shiftKey ? 'hold' : 'rope'
      if (!cattle && event.code === 'ArrowUp') action = 'reverse'
      if (!cattle && event.code === 'Space' && event.target === board) {
        action = state.cargo === null ? 'catch' : 'drop'
      }

      if (!action) return
      event.preventDefault()
      if (!event.repeat) send(action, Number(event.code.at(-1)) - 1)
    }

    current = { root, update, frame }
    update()
  }

  return {
    open,
    close,
    update() { current?.update() },
    frame(ms) { current?.frame(ms) },
  }
})()
