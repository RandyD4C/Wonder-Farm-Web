const townGuard = (() => {
  const panel = $('defense')
  const ufo = $('townUfo')
  const clock = ufo.querySelector('strong')
  const ship = ufo.querySelector('canvas').getContext('2d')
  const { state, responseTime } = invasion
  const { heroes } = townCombat
  const tr = labelOf
  const text = (pair) => tr(...pair)
  let previous = null
  let mapVisible = false
  let shipVisible = false
  let arrival = null
  const flightTime = 1350
  let lastPaint = -1000
  let shot = -1
  let target = -1
  let picks = []
  let rosterScroll = 0

  drawDefender($('townGuard').querySelector('canvas').getContext('2d'), 'villager', 24, 24, 0, 'act')

  function show(mode, html) {
    panel.dataset.mode = mode
    panel.innerHTML = html
    if (!panel.open) panel.showModal()
    panel.scrollTop = 0
    for (const cv of panel.querySelectorAll('[data-hero]')) {
      drawDefender(cv.getContext('2d'), cv.dataset.hero, 24, 24, 0)
    }
    for (const cv of panel.querySelectorAll('[data-coin]')) ghIcon(cv.getContext('2d'), 'coin')
  }

  const coin = '<canvas data-coin width="32" height="32" aria-hidden="true"></canvas>'
  function previewCrew(brief) {
    const crew = panel.querySelector('.guardCrew')
    const message = panel.querySelector('.guardBrief')
    let selected
    for (const id of state.lineup) {
      const foe = townCombat.foes[id]
      const name = (foe.leader ? tr('首领 · ', 'Leader · ') : '') + text(foe.name)
      const button = document.createElement('button')
      button.setAttribute('aria-label', name)
      button.setAttribute('aria-pressed', 'false')
      button.title = name
      if (foe.leader) button.className = 'guardLeader'
      const cv = document.createElement('canvas')
      cv.width = cv.height = 48
      drawInvader(cv.getContext('2d'), id, 24, 24)
      button.append(cv)
      button.onclick = () => {
        selected?.setAttribute('aria-pressed', 'false')
        selected = selected === button ? null : button
        selected?.setAttribute('aria-pressed', 'true')
        message.textContent = selected ? name + ' · ' + text(foe.description) : brief
      }
      crew.append(button)
    }
  }

  function roster() {
    const offerId = panel.querySelector('[data-buy]')?.dataset.buy
    const brief = state.practice
      ? tr('选择 1–4 名队员演练。没有奖励，建筑不会受损。', 'Pick 1–4 defenders. Practice gives no rewards and buildings are safe.')
      : state.alert
        ? tr(
            `选择 1–4 名队员。战胜可获 ${invasion.reward} 金币，战败损失 1–2 座建筑。`,
            `Pick 1–4 defenders. Win ${invasion.reward} coins or lose 1–2 buildings.`,
          )
        : tr(
            '飞碟出现后，30 秒内点击迎战。只有正式入侵才会损坏建筑。',
            'Tap the UFO within 30s. Only real invasions can damage buildings.',
          )
    const cards = Object.entries(heroes)
      .map(([id, hero]) => {
        const owned = state.unlocked.includes(id)
        const slot = picks.indexOf(id)
        return `<button class="guardPick" data-pick="${id}" ${owned ? 'aria-pressed="' + (slot >= 0) + '"' : ''}>
        <canvas width="48" height="48" data-hero="${id}"></canvas>
        ${owned ? `<i>${slot >= 0 ? slot + 1 : ''}</i>` : `<span class="guardPrice">${coin}${num(hero.price)}</span>`}
        <b>${text(hero.name)}</b>
        <small>${hero.hp} HP · ${hero.attack} ${tr('攻击', 'ATK')}</small>
        <strong>${text(hero.skill)}</strong>
        <span>${text(hero.description)}</span>
      </button>`
      })
      .join('')
    show(
      'roster',
      `<header class="guardHead">
        <h2 id="guardTitle">${tr('小镇卫队', 'Town Guard')}</h2>
        ${state.alert ? '<div class="guardCrew"></div>' : ''}
        <b>${coin}${num(s.cash)}</b>
        <button class="secondary" data-guard="close" aria-label="${tr('关闭', 'Close')}">×</button>
      </header>
      <p class="guardBrief" aria-live="polite">${brief}</p>
      <div class="guardRoster">${cards}</div>
      <footer class="guardFoot">
        <b aria-live="polite" id="guardCount">${tr('已选', 'Squad')} ${picks.length}/4</b>
        ${state.alert ? '' : `<button data-guard="practice" class="secondary" title="${tr('召唤演练飞碟，无奖励或损失', 'Summon a UFO without rewards or damage')}">
          <canvas width="84" height="54" aria-hidden="true"></canvas>${tr('演练', 'Practice')}
        </button>`}
        <button data-guard="deploy" class="mainbtn" ${picks.length ? '' : 'disabled'}>${
          state.practice ? tr('开始演练', 'Start practice') : state.alert ? tr('迎战', 'Defend town') : tr('保存阵容', 'Save squad')
        }</button>
      </footer>`,
    )
    if (state.alert) previewCrew(brief)
    const icon = panel.querySelector('[data-guard="practice"] canvas')
    if (icon) drawUfo(icon.getContext('2d'), 42, 27, 0)
    if (offerId) {
      panel.querySelector('.guardRoster').scrollTop = rosterScroll
      panel.querySelector(`[data-pick="${offerId}"]`).focus({ preventScroll: true })
    }
  }

  function offer(id) {
    rosterScroll = panel.querySelector('.guardRoster').scrollTop
    const hero = heroes[id]
    const short = hero.price - s.cash
    show(
      'offer',
      `<canvas width="48" height="48" data-hero="${id}"></canvas>
      <h2 id="guardTitle">${text(hero.name)}</h2>
      <p><b>${text(hero.skill)}</b> · ${text(hero.description)}</p>
      <p>${
        short > 0
          ? tr('还差 ' + num(short) + ' 金币', 'You need ' + num(short) + ' more coins.')
          : tr('永久加入小镇卫队。', 'Joins your guard permanently.')
      }</p>
      <footer class="guardFoot">
        <button class="secondary" data-guard="back">${tr('返回', 'Back')}</button>
        <button class="mainbtn" data-buy="${id}" ${short > 0 ? 'disabled' : ''}>${tr('招募', 'Recruit')} ${coin} ${num(hero.price)}</button>
      </footer>`,
    )
  }

  function report() {
    const { result, damage, practice, squad = state.squad } = state.report
    const won = result === 'win'
    const titles = practice
      ? {
          win: tr('演练胜利！', 'Practice victory!'),
          missed: tr('演练超时', 'Practice timed out'),
          loss: tr('演练结束', 'Practice ended'),
        }
      : {
          win: tr('守卫成功！', 'Town saved!'),
          missed: tr('飞碟入侵', 'The UFO struck'),
          loss: tr('防守失利', 'Guard defeated'),
        }
    const message = damage.length
      ? tr(
          `${damage.length} 座建筑被摧毁，可半价重建。`,
          `${damage.length} ${damage.length === 1 ? 'building' : 'buildings'} destroyed. Rebuild at half price.`,
        )
      : tr('没有建筑受损。', 'No buildings were damaged.')
    show(
      'report',
      `<div class="guardResult">${
        won
          ? squad.map((id) => `<canvas width="48" height="48" data-hero="${id}"></canvas>`).join('')
          : '<canvas width="84" height="54" id="guardShip"></canvas>'
      }</div>
      <h2 id="guardTitle">${titles[result]}</h2>
      ${practice ? '' : won ? `<p class="guardReward">${coin} +${num(invasion.reward)}</p>` : `<p>${message}</p>`}
      <button class="mainbtn" data-guard="close">${damage.length ? tr('查看废墟', 'View ruins') : tr('返回小镇', 'Back to town')}</button>`,
    )
    if (!won) drawUfo($('guardShip').getContext('2d'), 42, 27, 0)
  }

  function open() {
    if (!inTown || panel.open || !invasion.canChange()) return
    if (state.report) return report()
    if (state.battle) return battleScene.open()
    picks = (state.practice ?? state).squad.slice()
    roster()
  }

  function close() {
    if (panel.dataset.mode === 'offer') return roster()
    if (state.battle) return battleScene.togglePause()
    const site = state.report?.damage[0]
    state.report = null
    panel.close()
    if (site != null) tFocus(site)
    save()
  }

  panel.addEventListener('cancel', (e) => {
    e.preventDefault()
    close()
  })
  panel.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (!button || button.disabled) return
    if (state.battle) return battleScene.click(button)
    const { guard, pick, buy } = button.dataset
    if (guard === 'close') return close()
    if (guard === 'back') return roster()
    if (guard === 'practice' && invasion.practice(picks)) {
      panel.close()
      if (C.getBoundingClientRect().top < 0) C.scrollIntoView({ block: 'start', behavior: 'instant' })
      return
    }
    if (pick) {
      if (!state.unlocked.includes(pick)) return offer(pick)
      if (picks.includes(pick)) picks.splice(picks.indexOf(pick), 1)
      else if (picks.length < 4) picks.push(pick)
      else {
        $('guardCount').textContent = tr('先移除一名队员', 'Deselect a defender first')
        return
      }
      ding(494, 0.03)
      for (const el of panel.querySelectorAll('[data-pick][aria-pressed]')) {
        const slot = picks.indexOf(el.dataset.pick)
        el.setAttribute('aria-pressed', slot >= 0)
        el.querySelector('i').textContent = slot < 0 ? '' : slot + 1
      }
      $('guardCount').textContent = tr('已选', 'Squad') + ' ' + picks.length + '/4'
      panel.querySelector('[data-guard="deploy"]').disabled = !picks.length
    }
    if (buy) {
      invasion.recruit(buy)
      if (state.unlocked.includes(buy) && picks.length < 4) picks.push(buy)
      roster()
    }
    if (guard === 'deploy' && picks.length) {
      invasion.deploy(picks)
      if (state.battle) battleScene.intro()
      else panel.close()
    }
  })
  $('townGuard').onclick = ufo.onclick = open

  // On phones players can scroll down to the building controls, past the UFO.
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.target === ufo) shipVisible = entry.intersectionRatio >= 0.5
        else mapVisible = entry.intersectionRatio >= 0.5
      }
    },
    { threshold: 0.5 },
  )
  observer.observe(C)
  observer.observe(ufo)
  document.addEventListener('visibilitychange', () => {
    previous = null
  })

  function flyIn() {
    // Move only the artwork. The sticky button stays measurable even above the clouds.
    arrival = ship.canvas.animate(
      [
        { transform: 'translate(-130%, -145%) scale(0.22) rotate(14deg)', easing: 'ease-in' },
        { transform: 'translate(-72%, -38%) scale(0.59) rotate(12deg)', offset: 0.32, easing: 'ease-out' },
        { transform: 'translate(6%, 14%) scale(1.05) rotate(-6deg)', offset: 0.68, easing: 'ease-in-out' },
        { transform: 'translate(-1%, -4%) scale(0.99) rotate(2deg)', offset: 0.86, easing: 'ease-in-out' },
        { transform: 'none' },
      ],
      flightTime,
    )
    // Drive the flight with playable Town time, just like the response clock.
    arrival.pause()
    ufo.classList.add('arriving')
  }

  function settle() {
    arrival?.cancel()
    arrival = null
    ufo.classList.remove('arriving')
  }

  function paintRaid() {
    // Only advance the effect when the alert clock is running. Targets are visual only.
    if (arrival || !shipVisible || previous === null) return
    const map = C.getBoundingClientRect()
    const saucer = ship.canvas.getBoundingClientRect()
    const scale = map.width / 480
    if (!scale || !saucer.width) return
    const x = (saucer.left + saucer.width / 2 - map.left) / scale
    const y = (saucer.top + (saucer.height * 48) / 54 - map.top) / scale
    const cycle = ((responseTime - state.remaining) * motionRate) / 1500
    const turn = Math.floor(cycle)

    function aim(i) {
      if (!invasion.eligible(i)) return
      const [u, v] = tPoint(i)
      const kind = T.grid[i].k
      const height = kind === 'mill' ? 28 : kind === 'park' ? 12 : 21
      const a = 240 + (u - tView.x) * tView.z
      const b = townMidY() + (v - height - tView.y) * tView.z
      // Avoid firing behind the pinned UFO, map controls, or outside the viewport.
      if (document.elementFromPoint(map.left + a * scale, map.top + b * scale) !== C) return
      return [a, b]
    }

    let point = shot === turn || motionPreference.matches ? aim(target) : null
    if (!point) {
      // Start in the foreground and prefer a clear gap below the ship.
      const start = Math.max(0, tTiles.indexOf(target))
      for (let j = 1; j <= tTiles.length; j++) {
        const i = tTiles[mod(start - j, tTiles.length)]
        const candidate = aim(i)
        if (!candidate) continue
        shot = turn
        target = i
        point = candidate
        if (candidate[1] > y + 30) break
      }
    }
    if (point) drawTownRaid(c, x, y, ...point, cycle - turn)
  }

  function frame(ms) {
    const elapsed = previous === null ? 0 : ms - previous
    previous = null
    if (!inTown || journey.home() || staleBook) {
      if (panel.open) panel.close()
      if (staleBook && !ufo.hidden) ufo.hidden = true
      return false
    }
    if (document.hidden) return false
    if (panel.open && state.battle) {
      if (battleScene.frame(ms)) {
        invasion.finish()
        if (state.report) report()
      } else return true
    }
    if (!sceneDetails.open() && !document.querySelector('dialog[open]')) {
      if (state.alert ? shipVisible && !ufo.hidden : mapVisible) {
        previous = ms
        if (arrival) {
          arrival.currentTime += elapsed * motionRate
          if (arrival.currentTime >= flightTime || motionPreference.matches) settle()
        } else invasion.advance(elapsed)
      }
      if (state.report || state.battle) open()
    }
    if (ufo.hidden === state.alert) {
      ufo.hidden = !state.alert
      $('townGuard').classList.toggle('hasAlert', state.alert)
      if (state.alert && state.remaining === responseTime && !motionPreference.matches) flyIn()
      else settle()
    }
    if (state.alert && ms - lastPaint >= 32) {
      lastPaint = ms
      const seconds = Math.ceil(state.remaining / 1000)
      const action = state.practice ? tr('演练', 'Practice') : tr('点击迎战', 'Tap to defend')
      const label = action + ' · ' + seconds + 's'
      if (clock.textContent !== label) clock.textContent = label
      ufo.classList.toggle('urgent', seconds <= 10)
      ship.clearRect(0, 0, 84, 54)
      drawUfo(ship, 42, 27, motionPreference.matches ? 0 : ((responseTime - state.remaining) * motionRate) / 1000)
    }
    return false
  }
  return { frame, paintRaid, playing: () => previous !== null }
})()
