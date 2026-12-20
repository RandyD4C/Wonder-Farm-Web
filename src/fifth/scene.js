const fifthScene = (() => {
  const { width, height, lots, plots, pond, camp, fire, dock, villagers, home } = fifthGeometry
  const { abs, max, min, round, sin, cos } = Math
  const ink = '#432638'
  const butter = '#fff5bd'
  const besideFalls = { x: 525, y: 341 }
  const belowFalls = { x: 456, y: 392 }
  const whaleSpot = view => view?.tall && view.width < 538 ? belowFalls : besideFalls
  const faces = new Map()
  const players = new Map()
  const away = {
    fish: [[424, 247], [496, 249], [399, 280], [504, 298]],
    guitar: [[359, 271], [283, 274], [275, 315], [368, 315]],
    bake: [[192, 204], [446, 208], [274, 157], [367, 157]],
    sleep: [[364, 314], [276, 314], [320, 315], [190, 203]],
  }

  function groupPhoto(members) {
    // Seats align behind the table. No changes to the live movement cache.
    return members.map((member, i) => ({
      member,
      x: camp.x + 72 * (i - (members.length - 1) / 2),
      y: camp.y - 18,
    }))
  }

  // Away friends have stable seats independent of who is looking at the map.
  function seatedFriends(state) {
    const seated = new Map()
    const next = { fish: 0, guitar: 0, bake: 0, sleep: 0 }
    for (const { id } of state.members) {
      const activity = state.game.away?.[id]
      if (!activity || id === state.me || state.presence.some(p => p.id === id)) continue
      const [x, y] = away[activity][next[activity]++]
      seated.set(id, { x, y, activity })
    }

    return seated
  }

  function crowded(x, y, taken) {
    return taken.some(p => abs(x - p.x) < 28 && abs(y - p.y) < 32)
  }

  const offsets = [
    [36, 0], [-36, 0], [36, -10], [-36, -10], [36, 12], [-36, 12],
    [36, 46], [-36, 46], [36, -46], [-36, -46], [0, 46], [0, -46],
    [72, 0], [-72, 0],
  ]

  function spaceBeside(x, y, taken) {
    for (const [dx, dy] of offsets) {
      const u = x + dx
      const v = y + dy
      if (crowded(u, v, taken)) continue
      if (fifthGeometry.walkable(u / width, v / height)) return { x: u, y: v }
    }

    return null
  }

  function join(friendId, state) {
    const friends = seatedFriends(state)
    const host = friends.get(friendId)
    if (!host) return null

    const taken = [...friends.values()]
    for (const p of state.presence) {
      if (p.id !== state.me) taken.push({ x: p.x * width, y: p.y * height })
    }

    for (const [id, point] of Object.entries(villagers)) {
      if (state.game.villagers?.[id]) taken.push(point)
    }

    const spot = spaceBeside(host.x, host.y, taken)
    return spot ? { x: spot.x / width, y: spot.y / height } : null
  }

  function movePlayers(state, t, still) {
    for (const id of players.keys()) {
      if (!state.members.some(member => member.id === id)) players.delete(id)
    }

    const seated = seatedFriends(state)
    const placed = [...seated.values()]
    state.members.forEach((member, i) => {
      const pos = state.presence.find(p => p.id === member.id) || home(i)
      const seat = seated.get(member.id)
      const host = seated.get(pos.with)
      let x = seat?.x ?? pos.x * width
      let y = seat?.y ?? pos.y * height
      if (!seat) {
        // Resolve coincident destinations for display only. Shared coordinates
        // stay unchanged when two friends click the same patch of grass.
        if (crowded(x, y, placed)) {
          const spot = spaceBeside(x, y, placed)
          if (spot) {
            x = spot.x
            y = spot.y
          }
        }

        placed.push({ x, y })
      }

      const p = players.get(member.id) || { x, y, time: t }
      const distance = Math.hypot(x - p.x, y - p.y)
      const dt = max(0, t - p.time)
      const snap = still || seat || p.away || distance < 0.5 || t < p.time
      const blend = snap ? 1 : min(1, dt * 220 / distance)
      p.x += (x - p.x) * blend
      p.y += (y - p.y) * blend
      p.walking = blend < 1
      p.away = !!seat
      p.host = host && !p.walking && Math.hypot(host.x - x, host.y - y) <= 75 ? host : null
      p.activity = seat?.activity || p.host?.activity
      p.emote = state.now - pos.emoteAt < 4000 ? pos.emote : null
      p.member = member
      p.time = t
      players.set(member.id, p)
    })

    return [...players.values()].sort((a, b) => a.y - b.y)
  }

  function portrait(index, sleeping) {
    const id = sleeping ? index + 6 : index
    if (!faces.has(id)) {
      const face = document.createElement('canvas')
      face.width = face.height = 32
      const g = face.getContext('2d')
      drawFarmBadge(g, 'avatar', index)
      if (sleeping) {
        const { box } = portPaint(g)
        const y = [16, 18, 15, 15, 15, 16][index]
        for (const x of [10, 21]) {
          const fur = ['#ffbd38', '#fffef2', '#ffed77', x === 10 ? '#50445b' : '#fffef2',
            x === 10 ? '#e59248' : '#ffcd74', '#d88143'][index]
          box(x - 1, y - 3, 4, 7, fur)
          box(x - 1, y + 1, 4, 1, ink)
          box(x - 2, y, 1, 1, ink)
          box(x + 3, y, 1, 1, ink)
        }
      }

      faces.set(id, face)
    }

    return faces.get(id)
  }

  function sharedSeat(g, p, t) {
    const { ball, box, line } = portPaint(g)
    const span = p.y === p.host.y && abs(p.x - p.host.x) < 50 ? p.host.x - p.x : 0
    const left = min(span, 0) - 16
    const right = max(span, 0) + 16
    const size = right - left
    const middle = round(span / 2)
    g.save()
    g.translate(round(p.x), round(p.y))
    ball(middle, 6, size / 2 + 2, 5, '#43263852')

    if (p.activity === 'sleep') {
      // A quilt and pillows for an afternoon nap.
      box(left, -13, size, 22, ink)
      box(left + 1, -12, size - 2, 20, '#864b99')
      for (let x = left + 2; x < right - 2; x += 6) {
        box(x, -12, 2, 20, '#c983af')
        box(x, 8, 2, 2, butter)
      }

      box(left + 2, 5, size - 4, 2, '#ffeaa4')
      for (const x of span ? [span, 0] : [0]) {
        box(x - 15, -23, 31, 15, ink)
        box(x - 14, -22, 29, 13, '#fff5cd')
        box(x - 13, -12, 27, 2, '#f4ae96')
      }
    } else {
      for (const x of [left + 3, right - 8]) {
        box(x, 0, 6, 9, ink)
        box(x + 1, 2, 4, 6, '#b75a31')
        box(x + 1, 4, 1, 4, '#ffaa52')
      }

      const fishing = p.activity === 'fish'
      const baking = p.activity === 'bake'
      box(left, -5, size, 10, ink)
      box(left + 1, -4, size - 2, 8, fishing ? '#477480' : '#a44a33')
      box(left + 1, -4, size - 2, 5, fishing ? '#80bfb4' : '#fb9a44')
      box(left + 1, -4, size - 2, 1, butter)
      for (let x = left + 2; x < right - 2; x += 5) {
        box(x, 2, 2, 1, '#ffd87e')
        if (baking) box(x, 1, 3, 3, '#fff5cf')
      }

      if (baking && span) {
        ball(middle, -3, 7, 3, ink)
        ball(middle, -4, 6, 3, '#fcad48')
        for (let x = middle - 4; x < middle + 4; x += 3) {
          line(x, -5, x + 1, -3, butter)
        }
      }
    }

    if (span) {
      g.translate(middle, round(-35 + 2 * sin(t * 3)))
      g.scale(0.5, 0.5)
      fifthArt.emote(g, 1)
    }

    g.restore()
  }

  function pastime(g, p, t) {
    const { line, box, ball } = portPaint(g)
    if (p.activity === 'fish') {
      const side = p.x > pond.x ? -1 : 1
      const distance = abs(pond.x - p.x)
      const tip = side * max(distance - 48, min(26, max(16, distance - 4)))
      const top = round(-26 + sin(t * 2))
      const bob = round(pond.y - p.y + 2 * sin(t * 3 + p.x))
      line(side * 9, -7, tip, top, ink, 2)
      line(side * 9, -7, tip, top, '#faad50')
      line(tip, top, tip + side * 3, bob, '#fafff1')
      ball(tip + side * 3, bob + 1, 5, 1, '#dafdfa99')
      ball(tip + side * 3, bob, 3, 3, ink)
      ball(tip + side * 3, bob, 2, 2, '#ff684d')
      box(tip + side * 3 - 1, bob - 2, 3, 2, butter)
    } else if (p.activity === 'guitar') {
      g.translate(1, -8)
      fifthArt.guitar(g)
      ball(-6, 2 + sin(t * 8), 2, 2, '#ffdf9a')
      for (let i = 0; i < 2; i++) {
        const a = (t * 0.7 + i * 0.5) % 1
        const x = round(17 + 4 * sin(a * 4))
        const y = round(-12 - a * 24)
        ball(x, y, 2, 1, ink)
        box(x + 1, y - 6, 1, 6, ink)
        box(x + 2, y - 6, 3, 2, ink)
      }
    } else if (p.activity === 'bake') {
      for (const x of [-6, 0, 6]) {
        const y = x ? -38 : -41
        ball(x, y, 6, 5, ink)
        ball(x, y, 5, 4, '#fffef3')
      }

      box(-10, -37, 21, 5, '#fffef3')
      box(-9, -33, 19, 2, '#ea5847')
      const u = round(4 * sin(t * 6))
      line(u - 2, -5, u + 4, -17, ink, 3)
      line(u - 1, -6, u + 5, -16, '#e88340')
      ball(0, -4, 10, 5, ink)
      ball(0, -4, 9, 4, '#48b4bd')
      ball(0, -7, 10, 3, ink)
      ball(0, -7, 9, 2, butter)
      box(-9, -8, 19, 1, '#fffce7')
    } else if (p.activity === 'sleep') {
      box(-13, -10, 27, 12, ink)
      box(-12, -9, 25, 10, '#a260a3')
      for (let x = -10; x < 12; x += 6) box(x, -8, 2, 8, '#f6a9be')
      box(-12, -9, 25, 3, '#fff1d3')
      box(-12, -4, 25, 2, '#ffc291')
      const y = round(-24 - 2 * sin(t * 2))
      box(15, y, 6, 2, ink)
      line(19, y + 1, 15, y + 6, ink, 2)
      box(15, y + 6, 6, 2, ink)
    }
  }

  function avatar(g, p, t, photo) {
    const { box, ball } = portPaint(g)
    const step = p.walking ? round(2 * sin(t * 20)) : 0
    const bob = p.walking ? -abs(step) : round(sin(t * 2.4 + p.x))
    const index = p.member.avatar
    const fur = ['#ffbd38', '#fffef2', '#ffdf5b', '#fffef2', '#ffcd74', '#d88143'][index]
    const apron = ['#2eae80', '#a177d1', '#dc524a', '#4589c5', '#d34545', '#df8638'][index]
    const sleeping = p.activity === 'sleep'
    g.save()
    g.translate(round(p.x), round(p.y))
    if (photo) g.scale(1.25, 1.25)
    ball(0, 0, 15, 4, '#32263869')
    for (const side of [-1, 1]) {
      const x = side * (p.activity ? 8 : 5)
      const y = p.activity ? -1 : -2 + step * side
      ball(x, y, 4, 3, ink)
      ball(x, y, 3, 2, fur)
    }

    g.translate(0, bob)
    ball(0, -9, 10, 8, ink)
    ball(0, -9, 9, 7, fur)
    ball(0, -8, 7, 5, apron)
    box(-3, -8, 7, 4, '#fff1bc')
    box(-2, -7, 5, 2, apron)
    g.drawImage(portrait(index, sleeping), -16, sleeping ? -36 : -39)
    for (const side of [-1, 1]) {
      const wave = p.emote === 0 && side > 0
      const lift = wave ? 9 + 2 * sin(t * 10) : step * side
      const x = wave ? 15 : side * 9
      ball(x, -8 - lift, 3, 4, ink)
      ball(x, -8 - lift, 2, 3, fur)
    }

    if (p.activity) pastime(g, p, t)
    g.restore()
  }

  function captions(g, ordered, state, t) {
    const { box, ball } = portPaint(g)
    g.save()
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = 'bold 11px "Trebuchet MS", system-ui, sans-serif'
    g.lineWidth = 3
    g.lineJoin = 'round'
    const used = []
    for (const p of ordered) {
      const x = round(p.x)
      let y = state.photo ? 217 : round(p.y) - (p.activity === 'bake' ? 54 : 46)
      const limit = state.photo ? 65 : 80
      const w = min(limit, g.measureText(p.member.name).width)
      const below = !state.photo && ordered.some(other =>
        other !== p && abs(other.x - x) < w / 2 + 14 && y < other.y + 8 && y > other.y - 42)
      if (below) y = round(p.y) + 17
      while (used.some(label => abs(label.x - x) < (label.w + w) / 2 + 6 && abs(label.y - y) < 14)) {
        y += state.photo || below ? 15 : -15
      }

      used.push({ x, y, w })
      g.strokeStyle = '#49283d'
      g.fillStyle = p.member.id === state.me ? butter : '#fffef4'
      const name = p.member.name
      if (state.photo && g.measureText(name).width > 1.4 * limit) {
        const letters = Array.from(name)
        const midpoint = Math.ceil(letters.length / 2)
        const first = letters.slice(0, midpoint).join('')
        const last = letters.slice(midpoint).join('')
        g.strokeText(first, x, y, limit)
        g.fillText(first, x, y, limit)
        g.strokeText(last, x, y + 13, limit)
        g.fillText(last, x, y + 13, limit)
      } else {
        g.strokeText(name, x, y, limit)
        g.fillText(name, x, y, limit)
      }

      if (p.emote == null) continue

      g.save()
      g.translate(x, y + (below ? 23 : -23) + round(2 * sin(t * 3)))
      ball(0, 0, 15, 14, ink)
      box(-3, 11, 7, 5, ink)
      ball(0, 0, 14, 13, '#fffcef')
      box(-2, 11, 5, 4, '#fffcef')
      fifthArt.emote(g, p.emote)
      g.restore()
    }

    g.restore()
  }

  function target(g, point, radius, t) {
    const { box } = portPaint(g)
    for (let i = 0; i < 20; i++) {
      const a = i * Math.PI / 10 + t * 0.8
      const x = point.x + radius * cos(a)
      const y = point.y + radius * sin(a) * 0.4
      box(x - 1, y, 4, 3, '#684637')
      box(x, y, 3, 2, '#fff588')
    }
  }

  function draw(g, state, t = 0) {
    const { game, now, selected, celebrating } = state
    const elapsed = now - (game.started || 0)
    const cycle = Math.floor(elapsed / 90000)
    const night = state.night ?? cycle % 2 === 1
    const dusk = state.celebrating || state.photo || elapsed % 90000 > 65000
    const climate = state.weather ?? [0, 0, 1, 4, 0, 0, 0, 5][cycle % 8]
    const still = motionPreference.matches
    if (still) t = 0

    g.save()
    g.imageSmoothingEnabled = false
    fifthLand.draw(g, t, state.season, night, climate, dusk, state.view)
    if (state.tidekeeper) {
      const { x, y } = whaleSpot(state.view)
      fifthOceanArt.tidekeeper(g, x, y, t)
    }
    const ordered = state.photo ? groupPhoto(state.members) : movePlayers(state, t, still)

    for (const [i, point] of lots.entries()) {
      if (selected?.kind === 'lot' && selected.index === i) target(g, point, 40, t)
      fifthArt.lot(g, point.x, point.y, game.lots[i], night, t)
    }

    for (const { x, y, index } of fifthGeometry.cells) {
      const item = game.decor?.[index]
      if (item) fifthArt.decor(g, item, x, y, t, night)
    }

    fifthLand.stringLights(g, t, night, celebrating, state.photo)
    if (selected?.kind === 'camp') target(g, camp, 54, t)
    if (!state.photo) fifthLand.table(g, celebrating)
    fifthLand.hearth(g, t, night)
    for (const [i, point] of plots.entries()) {
      const { x, y } = point
      fifthArt.plot(g, x, y, game.plots[i], t, now)
      if (selected?.kind === 'plot' && selected.index === i) target(g, point, 21, t)
    }

    for (const [id, point] of Object.entries(villagers)) {
      const visitor = game.villagers?.[id]
      if (!visitor) continue
      if (selected?.kind === 'villager' && selected.id === id) target(g, point, 19, t)
      fifthArt.villager(g, id, point.x, point.y, t + point.x, visitor.moved)
    }

    if (!state.decorating) fifthLand.breeze(g, t, state, night, climate)
    if (state.decorating) g.globalAlpha = 0.33
    for (const p of ordered) {
      if (p.host) sharedSeat(g, p, t)
    }

    for (const p of ordered) {
      if (selected?.kind === 'player' && selected.id === p.member.id) target(g, p, 20, t)
      avatar(g, p, t, state.photo)
    }

    if (state.photo) {
      g.save()
      g.translate(0, -8)
      fifthLand.table(g, true)
      g.restore()
    }

    if (state.decorating) {
      g.globalAlpha = 1
      for (const { x, y, index } of fifthGeometry.cells) {
        const placed = game.decor?.[index]
        g.strokeStyle = placed ? '#ffe66b' : '#fffedfce'
        g.strokeRect(x - 14.5, y - 10.5, 29, 21)
      }
    } else captions(g, ordered, state, t)

    g.restore()
  }

  function hit(x, y, state) {
    function near(point, halfWidth, above, below) {
      return abs(point.x - x) <= halfWidth && y >= point.y - above && y <= point.y + below
    }

    const index = fifthGeometry.cellAt(x, y)
    if (state.decorating === 'erase' && !state.game.decor?.[index]) {
      const sizes = {
        cherry: 47, lamp: 38, bench: 22, fence: 20, flowers: 17,
        frostbloom: 23, cowHedge: 29, fishKite: 39,
      }
      const item = fifthGeometry.cells.findLast(point => {
        const type = state.game.decor?.[point.index]
        return sizes[type] && near(point, type === 'lamp' ? 7 : 16, sizes[type], 3)
      })
      if (item) return { kind: 'ground', index: item.index }
    }

    if (state.decorating && index != null) return { kind: 'ground', index }

    for (const [id, point] of players) {
      if (near(point, 18, 40, 4)) return { kind: 'player', id }
    }

    for (const [id, point] of Object.entries(villagers)) {
      if (state.game.villagers?.[id] && near(point, 18, 33, 5)) return { kind: 'villager', id }
    }

    for (let i = 0; i < plots.length; i++) {
      const top = i < 3 && state.game.plots[i] ? 31 : 24
      if (near(plots[i], 20, top, 12)) return { kind: 'plot', index: i }
    }

    if (near(camp, 56, 28, 8) || near(fire, 23, 31, 11)) return { kind: 'camp' }
    if (near(pond, 58, 32, 32) && fifthGeometry.inPond(x, y, 4)) return { kind: 'pond' }

    for (let i = 0; i < lots.length; i++) {
      const lot = state.game.lots[i]
      const h = lot?.building ? 78 : lot ? 49 : 36
      if (near(lots[i], lot?.building ? 41 : 32, h, 8)) return { kind: 'lot', index: i }
    }

    const pier = x >= 39 && x <= 129 && abs(y - dock.y + (x - dock.x) * 0.42) < 19
    if (near({ x: 38, y: 253 }, 32, 92, 10)) return { kind: 'sky' }
    if (pier) return { kind: 'dock' }
    if (state.tidekeeper && near(whaleSpot(state.view), 48, 28, 21)) return { kind: 'ocean' }

    if (!fifthGeometry.onLand(x, y)) return null
    return index == null ? { kind: 'ground' } : { kind: 'ground', index }
  }

  return { ...fifthGeometry, icon: fifthArt.icon, draw, hit, avatar, join }
})()
