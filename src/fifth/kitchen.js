const fifthKitchen = (() => {
  const { dishes, buildings, has } = fifthCatalog
  const { courses, goals, route, solution, matched, gauge, hot, reserved } = fifthKitchenRules
  const { width, height, positions, draw, dining } = fifthKitchenArt
  const { icon, face, name, nickname, paint } = fifthUI
  const t = labelOf
  const keys = ['A', 'S', 'D', 'F']
  const courseName = index => t(['早餐摊', '午餐高峰', '晚霞盛宴', '星夜双拍'],
    ['Breakfast', 'Lunch rush', 'Sunset feast', 'Midnight duet'])[index]
  const dish = key => t(...dishes[key])
  let current

  function scores(order) {
    const score = key => order[key] >= goals[key] ? order[key] + ' ✓' : order[key] + '/' + goals[key]
    return `<div class="fkScores">
      <span>${t('最短路线', 'Clean trays')} <b>${score('tidy')}</b></span>
      <span>${t('金色节拍', 'Gold beats')} <b>${score('gold')}</b></span>
      <span>${t('接力', 'Handoffs')} <b>${score('handoffs')}</b></span>
    </div>`
  }

  function results(order) {
    if (!order?.finished) return ''
    const loot = order.loot || { milk: order.reward, timber: 1 }
    const prize = Object.entries(loot).map(([item, n]) =>
      `<span aria-label="${name(item)} +${n}">${icon(item)} +${n}</span>`)
    const stars = order.stars ? '★'.repeat(order.stars) + '☆'.repeat(3 - order.stars) : ''
    return `<div class="fkResults">
      <b>${dish(order.recipe)} ${stars} ${order.score ?? ''}</b>
      ${order.stars ? scores(order) : ''}
      <div class="fkLoot">${prize.join('')}</div>
    </div>`
  }

  function menu(game, preferred) {
    if (reserved(game.kitchen)) {
      const { recipe } = game.kitchen
      return `<p>${t('食材已备好。一人备料，一人掌勺，合作完成四轮出餐。',
        'Ingredients ready! Route the food and tend the pans together across four courses.')}</p>
        <div class="fkChoices">
          <button type="button" class="fiBtn fiMain" data-kitchen="service" data-recipe="${recipe}">
            ${icon(buildings[recipe]?.[0] || 'kitchen')} ${t('继续制作', 'Continue · ')}${dish(recipe)}
          </button>
        </div>`
    }

    const choices = Object.keys(dishes).filter(key => key === 'soup' || has(game, key))
    if (choices.includes(preferred)) choices.unshift(...choices.splice(choices.indexOf(preferred), 1))
    const options = choices.map((key, i) => {
      const item = buildings[key]?.[0]
      const cost = item ? name(item) + ' ×1' : t('免费', 'Free')
      const best = game.kitchen?.best?.[key]
      const record = best ? ' · ' + t('最佳 ', 'Best ') + best : ''
      const disabled = item && !game.chest[item] ? 'disabled' : ''
      return `<button type="button" class="fiBtn ${i ? '' : 'fiMain'}" data-kitchen="service" data-recipe="${key}" ${disabled}>
        ${icon(item || 'kitchen')}
        <span>${dish(key)}<small>${disabled ? t('需要', 'Need ') : ''}${cost}${record}</small></span>
      </button>`
    })

    return `${results(game.kitchen)}
      <p>${t('选一道招牌菜，一人备料，一人看火，合作完成四轮出餐。', 'Pick a dish for four courses. One pal routes the food and another tends the pans.')}</p>
      <div class="fkChoices">${options.join('')}</div>`
  }

  function checkpoint(order) {
    const choices = [
      ['guide', t('指路灯', 'Guide light'), t('标出每盘第一个开关', 'Mark the first switch')],
      ['steady', t('慢火', 'Steady heat'), t('扩大绿色区域', 'Widen the green zones')],
    ]
    const buttons = choices.map(([perk, title, help]) =>
      `<button type="button" class="fiBtn" data-kitchen="next" data-perk="${perk}">
        ${icon(perk === 'guide' ? 'lamp' : 'kitchen')}
        <span>${title}<small>${help}</small></span>
      </button>`)
    return `<div class="fkHeading"><b>${courseName(order.course)} ✓</b><strong>${order.score} ${t('分', 'pts')}</strong></div>
      ${scores(order)}
      <p>${courseName(order.course + 1)} · ${t('选一项助力', 'Choose one boost')}</p>
      <div class="fkChoices">${buttons.join('')}</div>`
  }

  function stations(order) {
    const { course } = order
    const { lanes, beats } = courses[course]
    const timing = beats > 1
      ? t('点击绿色，换人装盘可加分。', 'Tap in green. Swap to plate for a bonus.')
      : t('指针进入绿色时点击，金色加分。', 'Tap in green. Gold earns extra points.')
    const gates = positions(lanes).map(({ x, y, row }, i) => {
      const label = t(`切换第${row + 1}和${row + 2}行`, `Swap lanes ${row + 1} and ${row + 2}`)
      return `<button type="button" class="fkSwitch" data-kitchen="flip" data-index="${i}"
        aria-keyshortcuts="${i + 1}" aria-label="${i + 1} · ${label}"
        style="left:${x / width * 100}%;top:${y / height(lanes) * 100}%">${i + 1}</button>`
    })
    const pans = keys.slice(0, lanes).map((key, i) =>
      `<button type="button" class="fiBtn fkPan" data-kitchen="stir" data-index="${i}" aria-keyshortcuts="${key}">
        <kbd>${key}</kbd><span class="fkItem"></span>
        <span class="fkMeter" aria-hidden="true"><i></i><b></b><em></em></span>
        <span class="fkBeat"></span>
      </button>`)

    return `<div class="fkHeading">
        <b>${course + 1}/${courses.length} · ${courseName(course)} <span>${dish(order.recipe)}</span></b>
        <strong class="fkScore"></strong>
      </div>
      <div class="fkDeck" data-lanes="${lanes}">
        <div class="fkBoard" style="--board-ratio:${width / height(lanes)}">
          <canvas width="${width}" height="${height(lanes)}" role="img"></canvas>
          <div class="fkGates">${gates.join('')}</div>
        </div>
        <div class="fkControls">
          <div class="fkStation">
            <div class="fkRole"><b>${t('备料', 'Prep')}</b><span class="fkPrep"></span><strong class="fkTurns"></strong></div>
            <p class="fkHint" role="status"></p>
            <button type="button" class="fiBtn fiMain" data-kitchen="send" aria-keyshortcuts="E">
              <span></span><kbd>E</kbd>
            </button>
          </div>
          <div class="fkStation">
            <div class="fkRole"><b>${t('掌勺', 'Cook')}</b><span class="fkCook"></span><strong class="fkChain"></strong></div>
            <p class="fkTiming">${timing}</p>
            <div class="fkPans">${pans.join('')}</div>
          </div>
        </div>
      </div>`
  }

  function open(host, kind, api, preferred) {
    close()
    const root = document.createElement('section')
    root.className = 'fiKitchen'
    root.tabIndex = -1
    const find = selector => root.querySelector(selector)
    let order, mode, ctx, delivery, legacy, selectionHtml
    let crew = []
    let pans = []
    let painted = -1000

    function showPrep() {
      const { prep, course, sent, perk } = order
      const { lanes, trays } = courses[course]
      const count = prep ? matched(prep) : lanes
      const ready = prep && count === lanes
      const send = find('[data-kitchen="send"]')
      send.disabled = !ready || hot(order)
      send.querySelector('span').textContent = prep
        ? t('送出第 ', 'Send tray ') + (sent + 1) + '/' + trays
        : t('全部送达', 'All trays sent') + ' ✓'

      const gates = find('.fkGates')
      gates.hidden = !prep || !!delivery
      const help = find('.fkHint')
      const turns = find('.fkTurns')
      if (!prep) {
        turns.textContent = ''
        help.textContent = t('最后一盘，完成所有炉灶。', 'Last tray! Finish every pan.')
        ctx.canvas.setAttribute('aria-label', help.textContent)
        return
      }

      const assisted = (perk === 'guide' && !prep.flips) || prep.flips > prep.par + 1
      const guide = assisted ? solution(prep)[0] : null
      const rows = []
      for (const [i, gate] of gates.querySelectorAll('button').entries()) {
        gate.setAttribute('aria-pressed', String(Boolean(prep.mask & (1 << i))))
        gate.classList.toggle('fkGuide', guide === i)
      }

      const right = route(prep.input, prep.mask)
      for (const [i, item] of prep.target.entries()) {
        rows.push(`${i + 1} · ${name(right[i])} → ${name(item)}`)
      }

      ctx.canvas.setAttribute('aria-label', rows.join(', '))
      turns.textContent = t('切换 ', 'Flips ') + prep.flips + '/' + prep.par
      if (!ready) {
        help.textContent = t('点开关，把食材送到对应锅里。', 'Flip switches to match each pot.') + ` ${count}/${lanes}`
      } else if (hot(order)) {
        help.textContent = t('路线已准备好，等上一盘出锅。', 'Ready. Finish the pans to send.')
      } else {
        help.textContent = prep.flips === prep.par
          ? t('最短路线，金色区域扩大！', 'Clean route! Wider gold zones.')
          : t('所有食材已对齐，可以送出。', 'All matched. Send the tray!')
      }
    }

    function showPans() {
      const { recipe, pots, prep } = order
      const stir = recipe.endsWith('Creamery') ? t('搅拌', 'Churn') :
        recipe.endsWith('Bakery') ? t('翻面', 'Flip') : t('搅拌', 'Stir')
      for (const [i, button] of pans.entries()) {
        const pot = pots[i]
        const item = pot?.item || prep.target[i]
        const holder = button.querySelector('.fkItem')
        if (holder.firstElementChild?.dataset.fiIcon !== item) {
          holder.innerHTML = icon(item)
          paint(holder)
        }

        const label = button.querySelector('.fkBeat')
        const meter = button.querySelector('.fkMeter')
        button.disabled = !pot || !!pot.done
        button.dataset.grade = ''
        meter.hidden = button.disabled
        const action = pot?.beat ? t('装盘', 'Plate') : stir
        if (!pot) {
          label.textContent = t('待上料', 'Waiting')
        } else if (pot.done) {
          const chef = api.members.find(member => member.id === pot.chef)
          if (chef) {
            meter.innerHTML = face(chef) + nickname(chef)
            meter.hidden = false
            paint(meter)
          }
          label.textContent = pot.perfect ? t('金牌 ★', 'Gold ★') : t('完成 ✓', 'Done ✓')
        } else {
          if (!meter.querySelector('i')) meter.innerHTML = '<i></i><b></b><em></em>'
          label.textContent = pot.misses >= 2 ? t('帮忙', 'Assist') : pot.misses ? t('再试', 'Retry') : action
          label.dataset.action = label.textContent
          const { center, width, gold } = gauge(order, pot, gameTime())
          const zone = meter.querySelector('i')
          const bonus = meter.querySelector('b')
          zone.style.left = (center - width) * 100 + '%'
          zone.style.width = width * 200 + '%'
          bonus.style.left = (center - gold) * 100 + '%'
          bonus.style.width = gold * 200 + '%'
          bonus.hidden = !!pot.misses
        }

        button.setAttribute('aria-label', `${keys[i]} · ${name(item)} · ${label.textContent}`)
      }
    }

    function roles() {
      const prep = crew.find(p => p.id === (order.prep?.by || order.sender || order.by)) || crew[0]
      const cooks = crew.filter(p => p !== prep)
      find('.fkPrep').innerHTML = prep ? nickname(prep) : ''
      find('.fkCook').innerHTML = cooks.map(nickname).join(' · ') || (prep ? nickname(prep) : '')
    }

    function render() {
      const playing = mode === 'service'
      root.innerHTML = playing ? stations(order) : `<div class="fkRest">
        <canvas width="${width}" height="166" aria-hidden="true"></canvas><div class="fkSelection"></div></div>`
      ctx = find('canvas').getContext('2d')
      pans = [...root.querySelectorAll('.fkPan')]
      host.replaceChildren(root)
      host.scrollTop = 0
      root.focus({ preventScroll: true })
    }

    function update() {
      const previous = order
      const focused = root.contains(document.activeElement)
      order = api.game.kitchen
      if (order?.plates && !order.finished && !reserved(order)) {
        if (legacy) return fifthParty.update()
        legacy = true
        return fifthParty.open(host, kind, api, preferred)
      }

      if (legacy) {
        fifthParty.close()
        legacy = false
        mode = null
      }

      const present = api.crew || []
      crew = api.members.filter(member => present.includes(member.id))
      if (!crew.length) crew = api.members
      const next = order?.course == null || order.finished ? 'menu' : order.prep || hot(order) ? 'service' : 'break'
      const sameCourse = previous?.round === order?.round && previous?.course === order?.course
      if (next !== mode || !sameCourse) {
        if (mode === 'service') chime([523, 659, 784, 1047])
        mode = next
        delivery = null
        selectionHtml = null
        render()
      }

      if (mode !== 'service') {
        const selection = find('.fkSelection')
        const html = mode === 'menu' ? menu(api.game, preferred) : checkpoint(order)
        if (selectionHtml !== html) {
          selectionHtml = html
          selection.innerHTML = html
          paint(selection)
        }
      } else {
        if (sameCourse && order.sent > previous.sent) {
          if (!reduce && !motionPreference.matches) delivery = { tray: previous.prep, at: performance.now() }
          chime([523, 784])
        } else if (sameCourse) {
          if (order.score > previous.score) ding(order.gold > previous.gold ? 988 : 784)
          else if (order.prep?.mask !== previous.prep?.mask) ding(440, .035, .12)
          else if (order.pots.some((p, i) => p.misses > previous.pots[i]?.misses)) ding(247)
        }

        find('.fkScore').textContent = order.score + t(' 分', ' pts')
        find('.fkChain').textContent = order.chain > 1 ? t('连击 ×', 'Combo ×') + order.chain : ''
        roles()
        showPrep()
        showPans()
      }

      painted = -1000
      frame(performance.now())
      if (focused && !root.contains(document.activeElement)) root.focus({ preventScroll: true })
    }

    function frame(ms) {
      if (legacy) return fifthParty.frame(ms)
      const still = reduce || motionPreference.matches
      if (ms - painted < (still ? 100 : 33)) return
      painted = ms
      const phase = still ? 0 : sceneClock(ms)
      if (mode !== 'service') {
        const recipe = order?.recipe || preferred || 'soup'
        dining(ctx, crew, recipe, order?.course || 0, mode === 'break' || order?.finished, phase)
        return
      }

      if (delivery) {
        delivery.progress = (ms - delivery.at) / 500
        if (delivery.progress >= 1) {
          delivery = null
          find('.fkGates').hidden = !order.prep
        }
      }

      draw(ctx, order, crew, phase, delivery)
      const now = gameTime()
      for (const [i, pot] of order.pots.entries()) {
        if (pot.done) continue
        const { marker, perfect, hit, assisted } = gauge(order, pot, now)
        const button = pans[i]
        const grade = assisted ? 'assist' : perfect ? 'gold' : hit ? 'hit' : ''
        if (grade !== button.dataset.grade) {
          button.dataset.grade = grade
          const label = button.querySelector('.fkBeat')
          if (still) label.textContent = hit && !assisted ? t('现在！', 'Now!') : label.dataset.action
        }
        const needle = button.querySelector('em')
        needle.hidden = assisted || still
        if (!needle.hidden) needle.style.left = marker * 100 + '%'
      }
    }

    function act(button) {
      if (!button || button.disabled || api.busy) return
      const { kitchen: action, index, recipe, perk } = button.dataset
      const move = { type: 'kitchen', action, round: order?.round ?? 0 }
      if (action === 'service') return api.send({ ...move, recipe })
      move.course = order.course
      move.sent = order.sent

      if (action === 'next') move.perk = perk
      if (action === 'flip') {
        if (delivery || !order.prep) return
        move.index = Number(index)
        move.crossed = Boolean(order.prep.mask & (1 << move.index))
      }

      if (action === 'stir') {
        move.index = Number(index)
        move.attempts = order.pots[move.index].attempts
        move.at = Math.round(gameTime())
      }

      return api.send(move)
    }

    root.onclick = event => act(event.target.closest('button[data-kitchen]'))
    root.onkeydown = event => {
      if (mode !== 'service' || event.altKey || event.ctrlKey || event.metaKey) return
      const key = event.key.toUpperCase()
      if (!/^[1-6ASDFE]$/.test(key)) return
      const action = find(`[aria-keyshortcuts="${key}"]`)
      if (!action) return
      event.preventDefault()
      if (!event.repeat) act(action)
    }

    current = { update, frame, root }
    update()
  }

  function close() {
    if (!current) return
    fifthParty.close()
    current.root.remove()
    current = null
  }

  return {
    open, close,
    update() { current?.update() },
    frame(ms) { current?.frame(ms) },
  }
})()
