// The encounter has been settled. This scene only plays the winning side's encore.
function victoryScene(winners, won) {
  const valley = $('guardValley')
  const canvas = $('guardVictory')
  const g = canvas.getContext('2d')
  const draw = won ? drawHeroVictory : drawAlienVictory
  const colors = won ? ['#ffce49', '#fff6c6', '#ff7e6b', '#8dff9c'] : ['#80fff3', '#fff2aa', '#fc8efc', '#c2aaff']
  const actors = winners.map(id => {
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 48
    return { id, ctx: sprite.getContext('2d') }
  })

  function fireworks(w, t) {
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.85 + i * 0.23) % 1
      const x = w * [0.14, 0.78, 0.25, 0.91][i]
      const y = 40 + i * 35
      const radius = 54 * (1 - (1 - p) ** 2)
      g.globalAlpha = 1 - p
      for (let j = 0; j < 16; j++) {
        const a = PI * j / 8
        const r = j % 2 ? radius : radius * 0.72
        shine(g, x + r * cos(a), y + r * sin(a) + 23 * p * p, 1, colors[(i + j % 2) % 4])
      }
    }
    g.globalAlpha = 1
    for (let i = 0; i < w / 5; i++) {
      const x = mod(i * 133.7 + 15 * sin(t * 3 + i), w)
      const y = mod(i * 61 + t * (90 + 17 * (i % 5)), 520) - 30
      rect(g, x, y, 2 + round(sin(t * 12 + i)), 4, colors[i % 4])
    }
  }

  const start = performance.now()
  function frame(ms) {
    const t = Math.max(0, ms - start) / 1000
    if (motionPreference.matches || t >= 2.5) return true
    drawGuardValley(valley)
    const w = round(valley.width * 1.6)
    if (canvas.width !== w || canvas.height !== 480) {
      canvas.width = w
      canvas.height = 480
      g.imageSmoothingEnabled = false
    }
    g.clearRect(0, 0, w, 480)
    fireworks(w, t)
    const rows = actors.length > 2 && w < 480 ? 2 : 1
    const cols = Math.ceil(actors.length / rows)
    const size = Math.min(rows === 1 ? 178 : 94, w / (cols * 1.3))
    for (const [i, { id, ctx }] of actors.entries()) {
      const age = Math.max(0, t - i * 0.06)
      const enter = Math.min(1, age / 0.26)
      const row = Math.floor(i / cols)
      const count = Math.min(cols, actors.length - row * cols)
      const x = w / 2 + (i % cols - (count - 1) / 2) * size * 1.27
      const y = rows === 1 ? 291 : 222 + 137 * row
      const scale = size / 48 * (1 - (1 - enter) ** 3 + 0.08 * sin(PI * enter))
      if (!scale) continue
      g.save()
      g.translate(round(x), round(y + 12 * (1 - enter)))
      g.scale(scale, scale)
      oval(g, 0, 20, 23, 5, '#111c367a')
      ctx.clearRect(0, 0, 48, 48)
      draw(g, id, ctx, age)
      g.restore()
    }
    return false
  }
  frame(start)
  return frame
}
