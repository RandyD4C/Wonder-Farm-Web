const fifthParty = (() => {
  const { name, icon, nickname, hint, timeLeft } = fifthUI
  const { dishes, buildings, shoals, has } = fifthCatalog
  const t = labelOf
  const action = (key, label, main = false, disabled = false) =>
    `<button class="fiBtn${main ? ' fiMain' : ''}" data-party="${key}"${disabled ? ' disabled' : ''}>${label}</button>`
  const dish = key => t(...dishes[key])
  const crew = (api, code) => code ? nickname(api.members.find(p => p.id === code)) : ''
  let active

  function menu(game, preferred) {
    const choices = Object.keys(dishes).filter(key => key === 'soup' || has(game, key))
    const first = preferred && choices.includes(preferred) ? preferred : choices[0]
    return `<div class="fiDishes">${choices.map(key => {
      const item = buildings[key]?.[0]
      const cost = item ? `<small>${name(item)} ×1</small>` : ''
      return action('order ' + key, icon(item || 'kitchen') + `<span>${dish(key)}${cost}</span>`,
        key === first, item && !game.chest[item])
    }).join('')}</div>`
  }

  function kitchen(api, preferred) {
    const order = api.game.kitchen
    if (!order) return menu(api.game, preferred)
    if (order.finished) {
      return `<div class="fiPartyTitle"><b>${dish(order.recipe)}</b>
        <span>${name('milk')} +${order.reward} · ${name('timber')} +1</span></div>` +
        menu(api.game, preferred)
    }

    const cold = order.recipe.endsWith('Creamery')
    const served = order.plates.filter(p => p.served).length
    const slots = order.plates.map((plate, i) => {
      const left = plate.readyAt - gameTime()
      const actor = plate.served || plate.cooked || plate.prepared
      let task
      if (plate.served) task = action('served', t('已上桌', 'Served') + ' ✓', false, true)
      else if (!plate.prepared) task = action('prep ' + i, t('备料', 'Prep'), true)
      else if (!plate.cooked) task = action('cook ' + i, cold ? t('冷冻', 'Freeze') : t('烹饪', 'Cook'), true)
      else if (left > 0) task = action('wait', `<time data-done="${plate.readyAt}">${timeLeft(left)}</time>`, false, true)
      else task = action('serve ' + i, t('上桌', 'Serve'), true)
      return `<div>${task}<small>${crew(api, actor)}</small></div>`
    })
    return `<div class="fiPartyTitle"><b>${dish(order.recipe)}</b>
      <span>${t('上桌', 'Served')} ${served}/3</span></div>
      <div class="fiPlates">${slots.join('')}</div>
      ${served === 3 ? action('ring', icon('bell') + t('敲响晚餐铃', 'Ring the bell'), true) : ''}`
  }

  function fishing(api) {
    const trip = api.game.fishing
    if (!trip || trip.weight) {
      const fish = trip ? t(...shoals[trip.fish].name) + ' · ' + trip.weight.toFixed(2) + ' kg' : ''
      const prize = trip ? `<div class="fiPartyTitle"><b>${fish}</b>
        <span>${name('iceLotus')} +${trip.reward} · ${name('timber')} +1</span></div>` : ''
      return prize + action('cast', trip ? t('再次抛竿', 'Cast again') : t('抛竿', 'Cast'), true)
    }

    const target = trip.targets[trip.leg]
    const steer = trip.lane === target.lane
    const line = trip.tension === target.tension
    const meter = Array.from({ length: 5 }, (_, i) =>
      `<i class="${i === trip.tension ? 'active ' : ''}${i === target.tension ? 'goal' : ''}">${i + 1}</i>`)
    return `<div class="fiPartyTitle">
      <b>${t(...shoals[trip.fish].name)}</b><span>${t('收线', 'Reeled in')} ${trip.leg}/3</span>
    </div>
    <div class="fiCrew">
      <section><b>${t('掌舵', 'Steer')} ${crew(api, trip.captain)}</b>
        <span>${t('航道', 'Lane')} ${trip.lane + 1} → ${target.lane + 1} ${steer ? '✓' : ''}</span>
        <div class="fiActions">${action('steer -1', t('← 左', '← Left'), false, trip.lane === 0)}
          ${action('steer 1', t('右 →', 'Right →'), false, trip.lane === 4)}</div>
      </section>
      <section><b>${t('鱼线', 'Line')} ${crew(api, trip.angler)}</b>
        <div class="fiMeter" aria-label="${t('目标张力', 'Target tension')} ${target.tension + 1}">
          ${meter.join('')}</div>
        <div class="fiActions">${action('line -1', t('− 放松', '− Ease'), false, !trip.tension)}
          ${action('line 1', t('＋ 拉紧', '+ Pull'), false, trip.tension === 4)}</div>
      </section>
    </div>
    ${action('reel', t('收线', 'Reel in'), true, !line || !steer)}
    ${steer && line ? '' : hint(t('把船驶到鱼的上方，让张力对准绿色方框。',
      'Steer over the fish and match the line tension to the green box.'))}`
  }

  function open(host, kind, api, preferred) {
    const cooking = kind === 'kitchen'
    const root = document.createElement('section')
    root.className = 'fiParty'
    root.innerHTML = `<canvas width="480" height="${cooking ? 166 : 220}" aria-hidden="true"></canvas>
      <div class="fiTasks" aria-live="polite"></div>`
    host.replaceChildren(root)
    const controls = root.querySelector('.fiTasks')
    const g = root.querySelector('canvas').getContext('2d')
    let lastDraw = -1000
    let refresh = Infinity
    let view

    function update() {
      const order = api.game.kitchen
      const now = gameTime()
      refresh = Infinity
      if (cooking && order) {
        for (const plate of order.plates) {
          if (plate.readyAt > now) refresh = Math.min(plate.readyAt, refresh)
        }
      }

      const old = document.activeElement?.dataset.party
      const html = cooking ? kitchen(api, preferred) : fishing(api)
      if (view !== html) {
        controls.innerHTML = html
        view = html
        fifthUI.paint(controls)
        if (old) {
          const buttons = [...controls.querySelectorAll('button:not(:disabled)')]
          const target = buttons.find(b => b.dataset.party === old) ||
            buttons.find(b => cooking && b.dataset.party.split(' ')[1] === old.split(' ')[1])
          target?.focus({ preventScroll: true })
        }
      }
      lastDraw = -1000
    }

    controls.onclick = async event => {
      const control = event.target.closest('[data-party]')
      if (!control || api.busy || control.disabled) return
      const [action, value] = control.dataset.party.split(' ')
      const state = api.game[kind]
      const move = { type: kind, action, round: state?.round ?? 0 }
      if (cooking) {
        if (action === 'order') move.recipe = value
        else if (value !== undefined) move.index = Number(value)
      } else if (action !== 'cast') {
        move.leg = state.leg
        if (value !== undefined) {
          move.step = Number(value)
          move.from = action === 'steer' ? state.lane : state.tension
        }
      }

      if (await api.send(move)) {
        if (action === 'ring' || action === 'reel') chime([523, 659, 784, 1047])
        else ding(587)
      }
    }

    function frame(ms) {
      if (ms - lastDraw < (reduce ? 125 : 50)) return
      lastDraw = ms
      const now = gameTime()
      if (now >= refresh) update()
      for (const clock of controls.querySelectorAll('[data-done]')) {
        const text = timeLeft(Number(clock.dataset.done) - now)
        if (text !== clock.textContent) clock.textContent = text
      }
      const t = motionPreference.matches ? 0 : sceneClock(ms)
      fifthPartyArt[kind](g, api.game[kind], api.members, t)
    }

    active = { update, frame }
    update()
    frame(performance.now())
  }

  return {
    open,
    update() { active?.update() },
    frame(ms) { active?.frame(ms) },
    close() { active = null },
  }
})()
