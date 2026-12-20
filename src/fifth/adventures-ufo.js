function fifthDefense(session) {
  const { root, t, name, send, api } = session
  const { heroes, foes } = townCombat
  const text = pair => t(...pair)
  const find = selector => root.querySelector(selector)
  const sprite = id => `<canvas data-fighter="${id}" width="48" height="48" aria-hidden="true"></canvas>`
  let raid, target, hero, cover, picking, roster
  let valley, ship, effects, fighters, eventStart, eventIndex, lastPaint

  function chooser() {
    const { battle } = raid || {}
    const used = picking === 'switch' ? battle.team.slice(0, battle.turn).map(unit => unit.id) : []
    const choices = Object.keys(heroes).map(id => {
      const label = text(heroes[id].name)
      return `<button data-pick="${id}" aria-pressed="${id === hero}" aria-label="${label}" title="${label}"
        ${used.includes(id) ? 'disabled' : ''}>${sprite(id)}<span>${label}</span></button>`
    })
    const info = heroes[hero]
    const deploy = picking === 'switch' ? t('选择英雄', 'Choose hero') : t('开始防守', 'Deploy')
    return `<div class="fa-choose">
      <h3>${t('选择你的守卫', 'Choose your defender')}</h3>
      <div class="fa-heroes">${choices.join('')}</div>
      <p role="status"><b>${text(info.name)} · ${info.hp} HP · ${text(info.skill)}</b> ${text(info.description)}</p>
      <div class="fa-row">
        <button data-act="deploy" class="fa-primary">${deploy}</button>
        ${raid ? `<button data-act="cancel">${t('取消', 'Cancel')}</button>` : ''}
      </div>
    </div>`
  }

  function fighter(unit, index) {
    const enemy = foes[unit.id]
    const info = enemy || heroes[unit.id]
    const mark = unit.mark && unit.hp ? `<b class="fa-mark">+6 ×${unit.mark}</b>` : ''
    const active = !enemy && raid.status === 'ready' && index === raid.battle.turn
    const tag = enemy ? 'button' : 'div'
    const attrs = enemy ? `data-foe="${index}" aria-pressed="${index === target}"
      ${unit.hp && raid.status === 'ready' ? '' : 'disabled'}` : ''
    const owner = enemy ? '' : `<small>${name(raid.owners[index])}</small>`
    return `<${tag} class="fa-fighter ${active ? 'fa-current' : ''} ${!unit.hp ? 'fa-down' : ''}" ${attrs}>
      <span class="fa-sprite">${sprite(unit.id)}</span>${mark}<b class="fa-delta"></b>
      <span>${text(info.name)}</span>
      <span class="fa-life"><i style="width:${100 * unit.hp / info.hp}%"></i>${unit.hp}/${info.hp}</span>
      ${owner}
    </${tag}>`
  }

  function boostText(item, power) {
    if (item === 'berry') return t('全队恢复 ', 'Heal team +') + power + ' HP'
    if (item === 'iceLotus') return t('全队冷却 −', 'Team cooldown −') + power
    return t('标记目标，额外伤害 +6 ×', 'Mark target +6 ×') + power
  }

  function supportPanel() {
    if (raid.status !== 'ready' || !raid.supplies || cover) return ''
    if (raid.boost) {
      const { by, item, power } = raid.boost
      return `<div class="fa-boost">${fifthUI.icon(item)}${name(by)} · ${boostText(item, power)}</div>`
    }
    if (raid.owners[raid.battle.turn] === api.me) return ''

    const tiles = raid.supplies.map((item, i) => {
      const group = fifthSupport.cluster(raid.supplies, i)
      const label = boostText(item, fifthSupport.power(item, group.length))
      return `<button data-supply="${i}" title="${label}" aria-label="${fifthUI.name(item)} · ${label}"
        ${group.length < 2 ? 'disabled' : ''}>${fifthUI.icon(item)}</button>`
    })

    return `<section class="fa-support">
      <div class="fa-supplies">${tiles.join('')}</div>
      <div>
        <b>${t('点选一组相连的补给，支援岛友。', 'Tap a matching group to help your pal.')}</b>
        <span>${fifthUI.icon('pumpkin')}${t('标记目标', 'Mark target')}</span>
        <span>${fifthUI.icon('berry')}${t('恢复生命', 'Heal team')}</span>
        <span>${fifthUI.icon('iceLotus')}${t('缩短冷却', 'Recharge skills')}</span>
      </div>
    </section>`
  }

  function moves() {
    if (raid.status !== 'ready') {
      const won = raid.status === 'won'
      return `<div class="fa-row"><h3>${won ? t('成功击退入侵！', 'Wave defeated!') : t('守卫全军覆没', 'Defenders down')}</h3>
        <button data-act="new" class="fa-primary">${won ? t('下一波', 'Next wave') : t('再试一次', 'Try again')}</button></div>`
    }

    const { battle, owners } = raid
    const owner = owners[battle.turn]
    const acting = battle.team[battle.turn]
    const mine = owner === api.me
    const info = heroes[hero]
    const alien = foes[battle.enemies[target].id]
    if (!mine && !cover) {
      const status = api.crew.includes(owner) ? t('在线', 'Here') : t('离线', 'Away')
      return `<div class="fa-row"><b>${name(owner)} · ${text(info.name)} · ${status}</b>
        <button data-act="cover">${t('代打一回合', 'Stand in this turn')}</button></div>`
    }

    const damage = t('对' + text(alien.name) + '造成 ' + info.attack + ' 伤害', info.attack + ' damage to ' + text(alien.name))
    const cooldown = acting.cooldown
    const skill = cooldown ? t(cooldown + ' 回合后可用', 'Ready in ' + cooldown + (cooldown > 1 ? ' turns' : ' turn')) : text(info.description)
    const turn = mine ? t('你的回合', 'Your turn') : t('代替 ', 'Covering for ') + name(owner)
    return `<div class="fa-stats"><b>${turn} · ${text(info.name)}</b>
      ${battle.round === 1 ? `<button data-act="switch">${t('更换守卫', 'Change hero')}</button>` : ''}
      ${cover ? `<button data-act="cancel">${t('取消', 'Cancel')}</button>` : ''}
    </div>
    <div class="fa-row fa-attacks">
      <button data-act="basic"><b>${text(info.basic)}</b><span>${damage}</span></button>
      <button data-act="skill" class="fa-primary" ${cooldown ? 'disabled' : ''}>
        <b>${text(info.skill)}</b><span>${skill}</span></button>
    </div>`
  }

  function battlefield() {
    const { battle } = raid
    const team = battle.team.map((unit, i) => {
      if (raid.status !== 'ready' || battle.team[battle.turn].id === hero) return unit
      if (i === battle.turn) return { id: hero, hp: heroes[hero].hp }
      return unit.id === hero ? battle.team[battle.turn] : unit
    })
    const latest = raid.events[0]
    const ready = cover || raid.owners[battle.turn] === api.me
    const prompt = ready ? t('选择敌人，再出招。', 'Choose a foe, then a move.') : ''
    const message = latest ? name(raid.by) + ' · ' + text(latest.message) : prompt
    const replies = raid.events.slice(1).map(event => {
      const foe = text(foes[event.actor].name)
      const result = text(event.message)
      return `<p>${result.startsWith(foe) ? result : foe + ' · ' + result}</p>`
    })
    return `<div class="fa-valley">
      <canvas class="fa-land" aria-hidden="true"></canvas>
      <canvas class="fa-ship" width="84" height="54" aria-hidden="true"></canvas>
      <div class="fa-stats">
        <b>${t('第 ' + raid.level + ' 波', 'Wave ' + raid.level)}</b>
        <b>${t('第 ' + battle.round + ' 回合', 'Round ' + battle.round)}</b>
      </div>
      <div class="fa-lineup">${battle.enemies.map(fighter).join('')}</div>
      <div class="fa-lineup">${team.map(fighter).join('')}</div>
      <canvas class="fa-effects" aria-hidden="true"></canvas>
    </div>
    <div class="fa-orders">${moves()}${supportPanel()}
      ${message ? `<p role="status">${message}</p>` : ''}
      ${replies.length ? `<details><summary>${t('外星人反击', 'Alien counterattack')}</summary>
        ${replies.join('')}
      </details>` : ''}
    </div>`
  }

  function render(focus) {
    root.innerHTML = picking ? chooser() : battlefield()
    fifthUI.paint(root)
    valley = find('.fa-land')
    ship = find('.fa-ship')?.getContext('2d')
    effects = find('.fa-effects')?.getContext('2d')
    fighters = Array.from(root.querySelectorAll('[data-fighter]'), canvas => ({
      ctx: canvas.getContext('2d'),
      unit: { id: canvas.dataset.fighter },
      delta: canvas.closest('.fa-fighter')?.querySelector('.fa-delta'),
      down: canvas.closest('.fa-down') != null,
    }))
    lastPaint = -Infinity
    eventIndex = -1
    frame(performance.now())
    if (focus) find(focus)?.focus({ preventScroll: true })
  }

  function update() {
    const members = JSON.stringify([api.members, api.crew])
    const next = session.state
    const boost = !raid?.boost && next?.boost
    if (roster === members && raid?.revision === next?.revision && !boost) return
    const changed = !roster || raid?.revision !== next?.revision
    roster = members

    if (changed) {
      eventStart = raid && next?.revision === raid.revision + 1 && next.events.length ? performance.now() : null
      raid = next
      cover = false
      picking = raid ? null : 'start'
      hero = raid?.battle.team[raid.battle.turn]?.id || 'farmer'
      target = raid?.battle.enemies.findIndex(unit => unit.hp)
    } else if (boost) {
      raid = next
      chime([587, 784, 988])
    }

    const focus = picking ? `[data-pick="${hero}"]` : '.fa-orders button:enabled'
    render(root.contains(document.activeElement) ? focus : null)
  }

  root.onclick = event => {
    const button = event.target.closest('button')
    if (!button || root.hasAttribute('aria-busy')) return
    const { pick, foe, act, supply } = button.dataset
    const revision = raid?.revision ?? 0
    if (supply != null) return send({ action: 'support', index: Number(supply), revision })
    if (pick) {
      hero = pick
      return render(`[data-pick="${hero}"]`)
    }

    if (foe != null) {
      target = Number(foe)
      return render(`[data-foe="${target}"]`)
    }

    if (act === 'basic' || act === 'skill') {
      const move = { action: 'turn', attack: act, target, hero, revision }
      if (cover) move.cover = raid.owners[raid.battle.turn]
      return send(move)
    }

    if (act === 'new' || act === 'switch') {
      picking = act
      if (act === 'new') hero = 'farmer'
      return render(`[data-pick="${hero}"]`)
    }

    if (act === 'deploy' && picking !== 'switch') return send({ action: 'start', revision, hero })
    if (act === 'cover') cover = true
    if (act === 'cancel') {
      if (!picking) cover = false
      hero = raid.battle.team[raid.battle.turn]?.id || 'farmer'
    }

    picking = null
    render('.fa-orders button')
  }

  function frame(ms) {
    const still = reduce || motionPreference.matches
    if (ms - lastPaint < (still ? 300 : 32)) return
    lastPaint = ms
    const time = still ? 0 : sceneClock(ms)
    if (valley) {
      drawGuardValley(valley)
      ship.clearRect(0, 0, 84, 54)
      drawUfo(ship, 42, 27, time)
      if (effects.canvas.width !== valley.width || effects.canvas.height !== valley.height) {
        effects.canvas.width = valley.width
        effects.canvas.height = valley.height
      }

      effects.clearRect(0, 0, valley.width, valley.height)
    }

    const elapsed = eventStart == null || still || picking ? -1 : (ms - eventStart) / 510
    const index = Math.floor(elapsed)
    const event = raid?.events[index]
    const progress = elapsed - index
    for (const { ctx, unit, delta, down } of fighters) {
      const id = unit.id
      const draw = heroes[id] ? drawDefender : drawInvader
      const amount = event?.delta[id] ?? 0
      let pose = down ? 'down' : 'idle'
      if (event?.actor === id) pose = 'act'
      else if (amount < 0 && progress > .52) pose = 'hurt'

      if (delta && index !== eventIndex) {
        delta.textContent = amount > 0 ? '+' + amount : amount || ''
        delta.classList.toggle('fa-heal', amount > 0)
      }

      ctx.clearRect(0, 0, 48, 48)
      draw(ctx, id, 24, 24, time, pose, progress, event?.move)
    }

    if (!event) {
      eventIndex = -1
      return
    }

    if (eventIndex !== index) chime(index ? [330, 220] : [440, 660])
    eventIndex = index
    const source = fighters.find(fighter => fighter.unit.id === event.actor)
    if (!source) return
    const bounds = valley.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    function point(fighter) {
      const rect = fighter.ctx.canvas.getBoundingClientRect()
      return [
        (rect.left + rect.width / 2 - bounds.left) * valley.width / bounds.width,
        (rect.top + rect.height / 2 - bounds.top) * valley.height / bounds.height,
      ]
    }

    drawBattleEffect(effects, {
      source, move: event.move, melee: guardMelee(event.actor, event.move),
      hits: fighters.filter(fighter => event.delta[fighter.unit.id] < 0),
      healed: fighters.filter(fighter => event.delta[fighter.unit.id] > 0),
    }, point, progress)
  }

  return { update, frame }
}
