// Scout the saved invasion crew without creating a battle or consuming a turn.
function openBattlefield(show, selected, animate) {
  const { lineup, practice } = invasion.state
  const { foes } = townCombat
  const tr = labelOf
  const text = pair => tr(...pair)
  const title = practice ? tr('入侵演练', 'Practice invasion') : tr('外星入侵', 'Alien invasion')
  const landing = animate && !motionPreference.matches
  show('preview', `
    <div class="guardField scoutField">
      <canvas id="guardValley" aria-hidden="true"></canvas>
      <div class="guardBeam"></div>
      <canvas id="guardShip" width="84" height="54" aria-hidden="true"></canvas>
      <canvas id="landingLights" aria-hidden="true"></canvas>
      <header>
        <h2 id="guardTitle">${title}</h2>
        <button class="secondary" data-guard="close" aria-label="${tr('返回小镇', 'Back to town')}">×</button>
      </header>
      <div class="scoutTeam">
        ${lineup.map(id => `
          <button data-alien="${id}" aria-controls="scoutInfo" ${landing ? 'disabled' : ''}>
            <span class="scoutBody"><canvas width="48" height="48" aria-hidden="true"></canvas></span>
            <b class="scoutName ${foes[id].leader ? 'guardLeader' : ''}">${text(foes[id].name)}</b>
          </button>`).join('')}
      </div>
    </div>
    <div class="guardCommands scoutCommands">
      <div id="scoutInfo" aria-live="polite" aria-atomic="true">
        <div class="scoutStats">
          <h3></h3><span id="scoutRole"></span>
          <b><canvas width="24" height="24" aria-hidden="true"></canvas><span id="scoutHP"></span></b>
          <b><canvas width="24" height="24" aria-hidden="true"></canvas><span id="scoutAttack"></span></b>
        </div>
        <p><strong id="scoutSkill"></strong> <span id="scoutEffect"></span></p>
      </div>
      <button class="squadNext" data-guard="heroes" ${landing ? 'disabled' : ''}>
        <span class="squadFaces" aria-hidden="true">
          ${['farmer', 'villager', 'chicken'].map(id => `<canvas data-hero="${id}" width="48" height="48"></canvas>`).join('')}
        </span>
        ${tr('下一步：你的队伍', 'Next: Your squad')}
        <svg viewBox="0 0 34 30" aria-hidden="true">
          <path d="M2 9h13V2h5l12 13-12 13h-5v-7H2z" fill="#fffbe0" stroke="#673123" stroke-width="3" stroke-linejoin="round"/>
        </svg>
      </button>
    </div>`)

  const panel = $('defense')
  const next = panel.querySelector('[data-guard="heroes"]')
  const valley = $('guardValley')
  const ship = $('guardShip').getContext('2d')
  const lights = $('landingLights')
  const crew = Array.from(panel.querySelectorAll('[data-alien]'), button => ({
    id: button.dataset.alien, button, ctx: button.querySelector('canvas').getContext('2d'),
  }))
  const icons = panel.querySelectorAll('.scoutStats canvas')
  drawMoveIcon(icons[0].getContext('2d'), 'cow')
  drawMoveIcon(icons[1].getContext('2d'), 'basic')

  function inspect(id) {
    selected = id
    for (const member of crew) member.button.setAttribute('aria-pressed', member.id === id)
    const alien = foes[id]
    panel.querySelector('.scoutStats h3').textContent = text(alien.name)
    $('scoutRole').textContent = alien.leader ? tr('首领', 'Leader') : tr('队员', 'Crew')
    $('scoutRole').classList.toggle('guardLeader', !!alien.leader)
    $('scoutHP').textContent = alien.hp + ' HP'
    $('scoutAttack').textContent = alien.attack + tr(' 攻击', ' ATK')
    $('scoutSkill').textContent = text(alien.skill)
    $('scoutEffect').textContent = text(alien.description)
  }
  for (const { id, button } of crew) {
    button.onclick = () => {
      inspect(id)
      ding(590, 0.025, 0.1)
    }
  }
  inspect(selected)
  if (!landing) crew.find(member => member.id === selected).button.focus({ preventScroll: true })

  const start = sceneClock(performance.now())
  let lastPaint = -1000
  function frame(ms) {
    const t = sceneClock(ms)
    if (!next.disabled && ms - lastPaint < (reduce ? 60 : 30)) return
    lastPaint = ms
    drawGuardValley(valley)
    const time = motionPreference.matches ? 0 : t
    ship.clearRect(0, 0, 84, 54)
    drawUfo(ship, 42, 27, time)
    for (const { id, ctx } of crew) {
      ctx.clearRect(0, 0, 48, 48)
      drawInvader(ctx, id, 24, 24, time)
    }
    if (!next.disabled) return
    if (motionPreference.matches || drawGuardLanding(lights, ship.canvas, crew, t - start)) {
      lights.hidden = true
      for (const { button, ctx } of crew) {
        ctx.canvas.style.transform = ''
        button.disabled = false
      }
      next.disabled = false
      ding(330, 0.03, 0.25)
    }
  }
  frame(performance.now())
  return { frame, selected: () => selected }
}
