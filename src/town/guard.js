const townGuard = (() => {
  const panel = $('defense')
  const ufo = $('townUfo')
  const clock = ufo.querySelector('strong')
  const ship = ufo.querySelector('canvas').getContext('2d')
  const { state } = invasion
  const { heroes } = townCombat
  const tr = labelOf
  const text = (pair) => tr(...pair)
  let previous = null
  let mapVisible = false
  let shipVisible = false
  let lastPaint = -1000
  let picks = []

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
  function roster() {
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
        <b>${coin}${num(s.cash)}</b>
        <button class="secondary" data-guard="close" aria-label="${tr('关闭', 'Close')}">×</button>
      </header>
      <p class="guardBrief">${
        state.alert
          ? tr(
              `选择 1–4 名队员。战胜可获 ${invasion.reward} 金币，战败损失 1–2 座建筑。`,
              `Pick 1–4 defenders. Win ${invasion.reward} coins or lose 1–2 buildings.`,
            )
          : tr(
              '飞碟出现后，30 秒内点击迎战。超时或战败将损失 1–2 座建筑。',
              'Tap the UFO within 30s. A missed or lost battle destroys 1–2 buildings.',
            )
      }</p>
      <div class="guardRoster">${cards}</div>
      <footer class="guardFoot">
        <b aria-live="polite" id="guardCount">${tr('已选', 'Squad')} ${picks.length}/4</b>
        <button data-guard="deploy" class="mainbtn" ${picks.length ? '' : 'disabled'}>${
          state.alert ? tr('迎战', 'Defend town') : tr('保存阵容', 'Save squad')
        }</button>
      </footer>`,
    )
  }

  function offer(id) {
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
    const { result, damage } = state.report
    const won = result === 'win'
    const title = won
      ? tr('守卫成功！', 'Town saved!')
      : result === 'missed'
        ? tr('飞碟入侵', 'The UFO struck')
        : tr('防守失利', 'Guard defeated')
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
          ? state.squad.map((id) => `<canvas width="48" height="48" data-hero="${id}"></canvas>`).join('')
          : '<canvas width="84" height="54" id="guardShip"></canvas>'
      }</div>
      <h2 id="guardTitle">${title}</h2>
      ${won ? `<p class="guardReward">${coin} +${num(invasion.reward)}</p>` : `<p>${message}</p>`}
      <button class="mainbtn" data-guard="close">${damage.length ? tr('查看废墟', 'View ruins') : tr('返回小镇', 'Back to town')}</button>`,
    )
    if (!won) drawUfo($('guardShip').getContext('2d'), 42, 27, 0)
  }

  function open() {
    if (!inTown || panel.open || !invasion.canChange()) return
    if (state.report) return report()
    if (state.battle) return battleScene.open()
    picks = state.squad.slice()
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
      if (state.battle) battleScene.open()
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
    if (!document.querySelector('dialog[open]')) {
      if (state.alert ? shipVisible : mapVisible) {
        previous = ms
        invasion.advance(elapsed)
      }
      if (state.report || state.battle) open()
    }
    if (ufo.hidden === state.alert) {
      ufo.hidden = !state.alert
      $('townGuard').classList.toggle('hasAlert', state.alert)
    }
    if (state.alert && ms - lastPaint >= 32) {
      lastPaint = ms
      const seconds = Math.ceil(state.remaining / 1000)
      const label = tr('点击迎战', 'Tap to defend') + ' · ' + seconds + 's'
      if (clock.textContent !== label) clock.textContent = label
      ufo.classList.toggle('urgent', seconds <= 10)
      ship.clearRect(0, 0, 84, 54)
      drawUfo(ship, 42, 27, sceneClock(ms))
    }
    return false
  }
  return { frame }
})()
