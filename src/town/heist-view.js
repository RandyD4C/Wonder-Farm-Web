const heistView = (() => {
  const room = document.createElement('canvas')
  room.width = 480
  room.height = 352
  let layout
  const px = n => Math.round(n * 32) + 16
  const spot = p => [px(p.x), px(p.y)]

  // Sky, ambient shade, moonlight and lamplight. Replays keep the same night.
  const nights = [
    ['#202c5c', '#291a53', '#a7c6ff', '#ffb14b'],
    ['#102756', '#15256f', '#7de0ff', '#ff9956'],
    ['#622542', '#762039', '#ffcca2', '#ffb14d'],
    ['#103545', '#093c4b', '#69f7d7', '#ffdd68'],
    ['#401958', '#431969', '#daa5ff', '#ff8866'],
    ['#523046', '#612938', '#ffe58b', '#ffc956'],
  ]

  function stars(n) {
    const label = labelOf(n + ' 星（满分 3 星）', n + ' out of 3 stars')
    return `<span class="heistStars" role="img" aria-label="${label}">
      ${[1, 2, 3].map(i => i <= n ? '<i></i>' : '<i class="empty"></i>').join('')}</span>`
  }

  function background(h) {
    if (layout !== h.map) {
      const paint = h.place === 'ranch' ? heistRanchArt.scene : drawHeistBakery
      const { level } = h.map
      const [sky, shade, moon, lamp] = nights[(level - 1) % nights.length]
      paint(room.getContext('2d'), h.map, { sky, shade, moon, lamp, tilt: Math.sin(level * 2.4) })
      layout = h.map
    }
    return room
  }

  function preview(canvas, place) {
    const g = canvas.getContext('2d'), h = heistGame.start(1, place)
    g.imageSmoothingEnabled = false
    if (place === 'ranch') {
      g.drawImage(background(h), -160, 0)
      ranchAnimal(g, 80, 76, 1, .8)
      heistRanchArt.latch(g, 80, false)
    } else {
      g.drawImage(background(h), -261, 0)
      g.save()
      g.scale(2, 2)
      heistProps.stand(g, 46, 41)
      heistCast.pie(g, 46, 31)
      g.restore()
    }
  }

  function bakery(g, m, scene, prior, hop) {
    const { player, open, spilled } = scene
    const { box, glow, spark } = portPaint(g)
    const onPlate = [player, ...prior].some(b => Math.hypot(b.x - m.plate.x, b.y - m.plate.y) < .5)
    const key = onPlate ? '#65ffbc' : '#ffcf54'
    for (let x = px(m.plate.x); x < px(7); x += 7) box(x, px(m.plate.y), 3, 2, key + '90')
    const start = Math.min(m.plate.y, m.gate), end = Math.max(m.plate.y, m.gate)
    for (let y = px(start); y < px(end); y += 7) box(px(7) - 2, y, 3, 3, key)
    heistProps.plate(g, ...spot(m.plate), onPlate)
    heistProps.gate(g, px(7), px(m.gate), open)
    heistProps.exit(g, ...spot(m.exit), !!player.pie)
    heistProps.milk(g, ...spot(m.milk), spilled)
    heistProps.stand(g, ...spot(m.pie))
    if (!player.pie) {
      const [x, y] = spot(m.pie)
      glow(x, y - 9, 28, '#ffbe46ac')
      heistCast.pie(g, x, y - 10 + hop)
      spark(x - 16, y - 13 + hop, 3, '#ffffaa')
      spark(x + 14, y - 20 - hop, 2, '#fffddb')
    }
  }

  function draw(g, h, replay, time) {
    const m = h.map, ranch = h.place === 'ranch'
    const tick = replay ?? Math.max(0, h.tick - 1)
    const scene = replay == null ? h : h.frames[tick]
    const { player, open } = scene
    const t = reduce ? 0 : time
    const { ball, line, box, spark, glow } = portPaint(g)
    const hop = Math.round(Math.sin(t * 4) * 2)
    g.imageSmoothingEnabled = false
    g.drawImage(background(h), 0, 0)
    const active = replay != null || ['ready', 'play'].includes(h.phase)
    const prior = active ? heistGame.echoes(h, tick) : []
    for (const hay of m.hide) heistProps.hide(g, ...spot(hay))
    if (ranch) {
      const out = px(m.exit.x)
      m.plates.forEach((plate, i) => {
        const [x, y] = spot(plate)
        const color = scene.held[i] ? '#69ffce' : '#fedf80'
        for (let v = y; v < 316; v += 7) box(x, v, 2, 3, color)
        for (let u = x; Math.abs(u - out) > 18; u += i ? -7 : 7) box(u, 316, 3, 2, color)
        heistProps.plate(g, x, y, scene.held[i])
        if (!scene.held[i] && !ranchHeist.posted(h, plate)) pointer(x, y - 23 + hop, '#ffcf54')
      })
      heistRanchArt.gate(g, out, scene.held, open)
      m.pens.forEach((pen, i) => {
        const cow = scene.cows[i], x = px(pen.x)
        heistRanchArt.latch(g, x, cow.free)
        const age = tick - cow.openAt
        if (age < 12 && !reduce) {
          for (const side of [-1, 1]) {
            spark(x + side * (12 + age), 78 - age, 4, '#ffe356')
            spark(x + side * (16 + age), 86 + age, 2, '#fff7ac')
          }
        }
      })
    } else bakery(g, m, scene, prior, hop)
    if (h.phase === 'play' && replay == null) {
      for (const cell of h.path) ball(...spot(cell), 2, 2, '#fffaddba')
    }

    function pointer(x, y, color) {
      for (let i = 0; i < 6; i++) {
        box(x - 7 + i, y + i - 1, 15 - 2 * i, 4, '#462436')
      }
      for (let i = 0; i < 6; i++) box(x - 5 + i, y + i, 11 - 2 * i, 1, color)
    }
    function marker(x, y, text, color) {
      g.fillStyle = color
      g.strokeStyle = '#311c35'
      g.lineWidth = 3
      g.font = '900 13px system-ui'
      g.textAlign = 'center'
      g.strokeText(text, x, y)
      g.fillText(text, x, y)
    }
    if (player.pie) pointer(px(m.exit.x), px(m.exit.y) - 21 + hop, '#8cffab')
    else if (!ranch && !open && !h.records.length) pointer(px(m.plate.x), px(m.plate.y) - 22 + hop, '#ffd644')
    function shadow(x, y) {
      ball(x, y + 10, 13, 4, '#27173770')
    }
    function pose(a) {
      return (a.left || a.moving) && !reduce && !a.stun ? 1 + (Math.floor(tick / 4) % 2) : 0
    }
    function guard(a, name) {
      const [x, y] = spot(a)
      const asleep = name === 'baker' && !a.awake
      shadow(x, y)
      if (a.stun && (a.slipped || a.tumbled != null)) {
        g.save()
        g.translate(x, y)
        const spin = !reduce && a.tumbled != null ? Math.min(1, (tick - a.tumbled) / 12) : 1
        g.rotate(-Math.PI / 2 * spin)
        heistCast[name](g, 0, 0, a.dir, 0)
        g.restore()
      } else heistCast[name](g, x, y, a.dir, pose(a))
      if (asleep) marker(x + 13, y - 22 + hop, 'Zz', '#a3deff')
      else if (a.stun) {
        for (let k = 0; k < 3; k++) {
          const angle = t * 6 + k * Math.PI * 2 / 3
          spark(x + 12 * Math.cos(angle), y - 20 + 4 * Math.sin(angle), 3, ranch && a.stun <= 18 ? '#ff8063' : '#ffe445')
        }
      } else if (a.alert) marker(x, y - (name === 'dog' ? 18 : 27), '!', '#ff7963')
    }
    function bird(b, past) {
      const [x, y] = spot(b)
      if (past && x === px(player.x) && y === px(player.y)) return
      shadow(x, y)
      if (past) g.globalAlpha = .64
      if (b.hidden) g.globalAlpha = .3
      heistCast.chicken(g, x, y, b.dir, pose(b))
      if (b.pie) heistCast.pie(g, x, y - 23)
      g.globalAlpha = 1
      if (past) marker(x, y - 18, b.id, '#94f3fc')
      else if (replay == null) pointer(x, y - (b.pie ? 43 : 28) + hop, '#fff374')
      if (b.callUntil > tick) {
        if (ranch && !reduce) {
          const fade = (b.callUntil - tick) / 14
          g.save()
          g.strokeStyle = past ? '#94f3fc' : '#fff78e'
          g.globalAlpha = fade * .72
          g.lineWidth = 2
          g.beginPath()
          g.arc(px(b.callX), px(b.callY), ranchHeist.earshot * 32 * (1 - fade ** 2), 0, Math.PI * 2)
          g.stroke()
          g.restore()
        }
        for (const dy of [-7, 0, 7]) {
          line(x + b.dir * 13, y - 4 + dy / 2, x + b.dir * 21, y - 4 + dy, '#fff779', 2)
        }
      }
    }
    function cow(a, index) {
      const [x, y] = spot(a)
      if (a.escaped) {
        const age = tick - a.outAt
        if (age < 25) {
          const top = y - 12 - (reduce ? 0 : age)
          marker(x + (index - 1) * 16, top, '✓', '#87ffba')
          spark(x - 9, top, 3, '#fff489')
          spark(x + 8, top - 12, 2, '#fff489')
        }
        return
      }
      if (a.left && !reduce) {
        for (let j = 0; j < 4; j++) {
          const age = (tick + j * 3) % 12
          const tx = x + Math.sign(a.x - a.tx) * age + (j % 2 ? 10 : -10)
          const ty = y + 10 + Math.sign(a.y - a.ty) * age
          ball(tx, ty - age / 3, 1 + Math.floor(age / 4), 2, '#ffe4a994')
        }
      }
      heistRanchArt.cow(g, x, y, index, a.dir, pose(a))
      if (!a.free) return
      if (a.leader === player.id) marker(x, y - 17, '♥', '#7fffd2')
      else if (a.leader) marker(x, y - 17, a.leader, '#94f3fc')
      else if (ranchHeist.inRange(player, a)) {
        glow(x, y - 18, 13, '#ffcf55b8')
        ball(x, y - 17, 5, 6, '#4b2332')
        ball(x, y - 18, 4, 4, '#ffb12c')
        box(x - 5, y - 16, 11, 2, '#ffeb7c')
        box(x - 1, y - 12, 3, 2, '#ffdb67')
      }
    }
    for (const b of prior) bird(b, true)
    if (ranch) {
      for (const dog of scene.dogs) guard(dog, 'dog')
      scene.cows.forEach(cow)
    } else {
      guard(scene.dog, 'dog')
      guard(scene.baker, 'baker')
    }
    bird(player, false)
  }
  return { draw, preview, stars }
})()
