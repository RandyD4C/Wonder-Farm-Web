let screenW = 0,
  screenH = 0
function resize() {
  let scale = Math.max(1.45, Math.min(2.4, innerWidth / 650))
  screenW = W.width = round(innerWidth / scale)
  screenH = W.height = round(innerHeight / scale)
}
resize()
window.addEventListener('resize', resize)
// A level 100 sky for all four farms. Draw on the same canvas used by postcards.
function auroraBloom(t) {
  const w = W.width, h = W.height
  const sky = bg.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#291860')
  sky.addColorStop(.32, '#663fa6de')
  sky.addColorStop(.64, '#ff87b590')
  sky.addColorStop(1, '#9554b9a0')
  rect(bg, 0, 0, w, h, sky)
  bg.save()
  bg.globalCompositeOperation = 'lighter'
  for (let j = 0; j < 3; j++) {
    const color = ['#74ffdc', '#5bbffc', '#ff94cd'][j]
    const band = bg.createLinearGradient(0, -h * .24, 0, h * .025)
    band.addColorStop(0, color + '00')
    band.addColorStop(.8, color + '45')
    band.addColorStop(.9, color + '88')
    band.addColorStop(1, color + '00')
    for (let x = 0; x < w; x += 3) {
      const wave = x / w * 8 + t * .23 + j * .42
      const y = h * (.24 + j * .04 + .09 * sin(wave) + .033 * sin(3 * wave - t))
      bg.setTransform(1, 0, 0, 1, x, round(y))
      bg.globalAlpha = .72 + .2 * sin(x * .26 + t * 1.8)
      rect(bg, 0, -h * .24, 3, h * .27, band)
    }
  }
  bg.restore()
  for (let i = 0; i < 86; i++)
    shine(bg, i * 283 % w, i * i * 59 % h, round(1 + sin(t * 1.5 + i)), '#fff4b9')
  for (let i = 0; i < 42; i++) {
    const a = i * 17 + t * .82
    const x = mod(i * 167 + t * (5 + i%5) + 18 * sin(a), w)
    const y = mod(i * 89 + t * (6 + i%7) + 4 * cos(a), h)
    if (i % 4 === 0) {
      for (let k = 0; k < 5; k++) {
        const angle = k * PI * .4 + a
        oval(bg, x + cos(angle) * 3, y + sin(angle) * 3, 2, 2, k%2 ? '#ff9ac5' : '#ffd6ec')
      }
      oval(bg, x, y, 1, 1, '#fff876')
    } else {
      const dx = round(2 * sin(a))
      rect(bg, x, y, 3, 2, '#ff87b1')
      rect(bg, x + dx, y - 1, 3, 2, '#ffe7f5')
    }
  }
}
function skyDraw(t, w, night) {
  let h = screenH,
    v = screenW,
    g = bg.createLinearGradient(0, 0, 0, h)
  let palette = night
    ? ['#18204a', '#504a94', '#ae89bd', '#504c93']
    : w === 2 || w === 1
      ? ['#5495b2', '#91c3d1', '#dfe6d4', '#85b0c1']
      : ['#4caee4', '#8fddeb', '#ffecbe', '#91d5ec']
  palette.forEach((color, i) => g.addColorStop([0, 0.48, 0.78, 1][i], color))
  rect(bg, 0, 0, v, h, g)
  let sx = round(v * (printing ? 0.81 : innerWidth < 901 ? 0.76 : 0.57)),
    sy = round(h * 0.165)
  for (let i = 3; i > 0; i--) oval(bg, sx, sy, i * 15, i * 15, night ? '#d7cdff12' : '#fffda325')
  oval(bg, sx, sy, 16, 16, night ? '#ffedd2' : '#fff6bb')
  if (night) {
    for (let j = 0; j < 90; j++)
      shine(bg, (j * 793.7) % v, (j * j * 431) % h, sin(t * 2 + j) > 0.86 ? 1 : 0, '#f8dfd8')
    if (w === 4 || w === 5) {
      for (let j = 0; j < v; j += 2) {
        let y = round(h * (0.24 + sin(j * 0.015 + t * 0.37) * 0.08 + cos(j * 0.042) * 0.024))
        let band = bg.createLinearGradient(0, y - 60, 0, y + 14)
        band.addColorStop(0, '#8a7bff00')
        band.addColorStop(0.76, '#52ffe447')
        band.addColorStop(1, '#67f7f800')
        rect(bg, j, y - 60, 2, 74, band)
      }
    }
    if (w === 5)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 25; j++)
          rect(bg, mod(i * 183 - t * 100 + j, v), mod(i * 155 + t * 60 - j * 0.6, h), 1, 1, '#ffefd7')
  }
  for (let i = 0; i < 7; i++) {
    bg.globalAlpha = 0.48
    cloudy(mod(i * 137 + t * 3, v + 220) - 110, h * (0.28 + 0.12 * sin(i * 5)), i % 2 ? 1 : 1.5, night)
  }
  bg.globalAlpha = 0.84
  skyIsland(v * 0.065, h * 0.38 + sin(t * 0.5) * 3, t, night)
  skyIsland(v * 0.86, h * 0.26 + cos(t * 0.55) * 4, t, night)
  for (let k = 0; k < 2; k++) {
    let base = h * (0.74 + 0.14 * k)
    for (let i = 0; i < v; i += 2) {
      let y = base + sin(i * 0.04 + k) * 17 + cos(i * 0.085 + k) * 6 + sin(i * 0.01) * 12
      rect(bg, i, y, 2, h - y, night ? ['#625884', '#3e467b'][k] : ['#94c8cf', '#629ec3'][k])
    }
  }
  for (let j = 0; j < 2; j++) {
    bg.globalAlpha = 0.75 + j * 0.21
    for (let i = -1; i < v / 100 + 2; i++)
      cloudy(i * 110 + mod(t * (j + 1) * 2, 110), h * (0.82 + j * 0.18) + 15 * sin(i * 4 + j), 2.3, night)
  }
  bg.globalAlpha = 1
  for (let j = 0; j < 5; j++) {
    let u = mod(t * 9 - j * 11, v + 85) - 40,
      b = h * 0.18 + sin(t + j) * 3 + abs(j - 2) * 4
    rect(bg, u, b, 3, 1, '#41607e')
    rect(bg, u - 2, b + round(sin(6 * t + j)), 2, 1, '#41607e')
    rect(bg, u + 3, b + round(sin(6 * t + j)), 2, 1, '#41607e')
  }
  if (w === 1 || w === 2 || w === 3)
    for (let i = 0; i < 160; i++)
      rect(
        bg,
        mod(i * 167 + sin(t + i) * 5 - t * 9, v),
        mod(i * 31 + t * (w === 3 ? 14 : 132), h),
        1,
        w === 3 ? 2 : 6,
        '#efffffaa',
      )
}
