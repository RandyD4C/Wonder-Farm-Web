const battleScene = (() => {
  const panel = $('defense')
  const { heroes, foes, active, outcome } = townCombat
  const tr = labelOf
  const text = (pair) => tr(...pair)
  let battle, target, fighters, paused, readyAt, lastPaint, effect

  function open() {
    battle = invasion.state.battle
    paused = false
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
          <button data-pause class="secondary">${tr('暂停', 'Pause')}</button>
        </header>
        <div class="guardSides">
          <div class="guardTeam">${battle.team.map(slot).join('')}</div>
          <div class="guardTeam foes">${battle.enemies.map(slot).join('')}</div>
        </div>
        <canvas id="guardFx" aria-hidden="true"></canvas>
      </div>
      <div class="guardCommands">
        <div class="guardTurn"><b id="guardActor"></b><span role="status" id="guardLog"></span></div>
        <div class="guardMoves">
          <button data-move="basic" class="secondary"></button>
          <button data-move="skill" class="mainbtn"></button>
        </div>
      </div>
      <div id="guardPause" hidden>
        <div class="panel">
          <h2>${tr('战斗暂停', 'Battle paused')}</h2>
          <p>${tr('撤退将导致 1–2 座建筑被摧毁。', 'Retreating will destroy 1–2 buildings.')}</p>
          <button class="mainbtn" data-pause>${tr('继续战斗', 'Resume')}</button>
          <button class="secondary" data-retreat>${tr('撤退', 'Retreat')}</button>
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
    $('guardLog').textContent = tr('点击敌人选择目标', 'Select a foe, then choose a move')
    update()
    chime([330, 494, 659])
  }

  function slot(unit, i) {
    const foe = foes[unit.id]
    const name = text((foe || heroes[unit.id]).name)
    const tag = foe ? 'button' : 'div'
    return `<${tag} class="guardUnit" ${foe ? 'data-target="' + i + '"' : ''}>
      <div class="guardSprite">
        <canvas width="48" height="48" aria-hidden="true"></canvas>
        <span class="guardMark"></span>
      </div>
      <div class="guardVitals">
        <div><b>${name}</b><span></span></div>
        <div class="guardHP"><i></i></div>
      </div>
    </${tag}>`
  }

  function update() {
    const actor = active(battle)
    const hero = heroes[actor?.id]
    if (!battle.enemies[target]?.hp) target = battle.enemies.findIndex((u) => u.hp > 0)
    $('guardTitle').textContent = tr('第 ' + battle.round + ' 回合', 'Round ' + battle.round)
    for (const { el, unit } of fighters) {
      const info = heroes[unit.id] || foes[unit.id]
      const focused = battle.enemies[target] === unit
      el.classList.toggle('acting', unit === actor)
      el.classList.toggle('fallen', !unit.hp)
      if (foes[unit.id]) {
        el.disabled = !unit.hp || !hero
        el.setAttribute('aria-pressed', hero && focused ? 'true' : 'false')
      }
      const hp = unit.hp + '/' + info.hp
      el.querySelector('.guardVitals span').textContent = hp
      el.querySelector('.guardHP i').style.width = (100 * unit.hp) / info.hp + '%'
      el.querySelector('.guardMark').textContent = unit.mark && unit.hp ? '+6 ×' + unit.mark : ''
    }
    const basic = panel.querySelector('[data-move="basic"]')
    const skill = panel.querySelector('[data-move="skill"]')
    basic.disabled = !hero
    skill.disabled = !hero || !!actor.cooldown
    if (!actor) return
    const actorName = text((hero || foes[actor.id]).name)
    $('guardActor').textContent = tr(actorName + '的回合', actorName + "'s turn")
    if (!hero) {
      basic.textContent = tr('敌方行动中…', 'Enemy turn…')
      skill.hidden = true
      return
    }
    skill.hidden = false
    const name = text(foes[battle.enemies[target].id].name)
    basic.innerHTML = `<b>${text(hero.basic)}</b><span>${tr('对' + name + '造成 ' + hero.attack + ' 伤害', hero.attack + ' damage to ' + name)}</span>`
    const wait = actor.cooldown
    const delay = wait
      ? tr('还需 ' + wait + ' 回合', 'Ready in ' + wait + (wait === 1 ? ' turn' : ' turns'))
      : text(hero.description)
    skill.innerHTML = `<b>${text(hero.skill)}</b><span>${delay}</span>`
  }

  function takeTurn(move) {
    if (!invasion.canChange()) return
    const actor = active(battle)
    const before = fighters.map((f) => f.unit.hp)
    const result = townCombat.act(battle, move, target)
    if (!result) return
    const ms = performance.now()
    const healed = []
    const hits = []
    for (const [i, f] of fighters.entries()) {
      const amount = f.unit.hp - before[i]
      if (!amount) continue
      const delta = document.createElement('b')
      delta.className = amount > 0 ? 'guardDelta heal' : 'guardDelta'
      delta.textContent = amount > 0 ? '+' + amount : '−' + -amount
      f.el.appendChild(delta)
      setTimeout(() => delta.remove(), 780)
      if (amount > 0) healed.push(f)
      else hits.push(f)
    }
    effect = { start: ms, source: fighters.find((f) => f.unit === actor), hits, healed }
    $('guardLog').textContent = text(result.message)
    readyAt = ms + (heroes[actor.id] ? 450 : 820)
    if (outcome(battle)) readyAt = ms + 820
    bookState.revision++
    save()
    if (healed.length) chime([523, 784])
    else ding(heroes[actor.id] ? 440 : 196, 0.045, 0.18)
    for (const btn of panel.querySelectorAll('.guardMoves button, [data-target]')) btn.disabled = true
  }

  function togglePause() {
    paused = !paused
    $('guardPause').hidden = !paused
    panel.querySelector('.guardField').inert = paused
    panel.querySelector('.guardCommands').inert = paused
    panel.querySelector(paused ? '#guardPause [data-pause]' : '.guardField [data-pause]').focus()
  }

  function click(btn) {
    if (btn.hasAttribute('data-pause')) return togglePause()
    if (paused && btn.hasAttribute('data-retreat')) {
      paused = false
      invasion.finish()
      panel.close()
      return
    }
    if (paused || effect || !heroes[active(battle)?.id]) return
    if (btn.dataset.target !== undefined) {
      target = Number(btn.dataset.target)
      update()
      ding(590, 0.025, 0.1)
    }
    if (btn.dataset.move) takeTurn(btn.dataset.move)
  }

  function drawEffect(ms) {
    const cv = $('guardFx')
    const g = cv.getContext('2d')
    g.clearRect(0, 0, cv.width, cv.height)
    if (!effect || reduce) return
    const progress = Math.min(1, (ms - effect.start) / 380)
    if (progress >= 1) return
    const floor = cv.getBoundingClientRect()
    const valley = $('guardValley')
    if (cv.width !== valley.width) cv.width = valley.width
    if (cv.height !== valley.height) cv.height = valley.height
    const point = (f) => {
      const box = f.ctx.canvas.getBoundingClientRect()
      return [
        ((box.x - floor.x + box.width / 2) * cv.width) / floor.width,
        ((box.y - floor.y + box.height / 2) * cv.height) / floor.height,
      ]
    }
    const [x, y] = point(effect.source)
    for (const f of effect.hits.concat(effect.healed)) {
      const [a, b] = point(f)
      const color = effect.healed.includes(f)
        ? '#70ffbd'
        : heroes[effect.source.unit.id]
          ? '#ffcf51'
          : '#fe83c9'
      for (let j = 0; j < 9; j++) {
        const p = (progress - j * 0.016) * 1.6
        if (p < 0 || p > 1) continue
        const u = x + (a - x) * p,
          v = y + (b - y) * p - sin(p * PI) * 24
        oval(g, u, v, 5 - (j >> 1), 5 - (j >> 1), color)
        if (!j) shine(g, u, v, 4, '#fffdea')
      }
      if (progress > 0.6)
        for (let j = 0; j < 10; j++) {
          const r = (progress - 0.6) * 72
          shine(g, a + r * cos(j * 0.628), b + r * sin(j * 0.628), 2, j % 2 ? '#fffde3' : color)
        }
    }
  }

  function frame(ms) {
    if (paused) return false
    if (ms >= readyAt) {
      if (outcome(battle)) return true
      if (effect) {
        effect = null
        update()
        if (!heroes[active(battle).id]) readyAt = ms + 280
      } else if (!heroes[active(battle).id]) takeTurn()
    }
    // The attack trail follows every display frame. Idle sprite poses change in whole pixels.
    if (!effect && ms - lastPaint < (reduce ? 60 : 30)) return false
    lastPaint = ms
    const t = sceneClock(ms)
    drawGuardValley($('guardValley'))
    const ship = $('guardShip').getContext('2d')
    ship.clearRect(0, 0, 84, 54)
    drawUfo(ship, 42, 27, t)
    for (const f of fighters) {
      const { ctx, unit } = f
      const age = effect && ms - effect.start
      let pose = unit.hp ? 'idle' : 'down'
      if (effect?.source === f && age < 330) pose = 'act'
      if (effect?.hits.includes(f) && age < 400) pose = 'hurt'
      ctx.clearRect(0, 0, 48, 48)
      const draw = heroes[unit.id] ? drawDefender : drawInvader
      draw(ctx, unit.id, 24, 24, t, pose)
    }
    drawEffect(ms)
    return false
  }
  return { open, click, frame, togglePause }
})()
