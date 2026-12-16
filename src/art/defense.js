function drawTownRuin(g, x, y, t, night) {
  g.save()
  g.translate(x, y)
  for (let j = -14; j <= 14; j++) {
    const w = 2 * (15 - abs(j))
    rect(g, -w, j, 2 * w, 1, night ? '#463755' : '#805345')
  }
  for (let i = 0; i < 24; i++) {
    const a = ((i * 13) % 39) - 20,
      b = ((i * 7) % 13) - 7
    rect(g, a, b, 8, 5, '#482e3b')
    rect(g, a + 1, b, 6, 3, i % 3 ? '#bf6349' : '#9992a0')
    rect(g, a + 1, b, 5, 1, '#e2b68a')
  }
  for (const a of [-13, 9]) {
    for (let i = 0; i < 4; i++) {
      rect(g, a, -6 - i * 4, 9, 4, '#4c3540')
      rect(g, a + 1, -6 - i * 4, 7, 3, '#a95d48')
      rect(g, a + 2 + (i % 2) * 3, -6 - i * 4, 1, 3, '#623640')
    }
  }
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.5 + i / 4) % 1
    g.globalAlpha = 0.68 * (1 - u)
    oval(g, 12 + u * 6, -20 - u * 26, 3 + round(4 * u), 3 + round(4 * u), '#604966')
  }
  g.restore()
  const top = y - 27 + round(sin(t * 3))
  oval(g, x, top, 9, 9, '#502e41')
  oval(g, x, top, 7, 7, '#ef5143')
  rect(g, x - 1, top - 5, 3, 6, '#fff9d1')
  rect(g, x - 1, top + 3, 3, 2, '#fff9d1')
}

// Paint the skyline once per viewport size. The saucer and fighters animate separately.
function drawGuardValley(canvas) {
  const h = 300
  const w = round((h * canvas.clientWidth) / canvas.clientHeight)
  if (!w || !Number.isFinite(w) || (canvas.width === w && canvas.height === h)) return
  canvas.width = w
  canvas.height = h
  const g = canvas.getContext('2d')
  g.imageSmoothingEnabled = false
  let seed = 4711
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const sky = g.createLinearGradient(0, 0, 0, 130)
  for (const [stop, color] of [
    [0, '#151943'],
    [0.38, '#44347f'],
    [0.72, '#b4609a'],
    [1, '#ffb578'],
  ]) {
    sky.addColorStop(stop, color)
  }
  rect(g, 0, 0, w, 140, sky)
  for (let i = 0; i < w * 0.4; i++) {
    const x = w * rand(),
      y = 102 * rand()
    if (i % 10) rect(g, x, y, 1, 1, '#ffe6b4bb')
    else shine(g, x, y, 1, '#fff5c5')
  }
  for (const r of [36, 27, 19]) {
    oval(g, w * 0.24, 62, r, r, r === 19 ? '#fff4c1' : '#ffb58827')
  }
  for (let i = 0; i < w / 19; i++) {
    const y = round(62 + rand() * 49)
    const x = rand() * w
    rect(g, x, y, 12 + rand() * 55, 2, '#fba3b154')
    rect(g, x + 6, y - 2, 10 + rand() * 15, 2, '#ffc59944')
  }
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < w; i += 2) {
      const top = 106 + 13 * layer + 7 * sin(i * 0.064 + layer) + 9 * cos(i * 0.028 + layer) + 2 * rand()
      rect(g, i, top, 2, 145 - top, layer ? '#393861' : '#734d86')
    }
  }
  g.save()
  g.scale(0.72, 0.72)
  const buildings = ['mill', 'home', 'bakery', 'tree', 'hall', 'dairy']
  for (let i = 0; i < w / 0.72 + 24; i += 42) {
    townBuilding(g, i, round(185 + rand() * 7), buildings[Math.floor(rand() * buildings.length)], 1, true)
  }
  g.restore()
  rect(g, 0, 94, w, 48, '#4b387747')
  const ground = g.createLinearGradient(0, 136, 0, h)
  ground.addColorStop(0, '#548681')
  ground.addColorStop(0.45, '#32636d')
  ground.addColorStop(1, '#242e52')
  rect(g, 0, 136, w, h - 136, ground)
  for (let i = 0; i <= w; i += 7) {
    const y = 133 + round(rand() * 4)
    oval(g, i, y, 9, 7, '#233650')
    oval(g, i, y - 3, 8, 5, '#35566a')
    rect(g, i, y + 6, 8, 1, '#80ae8f')
  }
  for (let i = 0; i < w * 2; i++) {
    const x = w * rand(),
      y = 142 + rand() * 158
    rect(g, x, y, round(rand() * 6 + 1), 1, i % 2 ? '#91ecbd35' : '#10284b4d')
    if (i % 7 === 0) {
      rect(g, x, y - 2, 1, 2, '#8bd2a98c')
      rect(g, x + 2, y - 1, 1, 1, '#8bd2a98c')
    }
  }
  for (let i = 0; i < w; i += 3) {
    const y = 301 - 18 * ((2 * i) / w - 1) ** 4 - 3 * rand()
    oval(g, i, y, 6, 5, '#152544')
    if (rand() < 0.22) shine(g, i, y - 5, 1, '#ffe884')
  }
}
