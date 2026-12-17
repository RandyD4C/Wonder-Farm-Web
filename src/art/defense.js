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

// The command emblems and projectiles share the same 24×24 pixel grid.
function drawMoveIcon(g, id, spin = 0) {
  const dark = '#351d46',
    gold = '#ffb331',
    pale = '#fff8bb',
    white = '#fffefa'
  const box = (x, y, w, h, color) => rect(g, x, y, w, h, color)
  if (id === 'basic') {
    // Steel blade, gold crossguard and wrapped grip.
    for (let i = 3; i <= 20; i++) {
      const w = i < 8 ? 2 : Math.min(3, 21 - i)
      box(i - w, 22 - i - w, 2 * w + 1, 2 * w + 1, dark)
    }
    for (let i = 3; i <= 19; i++) {
      const w = i < 8 ? 1 : Math.min(2, 20 - i)
      box(i - w, 22 - i - w, 2 * w + 1, 2 * w + 1, i < 8 ? '#bd5262' : '#67c5ff')
      if (i >= 8) box(i - w, 22 - i - w, w + 1, w + 1, white)
    }
    for (let i = 0; i < 8; i++) box(2 + i, 9 + i, 5, 5, dark)
    for (let i = 0; i < 8; i++) box(3 + i, 10 + i, 3, 3, gold)
    box(2, 18, 3, 3, gold)
    box(6, 13, 3, 3, pale)
    shine(g, 19, 10, 2, white)
  } else if (id === 'farmer') {
    for (const x of [4, 11, 18]) {
      const y = x === 11 ? 5 : 10
      box(x, y, 2, 10, gold)
      for (let i = 0; i < 3; i++) {
        box(x - 2, y + 2 * i, 2, 3, pale)
        box(x + 2, y + 2 * i - 1, 2, 3, gold)
      }
      box(x, y - 3, 2, 4, white)
    }
  } else if (id === 'cow') {
    box(5, 4, 6, 2, '#ff969e')
    box(13, 4, 6, 2, '#ff969e')
    for (let y = 6; y <= 20; y++) {
      const w = Math.min(10, 21 - y)
      box(12 - w, y, 2 * w, 1, y < 11 ? '#ff9596' : '#ff4f72')
    }
    box(10, 7, 4, 10, white)
    box(7, 10, 10, 4, white)
  } else if (id === 'chicken') {
    for (const x of [3, 11]) {
      for (let i = 0; i < 10; i++) {
        const h = Math.min(6, 2 + i, 11 - i)
        box(x + i, 14 - i, 2, h + 1, gold)
        box(x + i, 14 - i, 2, h - 1, white)
      }
      box(x - 1, 17, 2, 3, pale)
    }
  } else if (id === 'cat') {
    for (const [x, y] of [
      [4, 10],
      [9, 5],
      [15, 5],
      [20, 10],
    ]) {
      oval(g, x, y, 3, 4, dark)
      oval(g, x, y, 2, 3, gold)
      box(x - 1, y - 2, 2, 2, pale)
    }
    oval(g, 12, 16, 7, 6, dark)
    oval(g, 12, 16, 6, 5, gold)
    oval(g, 12, 16, 4, 3, '#ff7868')
    box(10, 14, 3, 2, white)
  } else if (id === 'baker') {
    oval(g, 12, 14, 11, 7, dark)
    oval(g, 12, 14, 10, 6, '#bc5429')
    oval(g, 12, 13, 10, 5, '#f78c35')
    oval(g, 12, 12, 9, 4, gold)
    for (const x of [7, 12, 17]) {
      for (let i = 0; i < 4; i++) box(x - (i >> 1), 9 + i, 2, 1, pale)
      box(x, 4, 1, 2, white)
      box(x - 1, 2, 1, 2, white)
    }
  } else if (id === 'sheep') {
    for (let i = 0; i < 10; i++) {
      box(10 - (i >> 1), 2 + i, 7 - (i >> 2), 1, pale)
      box(11 - (i >> 1), 2 + i, 5 - (i >> 2), 1, gold)
      box(10 - (i >> 2), 11 + i, 10 - i, 1, gold)
    }
    box(6, 10, 13, 2, white)
    shine(g, 4, 6, 2, pale)
    shine(g, 19, 17, 2, white)
  } else if (id === 'archer') {
    for (const x of [2, 10]) {
      for (let i = 0; i <= 10; i++) {
        box(x + i, 18 - i, 2, 2, gold)
        if (i < 4) {
          box(x + i, 15 - i, 1, 3, '#7dffc0')
          box(x + i + 2, 19 - i, 3, 1, '#40dcc2')
        }
      }
      for (let i = 0; i < 7; i++) box(x + 6 + i, 5, 1, i + 1, i < 3 ? '#bdfaff' : white)
    }
  } else if (id === 'engineer') {
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4 + spin
      const x = 12 + 9 * cos(a),
        y = 12 + 9 * sin(a)
      box(x - 2, y - 2, 5, 5, dark)
      box(x - 1, y - 1, 3, 3, gold)
    }
    oval(g, 12, 12, 9, 9, dark)
    oval(g, 12, 12, 8, 8, '#db7837')
    oval(g, 12, 11, 7, 7, gold)
    oval(g, 12, 12, 5, 5, dark)
    oval(g, 12, 12, 4, 4, '#1eb7ce')
    shine(g, 12, 12, 3, white)
  } else if (id === 'knight') {
    for (let i = -9; i <= 9; i++) {
      const x = 18 - round((i * i) / 8)
      const w = 11 - abs(i)
      box(x - w + 3, i + 12, w, 1, '#45eac4')
      box(x, i + 12, 3, 1, white)
    }
    shine(g, 6, 14, 3, pale)
    shine(g, 10, 7, 2, white)
  } else if (id === 'alchemist' || id === 'acid') {
    const acid = id === 'acid'
    box(8, 1, 9, 9, dark)
    box(9, 2, 7, 3, gold)
    box(10, 5, 5, 5, '#abe8ff')
    oval(g, 12, 15, 8, 8, dark)
    oval(g, 12, 15, 7, 7, '#abe8ff')
    oval(g, 12, 16, 6, 5, acid ? '#56bf44' : '#e82f78')
    oval(g, 12, 13, 6, 2, acid ? '#ddff77' : '#ff97c5')
    box(8, 11, 2, 5, white)
    shine(g, 14, 17, 2, white)
  } else if (id === 'dragon') {
    for (let i = 0; i < 13; i++) {
      const w = round((i * i) / 25)
      box(9 + (i >> 1) - w, i + 1, 2 * w + 1, 1, '#ff6f32')
    }
    oval(g, 12, 15, 8, 7, '#ff613b')
    oval(g, 12, 16, 6, 5, gold)
    box(8, 8, 2, 7, gold)
    box(14, 11, 2, 5, pale)
    oval(g, 12, 17, 3, 3, pale)
    box(11, 15, 2, 4, white)
  } else if (id === 'astronomer') {
    for (let i = -10; i <= 10; i++) {
      const w = round(9 * (1 - abs(i) / 10) ** 2)
      box(12 - w, 12 + i, w * 2 + 1, 1, gold)
    }
    shine(g, 12, 12, 6, white)
    shine(g, 5, 5, 2, pale)
    shine(g, 19, 18, 2, pale)
  } else {
    const bee = id === 'beekeeper'
    oval(g, 7, 8, 5, 4, '#bcfffd')
    oval(g, 17, 8, 5, 4, '#bcfffd')
    oval(g, 12, 15, 5, 6, bee ? gold : '#bcff53')
    if (bee) box(7, 14, 11, 2, dark)
    else shine(g, 12, 16, 3, white)
    oval(g, 12, 9, 4, 3, dark)
    box(10, 8, 1, 2, white)
    box(13, 8, 1, 2, white)
    shine(g, 20, 18, 2, pale)
  }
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
