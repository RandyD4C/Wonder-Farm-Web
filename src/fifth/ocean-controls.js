function fifthOceanQuest(session) {
  const { root, t, send, api } = session
  const ocean = fifthOcean
  const art = fifthOceanArt
  const { directions, bonusGoal } = ocean
  const arrow = ['↑', '→', '↓', '←']
  const labels = t(['上', '右', '下', '左'], ['Up', 'Right', 'Down', 'Left'])
  const islands = [
    t('珍珠屿', 'Pearl Cay'), t('日轮遗迹', 'Sun Ruins'),
    t('星晶岛', 'Star Isle'), t('守护者海峡', 'Guardian’s Reach'),
  ]
  const roles = { boat: t('船长', 'Captain'), ray: t('小鳐鱼', 'Manta') }
  const talents = { boat: t('抛锚', 'Anchor'), ray: t('跃礁', 'Leap') }
  const view = { role: 'boat', guides: [], trails: {}, facing: 1 }
  const find = selector => root.querySelector(selector)
  const control = (command, text, style = '') =>
    `<button type="button" data-sea="${command}" class="${style}">${text}</button>`
  const counter = (label, n) => `<span>${label} <b>${n}</b></span>`
  const primary = (command, label) => control(command, label, 'fa-primary')
  const roleArt = role => `<canvas data-vessel="${role}" width="44" height="34" aria-hidden="true"></canvas>`
  let board, ship, panel, painted, signalStatus
  let power = false
  let resetting = false
  let choseRole = false

  root.innerHTML = `<div class="foVoyage">
    <canvas class="foSea" width="${art.width}" height="${art.height}" tabindex="0" role="img"
      aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight W A S D X Z Space"></canvas>
    <div class="foCompass"></div>
  </div>`
  const canvas = find('.foSea')
  const g = canvas.getContext('2d')
  const consoleBox = find('.foCompass')

  function launch() {
    const title = t('唤醒鲸歌', 'Wake the tidekeeper')
    const story = t('与小鳐鱼一起，从三座岛找回鲸鱼失散的歌声。', 'Help a little manta gather three lost verses and wake the whale.')
    return `<h3>${title}</h3><p>${story}</p>
      <div class="foCrew">
        <span>${roleArt('boat')}${t('船长掌舵', 'Steer the boat')}</span>
        <span>${roleArt('ray')}${t('鳐鱼领航', 'Guide the manta')}</span>
      </div>
      ${primary('launch', t('出航', 'Set sail'))}
      <small>${ocean.length}${t(' 个海湾 · 每步自动保存', ' bays · Every move saves')}</small>`
  }

  function tally() {
    return `<div class="foTally">
      ${counter(t('珍珠', 'Pearls'), ship.pearls + '/' + ocean.length)}
      ${counter(t('合奏', 'Duets'), ship.duets + '/' + ocean.length)}
      ${counter(t('步数', 'Moves'), ship.moves)}
    </div>`
  }

  function win() {
    const loot = { starfruit: 1, timber: 3 }
    if (ship.pearls >= bonusGoal) loot.moonPeach = 1
    if (ship.duets >= bonusGoal) loot.iceLotus = 1
    const prizes = Object.entries(loot).map(([item, qty]) =>
      `<span>${fifthUI.icon(item)} ${fifthUI.name(item)} +${qty}</span>`)
    const ending = ship.level === 1
      ? t('鲸鱼跟你们回岛啦！', 'The tidekeeper joins your island!')
      : t('鲸鱼找回了歌声！', 'The tidekeeper sings again!')
    return `<h3>${ending}</h3>
      ${tally()}
      <div class="foSpoils">${prizes.join('')}</div>
      ${primary('launch', t('镜像海域再出航', 'Sail the mirrored seas'))}
      <small>${t('最佳成绩', 'Best voyage')} · ${ship.best.score}/${2 * ocean.length} · ${ship.best.moves} ${t('步', 'moves')}</small>`
  }

  function camp() {
    const next = ocean.passageOptions(ship)
    const relic = ship.bay + 1 === ocean.bays(ship.island)
    const finds = [
      t('获得月光海螺！', 'Moon conch found!'),
      t('船长学会了抛锚！', 'Anchor unlocked!'),
      t('鳐鱼学会了跃礁！', 'Reef leap unlocked!'),
    ]
    const heading = relic ? finds[ship.island] : t('海湾已通关！', 'Bay cleared!')
    const result = [ship.position.pearl ? t('珍珠 +1', 'Pearl +1') : '', ship.paired ? t('合奏 +1', 'Duet +1') : '']
      .filter(Boolean).join(' · ')
    const unlocks = [
      '', t('抛锚，前进一格就停船', 'Stop the boat after one square'),
      t('学会跃过岩礁', 'Leap over a rock'), '',
    ]
    const routes = next.map(island => {
      const label = island === ship.island ? t('驶入下一个海湾', 'Next bay') : islands[island]
      const sub = next.length === 2 ? `<small>${unlocks[island]}</small>` : ''
      return control('continue ' + island, label + sub, next.length === 1 ? 'fa-primary' : '')
    })
    return `<h3>${heading}</h3>
      ${result ? '<p>' + result + '</p>' : ''}
      ${tally()}
      ${next.length === 2 ? '<b>' + t('先去哪座岛？', 'Which island first?') + '</b>' : ''}
      <div class="foRoutes">${routes.join('')}</div>`
  }

  function guide() {
    return `<details class="foGuide">
      <summary>${t('航行指南', 'Sailing guide')}</summary>
      <p>${t('在金色圈里停船，让鳐鱼游进薄荷色圈。船会一直滑行，直到遇到鳐鱼、岩石或珊瑚。鳐鱼每次游一格，可以潜过珊瑚。',
        'Dock the boat on gold and the manta on mint. The boat slides until it reaches the manta, a rock or coral. The manta swims one square and can dive under coral.')}</p>
      <p>${t('点落点或方向键移动。点其他空格为同伴标记位置。切换角色即可代班。',
        'Tap a stop or use the arrows. Tap an empty square to signal your crew. Select either role to cover a pal.')}</p>
      <p>${t(`让船停在珍珠上收集。两人传歌即为合奏。收集 ${bonusGoal} 颗珍珠得紫月桃，完成 ${bonusGoal} 次合奏得冰晶莲。`,
        `Stop the boat on a pearl to collect it. Share the song with a pal for a duet. Earn a Moon Peach for ${bonusGoal} pearls and an Ice Lotus for ${bonusGoal} duets.`)}</p>
      <p>${t('方向键 / WASD 移动，X 切换角色，Z 撤销，空格传歌。',
        'Move with arrows or WASD. X switches roles, Z undoes a move and Space sings.')}</p>
    </details>`
  }

  function crew() {
    return `<div class="foCrew">${Object.keys(roles).map(role =>
      control('role ' + role, roleArt(role) + `<span>${roles[role]}<small></small></span>`)).join('')}</div>`
  }

  function instructions() {
    if (view.role === 'lookout') {
      return t('瞭望员 · 点空格标记航线。选择角色可代班。', 'Lookout · Tap a square to guide the crew. Pick a role to take over.')
    }

    if (power) return view.role === 'boat'
      ? t('抛锚只航行一格。每个海湾可用一次。', 'Anchor after a single square. Once per bay.')
      : t('跳过相邻的岩石。每个海湾可用一次。', 'Leap over one adjacent rock. Once per bay.')
    if (ship.position.boat === board.gold) {
      return t('船已停好！带鳐鱼到薄荷色圈。', 'Boat docked! Guide the manta to the mint ring.')
    }

    if (ship.cleared === 0) {
      const dock = directions.findIndex(dir => ocean.course(board, ship.position, 'boat', dir).at(-1) === board.gold)
      if (dock !== -1) {
        return view.role === 'boat'
          ? t('航线对准了！开船', 'Lined up! Sail') + ' ' + arrow[dock]
          : t('鳐鱼停在这里，等船开过来！', 'Hold here so the boat can dock!')
      }

      if (api.crew.length === 1 && view.role === 'boat') {
        return t('切换到鳐鱼，停在金圈后一格，帮船停下。', 'Select Manta. Swim one square past the gold ring to stop the boat.')
      }
    }

    if (ship.island === 3) {
      return t('每次行船，触手会在粉色旋涡间换位。', 'Tentacles switch to the pink whirlpools after each boat move.')
    }

    if (ship.island === 2) {
      return board.tiles[ship.position.ray] === 's'
        ? t('闸门已开，船长可以通过！', 'Gate open. Sail through while the manta holds it!')
        : t('让鳐鱼停在粉色贝壳上，打开闸门。', 'Hold the pink shell with the manta to lift the gates.')
    }

    if (ship.island === 1) {
      return t('水流会让船转弯。用鳐鱼在金圈后面挡住船。', 'Currents turn the boat. Stop it with the manta just past gold.')
    }

    return view.role === 'boat'
      ? t('船会滑行。请同伴将鳐鱼停在金圈后一格，帮你停船。', 'The boat glides. Ask the manta to stop it one square past gold.')
      : t('每次游一格。在金圈后挡住船，再游到薄荷色圈。', 'Swim one square at a time. Stop the boat just past gold, then swim to mint.')
  }

  function sailing() {
    return `<p class="foOrders" role="status"></p>
      ${crew()}
      <div class="foHelm">
        <div class="foArrows">${directions.map((dir, i) =>
          `<button type="button" data-sea="move ${dir}" aria-label="${labels[i]}">${arrow[i]}</button>`).join('')}</div>
        <div class="foTools">
          ${control('undo', t('撤销', 'Undo'))}
          ${control('hint', t('提示', 'Hint'))}
          ${control('power', '')}
        </div>
      </div>
      <div class="foFoot">
        ${guide()}
        ${control('reset', t('重置海湾', 'Reset bay'))}
      </div>`
  }

  function singing() {
    return `<p class="foOrders" role="status"></p>
      ${crew()}
      <div class="foSong">
        <div class="foMeter" aria-hidden="true"><i></i><b></b></div>
        ${primary('sing', '')}
      </div>
      ${control('undo', t('返回海湾', 'Back to bay'), 'foMinor')}`
  }

  function controls() {
    if (!ship) return launch()
    if (ship.status === 'won') return win()
    const n = ship.phase === 'camp' ? ship.cleared : ship.cleared + 1
    return `<div class="foLocation">
        <b>${islands[ship.island]} · ${ship.bay + 1}/${ocean.bays(ship.island)}</b>
        <span>${t('航程', 'Voyage')} ${n}/${ocean.length}</span>
      </div>` + (ship.phase === 'camp' ? camp() : ship.phase === 'signal' ? singing() : sailing())
  }

  // Keep chapter assignments for returning players. While a seat is empty
  // the first available helper gets that role on both screens.
  function onWatch() {
    const crew = api.crew
    const boat = crew.includes(ship.roles.boat) ? ship.roles.boat :
      crew.find(id => id !== ship.roles.ray) || crew[0]
    const ray = crew.includes(ship.roles.ray) && ship.roles.ray !== boat ? ship.roles.ray :
      crew.find(id => id !== boat) || boat
    return { boat, ray }
  }

  function assignedRole() {
    const { boat, ray } = onWatch()
    if (boat === api.me) return 'boat'
    if (ray === api.me) return 'ray'
    return 'lookout'
  }

  function paintCrew() {
    const assigned = onWatch()
    for (const role of Object.keys(roles)) {
      const button = find(`[data-sea="role ${role}"]`)
      const owner = assigned[role]
      button.setAttribute('aria-pressed', String(role === view.role))
      const player = api.members.find(member => member.id === owner)
      button.querySelector('small').textContent = owner === api.me ? t('你', 'You') : player.name
    }
  }

  function describe() {
    const coord = cell => String.fromCharCode(65 + cell % ocean.width) + (Math.floor(cell / ocean.width) + 1)
    const title = t('船', 'Boat') + ' ' + coord(ship.position.boat) + ' → ' + coord(board.gold)
    const manta = roles.ray + ' ' + coord(ship.position.ray) + ' → ' + coord(board.green)
    return title + ' · ' + manta
  }

  function course(role, direction, power) {
    const path = ocean.course(board, ship.position, role, direction, power)
    return { role, direction, path, power }
  }

  function steer() {
    const hadFocus = root.contains(document.activeElement)
    view.hint = null
    view.focus = null
    view.guides = []
    const role = view.role
    const lookout = role === 'lookout'
    find('.foArrows').hidden = lookout
    find('[data-sea="undo"]').hidden = lookout
    find('[data-sea="reset"]').hidden = lookout
    const talent = find('[data-sea="power"]')
    talent.hidden = lookout || (role === 'boat' ? !ship.position.anchor : !ship.position.leap)
    if (talent.hidden) power = false
    talent.textContent = talents[role] || ''
    talent.setAttribute('aria-pressed', String(power))
    paintCrew()

    for (const direction of lookout ? [] : directions) {
      const button = find(`[data-sea="move ${direction}"]`)
      const next = ocean.glide(board, ship.position, role, direction, power)
      button.disabled = !next
      button.removeAttribute('class')
      if (next) view.guides.push(course(role, direction, power))
    }

    find('.foOrders').textContent = instructions()
    find('[data-sea="undo"]').disabled = !ship.history.length
    const reset = find('[data-sea="reset"]')
    reset.textContent = resetting ? t('确认重置', 'Confirm reset') : t('重置海湾', 'Reset bay')
    reset.disabled = !ship.history.length
    canvas.setAttribute('aria-label', describe())
    if (hadFocus && !root.contains(document.activeElement)) canvas.focus({ preventScroll: true })
  }

  function hint() {
    const [next] = ocean.route(board, ship.position)
    if (!next) {
      find('.foOrders').textContent = t('请撤销一步或重置此海湾。', 'Undo a move or reset this bay.')
      return
    }

    const i = directions.indexOf(next.direction)
    if (next.role !== view.role && onWatch()[next.role] !== api.me) {
      // Show a partner's route without taking their controls.
      steer()
      view.hint = course(next.role, next.direction, false)
    } else {
      select(next.role)
      view.hint = view.guides.find(guide => guide.direction === next.direction)
      find(`[data-sea="move ${next.direction}"]`).classList.add('fa-primary')
    }

    find('.foOrders').textContent = roles[next.role] + ' · ' + labels[i] + ' ' + arrow[i]
  }

  function stage(now) {
    const { opens, closes } = ocean.signal(ship)
    if (ship.calledAt == null) return 'call'
    if (now > closes) return 'expired'
    return now < opens ? 'travelling' : 'echo'
  }

  function signal(now) {
    const phase = stage(now)
    const { opens, closes, beats, sender, receiver } = ocean.signal(ship)
    const call = phase === 'call' || phase === 'expired'
    const required = call ? sender : receiver
    const meter = find('.foMeter')
    const duration = closes - (ship.calledAt ?? 0)
    const progress = call ? 0 : Math.max(0, Math.min(1, (now - ship.calledAt) / duration))
    meter.querySelector('b').style.left = progress * 100 + '%'
    if (phase === signalStatus) return

    if (phase === 'echo' && signalStatus === 'travelling') ding(880)
    signalStatus = phase
    if (onWatch()[required] === api.me) view.role = required
    paintCrew()
    meter.querySelector('i').style.width = (closes - opens) / duration * 100 + '%'
    meter.classList.toggle('foNow', phase === 'echo')
    const button = find('[data-sea="sing"]')
    const response = phase === 'echo' ? t('现在回应！', 'Echo now!') : t('等待绿灯', 'Wait for green')
    button.textContent = roles[required] + ' · ' + (call ? t('唱出音符', 'Call') : response)
    button.disabled = view.role !== required
    const retry = phase === 'expired' || (call && ship.missed)
    const hint = retry ? t('再试一次，节奏会慢一些。', 'Try again with a wider window.') :
      t('一人唱，另一人在绿色区回应。', 'One calls, the other echoes in the green.')
    find('.foOrders').textContent = (ship.answered + 1) + '/' + beats + ' · ' + hint
    find('[data-sea="undo"]').hidden = view.role === 'lookout' || ship.answered > 0 || !call
  }

  function select(role) {
    const assigned = assignedRole()
    view.role = assigned === 'lookout' && role === view.role ? assigned : role
    choseRole = view.role !== assigned
    power = false
    resetting = false
    if (ship.phase === 'sail') steer()
    if (ship.phase === 'signal') {
      signalStatus = null
      signal(gameTime())
    }
  }

  function moveFor(role, action, options = {}) {
    const move = { action, revision: ship.revision, ...options }
    if (ship.roles[role] !== api.me) move.cover = ship.roles[role]
    return send(move)
  }

  function move(direction) {
    const guide = view.guides.find(item => item.direction === direction)
    if (!guide || ship.phase !== 'sail') return
    const { role, path } = guide
    return moveFor(role, 'glide', { direction, role, to: path.at(-1), power })
  }

  function sing() {
    const now = gameTime()
    signal(now)
    if (find('[data-sea="sing"]').disabled) return
    const call = signalStatus === 'call' || signalStatus === 'expired'
    return moveFor(view.role, call ? 'call' : 'echo')
  }

  function act(command) {
    if (root.hasAttribute('aria-busy') || api.busy) return
    const [action, arg] = command.split(' ')
    const revision = ship?.revision ?? 0
    if (action !== 'reset') resetting = false
    if (action === 'launch') return send({ action, revision })
    if (action === 'continue') return send({ action, revision, island: Number(arg) })
    if (action === 'role') return select(arg)
    if (action === 'undo') return send({ action, revision })
    if (action === 'hint') return hint()
    if (action === 'move') return move(arg)
    if (action === 'sing') return sing()
    if (action === 'reset') {
      if (resetting) return send({ action, revision })
      resetting = true
      return steer()
    }

    if (action === 'power') {
      power = !power
      steer()
    }
  }

  function target(event) {
    const rect = canvas.getBoundingClientRect()
    const x = (event.clientX - rect.left) * art.width / rect.width
    const y = (event.clientY - rect.top) * art.height / rect.height
    return art.cell(x, y)
  }

  root.onclick = event => {
    const control = event.target.closest('[data-sea]')
    if (control && !control.disabled) return act(control.dataset.sea)
    if (event.target !== canvas || !board) return
    const to = target(event)
    if (ship.phase !== 'sail' || to < 0) return
    const guide = view.guides.find(item => item.path.at(-1) === to)
    if (event.shiftKey || (!guide && to !== ship.position.boat && to !== ship.position.ray)) {
      return send({ action: 'mark', revision: ship.revision, cell: to })
    }

    if (to === ship.position.boat) return select('boat')
    if (to === ship.position.ray) return select('ray')
    if (guide) act('move ' + guide.direction)
  }

  canvas.onpointermove = event => {
    if (ship?.phase !== 'sail') return
    const to = target(event)
    view.focus = view.guides.find(item => item.path.at(-1) === to)
  }
  canvas.onpointerleave = () => { view.focus = null }
  consoleBox.onpointerover = event => {
    const command = event.target.closest('[data-sea]')?.dataset.sea
    if (command?.startsWith('move ')) view.focus = view.guides.find(item => command.endsWith(item.direction))
  }
  consoleBox.onpointerout = () => { view.focus = null }

  root.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey || !board || ship.phase === 'camp') return
    const key = event.code
    const directions = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
    }
    let command
    if (key === 'KeyX') command = view.role === 'boat' ? 'role ray' : 'role boat'
    if (ship.phase === 'sail' && directions[key]) command = 'move ' + directions[key]
    if (ship.phase === 'sail' && key === 'KeyZ' && ship.history.length && view.role !== 'lookout') command = 'undo'
    if (ship.phase === 'signal' && key === 'Space' && event.target === canvas) command = 'sing'
    if (!command) return
    event.preventDefault()
    if (!event.repeat) act(command)
  }

  function animate(next, ms) {
    if (!next.slide || !ship || next.revision !== ship.revision + 1) return
    const { role, direction, power } = next.slide
    const path = course(role, direction, power).path
    const duration = Math.min(620, 120 + path.length * 65)
    if (role === 'boat' && ['left', 'right'].includes(direction)) view.facing = direction === 'left' ? -1 : 1
    view.trails[role] = { cells: [ship.position[role], ...path], until: ms + duration, duration, leap: power && role === 'ray' }
    if (!ship.position.pearl && next.position.pearl) chime([659, 784, 988])
    else if (next.phase === 'signal') chime([523, 659, 784])
    else ding(role === 'boat' ? 349 : 523, 0.035, 0.19)
  }

  function frame(ms) {
    const still = reduce || motionPreference.matches
    if (ms - painted < (still ? 98 : 33)) return
    painted = ms
    const now = gameTime()
    if (ship?.phase === 'signal') signal(now)
    art.draw(g, ship, board, view, still ? 0 : sceneClock(ms), still ? Infinity : ms, now)
  }

  function update() {
    const next = session.state
    const shape = !next ? 'intro' : next.status === 'won' ? 'won' : next.phase
    const newBay = next?.island !== ship?.island || next?.bay !== ship?.bay || next?.level !== ship?.level
    const ms = performance.now()
    const moved = next?.revision !== ship?.revision
    if (moved && !newBay) {
      animate(next, ms)
      if (next.phase === 'sail' && !next.slide) view.trails = {}
      if (next.phase === 'camp') chime(next.status === 'won' ? [523, 659, 784, 1047, 1319] : [659, 784, 988])
      else if (next.answered > ship.answered) ding(988)
      else if (next.missed > ship.missed) ding(196)
    }

    if (next?.mark && next.mark.at !== ship?.mark?.at) {
      const pal = api.members.find(member => member.id === next.mark.id)
      if (pal) {
        view.lookout = document.createElement('canvas')
        view.lookout.width = view.lookout.height = 32
        drawFarmBadge(view.lookout.getContext('2d'), 'avatar', pal.avatar)
      }
    }

    ship = next
    if (!view.backdrop || newBay || shape === 'won' && shape !== panel) {
      board = ship?.status === 'ready' ? ocean.chart(ship.island, ship.bay, ship.level) : null
      view.backdrop = art.backdrop(board, board ? ship.island : 0)
      view.trails = {}
      view.facing = 1
      choseRole = false
    }

    if (shape !== panel || newBay) {
      panel = shape
      consoleBox.dataset.mode = shape
      consoleBox.innerHTML = controls()
      for (const icon of consoleBox.querySelectorAll('[data-vessel]')) {
        art.avatar(icon.getContext('2d'), icon.dataset.vessel)
      }

      fifthUI.paint(consoleBox)
      if (!board) canvas.setAttribute('aria-label', find('h3').textContent)
      if (shape === 'signal' || shape === 'sail') canvas.focus({ preventScroll: true })
    }

    if (moved) {
      resetting = false
      power = false
    }

    if (shape === 'sail') {
      const before = view.role
      if (!choseRole) view.role = assignedRole()

      if (moved || view.role !== before) {
        steer()
      } else {
        paintCrew()
        if (!view.hint) find('.foOrders').textContent = instructions()
      }
    }

    if (shape === 'signal') {
      if (moved || !choseRole) view.role = assignedRole()
      signalStatus = null
      signal(gameTime())
    }

    painted = -Infinity
    frame(ms)
  }

  return { update, frame }
}
