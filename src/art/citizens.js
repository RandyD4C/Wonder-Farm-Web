function tCitizen(g, { x, y, i: n, car, dir, running, startled, alpha = 1 }, t, night) {
  const { sin, cos, round, abs, max } = Math
  const p = (a, b, w, h, c) => {
    g.fillStyle = c
    g.fillRect(round(a), round(b), w, h)
  }
  const ring = (a, b, w, h, c) => {
    for (let i = -h; i <= h; i++) {
      let r = round(w * Math.sqrt(1 - (i * i) / (h + 0.23) ** 2))
      p(a - r, b + i, 2 * r + 1, 1, c)
    }
  }
  const C = '#30263d',
    cream = '#fff1c2',
    sun = '#ffcf51',
    window = night ? '#ffd478' : '#8bdaeb'
  const hues = [
    ['#bd3843', '#ff7660'],
    ['#217d87', '#66d59f'],
    ['#754597', '#d687cb'],
    ['#bd5d20', '#ffba41'],
    ['#425982', '#71b4fc'],
    ['#337864', '#a1cb4b'],
  ]
  let [dark, light] = hues[n % 6]
  g.save()
  g.globalAlpha *= alpha
  g.translate(round(x), round(y))
  g.scale(dir < 0 ? -1 : 1, 1)
  if (car) {
    const roll = t * 10 + n,
      bounce = round(0.58 * sin(t * 7 + n)),
      van = n % 3 === 1
    ring(0, 0, 15, 4, '#2e243d55')
    if (night) {
      for (let i = 0; i < 16; i++)
        p(14 + i, -6 - round(i * 0.2), 1, 4 + round(i * 0.4), i < 8 ? '#ffe77364' : '#ffe77332')
    }
    g.save()
    g.translate(0, bounce)
    p(-14, -10, 28, 8, C)
    p(-12, -12, 22, 10, C)
    p(-13, -10, 26, 6, dark)
    p(-13, -10, 26, 3, light)
    p(-12, -11, 21, 2, light)
    p(-9, -16, 16, 6, C)
    p(-7, -18, 12, 2, C)
    p(-8, -16, 14, 5, dark)
    p(-7, -17, 12, 2, light)
    if (van) {
      p(-14, -16, 13, 9, C)
      p(-13, -15, 11, 8, '#dbab69')
      p(-13, -14, 11, 5, cream)
      p(-12, -14, 8, 1, '#fffbeb')
      p(-9, -13, 4, 3, '#d8652b')
      p(-8, -14, 2, 1, '#57934b')
    } else {
      p(-7, -15, 5, 5, C)
      p(-6, -14, 4, 4, window)
      p(-6, -14, 2, 1, cream)
      if (n % 3 === 2) {
        p(-5, -20, 7, 3, C)
        p(-4, -19, 5, 2, sun)
      }
    }
    p(-1, -15, 7, 6, C)
    p(0, -14, 5, 4, window)
    p(1, -14, 2, 2, cream)
    p(7, -14, 2, 4, C)
    p(8, -12, 2, 3, light)
    p(8, -11, 5, 2, cream)
    p(0, -9, 1, 5, dark)
    p(1, -9, 2, 1, cream)
    p(-15, -5, 30, 2, '#a29290')
    p(-15, -5, 30, 1, cream)
    p(-14, -9, 3, 3, '#c73131')
    p(-14, -9, 2, 1, '#ff977d')
    p(10, -9, 4, 4, dark)
    p(11, -8, 3, 2, night ? '#fff9a9' : sun)
    p(12, -8, 2, 1, '#fffad6')
    if (night) ring(13, -7, 5, 5, '#ffe0704f')
    g.restore()
    for (let q of [-8, 8]) {
      ring(q, -3, 3, 3, C)
      p(q - 2, -5, 4, 4, '#71647a')
      p(q - 1, -4, 3, 3, '#cab7ac')
      p(q + cos(roll) * 2, -3 + sin(roll) * 2, 1, 1, cream)
      p(q, -3, 1, 1, C)
    }
  } else {
    const phase = t * (running ? 17 : 7.5) + n * 2.43,
      stride = sin(phase),
      bob = -round(abs(stride) * (running ? 2 : 1.16)),
      style = n % 5
    const hair = ['#663437', '#593234', '#c1612c', '#4e2e43', '#795445'][style]
    const skin = ['#f9c58e', '#df985e', '#ffe1a5', '#ecab74', '#ffd59c'][style]
    ring(0, 0, 6, 2, '#22193855')
    function leg(z) {
      const ankle = round(z * stride * (running ? 5 : 3)),
        knee = round(ankle * 0.55) + 1,
        lift = max(0, round(-z * cos(phase) * (running ? 4 : 2)))
      if (running) p((knee + ankle) / 2 - 2, -6 + bob, 4, 5, C)
      p(knee - 2, -7 + bob, 4, 4, C)
      p(knee - 1, -7 + bob, 2, 3, z > 0 ? '#516587' : '#3f455e')
      p(ankle - 2, -4 - lift, 4, 3, C)
      p(ankle - 1, -4 - lift, 2, 2, '#817090')
      p(ankle - 1, -2 - lift, 4, 2, C)
      p(ankle + 1, -2 - lift, 2, 1, '#a36c43')
    }
    function arm(z) {
      if (running) {
        const wave = round(z * stride * 2)
        p(z * 5 - 3, -13, 6, 4, C)
        p(z * 7 - 2, -16 + wave, 4, 6 - wave, C)
        p(z * 5 - 2, -12, 4, 2, light)
        p(z * 7 - 1, -16 + wave, 2, 5 - wave, light)
        p(z * 8 - 2, -19 + wave, 4, 4, C)
        p(z * 8 - 1, -18 + wave, 2, 2, skin)
        return
      }
      const hand = round(-z * stride * 4),
        elbow = round(hand * 0.7) + z
      p(elbow - 1, -12, 4, 5, C)
      p(elbow, -12, 2, 4, light)
      p(hand - 1, -9, 4, 3, C)
      p(hand, -9, 2, 2, skin)
    }
    leg(-1)
    leg(1)
    g.translate(running ? 1 : 0, bob)
    arm(-1)
    p(-4, -13, 8, 8, C)
    p(-3, -12, 6, 6, dark)
    p(-2, -12, 5, 4, light)
    p(2, -10, 1, 1, cream)
    p(2, -8, 1, 1, cream)
    if (style % 2 === 0) {
      p(-6, -12, 4, 6, C)
      p(-5, -11, 2, 4, '#b76d36')
      p(-5, -10, 2, 1, sun)
    }
    arm(1)
    p(-4, -14, 8, 2, style === 3 ? '#ffb43e' : cream)
    p(-5, -20, 11, 6, C)
    p(-4, -21, 9, 9, C)
    p(-3, -19, 8, 6, skin)
    p(-5, -20, 9, 3, hair)
    p(-5, -18, 4, 5, hair)
    p(-4, -16, 2, 2, skin)
    p(3, -17, 1, 2, C)
    p(1, -15, 2, 1, '#eb795e')
    if (style === 0) {
      p(-7, -21, 15, 2, C)
      p(-4, -24, 8, 4, C)
      p(-3, -23, 6, 2, sun)
      p(-6, -21, 13, 1, '#ffde82')
      p(-3, -22, 6, 1, dark)
    } else if (style === 1) {
      p(-5, -22, 10, 3, dark)
      p(-4, -23, 8, 2, light)
      p(0, -20, 8, 2, '#255361')
      p(3, -20, 4, 1, cream)
    } else if (style === 2) {
      ring(-5, -20, 3, 3, hair)
      p(-5, -21, 3, 2, cream)
      p(-4, -22, 1, 4, '#fc9295')
      p(-4, -19, 1, 1, sun)
    } else if (style === 3) {
      p(-5, -22, 11, 3, dark)
      p(-4, -23, 9, 2, light)
      p(-5, -20, 11, 1, cream)
      p(-4, -24, 4, 2, sun)
    } else {
      p(-4, -22, 8, 3, hair)
      p(-2, -23, 4, 2, hair)
      p(0, -17, 6, 1, C)
      p(1, -16, 1, 2, C)
      p(2, -15, 3, 1, C)
    }
    if (running) {
      p(1, -15, 3, 3, C)
      p(2, -14, 1, 1, '#ff7660')
      // Flash the alarm above each villager, then leave a trail as they sprint.
      if (startled || n % 3 === 1) {
        p(-3, -43, 8, 11, C)
        p(-2, -42, 6, 9, '#ff4534')
        p(-1, -41, 4, 6, sun)
        p(-2, -31, 6, 5, C)
        p(-1, -30, 4, 3, cream)
      }
      if (!startled) {
        p(-16 + bob, -9, 7, 1, cream)
        p(-13 - bob, -6, 4, 1, sun)
        p(-12 + bob, -3, 3, 2, cream)
      }
    }
  }
  g.restore()
}
