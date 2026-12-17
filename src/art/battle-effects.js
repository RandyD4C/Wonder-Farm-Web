// Work in the valley's pixel grid. Motion follows the turn clock, including after a pause.
function drawBattleEffect(g, { source, hits, healed, move, melee }, point, progress) {
  if (progress <= 0 || progress >= 1) return
  const id = source.unit.id
  const skill = move === 'skill'
  const [sx, sy] = point(source)
  const phase = (start, end) => Math.min(1, Math.max(0, (progress - start) / (end - start)))
  const flight = phase(0.08, 0.58)
  // Projectiles held by a caster follow the wind-up of its sprite.
  const release = phase(0.32, 0.57)
  const charge = phase(0.05, 0.32)
  const impact = phase(0.58, 1)
  const foot = Math.min(28, round(g.canvas.width * 0.083))
  const ink = '#36203e',
    white = '#fffeeb',
    gold = '#ffbd36',
    lemon = '#fff770'
  const teal = '#44ffe7',
    pink = '#ff73ad',
    violet = '#ad78ff',
    green = '#94ff7a'
  const box = (x, y, w, h, c) => rect(g, x, y, w, h, c)
  const blob = (x, y, w, h, c) => oval(g, x, y, w, h, c)
  const glint = (x, y, size, c) => shine(g, x, y, size, c)

  function emblem(kind, x, y, spin = 0) {
    g.save()
    g.translate(round(x) - 12, round(y) - 12)
    drawMoveIcon(g, kind, spin)
    g.restore()
  }

  function line(x, y, a, b, c, size = 1) {
    const n = Math.max(1, round(Math.max(abs(x - a), abs(y - b))))
    const r = size >> 1
    for (let j = 0; j <= n; j++) box(x - r + ((a - x) * j) / n, y - r + ((b - y) * j) / n, size, size, c)
  }
  function ring(x, y, w, h, c) {
    for (let i = 0; i < 90; i++) {
      const a = (i * PI) / 45
      box(x + w * cos(a), y + h * sin(a), 2, 1, c)
    }
  }
  function burst(x, y, c, t = impact, radius = 30) {
    if (!t || t >= 1) return
    const r = radius * (1 - (1 - t) ** 2)
    for (let j = 0; j < 10; j++) {
      const a = (j * PI) / 5 + 0.21
      const u = cos(a),
        v = sin(a)
      const tip = r + (j % 2 ? 12 : 6) * (1 - t)
      line(x + u * r, y + v * r, x + u * tip, y + v * tip, c, t < 0.45 ? 3 : 1)
      if (j % 2) glint(x + u * tip, y + v * tip, round(2 * (1 - t)), white)
    }
    if (t < 0.45) {
      const n = round(8 * (1 - t / 0.45))
      glint(x, y, n + 3, white)
      box(x - n / 2, y - n / 2, n, n, white)
    }
  }
  function star(x, y, c) {
    for (let i = -9; i <= 9; i++) {
      const w = round(8 * (1 - abs(i) / 9) ** 2)
      box(x - w - 1, y + i, 2 * w + 3, 1, ink)
      box(x - w, y + i, 2 * w + 1, 1, c)
    }
    box(x - 2, y - 2, 5, 5, white)
    glint(x, y, 5, white)
  }
  function heart(x, y) {
    box(x - 5, y - 4, 4, 2, white)
    box(x + 1, y - 4, 4, 2, white)
    for (let i = 0; i < 8; i++) {
      const w = Math.min(6, 7 - i)
      box(x - w, y - 2 + i, w * 2 + 1, 1, white)
      box(x - w + 1, y - 2 + i, w * 2 - 1, 1, i < 4 ? pink : '#e33666')
    }
    box(x - 4, y - 2, 2, 2, white)
  }
  function bee(x, y, i) {
    const flap = round(sin(progress * 62 + i) * 2)
    blob(x - 2, y - 4 + flap, 3, 2, '#adfaff')
    blob(x + 1, y - 4 + flap, 2, 2, white)
    blob(x, y, 5, 3, ink)
    blob(x, y, 4, 2, gold)
    box(x - 2, y - 2, 2, 5, ink)
    box(x + 2, y - 1, 1, 2, ink)
  }
  function honeycomb(x, y) {
    for (const [dx, dy] of [
      [0, -6],
      [-6, 3],
      [6, 3],
    ]) {
      for (let i = -6; i <= 6; i++) {
        const w = 5 - Math.max(0, abs(i) - 3)
        box(x + dx - w, y + dy + i, 2 * w + 1, 1, '#8b442b')
        if (abs(i) < 6) box(x + dx - w + 1, y + dy + i, 2 * w - 1, 1, i < 2 ? gold : '#f8821d')
      }
      box(x + dx - 3, y + dy - 3, 5, 2, lemon)
    }
  }
  function pumpkin(x, y) {
    const spin = flight * 4 * PI
    line(x, y, x + 13 * sin(spin), y - 13 * cos(spin), '#91df53', 4)
    blob(x, y, 12, 10, ink)
    blob(x, y, 11, 9, '#b84b26')
    for (let i = -1; i <= 1; i++) {
      const u = x + i * 6 + 1.5 * sin(spin)
      blob(u, y - 1, 4, 8 - abs(i), '#ff8b1d')
      box(u - 2, y - 6, 3, 3, '#ffe172')
    }
  }
  function milk(x, y) {
    box(x - 4, y - 10, 9, 9, ink)
    box(x - 6, y - 5, 13, 15, ink)
    box(x - 2, y - 8, 5, 5, '#c1faff')
    box(x - 5, y - 4, 11, 13, '#91d5ff')
    box(x - 4, y - 3, 8, 11, white)
    box(x - 4, y - 10, 9, 3, '#ff6265')
    glint(x, y + 2, 3, '#3676bf')
  }

  // These casts have no damage target. Honey Relay also sends a bee to the enemy below.
  function restore(x, y) {
    const color =
      id === 'beekeeper' || id === 'baker' ? gold : id === 'medic' || id === 'alchemist' ? pink : teal
    if (!impact) {
      const toss = id === 'baker' || id === 'alchemist'
      const t = toss ? release : flight
      const u = sx + (x - sx) * t + (toss ? foot * 0.7 * (1 - t) : 0)
      const v = sy + (y - sy) * t - sin(t * PI) * 38 - (toss ? charge * 11 * (1 - t) : 0)
      if (toss) emblem(id, u, v)
      else if (id === 'cow') milk(u, v)
      else if (id === 'medic') heart(u, v)
      else bee(u, v, 0)
      glint(u - 9, v - 8, 3, white)
    } else {
      ring(x, y + foot - impact * 30, foot * 0.9, 5, color)
      for (let i = -1; i <= 1; i++) {
        const u = x + i * foot * 0.68
        const v = y + 7 - impact * 37 + 10 * abs(i)
        if (i === 0) heart(u, v)
        else {
          box(u - 4, v - 1, 9, 3, green)
          box(u - 1, v - 4, 3, 9, green)
          glint(u, v, 3, white)
        }
      }
    }
  }
  function dash(x, y) {
    // The sprite itself moves. Anchor the wake to its live position and hits to the foe.
    const cow = id === 'cow'
    const color = cow ? '#8acfff' : id === 'villager' ? green : id === 'knight' ? teal : gold
    if (progress < 0.6) {
      for (let i = 0; i < 6; i++) {
        const u = sx - foot * 0.65 - mod(i * 11 + progress * 90, 23)
        const v = sy + (i - 2) * 4
        box(u - 8, v, 6 + (i % 3) * 4, 1 + (i % 2), i % 2 ? color : white)
        if (cow) blob(u, sy + foot - (i % 3) * 3, 5 - (i % 3), 3, i % 2 ? '#ecc88e' : '#a46a4f')
      }
    }
    if (id === 'cat') {
      if (skill) {
        if (progress > 0.5) emblem('cat', x, y - 14 * impact)
        burst(x, y, pink, phase(0.54, 1), 34)
      } else {
        for (let i = -1; i <= 1; i++) {
          const t = phase(0.48 + i * 0.04, 0.68 + i * 0.04)
          if (!t) continue
          const u = x - 9 + i * 6,
            v = y + 10 + i * 4
          line(u, v, u + 19 * t, v - 23 * t, '#ff7a55', 4)
          line(u, v, u + 19 * t, v - 23 * t, white, 2)
        }
      }
    } else if (id === 'knight') {
      const t = phase(0.44, 0.77)
      if (!t) return
      for (let j = 0; j < (skill ? 3 : 1); j++) {
        const r = 21 + j * 7
        for (let i = 0; i < 32; i++) {
          const a = PI * (t * 1.5 - 1.1 + (j * 2) / 3 + i / 48)
          const u = x + r * cos(a),
            v = y + r * sin(a)
          const w = round(6 * sin(i * 0.1))
          box(u, v, w, w, skill ? teal : '#88b9fe')
          box(u, v, 2, 2, white)
        }
      }
      burst(x, y, skill ? teal : white)
    } else if (id === 'chicken') {
      for (const d of skill ? [-1, 1] : [1]) {
        const t = skill ? (d < 0 ? phase(0.49, 0.82) : phase(0.64, 1)) : impact
        if (!t || t === 1) continue
        const a = x + 6 * d,
          b = y - 5 * d
        line(a - 13, b - d * 10, a + 6, b + d * 5, '#f37632', 4)
        line(a - 13, b - d * 10, a + 6, b + d * 5, white, 2)
        burst(a, b, lemon, t, 19)
      }
    } else {
      burst(x, y, color, impact, cow ? 38 : 28)
      if (!cow && impact) {
        const r = 6 + 20 * impact
        for (let i = -3; i <= 3; i++) {
          const u = x + r * cos(i * 0.41),
            v = y + r * sin(i * 0.41)
          box(u, v, 5 - abs(i), 6, white)
        }
      }
      if (cow && impact) {
        ring(x, y + foot * 0.7, 42 * impact, 9 * impact, '#ffeba5')
        for (let i = -3; i <= 3; i++) {
          const u = x + i * 10 * impact,
            v = y + foot - (25 + (i % 3) * 6) * sin(impact * PI)
          box(u, v, 5, 4, '#884d40')
          box(u, v, 4, 2, '#ffcb7a')
        }
      }
    }
  }
  function rain(x, y) {
    const stars = id === 'astronomer'
    for (let i = -1; i <= 1; i++) {
      const t = phase(0.09 + i * 0.05, 0.58 + i * 0.05)
      if (!t || t === 1) continue
      const u = x + i * 12 - (stars ? 48 : 12) * (1 - t)
      const v = y - 92 * (1 - t * t)
      if (stars) {
        line(u - 11, v - 29, u, v, violet, 5)
        line(u - 9, v - 24, u, v, white, 2)
        star(u, v, i ? teal : gold)
      } else {
        box(u, v - 22, 1, 15, lemon)
        blob(u, v, 6, 6, ink)
        blob(u, v, 5, 5, i ? '#ff5854' : gold)
        box(u - 3, v - 3, 3, 2, white)
        blob(u + 2, v - 6, 3, 1, green)
        box(u, v - 8, 2, 4, '#64872e')
      }
    }
    burst(x, y, stars ? teal : gold)
  }
  function quake(x, y) {
    const floor = y + 0.8 * foot
    ring(x, floor, 11 + flight * 12, 5, pink)
    ring(x, floor, 18 + flight * 10, 7, violet)
    if (!impact) return
    for (let i = -2; i <= 2; i++) {
      const h = round((52 - abs(i) * 11) * sin(PI * Math.sqrt(impact)))
      const u = x + i * (7 + impact * 8)
      line(u, floor, u + i * 4, floor - h, '#71349e', 7)
      line(u, floor, u + i * 4, floor - h, pink, 4)
      line(u, floor, u + i * 4, floor - h, white)
      glint(u + i * 4, floor - h - 7, 2, lemon)
    }
  }
  function bolt(a, b, x, y, t, color) {
    const n = Math.max(5, round(Math.hypot(x - a, y - b) / 15))
    let u = a,
      v = b
    for (let i = 1; i <= n * t; i++) {
      const offset = i === n ? 0 : sin(i * 14 + Math.floor(progress * 27)) * 9
      const px = a + ((x - a) * i) / n + offset
      const py = b + ((y - b) * i) / n - offset
      line(u, v, px, py, color, 5)
      line(u, v, px, py, white, 2)
      u = px
      v = py
    }
    glint(u, v, 5, color)
  }
  function arrow(x, y, index) {
    const h = skill ? (index ? -14 : 40) : 13
    const dx = x - sx,
      dy = y - sy
    const a = Math.atan2(dy - PI * h * cos(PI * release), dx)
    const u = sx + dx * release + foot * 0.65 * (1 - release)
    const v = sy + dy * release - h * sin(PI * release)
    const c = cos(a),
      s = sin(a)
    const color = skill ? teal : gold
    if (!impact) {
      line(u, v, u - c * 25, v - s * 25, ink, 4)
      line(u, v, u - c * 25, v - s * 25, gold, 2)
      for (const d of [-1, 1]) {
        line(u, v, u - c * 6 + s * d * 4, v - s * 6 - c * d * 4, white, 3)
        line(u - c * 19, v - s * 19, u - c * 25 + s * d * 3, v - s * 25 - c * d * 3, color, 3)
      }
      if (skill) glint(u, v, 4, teal)
    }
    burst(x, y, color)
  }
  function breath(x, y, index) {
    const lead = phase(0.3, 0.56),
      tail = phase(0.53, 0.78)
    if (!lead) {
      if (!index) glint(sx + foot * 0.76, sy, round(charge * 8), lemon)
      return
    }
    if (tail < 1) {
      const n = Math.max(2, round((Math.hypot(x - sx, y - sy) * (lead - tail)) / 6))
      for (const layer of [2, 1, 0]) {
        for (let i = 0; i <= n; i++) {
          const t = tail + ((lead - tail) * i) / n
          const u = sx + (x - sx) * t + foot * 0.76 * (1 - t)
          const v = sy + (y - sy) * t + sin(t * 17 - progress * 39) * 3
          const r = 2 + 2 * layer + round(t * (5 + 3 * sin(i + progress * 43)))
          blob(u, v, r + 2, r, layer === 2 ? '#ff5c32' : layer ? gold : lemon)
          if (!layer && i % 4 === 0) glint(u, v - 14 + 4 * cos(i * 3), 1, gold)
        }
      }
    }
    if (impact) emblem('dragon', x, y - impact * 24)
    burst(x, y, gold)
  }
  // Each alien holds the cast through the wind-up, then lands it with the HP change.
  const launchX = sx - foot * 0.67
  const shot = phase(0.34, 0.56)
  const hit = phase(0.56, 1)
  const crimson = '#ff395e'

  function siphon(x, y) {
    const back = phase(0.56, 0.86)
    burst(x, y, crimson, hit)
    if (healed.length && back > 0.68) heart(sx, sy - foot * back)
    if (back === 1) return
    for (const side of [-1, 1]) {
      let a = launchX,
        b = sy
      for (let i = 1; i <= 24; i++) {
        const t = (shot * (1 - back) * i) / 24
        const u = launchX + (x - launchX) * t
        const v = sy + (y - sy) * t + side * sin(t * PI) * (15 + 6 * sin(14 * t + progress * 33))
        line(a, b, u, v, side === 1 ? crimson : violet, 3)
        if (hit && i % 5 === 0) glint(u, v, 2, white)
        a = u
        b = v
      }
      blob(a, b, 5, 6, crimson)
      box(a - 2, b - 4, 3, 2, white)
    }
  }
  function freeze(x, y) {
    const u = launchX + (x - launchX) * shot
    const v = sy + (y - sy) * shot
    if (!hit) {
      for (let i = -1; i <= 1; i++) {
        const cy = v + i * (9 + 13 * sin(shot * PI))
        const cx = u + 11 * abs(i)
        for (let j = -11; j <= 8; j++) {
          const h = j < 4 ? round((j + 11) / 3) : 9 - j
          box(cx + j, cy - h, 1, h * 2 + 1, '#449ef9')
          box(cx + j, cy - h, 1, h + 1, '#bffbff')
        }
        glint(cx - 1, cy - 3, 3, white)
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3 + hit * 0.45
        const r = 15 + 15 * hit
        const cx = x + cos(a) * r,
          cy = y + sin(a) * r
        line(x, y, cx, cy, '#51c8ff', 4)
        line(x, y, cx, cy, white, 2)
        for (const d of [-1, 1]) {
          line(cx - cos(a) * 9, cy - sin(a) * 9, cx + d * sin(a) * 6, cy - d * cos(a) * 6, white, 2)
        }
      }
    }
  }
  function splitRay(x, y, index) {
    const u = launchX - Math.min(45, g.canvas.width * 0.08) * charge,
      v = sy - 11 * charge
    if (progress < 0.71) {
      if (!index) {
        line(launchX, sy, u, v, gold, 5)
        line(launchX, sy, u, v, white, 2)
        star(u, v, gold)
      }
      const a = Math.atan2(x - u, v - y)
      const colors = [crimson, gold, white, teal, violet]
      for (let i = -2; i <= 2; i++) {
        const dx = i * 2 * cos(a),
          dy = i * 2 * sin(a)
        line(u + dx, v + dy, u + (x - u) * shot + dx, v + (y - v) * shot + dy, colors[i + 2], 2)
      }
    }
    burst(x, y, index ? teal : gold, hit)
  }
  function pollen(x, y) {
    for (let i = 0; i < 24; i++) {
      const t = phase(0.34 + (i % 5) * 0.024, 0.56 + (i % 5) * 0.024)
      const a = i * 2.4 + progress * 8
      const r = ((i % 3) + 1) * 3 + t * 12 + 7 * sin(t * PI)
      const u = launchX + (x - launchX) * t + r * cos(a)
      const v = sy + (y - sy) * t - 28 * sin(t * PI) + r * sin(a)
      if (i % 3) blob(u, v, 3, 3, i % 2 ? '#3edc81' : '#acff45')
      glint(u, v - 1, i % 3 ? 1 : 3, lemon)
    }
    if (hit) ring(x, y, 19, 19, green)
  }
  function bore(x, y) {
    if (!hit) {
      const angle = Math.atan2(y - sy, x - launchX)
      const c = cos(angle),
        s = sin(angle)
      for (const d of [-1, 1]) {
        const offset = d * (9 + 5 * sin(shot * PI))
        const u = launchX + (x - launchX) * shot - offset * s
        const v = sy + (y - sy) * shot + offset * c
        for (let j = 0; j < 24; j++) {
          const w = Math.min(7, round(j / 2.5))
          const a = u + (12 - j) * c,
            b = v + (12 - j) * s
          const groove = mod(j + round(progress * 55) * d, 6)
          line(a - w * s, b + w * c, a + w * s, b - w * c, groove < 2 ? '#944129' : '#ff9a23', 2)
          if (groove >= 2) line(a, b, a + w * s, b - w * c, '#ffe08b', 2)
        }
      }
    }
    burst(x, y, gold, hit)
  }
  function flare(x, y) {
    const u = launchX + (x - launchX) * shot
    const v = sy + (y - sy) * shot - 24 * sin(shot * PI) - 40 * hit
    const r = round(3 + 4 * charge + 6 * shot - 10 * hit)
    blob(u, v, r + 7, r + 7, '#ff893a44')
    for (let i = -2; i <= 2; i++) {
      const h = r * (1.5 + 0.55 * sin(i * 7 + progress * 32))
      const a = u + i * r * 0.36
      line(a, v, a + 4 * sin(progress * 25 + i), v - h, '#ff5432', 5)
    }
    blob(u, v, r, r, '#ff5432')
    blob(u, v - 2, r - 2, r, gold)
    blob(u, v + 1, round(r * 0.57), r - 1, white)
    burst(x, y, gold, hit, 36)
  }
  function moon(x, y) {
    const eclipse = move === 'eclipse'
    const r = eclipse ? 16 : 11
    const u = eclipse ? x : launchX + (x - launchX) * shot
    const v = eclipse ? y - 52 * (1 - shot) : sy + (y - sy) * shot - 28 * sin(shot * PI)
    if (!hit || (eclipse && hit < 0.35)) {
      blob(u, v, r + 6, r + 6, '#ad78ff55')
      blob(u, v, r, r, gold)
      blob(u, v, r - 2, r - 2, lemon)
      blob(u + (eclipse ? 11 * (1 - charge) : 5), v - (eclipse ? 0 : 3), r - 2, r - 2, '#271745')
      for (let i = 0; i < 4; i++) {
        const a = progress * 6 + (PI * i) / 2
        glint(u + cos(a) * (r + 4), v + sin(a) * (r + 4), 3, white)
      }
    }
    burst(x, y, violet, hit, eclipse ? 38 : 26)
  }
  function ordnance(x, y, index) {
    const missile = move === 'barrage'
    const height = missile ? (index ? 28 : 57) : 0
    if (!hit) {
      const u = launchX + (x - launchX) * shot
      const v = sy + (y - sy) * shot - sin(shot * PI) * height
      if (missile) {
        const a = Math.atan2(y - sy - PI * height * cos(PI * shot), x - launchX)
        const c = cos(a),
          s = sin(a)
        for (let i = 1; i <= 5; i++) {
          const t = Math.max(0, shot - i * 0.036)
          blob(
            launchX + (x - launchX) * t,
            sy + (y - sy) * t - sin(t * PI) * height,
            6 - i,
            6 - i,
            '#fff7d9b5',
          )
        }
        line(u - 15 * c, v - 15 * s, u, v, gold, 6)
        line(u - 8 * c, v - 8 * s, u + 7 * c, v + 7 * s, ink, 11)
        line(u - 7 * c, v - 7 * s, u + 4 * c, v + 4 * s, white, 8)
        line(u + 4 * c, v + 4 * s, u + 9 * c, v + 9 * s, crimson, 7)
      } else {
        line(launchX, sy, u, v, '#ff315680', 10)
        line(launchX, sy, u, v, gold, 4)
        blob(u, v, 12, 12, ink)
        blob(u, v, 10, 10, crimson)
        blob(u, v, 7, 7, gold)
        glint(u, v, 9, white)
      }
    }
    burst(x, y, crimson, hit, missile ? 25 : 38)
    if (hit) ring(x, y, hit * 33, hit * 28, gold)
  }
  function cast(x, y, index) {
    if (melee) return dash(x, y)
    switch (move) {
      case 'drain':
        return siphon(x, y)
      case 'freeze':
        return freeze(x, y)
      case 'split':
        return splitRay(x, y, index)
      case 'pollen':
        return pollen(x, y)
      case 'bore':
        return bore(x, y)
      case 'flare':
        return flare(x, y)
      case 'eclipse':
      case 'crescent':
        return moon(x, y)
      case 'barrage':
      case 'cannon':
        return ordnance(x, y, index)
    }
    if (skill && (id === 'farmer' || id === 'astronomer')) return rain(x, y)
    if (move === 'quake') return quake(x, y)
    if (id === 'archer') return arrow(x, y, index)
    if (id === 'dragon' && skill) return breath(x, y, index)
    if (id === 'engineer' && skill) {
      const [a, b] = point(hits[0])
      if (progress < 0.7) {
        if (!index) bolt(sx + foot * 0.6, sy, a, b, phase(0.3, 0.45), teal)
        else if (progress > 0.45) bolt(a, b, x, y, phase(0.45, 0.58), teal)
      }
      burst(x, y, teal)
      return
    }
    if (id === 'sheep' && skill) {
      const u = x - 12 * sin(charge * PI)
      if (progress < 0.72) {
        for (let i = -1; i <= 1; i++) {
          blob(u + 10 * i, y - 52 + abs(i) * 4, 10, 8, '#805ac7')
          blob(u + 10 * i, y - 55 + abs(i) * 4, 9, 6, '#e3ccff')
        }
        bolt(u, y - 50, x, y, release, lemon)
      }
      burst(x, y, lemon)
      return
    }
    const color = { baker: gold, sheep: '#e0c5ff', engineer: teal, alchemist: green, dragon: '#ff672d' }[id]
    if (color) {
      if (!impact) {
        const u = sx + (x - sx) * release + foot * 0.68 * (1 - release)
        const v = sy + (y - sy) * release - charge * 5 * (1 - release) - sin(release * PI) * 25
        for (let i = 1; i <= 5; i++) {
          const a = u - i * 5 * release
          const b = v + sin(i * 7 + progress * 11) * 5
          blob(a, b, 6 - i, 6 - i, color)
        }
        if (id === 'sheep') {
          for (let i = 0; i < 6; i++) {
            const a = (i * PI) / 3 + progress * 10
            blob(u + 6 * cos(a), v + 6 * sin(a), 5, 5, color)
          }
          blob(u - 1, v - 2, 8, 7, white)
        } else emblem(id === 'alchemist' ? 'acid' : id, u, v, release * PI)
      }
      burst(x, y, color)
      return
    }
    const arc = (t, h) => [sx + (x - sx) * t, sy + (y - sy) * t - h * sin(PI * t)]
    if (id === 'beekeeper' && skill) {
      if (!impact) {
        const [u, v] = arc(flight, 24)
        honeycomb(u, v)
        bee(u - 13, v - 7 + sin(progress * 17) * 3, 0)
        bee(u - 15, v + 6, 1)
      }
      burst(x, y, gold)
    } else if (id === 'villager' || id === 'beekeeper') {
      for (let j = -1; j <= 1; j++) {
        const [u, v] = arc(flight, 18 + j * 23)
        const a = progress * 9 + (j * 2 * PI) / 3
        const radius = id === 'villager' ? 8 + 13 * flight : 8 + 25 * impact
        const bx = u + radius * cos(a),
          by = v + radius * sin(a)
        if (id === 'villager') {
          blob(bx, by, 9, 9, '#dcff6144')
          blob(bx, by, 5, 5, '#beff6e85')
          glint(bx, by, 6, lemon)
          box(bx - 1, by - 1, 3, 3, white)
        } else bee(bx, by, j)
      }
      if (id === 'villager' && impact) ring(x, y, 20, 20, green)
      burst(x, y, id === 'villager' ? green : gold, impact, 21)
    } else if (id === 'farmer') {
      if (!impact) {
        const [u, v] = arc(flight, 0)
        const hop = 21 * abs(sin(flight * PI * 2))
        blob(u, v + 13, 12, 2, '#2b214576')
        pumpkin(u, v - hop)
      }
      burst(x, y, '#ff942f')
    } else if (id === 'scout') {
      const t = phase(0.32, 0.58),
        end = phase(0.58, 0.72)
      const [u, v] = arc(t, 0),
        [a, b] = arc(end, 0)
      if (end < 1) {
        line(a, b, u, v, '#24b2cf', 6)
        line(a, b, u, v, teal, 4)
        line(a, b, u, v, white, 2)
        glint(u, v, round(6 + 4 * sin(progress * 28)), lemon)
      }
      burst(x, y, teal)
    } else if (id === 'slime') {
      if (!impact) {
        for (let i = 4; i >= 0; i--) {
          const [u, v] = arc(Math.max(0, flight - i * 0.05), 35)
          blob(u, v, 8 - i, 7 - i, '#168fae')
          blob(u, v - 1, 7 - i, 5 - i, teal)
          box(u - 3, v - 4, 3, 2, white)
        }
      } else {
        for (let i = -4; i <= 4; i++) {
          const u = x + 8 * i * impact,
            v = y + foot * impact - (19 + (i % 3) * 7) * sin(impact * PI)
          blob(u, v, 4, 5, '#209dc5')
          blob(u, v - 1, 3, 3, teal)
          box(u - 1, v - 3, 2, 2, white)
        }
      }
    } else {
      const captain = id === 'captain'
      const color = captain ? violet : id === 'medic' ? pink : gold
      if (!impact) {
        for (let i = 8; i > 0; i--) {
          const [u, v] = arc(Math.max(0, flight - i * 0.035), 34)
          blob(u, v, 10 - i, 10 - i, color + '80')
          if (i % 2) glint(u, v + sin(i * 5 + progress * 19) * 10, 2, white)
        }
        const [u, v] = arc(flight, 34)
        blob(u, v, 10, 10, color + '80')
        if (captain) {
          blob(u, v, 10, 10, '#491c71')
          ring(u, v, 17, 4, pink)
          glint(u, v, 7, white)
        } else if (id === 'medic') {
          heart(u, v)
          line(u + 1, v - 4, u - 2, v, ink, 2)
          line(u - 2, v, u + 2, v, ink, 2)
          line(u + 2, v, u, v + 4, ink, 2)
        } else star(u, v, color)
      }
      burst(x, y, color, impact, captain ? 42 : 30)
    }
  }

  g.save()
  g.globalAlpha = phase(0, 0.1) * (1 - phase(0.79, 1))
  if (move !== 'drain') for (const fighter of healed) restore(...point(fighter))
  hits.forEach((fighter, index) => cast(...point(fighter), index))
  g.restore()
}
