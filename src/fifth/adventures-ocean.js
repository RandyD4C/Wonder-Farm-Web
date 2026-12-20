function fifthVoyage(session) {
  // Keep crews on their old chart until landfall, including if a teammate
  // finished it in another window. All new departures use the expedition.
  let activity, classic
  function update() {
    const ship = session.state
    const oldChart = !!ship && ship.cleared === undefined
    if (oldChart !== classic) {
      classic = oldChart
      activity = classic ? fifthChartTrip(session) : fifthOceanQuest(session)
    }

    activity.update()
  }

  return { update, frame(ms) { activity?.frame(ms) } }
}

function fifthChartTrip(session) {
  const { root, t, name, send, api } = session
  const ports = [t('港口', 'Port'), t('珍珠屿', 'Pearl Cay'), t('日轮遗迹', 'Sun Ruins'), t('星晶岛', 'Star Isle')]
  const relics = [t('月光海螺', 'Moon conch'), t('太阳面具', 'Sun mask'), t('星之晶', 'Star gem')]
  const berths = [[38, 182], [93, 119], [184, 184], [278, 110]]
  const islands = [[10, 176], [70, 76], [184, 130], [292, 63]]
  const find = selector => root.querySelector(selector)
  const food = n => t('食物 ' + n, n + ' food')
  const hull = n => t('船体 ' + n, n + ' hull')
  let ship, chart, lastLeg, departure, painted, stamp

  function routeButton({ to, food: direct, sheltered, damage }) {
    const disabled = ship.food < sheltered && (ship.hull <= damage || ship.food < direct)
    const hint = food(direct) + ' + ' + hull(damage) + t(' 或 ', ' or ') + food(sheltered)
    return `<button data-port="${to}" ${disabled ? 'disabled' : ''}>
      ${ports[to]}<small>${hint}</small>
    </button>`
  }

  function choices() {
    const start = label => `<button data-act="start" class="fa-primary">${label}</button>`
    if (!ship) {
      return `<p>${t('带回三件宝物。食物要够返航，船体至少要剩 1 点。', 'Bring all three relics home. Save food for the return trip and keep at least 1 hull.')}</p>
        ${start(t('出航', 'Set sail'))}`
    }

    if (ship.status === 'won') {
      return `<h3>${t('三件宝物已运回港口！', 'All three relics home!')}</h3>${start(t('下一次探险', 'Next voyage'))}`
    }

    if (ship.status === 'lost') {
      return `<p>${t('补给不足，无法继续航行。', 'No route is safe with the supplies left.')}</p>${start(t('重新出航', 'Try again'))}`
    }

    if (lastLeg && !lastLeg.supply) {
      return `<h3>${relics[lastLeg.to - 1]} ✓</h3>
        <p>${name(lastLeg.captain)} · ${ports[lastLeg.to]}${lastLeg.bonus ? t(' · 接力食物 +1', ' · Handoff +1 food') : ''}</p>
        <div class="fa-row">
          <button data-act="food">${t('采集食物 +1', 'Forage +1 food')}</button>
          <button data-act="hull">${t('修船 +1', 'Repair +1 hull')}</button>
        </div>`
    }

    if (!ship.plan) {
      const prompt = ship.relics.length === 3 ? t('规划返航路线', 'Chart the way home') : t('选择下一站', 'Chart the next stop')
      return `<b>${prompt}</b>${ship.choices.map(routeButton).join('')}`
    }

    const { by, to } = ship.plan
    const route = ship.choices.find(option => option.to === to)
    const alternatives = ship.choices.filter(option => option.to !== to)
    const bonus = by === api.me
      ? t('让队友掌舵可多得 1 份食物。', 'Earn 1 extra food if a teammate takes the helm.')
      : t('你掌舵可多得 1 份食物。', 'Take the helm for 1 extra food.')
    return `<h3>${name(by)} → ${ports[to]}</h3>
      ${to ? `<p>${bonus}</p>` : ''}
      <button data-act="direct" ${ship.food < route.food || ship.hull <= route.damage ? 'disabled' : ''}>
        ${t('穿越暗礁', 'Cross the reef')}<small>${food(route.food)} + ${hull(route.damage)}</small>
      </button>
      <button data-act="sheltered" ${ship.food < route.sheltered ? 'disabled' : ''}>
        ${t('绕道避险', 'Sheltered route')}<small>${food(route.sheltered)}</small>
      </button>
      ${alternatives.length ? `<details><summary>${t('更改航线', 'Change course')}</summary>
        ${alternatives.map(routeButton).join('')}</details>` : ''}`
  }

  function logbook() {
    if (!lastLeg) return ''
    const entries = ship.legs.map(leg => {
      const path = leg.path === 'direct' ? t('穿越暗礁', 'Reef') : t('绕道', 'Sheltered')
      const supply = leg.supply ? ` · ${name(leg.gatheredBy)} +1 ${leg.supply === 'food' ? t('食物', 'food') : t('船体', 'hull')}` : ''
      const charted = t('领航 ', 'Charted by ') + name(leg.navigator)
      const sailed = t('掌舵 ', 'Sailed by ') + name(leg.captain)
      return `<li><b>${ports[leg.to]} · ${path}</b> ${charted} · ${sailed}${supply}</li>`
    })
    return `<details><summary>${t('航海日志', 'Voyage log')}</summary><ol>${entries.join('')}</ol></details>`
  }

  function update() {
    const next = session.state
    const signature = JSON.stringify([next?.revision, api.members])
    if (signature === stamp) return
    const focus = root.contains(document.activeElement)
    if (next?.revision !== ship?.revision) {
      departure = ship?.plan && next?.legs.length === ship.legs.length + 1 ? performance.now() : null
      if (departure != null) chime(next.status === 'won' ? [523, 659, 784, 1047] : [392, 659])
    }

    ship = next
    stamp = signature
    lastLeg = ship?.legs.at(-1)
    const prizes = relics.map((label, index) => {
      const found = ship?.relics.includes(index)
      const text = label + (found ? t(' 已收集', ' collected') : t(' 未收集', ' missing'))
      return `<canvas width="36" height="36" data-prize="${index}" class="${found ? '' : 'fa-missing'}"
        role="img" aria-label="${text}" title="${label}"></canvas>`
    })

    root.innerHTML = `<div class="fa-stats">
        <b>${t('探险 ', 'Voyage ')}${ship?.level ?? 1}</b>
        ${ship ? `<span>${food(ship.food)} · ${hull(ship.hull)}</span>` : ''}
        <div class="fa-prizes">${prizes.join('')}</div>
      </div>
      <div class="fa-chart">
        <canvas class="fa-sea" width="360" height="210" aria-label="${ports.join(' · ')}"></canvas>
        <div class="fa-orders" aria-live="polite">${choices()}</div>
      </div>
      ${logbook()}`
    chart = find('.fa-sea').getContext('2d')
    for (const prize of root.querySelectorAll('[data-prize]')) {
      drawIslandFind(prize.getContext('2d'), Number(prize.dataset.prize), 18, 18, 36)
    }

    painted = -Infinity
    frame(performance.now())
    if (focus) find('.fa-orders button:enabled')?.focus({ preventScroll: true })
  }

  root.onclick = event => {
    if (root.hasAttribute('aria-busy')) return
    const revision = ship?.revision ?? 0
    if (event.target === chart.canvas && ship?.status === 'ready') {
      const rect = chart.canvas.getBoundingClientRect()
      const x = (event.clientX - rect.left) * 360 / rect.width
      const y = (event.clientY - rect.top) * 210 / rect.height
      const to = islands.findIndex(([u, v]) => Math.hypot(x - u, y - v) <= 35)
      return find(`[data-port="${to}"]:enabled`)?.click()
    }

    const button = event.target.closest('button')
    if (!button) return
    const { act, port } = button.dataset
    if (port != null) return send({ action: 'chart', revision, to: Number(port) })
    if (act === 'start') return send({ action: 'launch', revision })
    if (act === 'food' || act === 'hull') return send({ action: 'gather', revision, supply: act })
    return send({ action: 'sail', revision, path: act })
  }

  function lane(from, to) {
    // Bend the track around the shrine and the rocks in the southern channel.
    const stops = {
      '01': [[42, 159], [66, 136]],
      '02': [[91, 170], [143, 184]],
      '03': [[95, 184], [155, 193], [219, 182], [253, 136]],
      '12': [[120, 145], [142, 172]],
      '13': [[135, 89], [195, 64], [235, 88]],
      '23': [[226, 179], [252, 149]],
    }
    const path = stops[[from, to].sort().join('')]
    return [berths[from], ...(from < to ? path : path.reverse()), berths[to]]
  }

  function position(track, progress) {
    const distance = progress * (track.length - 1)
    const index = Math.min(track.length - 2, Math.floor(distance))
    const [x, y] = track[index]
    const [u, v] = track[index + 1]
    return [x + (u - x) * (distance - index), y + (v - y) * (distance - index)]
  }

  function trace(track, color) {
    chart.save()
    chart.strokeStyle = color
    chart.lineWidth = 2.5
    chart.setLineDash([3, 4])
    chart.beginPath()
    for (const [x, y] of track) chart.lineTo(x, y)
    chart.stroke()
    chart.restore()
  }

  function frame(ms) {
    const still = reduce || motionPreference.matches
    if (ms - painted < (still ? 300 : 33)) return
    painted = ms
    const time = still ? 0 : sceneClock(ms)
    drawOceanIslands(chart, time)
    let [x, y] = berths[lastLeg?.to ?? 0]
    let direction = 1
    let moving = false
    if (ship) {
      for (const leg of ship.legs) trace(lane(leg.from, leg.to), '#fffacdbe')
      if (ship.plan) {
        const from = lastLeg?.to ?? 0
        trace(lane(from, ship.plan.to), '#ffec59')
        direction = ship.plan.to > from ? 1 : -1
      }

      if (departure != null && !still && ms - departure < 1050) {
        const progress = Math.max(0, (ms - departure) / 1050)
        const point = position(lane(lastLeg.from, lastLeg.to), progress)
        x = point[0]
        y = point[1]
        moving = true
        direction = lastLeg.to > lastLeg.from ? 1 : -1
      }

      for (const choice of ship.choices) {
        if (ship.plan && choice.to !== ship.plan.to) continue
        if (ship.food < choice.sheltered && (ship.food < choice.food || ship.hull <= choice.damage)) continue
        const [u, v] = islands[choice.to]
        const top = v - (choice.to ? 47 : 32) + Math.round(Math.sin(time * 4) * 2)
        for (let i = 0; i < 7; i++) {
          chart.fillStyle = '#452732'
          chart.fillRect(u - 8 + i, top + i, 17 - i * 2, 4)
        }
        for (let i = 0; i < 6; i++) {
          chart.fillStyle = '#ffec6d'
          chart.fillRect(u - 6 + i, top + i + 1, 13 - i * 2, 1)
        }
      }
    }

    chart.save()
    chart.translate(Math.round(x), Math.round(y))
    chart.scale(.5, .5)
    drawOceanBoat(chart, 0, 0, time, direction, moving ? 1 : 0, 'idle')
    chart.restore()
  }

  return { update, frame }
}
