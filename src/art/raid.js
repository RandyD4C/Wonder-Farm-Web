// Draw in the same 480 × 380 logical pixels as the Town camera.
function drawTownRaid(g, x, y, a, b, phase) {
  const dx = a - x
  const dy = b - y
  const steps = Math.ceil(Math.max(abs(dx), abs(dy)))
  if (!steps) return
  g.save()
  g.scale(2, 2)

  // A faint targeting ray stays on the roof while the emitter charges.
  function ray(from, to, width, color) {
    g.fillStyle = color
    const offset = (width - 1) / 2
    for (let i = round(from * steps); i <= round(to * steps); i++) {
      g.fillRect(round(x + dx * i / steps - offset), round(y + dy * i / steps - offset), width, width)
    }
  }
  ray(0, 1, 3, '#46206572')
  ray(0, 1, 1, '#85fffa')
  const still = motionPreference.matches
  const tip = still ? 1 : Math.min(1, phase / 0.32)
  const tail = still ? 0 : Math.max(0, (phase - 0.46) / 0.18)
  if (tail < tip) {
    ray(tail, tip, 7, '#93299555')
    ray(tail, tip, 5, '#eb3686')
    ray(tail, tip, 3, '#ffaf48')
    ray(tail, tip, 1, '#ffffdc')
  }
  if (tip < 1) {
    const u = x + dx * tip
    const v = y + dy * tip
    oval(g, u, v, 5, 5, '#ff6983')
    shine(g, u, v, 8, '#fff9ac')
    oval(g, u, v, 3, 3, '#fffff3')
  }

  const impact = (phase - 0.32) / 0.58
  if (!still && impact >= 0 && impact < 1) {
    const size = round(8 * (1 - impact)) + 2
    oval(g, a, b, size, size, '#ff641f')
    oval(g, a, b, size - 1, size - 1, '#ffce38')
    shine(g, a, b, size + 4, '#fffed7')
    for (let i = 0; i < 10; i++) {
      const angle = (i / 5) * PI
      const distance = 5 + (i % 2 ? 24 : 17) * impact
      const u = a + cos(angle) * distance
      const v = b + sin(angle) * distance - 24 * impact * (1 - impact)
      shine(g, u, v, round(3 * (1 - impact)), i % 2 ? '#fffada' : '#ffbd38')
    }
  }
  g.restore()
}
