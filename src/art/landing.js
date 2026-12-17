// Stagger four drops from the ship. The stationary button slots are the landing
// points, so the beams and sprites stay together even if the phone rotates.
function drawGuardLanding(canvas, ship, crew, elapsed) {
  const stagger = 0.22
  const descent = 0.74
  const impact = 0.33
  if (elapsed >= (crew.length - 1) * stagger + descent + impact) return true

  const field = canvas.getBoundingClientRect()
  if (!field.height) return false
  const scale = 300 / field.height
  const width = round(field.width * scale)
  if (canvas.width !== width || canvas.height !== 300) {
    canvas.width = width
    canvas.height = 300
  }
  const g = canvas.getContext('2d')
  g.clearRect(0, 0, width, 300)
  const saucer = ship.getBoundingClientRect()
  const sx = (saucer.x - field.x + saucer.width / 2) * scale
  const sy = (saucer.y - field.y + saucer.height * 0.88) * scale
  const slots = crew.map(({ ctx }) => ctx.canvas.parentElement.getBoundingClientRect())

  for (const [i, { id, ctx }] of crew.entries()) {
    const age = elapsed - i * stagger
    const body = ctx.canvas
    if (age <= 0) {
      body.style.transform = 'scale(0)'
      continue
    }
    const slot = slots[i]
    const x = (slot.x - field.x + slot.width / 2) * scale
    const y = (slot.y - field.y + slot.height / 2) * scale
    const size = slot.width * scale
    const floor = y + size * 0.42
    const leader = townCombat.foes[id].leader
    const light = leader ? '#ffe46b' : '#58ffed'
    const p = Math.min(1, age / descent)
    const q = Math.min(1, Math.max(0, (age - descent) / impact))

    // A tapered tractor beam widens into a pool of light on the ground.
    if (q < 1) {
      g.save()
      g.globalAlpha = Math.min(1, p * 6) * (1 - q)
      const radius = size * 0.44
      const beam = g.createLinearGradient(sx, sy, x, floor)
      beam.addColorStop(0, '#f4fffccd')
      beam.addColorStop(0.45, light + '8a')
      beam.addColorStop(1, light + '35')
      g.fillStyle = beam
      g.beginPath()
      g.moveTo(sx - 4, sy)
      g.lineTo(sx + 4, sy)
      g.lineTo(x + radius, floor)
      g.lineTo(x - radius, floor)
      g.fill()
      for (let j = 0; j < 16; j++) {
        const along = (p * 1.35 + j * 0.177) % 1
        const u = sx + (x - sx + radius * sin(23 * j)) * along
        const v = sy + (floor - sy) * along
        rect(g, u, v, 1, 2 + j % 3, j % 2 ? '#ffffe0' : light)
      }
      g.strokeStyle = light
      g.lineWidth = 1.6
      g.beginPath()
      g.ellipse(x, floor, radius * (1 + q), radius * (1 + q) / 5, 0, 0, 2 * PI)
      g.stroke()
      if (q > 0) {
        for (let j = 0; j < 14; j++) {
          const a = j * 2 * PI / 14
          const u = x + cos(a) * size * (0.29 + 0.53 * q)
          const v = floor + size * (sin(a) * 0.13 - sin(PI * q) * (0.16 + j % 4 * 0.06))
          shine(g, u, v, j % 2 + 1, j % 3 ? light : '#fffaca')
        }
      }
      g.restore()
    }

    // Accelerate down the beam, compress on contact and spring into the idle pose.
    const drop = p * p * (1.9 - 0.9 * p)
    const dx = (sx - x) * (1 - drop) / scale
    const bounce = sin(2 * PI * q) * (1 - q)
    const dy = ((sy - y) * (1 - drop) + size * 0.13 * bounce) / scale
    const grow = Math.min(1, p * 4) * (0.3 + 0.7 * p)
    const tilt = (i % 2 ? -1 : 1) * 16 * sin(p * PI)
    body.style.transform = `translate(${dx}px, ${dy}px) rotate(${tilt}deg) scale(${grow + bounce * 0.12}, ${grow - bounce * 0.22})`
  }
  return false
}
