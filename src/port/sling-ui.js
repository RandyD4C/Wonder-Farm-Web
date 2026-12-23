const slingUI = (() => {
  const t = labelOf, game = slingGame, box = $('sling')
  const perks = {
    magnet: ['水果磁铁', 'Fruit Magnet', '吸取更远的水果', 'Pick up fruit from farther away'],
    feather: ['羽毛翼', 'Feather Wings', '装载水果后下坠更慢', 'Sink more slowly with a heavy load'],
    double: ['双倍投递', 'Double Drop', '每次飞行可投下两颗水果', 'Drop twice per flight'],
    wide: ['加宽果篮', 'Wide Baskets', '更容易接住水果和滑翔机', 'Give every basket a wider opening'],
  }
  let run, canvas, g, drag, help, vx, vy, last, elapsed, settle
  let guide = [], trace = [], effects = []

  function entry() {
    return `<button id="slingDoor" data-intl-ignore aria-haspopup="dialog">
      <canvas width="56" height="38" aria-hidden="true"></canvas>${t('云港滑翔赛', 'Sky Port Sling')}
      <b>${run && run.phase !== 'result' ? t('继续', 'Resume') : t('开始', 'Play')} ›</b></button>`
  }
  function drawEntry() {
    const door = $('slingDoor')
    slingArt.glider(door.querySelector('canvas').getContext('2d'), 28, 19)
    door.onclick = open
  }

  function aim() {
    const preview = game.flight(run.board, run.powers, vx, vy)
    guide = []
    for (let i = 1; !preview.down && preview.x < (drag ? 375 : 221); i++) {
      game.step(preview)
      if (i % 14 === 0) guide.push({ x: preview.x, y: preview.y })
    }
  }
  function course() {
    vx = [112, 92, 93][run.course]
    vy = [-130, -122, -114][run.course]
    trace = []
    effects = []
    aim()
  }
  function start(seed) {
    run = game.seeded(seed)
    settle = elapsed = 0
    course()
    refresh()
  }

  function open() {
    box.innerHTML = `<header>
      <h2 id="slingTitle">${t('云港滑翔赛', 'Sky Port Sling')}</h2>
      <div id="slingPowers"></div>
      <span id="slingScore" aria-label="${t('得分', 'Score')}"></span>
      <button id="slingHelp" aria-label="${t('玩法', 'How to play')}">?</button>
      <button id="slingExit" aria-label="${t('关闭', 'Close')}">×</button>
    </header>
    <div id="slingStage">
      <canvas id="slingField" width="480" height="320" tabindex="0" aria-describedby="slingHint"
        aria-label="${t('滑翔赛道。用方向键瞄准，空格起飞或投递。', 'Flight course. Arrow keys to aim, Space to launch or drop.')}"></canvas>
      <div id="slingHud"></div>
      <div id="slingFeedback" role="status"></div>
      <section id="slingSheet" hidden></section>
    </div>
    <footer><div id="slingHint"></div><button id="slingAction"></button></footer>`
    canvas = $('slingField')
    g = canvas.getContext('2d')
    help = false
    last = 0
    if (!run || run.phase === 'result') start()
    else refresh()
    $('slingHelp').onclick = () => {
      help = !help
      cancelDrag()
      refresh()
      if (!help) canvas.focus({ preventScroll: true })
    }
    $('slingExit').onclick = () => box.close()
    $('slingAction').onclick = act
    canvas.onpointerdown = down
    canvas.onpointermove = move
    canvas.onpointerup = up
    canvas.onpointercancel = canvas.onlostpointercapture = cancelDrag
    canvas.oncontextmenu = e => e.preventDefault()
    box.showModal()
    if (!canvas.inert) canvas.focus({ preventScroll: true })
  }

  function powerIcon(id) {
    return `<canvas width="36" height="36" data-perk="${id}" title="${t(...perks[id])}"></canvas>`
  }
  function sheet() {
    if (help) {
      return `<h3>${t('玩法', 'How to play')}</h3>
        <p>${t('向右上方拖动瞄准，松开起飞。滑过水果即可收集，越重的水果下坠越快。', 'Drag up and right, then release. Fly through fruit to collect it. Heavier cargo pulls you down.')}</p>
        <p>${t('利用气流和蘑菇弹起。飞到果篮上方，点击投下最重的水果。带着剩余水果降落在果篮里，得分翻倍！', 'Ride updrafts and bounce off mushrooms. Tap above a basket to drop your heaviest fruit. Land the rest in a basket for double points!')}</p>
        <p>${t('草莓 100 分 · 西瓜 150 分 · 南瓜 200 分', 'Berry 100 · Melon 150 · Pumpkin 200')}</p>
        <p>${t('飞满 9 次并送达至少 3 颗水果，获得庄园奖励。', 'Finish all 9 launches with 3 or more fruit delivered for a farm reward.')}</p>
        <button data-do="back">${t('继续', 'Continue')}</button>`
    }
    if (run.phase === 'choose') {
      return `<h3>${t('选择一项能力', 'Choose a power')}</h3>` + run.choices.map(id => {
        const [zh, en, desc, tip] = perks[id]
        return `<button data-perk-id="${id}">${powerIcon(id)}<span>${t(zh, en)}<small>${t(desc, tip)}</small></span>›</button>`
      }).join('')
    }
    if (run.phase === 'result') {
      return `<canvas width="56" height="38" id="slingPilot"></canvas>
        <h3>${t('航程结束', 'Run complete')}</h3><strong>${num(run.score)} ${t('分', 'points')}</strong>
        <p>${t('送达 ' + run.delivered + ' 颗水果', run.delivered + ' delivered')} · ${t('最佳', 'Best')} ${num(P.slingBest || 0)}</p>
        <b>${run.delivered >= 3 ? adventureLoot.describe(run.farmReward) :
          t('送达 3 颗水果可获庄园奖励。', 'Deliver 3 fruit to earn a farm reward.')}</b>
        <button data-do="new">${t('新航线', 'New run')}</button>
        <button data-do="retry">${t('再飞一次', 'Retry same route')}</button>`
    }
    return ''
  }

  function refresh() {
    const panel = $('slingSheet'), aiming = run.phase === 'aim'
    panel.innerHTML = sheet()
    panel.hidden = !panel.innerHTML
    if ($('slingPilot')) slingArt.glider($('slingPilot').getContext('2d'), 28, 19)
    canvas.inert = !panel.hidden
    box.querySelector('footer').hidden = !panel.hidden
    $('slingHelp').hidden = ['choose', 'result'].includes(run.phase)
    $('slingHud').hidden = !panel.hidden
    $('slingHud').innerHTML = `<b>${t('航线', 'Course')} ${run.course + 1}/3</b><b>${t('飞行', 'Launch')} ${run.shot + 1}/3</b>`
    $('slingFeedback').hidden = !panel.hidden || !settle
    if (settle) {
      const f = run.flight
      const message = f.combo ? t('双倍得分！', 'Double delivery!') : f.points ? t('送达！', 'Delivered!') :
        f.landed ? t('空手降落', 'Empty landing') : t('未送达', 'Missed!')
      $('slingFeedback').textContent = message + (f.points ? '  +' + num(f.points) : '')
    }
    $('slingScore').textContent = '★ ' + num(run.score + (settle ? run.flight.points : 0))
    $('slingPowers').innerHTML = run.powers.map(powerIcon).join('')
    box.querySelectorAll('[data-perk]').forEach(el => slingView.power(el, el.dataset.perk))
    if (!panel.hidden) {
      panel.querySelector('button').focus({ preventScroll: true })
      return
    }
    canvas.classList.toggle('aiming', aiming)
    if (aiming) {
      $('slingHint').textContent = run.delivered >= 3 && $('passSling') ?
        t('已达标，飞满 9 次可得交付券。', 'Target met. Finish 9 launches for a pass.') :
        t('拖动瞄准，松开起飞。', 'Drag to aim. Release to fly.')
      $('slingAction').textContent = t('起飞', 'Launch')
      $('slingAction').disabled = false
    } else cargo()
  }

  function cargo() {
    const f = run.flight, btn = $('slingAction')
    btn.disabled = f.down || !f.drops || !f.cargo.length
    btn.textContent = t('投递', 'Drop') + (f.drops > 1 ? ' ×2' : '')
    $('slingHint').textContent = f.done ?
      (f.points ? t('送达 ' + f.delivered.length + ' 颗水果', f.delivered.length + ' delivered') :
        t('把水果投进果篮，或带着水果降落。', 'Drop fruit or land in a basket.')) :
      f.down ? t('投递中…', 'Delivering…') :
      !f.drops ? t('降落到果篮里，送达剩余水果。', 'Land in a basket with your cargo.') :
      !f.cargo.length ? t('滑过水果即可收集。', 'Fly through fruit to collect it.') :
      t('飞到果篮上方，点击投下' + fruitLabel(0, f.cargo[0].kind) + '。',
        'Tap above a basket to drop the ' + fruitLabel(0, f.cargo[0].kind).toLowerCase() + '.')
  }

  box.onclick = e => {
    const btn = e.target.closest('#slingSheet button')
    if (!btn) return
    if (btn.dataset.perkId) {
      game.choose(run, btn.dataset.perkId)
      chime([523, 659, 784])
      course()
      refresh()
    } else if (btn.dataset.do === 'back') {
      help = false
      refresh()
    } else start(btn.dataset.do === 'retry' ? run.seed : undefined)
    canvas.focus({ preventScroll: true })
  }
  function act() {
    if (help || settle || drag) return
    canvas.focus({ preventScroll: true })
    if (run.phase === 'aim') {
      trace = []
      guide = []
      elapsed = 0
      game.launch(run, vx, vy)
      ding(392)
      ding(659, .04, .32, .1)
      refresh()
    } else if (run.phase === 'fly' && game.drop(run.flight)) {
      ding(330)
      cargo()
    }
  }
  function down(e) {
    if (!e.isPrimary || e.button || help || settle) return
    e.preventDefault()
    canvas.focus({ preventScroll: true })
    if (run.phase === 'fly') return act()
    if (run.phase !== 'aim') return
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, vx, vy }
    canvas.setPointerCapture(e.pointerId)
  }
  function move(e) {
    if (drag?.id !== e.pointerId) return
    const scale = 480 / canvas.getBoundingClientRect().width
    const dx = (e.clientX - drag.x) * scale, dy = (e.clientY - drag.y) * scale
    if (Math.hypot(dx, dy) < 5) return
    // Drag towards the target, or pull back like a slingshot.
    vx = Math.min(142, 64 + Math.abs(dx) * .4)
    vy = Math.min(-12, Math.max(-188, -65 + dy * (dx < 0 ? -.84 : .84)))
    aim()
  }
  function up(e) {
    if (drag?.id !== e.pointerId) return
    move(e)
    drag = null
    act()
  }
  function cancelDrag() {
    if (!drag) return
    vx = drag.vx
    vy = drag.vy
    drag = null
    aim()
  }
  box.onkeydown = e => {
    if (help && e.key === 'Escape') {
      e.preventDefault()
      help = false
      refresh()
      canvas.focus()
    }
    if (e.target !== canvas || help || drag) return
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      if (!e.repeat) act()
    } else if (run.phase === 'aim' && e.key.startsWith('Arrow')) {
      e.preventDefault()
      if (e.key === 'ArrowLeft') vx = Math.max(64, vx - 4)
      if (e.key === 'ArrowRight') vx = Math.min(142, vx + 4)
      if (e.key === 'ArrowUp') vy = Math.max(-188, vy - 5)
      if (e.key === 'ArrowDown') vy = Math.min(-12, vy + 5)
      aim()
    }
  }

  function tick(time) {
    const f = run.flight, n = f.fruit.length, bounced = f.bounced, delivered = f.delivered.length
    game.step(f)
    if (!f.down && f.x > (trace.at(-1)?.x ?? 52) + 10) trace.push({ x: f.x, y: f.y })
    if (n !== f.fruit.length || delivered !== f.delivered.length || bounced !== f.bounced) {
      if (!reduce) effects.push({ x: f.x, y: f.y, start: time })
      if (delivered !== f.delivered.length) chime([784, 1047])
      else if (f.bounced !== bounced) chime([330, 659])
      else ding(523 * 2 ** (f.cargo.length / 6))
      cargo()
    }
    if (!f.done) return
    settle = 1.2
    if (f.combo) chime([659, 784, 988, 1319])
    else if (!f.points) ding(220)
    refresh()
  }

  function frame(ms) {
    if (!box.open) return false
    const delta = !last || document.hidden ? 0 : Math.min(.08, (ms - last) / 1000)
    last = ms
    if (!help && run.phase === 'fly') {
      if (settle) {
        settle = Math.max(0, settle - delta)
        if (!settle) {
          game.bank(run)
          if (run.phase === 'aim') aim()
          if (run.phase === 'result' && !staleBook && !olderJournal()) {
            if (run.delivered >= 3) {
              run.farmReward = adventureLoot.grant(s, 'sling')
              if (run.farmReward) globalThis.farmCloud?.record('sling', run.seed, run.powers, run.flights)
            }
            if (run.farmReward || run.score > (P.slingBest || 0)) {
              P.slingBest = Math.max(P.slingBest || 0, run.score)
              bookState.revision++
              save()
            }
          }
          refresh()
        }
      } else {
        elapsed += delta * .76
        while (elapsed >= game.dt && !settle) {
          tick(ms / 1000)
          elapsed -= game.dt
        }
      }
    }
    effects = effects.filter(fx => ms / 1000 - fx.start < .48)
    slingView.draw(g, run, trace, guide, effects, ms / 1000)
    return true
  }
  box.onclose = () => {
    cancelDrag()
    if ($('slingDoor')) $('slingDoor').querySelector('b').textContent =
      (run.phase === 'result' ? t('开始', 'Play') : t('继续', 'Resume')) + ' ›'
  }
  document.addEventListener('visibilitychange', () => {
    last = 0
    cancelDrag()
  })
  return { entry, drawEntry, frame, open }
})()
