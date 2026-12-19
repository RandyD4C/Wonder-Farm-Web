const battleScene = (() => {
  const panel = $('defense')
  const { heroes, foes, active, outcome } = townCombat
  const tr = labelOf
  const text = (pair) => tr(...pair)
  let battle, target, fighters, pausedAt, readyAt, lastPaint, effect, entrance
  const stagger = 0.46

  // Deploy already saved the first turn. A restored battle opens directly on that turn.
  function intro() {
    const art = $('battleArt')
    const image = art.querySelector('img')
    if (image.complete && !image.naturalWidth) return open(true)
    panel.dataset.mode = 'battle'
    panel.innerHTML = `<button class="guardIntro" data-skip id="guardTitle" aria-label="${tr('跳过战斗插画', 'Skip battle intro')}">
        <span>${tr('跳过', 'Skip')} ▸▸</span>
      </button>`
    const button = panel.querySelector('[data-skip]')
    const picture = art.cloneNode(true)
    picture.removeAttribute('id')
    picture.hidden = false
    button.prepend(picture.cloneNode(true), picture)
    button.focus({ preventScroll: true })
    readyAt = performance.now() + 2000
    battleMusic.sync()
  }

  function showSound() {
    const button = $('guardAudio')
    if (!button) return
    button.innerHTML = $('audio').innerHTML
    button.setAttribute('aria-pressed', enabled)
    button.setAttribute('aria-label', tr('音乐与音效', 'Music and sound effects'))
  }

  function open(deploying = false) {
    battle = invasion.state.battle
    // Smaller squads get a longer individual flourish. Four take 2.5 seconds at 1×.
    const lastStart = (battle.team.length - 1) * stagger
    entrance = deploying && !motionPreference.matches
      ? { start: performance.now(), index: -1, duration: Math.max(2, lastStart + 1.12) }
      : null
    pausedAt = null
    target = battle.enemies.findIndex((u) => u.hp > 0)
    effect = null
    lastPaint = -1000
    readyAt = performance.now() + (heroes[active(battle)?.id] ? 0 : 550)
    panel.dataset.mode = 'battle'
    panel.innerHTML = `
      <div class="guardField">
        <canvas id="guardValley" aria-hidden="true"></canvas>
        <div class="guardBeam"></div>
        <canvas id="guardShip" width="84" height="54" aria-hidden="true"></canvas>
        <header><h2 id="guardTitle"></h2>
          <button id="guardAudio" class="sq"></button>
          <button data-pause class="secondary">${tr('暂停', 'Pause')}</button>
        </header>
        <div class="guardSides" ${entrance ? 'inert' : ''}>
          <div class="guardTeam">${battle.team.map(slot).join('')}</div>
          <div class="guardTeam foes">${battle.enemies.map(slot).join('')}</div>
        </div>
        <canvas id="guardFx" aria-hidden="true"></canvas>
      </div>
      <div class="guardCommands">
        <div class="guardTurn"><b id="guardActor"></b><span role="status" id="guardLog"></span></div>
        <div class="guardMoves">
          <button data-move="basic"></button>
          <button data-move="skill"></button>
        </div>
        ${entrance ? `<button data-skip-entry aria-label="${tr('跳过队伍入场', 'Skip squad entrance')}">
          <canvas width="48" height="48" aria-hidden="true"></canvas>
          <b></b><span>${tr('跳过', 'Skip')} ▸▸</span>
        </button>` : ''}
      </div>
      <div id="guardPause" hidden>
        <div class="panel">
          <h2>${tr('战斗暂停', 'Battle paused')}</h2>
          ${invasion.state.practice ? '' : `<p>${tr('撤退将导致 1–2 座建筑被摧毁。', 'Retreating will destroy 1–2 buildings.')}</p>`}
          <button class="mainbtn" data-pause>${tr('继续战斗', 'Resume')}</button>
          <button class="secondary" data-retreat>${invasion.state.practice ? tr('结束演练', 'End practice') : tr('撤退', 'Retreat')}</button>
        </div>
      </div>`
    if (!panel.open) panel.showModal()
    panel.scrollTop = 0
    const units = battle.team.concat(battle.enemies)
    fighters = Array.from(panel.querySelectorAll('.guardUnit'), (el, i) => ({
      el,
      unit: units[i],
      ctx: el.querySelector('canvas').getContext('2d'),
    }))
    if (entrance) {
      entrance.button = panel.querySelector('[data-skip-entry]')
      entrance.team = fighters.slice(0, battle.team.length)
      entrance.travel = entrance.duration - lastStart
      for (const f of entrance.team) f.el.style.visibility = 'hidden'
      entrance.button.focus({ preventScroll: true })
    }
    $('guardLog').textContent = tr('点击敌人选择目标', 'Select a foe, then choose a move')
    showSound()
    update()
    battleMusic.sync()
  }

  function finishEntrance() {
    for (const f of entrance.team) f.el.style.visibility = ''
    panel.querySelector('.guardSides').inert = false
    entrance.button.remove()
    entrance = null
    lastPaint = -1000
    update()
  }

  function slot(unit, i) {
    const foe = foes[unit.id]
    const name = text((foe || heroes[unit.id]).name)
    const tag = foe ? 'button' : 'div'
    return `<${tag} class="guardUnit" ${foe ? 'data-target="' + i + '"' : ''}>
      <div class="guardSprite">
        <canvas width="48" height="48" aria-hidden="true"></canvas>
        ${foe ? '<i class="guardReticle" aria-hidden="true"></i>' : ''}
        <span class="guardMark"></span>
      </div>
      <div class="guardVitals">
        <div><b${foe?.leader ? ' class="guardLeader"' : ''}>${name}</b><span></span></div>
        <div class="guardHP"><i></i></div>
      </div>
    </${tag}>`
  }

  function vitals({ el, unit }) {
    const info = heroes[unit.id] || foes[unit.id]
    el.querySelector('.guardVitals span').textContent = unit.hp + '/' + info.hp
    el.querySelector('.guardHP i').style.width = (100 * unit.hp) / info.hp + '%'
    el.querySelector('.guardMark').textContent = unit.mark && unit.hp ? '+6 ×' + unit.mark : ''
  }

  function update() {
    const actor = active(battle)
    const hero = heroes[actor?.id]
    if (!battle.enemies[target]?.hp) target = battle.enemies.findIndex((u) => u.hp > 0)
    const prefix = invasion.state.practice ? tr('演练 · ', 'Practice · ') : ''
    const title = invasion.state.practice ? tr('入侵演练', 'Practice invasion') : tr('小镇卫队', 'Town Guard')
    $('guardTitle').textContent = entrance ? title : prefix + tr('第 ' + battle.round + ' 回合', 'Round ' + battle.round)
    for (const fighter of fighters) {
      const { el, unit } = fighter
      const focused = !entrance && battle.enemies[target] === unit
      el.classList.toggle('acting', !entrance && unit === actor)
      el.classList.toggle('fallen', !unit.hp)
      if (foes[unit.id]) {
        el.disabled = !unit.hp || !hero || !!entrance
        el.setAttribute('aria-pressed', hero && focused ? 'true' : 'false')
      }
      vitals(fighter)
    }
    const basic = panel.querySelector('[data-move="basic"]')
    const skill = panel.querySelector('[data-move="skill"]')
    basic.disabled = !hero || !!entrance
    skill.disabled = basic.disabled || !!actor.cooldown
    if (!actor) return
    const actorName = text((hero || foes[actor.id]).name)
    $('guardActor').textContent = tr(actorName + '的回合', actorName + "'s turn")
    panel.querySelector('.guardCommands').classList.toggle('enemyTurn', !hero)
    if (!hero) return
    const name = text(foes[battle.enemies[target].id].name)
    const icon = '<canvas width="24" height="24" aria-hidden="true"></canvas>'
    basic.innerHTML = `${icon}<b>${text(hero.basic)}</b><span>${tr('对' + name + '造成 ' + hero.attack + ' 伤害', hero.attack + ' damage to ' + name)}</span>`
    const wait = actor.cooldown
    const delay = wait
      ? tr('还需 ' + wait + ' 回合', 'Ready in ' + wait + (wait === 1 ? ' turn' : ' turns'))
      : text(hero.description)
    skill.innerHTML = `${icon}<b>${text(hero.skill)}</b><span>${delay}</span>`
    drawMoveIcon(basic.firstChild.getContext('2d'), 'basic')
    drawMoveIcon(skill.firstChild.getContext('2d'), actor.id)
  }

  function takeTurn(move) {
    if (!invasion.canChange()) return
    const actor = active(battle)
    const before = fighters.map((f) => f.unit.hp)
    const result = townCombat.act(battle, move, target)
    if (!result) return
    globalThis.farmCloud?.record('turn', move ?? null, target ?? null)
    const source = fighters.find((f) => f.unit === actor)
    const hits = fighters.filter((f, i) => f.unit.hp < before[i])
    if (hits.length > 1 && heroes[actor.id]?.targeted) {
      // Twin Arrows and Chain Bolt start on the chosen foe, regardless of slot order.
      const primary = hits.findIndex((f) => f.unit === battle.enemies[target])
      if (primary > 0) hits.unshift(...hits.splice(primary, 1))
    }
    // Team spells also affect allies who were already at full health.
    const teamHeal = move === 'skill' && ['cow', 'baker', 'alchemist'].includes(actor.id)
    const healed = fighters.filter((f, i) =>
      teamHeal ? heroes[f.unit.id] && f.unit.hp : f.unit.hp > before[i],
    )
    const melee = guardMelee(actor.id, move)
    const start = performance.now()
    const duration = (heroes[actor.id] ? 650 : 820) / motionRate
    effect = { source, move: result.move, before, hits, healed, melee, start, duration, landed: false }
    readyAt = start + duration
    $('guardLog').textContent = text(result.message)
    for (const btn of panel.querySelectorAll('.guardMoves button, [data-target]')) btn.disabled = true
    // Commit the move now, even if the player reloads during its animation.
    bookState.revision++
    save()
  }

  function land() {
    effect.landed = true
    for (const [i, f] of fighters.entries()) {
      const amount = f.unit.hp - effect.before[i]
      if (!amount) continue
      vitals(f)
      if (amount > 0) f.el.classList.remove('fallen')
      const delta = document.createElement('b')
      delta.className = amount > 0 ? 'guardDelta heal' : 'guardDelta'
      delta.textContent = amount > 0 ? '+' + amount : '−' + -amount
      f.el.appendChild(delta)
      setTimeout(() => delta.remove(), 700)
    }
    if (effect.healed.length) chime([523, 784])
    else ding(heroes[effect.source.unit.id] ? 440 : 196, 0.045, 0.18)
  }

  function togglePause() {
    if (panel.querySelector('[data-skip]')) return open(true)
    const paused = pausedAt === null
    const now = performance.now()
    if (paused) pausedAt = now
    else {
      readyAt += now - pausedAt
      if (effect) effect.start += now - pausedAt
      if (entrance) entrance.start += now - pausedAt
      pausedAt = null
    }
    $('guardPause').hidden = !paused
    panel.querySelector('.guardField').inert = paused
    panel.querySelector('.guardCommands').inert = paused
    panel.querySelector(paused ? '#guardPause [data-pause]' : '.guardField [data-pause]').focus()
    battleMusic.sync()
  }

  function click(btn) {
    if (btn.hasAttribute('data-skip')) return open(true)
    if (btn.id === 'guardAudio') return $('audio').onclick().then(showSound)
    if (btn.hasAttribute('data-pause')) return togglePause()
    if (pausedAt !== null) return
    if (entrance) {
      if (btn.hasAttribute('data-skip-entry')) finishEntrance()
      return
    }
    if (effect || !heroes[active(battle)?.id]) return
    if (btn.dataset.target !== undefined) {
      target = Number(btn.dataset.target)
      update()
      ding(590, 0.025, 0.1)
    }
    if (btn.dataset.move) takeTurn(btn.dataset.move)
  }

  // Draw travelling heroes above the field. Their fixed slots take over on landing.
  function drawEntrance(g, point, scale, elapsed, t) {
    const { team, button, travel } = entrance
    const index = Math.min(team.length - 1, Math.floor(elapsed / stagger))
    if (index !== entrance.index) {
      entrance.index = index
      const id = team[index].unit.id
      const portrait = button.querySelector('canvas').getContext('2d')
      portrait.clearRect(0, 0, 48, 48)
      drawDefender(portrait, id, 24, 24, 0, 'act', undefined, 'skill')
      button.querySelector('b').textContent = text(heroes[id].name)
    }
    for (const [i, f] of team.entries()) {
      const p = (elapsed - i * stagger) / travel
      if (p <= 0) continue
      f.ctx.clearRect(0, 0, 48, 48)
      if (p >= 1) {
        f.el.style.visibility = ''
        drawDefender(f.ctx, f.unit.id, 24, 24, t)
        continue
      }
      drawDefender(f.ctx, f.unit.id, 24, 24, t, 'act', p, 'skill')
      const [x, y] = point(f)
      const size = f.ctx.canvas.parentElement.offsetWidth * scale / 48
      g.save()
      g.translate(x, y)
      g.scale(size, size)
      drawHeroEntrance(g, f.unit.id, f.ctx.canvas, p)
      g.restore()
    }
  }

  function drawEffect(progress, elapsed, t) {
    const cv = $('guardFx')
    const valley = $('guardValley')
    const density = entrance ? 2 : 1
    if (cv.width !== valley.width * density) cv.width = valley.width * density
    if (cv.height !== valley.height * density) cv.height = valley.height * density
    const g = cv.getContext('2d')
    g.clearRect(0, 0, cv.width, cv.height)
    if ((!effect && !entrance) || motionPreference.matches) return
    const floor = cv.getBoundingClientRect()
    if (!floor.height) return
    const scale = cv.height / floor.height
    // Measure the fixed sprite slots so a lunge never changes its own starting point.
    const centers = new Map()
    function point(f) {
      if (!centers.has(f)) {
        const box = f.ctx.canvas.parentElement.getBoundingClientRect()
        centers.set(f, [(box.x - floor.x + box.width / 2) * scale, (box.y - floor.y + box.height / 2) * scale])
      }
      return centers.get(f)
    }
    if (entrance) return drawEntrance(g, point, scale, elapsed, t)
    const { source, hits, melee } = effect
    if (melee) {
      const [x, y] = point(source)
      const [a, b] = point(hits[0])
      const size = source.ctx.canvas.parentElement.offsetWidth * scale
      const p = Math.min(1, Math.max(0, Math.min((progress - 0.09) / 0.39, (1 - progress) / 0.34)))
      const dash = p * p * (3 - 2 * p)
      const dx = (a - x - size * 0.65) * dash
      const leap = source.unit.id === 'chicken' ? 0.7 : source.unit.id === 'cat' ? 0.92 : 0.24
      const dy = (b - y) * dash - sin(p * PI) * size * leap
      source.ctx.canvas.style.translate = round(dx / scale) + 'px ' + round(dy / scale) + 'px'
      centers.set(source, [x + dx, y + dy])
    }
    drawBattleEffect(g, effect, point, progress)
  }

  function frame(ms) {
    if (panel.querySelector('[data-skip]')) {
      if (ms < readyAt) return false
      open(true)
    }
    if (pausedAt !== null) return false
    const elapsed = entrance ? Math.max(0, ms - entrance.start) * motionRate / 1000 : 0
    if (entrance && (motionPreference.matches || elapsed >= entrance.duration)) finishEntrance()
    const progress = effect ? Math.max(0, (ms - effect.start) / effect.duration) : 0
    if (effect && !effect.landed && progress >= 0.56) land()
    if (!entrance && ms >= readyAt) {
      if (outcome(battle)) return true
      if (effect) {
        effect.source.ctx.canvas.style.translate = ''
        effect = null
        update()
        if (!heroes[active(battle).id]) readyAt = ms + 280
      } else if (!heroes[active(battle).id]) takeTurn()
    }
    // The attack trail follows every display frame. Idle sprite poses change in whole pixels.
    if (!entrance && !effect && ms - lastPaint < (reduce ? 60 : 30)) return false
    lastPaint = ms
    const t = motionPreference.matches ? 0 : sceneClock(ms)
    drawGuardValley($('guardValley'))
    const ship = $('guardShip').getContext('2d')
    ship.clearRect(0, 0, 84, 54)
    drawUfo(ship, 42, 27, t)
    for (const [i, f] of fighters.entries()) {
      const { ctx, unit } = f
      if (entrance && i < entrance.team.length) continue
      const acting = effect?.source === f
      const hp = effect && !effect.landed ? effect.before[i] : unit.hp
      let pose = hp ? 'idle' : 'down'
      if (acting) pose = 'act'
      if (effect?.hits.includes(f)) pose = effect.landed ? 'hurt' : 'idle'
      ctx.clearRect(0, 0, 48, 48)
      const draw = heroes[unit.id] ? drawDefender : drawInvader
      draw(ctx, unit.id, 24, 24, t, pose, acting ? progress : undefined, effect?.move)
    }
    drawEffect(progress, elapsed, t)
    return false
  }
  return { intro, open, click, frame, togglePause }
})()
