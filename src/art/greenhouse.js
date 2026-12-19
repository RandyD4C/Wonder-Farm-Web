// Glass flask with a new shoot. Also sits on the greenhouse potting bench.
function pollenFlask(g, x, y) {
  const ink = '#4b284b'
  g.save()
  g.translate(x, y)
  const box = (...args) => rect(g, ...args)
  for (const d of [-1, 1]) {
    oval(g, d * 5, d === 1 ? -13 : -11, 5, 3, ink)
    oval(g, d * 5, d === 1 ? -13 : -11, 4, 2, d === 1 ? '#51c35b' : '#94e43b')
    box(d * 5 - 2, d === 1 ? -14 : -12, 4, 1, '#ffff8c')
  }
  box(-2, -11, 4, 6, ink)
  box(-1, -12, 2, 6, '#8bd741')
  oval(g, 0, 5, 12, 10, ink)
  oval(g, 0, 5, 10, 8, '#adfff9')
  box(-5, -7, 11, 7, ink)
  box(-3, -6, 7, 9, '#adfff9')
  box(-7, -9, 15, 5, ink)
  box(-5, -8, 11, 3, '#ffa244')
  box(-5, -8, 9, 1, '#fff38a')
  oval(g, 0, 6, 9, 6, '#9536c5')
  oval(g, 0, 4, 9, 4, '#e34bdd')
  oval(g, 0, 2, 8, 2, '#ff96e8')
  shine(g, 2, 6, 3, '#fffaaa')
  box(-8, 1, 2, 5, '#ffffff')
  box(-6, 0, 2, 2, '#ffffff')
  shine(g, 12, -6, 3, '#f87820')
  shine(g, 12, -6, 2, '#fff485')
  g.restore()
}

function paintGreenhouse(canvas, t, n, r, mutation, quality = 0) {
  const g = canvas.getContext('2d')
  const box = (...args) => rect(g, ...args)
  const hue = ['#ffc759', '#5cffe4', '#fff388', '#90ebff', '#dda1ff', '#ff91c9'][mutation]
  const sky = g.createLinearGradient(0, 0, 0, 86)
  sky.addColorStop(0, '#201747')
  sky.addColorStop(.7, '#4a5787')
  sky.addColorStop(1, '#eda9ac')
  box(0, 0, 168, 90, sky)
  for (let i = 0; i < 60; i++) {
    shine(g, i * 61 % 168, i * 39 % 67, sin(i + t * 2) > .84 ? 1 : 0, '#ffeed5ba')
  }
  for (let i = 0; i < 28; i++) {
    const y = 65 + sin(i * 2.8) * 4 + sin(i * .45) * 6
    oval(g, i * 7, y, 10, 8, '#474576')
    oval(g, i * 7, y + 7, 12, 8, '#313863')
  }
  for (let i = 0; i < 4; i++) {
    const x = 16 + i * 42
    box(x, 0, 4, 76, '#282343')
    box(x, 0, 1, 76, '#ac7d6e')
    for (let j = 0; j < 20; j++) {
      for (let d of [-1, 1]) box(x + d * j, 17 - j, 4, 3, '#302142')
    }
    box(x - 2, 10, 8, 3, '#c37c59')
    box(x - 2, 11, 7, 1, '#ffe591')
  }
  box(0, 73, 168, 17, '#623351')
  for (let j = 0; j < 4; j++) {
    box(0, 74 + 5 * j, 168, 4, '#9f5150')
    box(0, 74 + 5 * j, 168, 1, '#f6ad69')
  }
  for (const x of [10, 24, 40, 135, 155]) {
    const h = 7 + x * 31 % 27
    box(x, 0, 1, h, '#183545')
    for (let i = 0; i < h; i += 4) {
      const dx = x + (i % 8 ? -3 : 3)
      oval(g, dx, i, 4, 3, '#144251')
      oval(g, dx, i - 1, 3, 2, '#299064')
      box(dx - 1, i - 3, 3, 1, '#9fdc66')
    }
    if (x === 40 || x === 135) {
      oval(g, x, h + 3, 5, 7, '#523048')
      oval(g, x, h + 3, 4, 5, '#e58034')
      oval(g, x, h + 3, 3, 4, '#ffcf55')
      shine(g, x, h + 3, 2, '#fffab0')
    }
  }
  g.save()
  g.translate(40, 69)
  g.scale(.62, .62)
  pollenFlask(g, 0, 0)
  g.restore()
  for (let i = 0; i < 7; i++) {
    const x = 137 + i * 5
    const h = 6 + i * 7 % 22
    box(x, 77 - h, 2, h, '#17414a')
    oval(g, x, 78 - h, 4, 7, '#17394a')
    oval(g, x, 76 - h, 3, 5, '#2c986d')
    box(x, 72 - h, 1, 7, '#95eb73')
    if (!(i % 2)) shine(g, x, 69 - h, 2, '#ffec85')
  }
  const glow = g.createRadialGradient(88, 44, 4, 88, 44, 48)
  glow.addColorStop(0, hue)
  glow.addColorStop(1, hue + '00')
  box(38, 0, 100, 88, glow)
  for (const [y, w, h, col] of [[79, 31, 7, '#351f42'], [77, 29, 7, '#da7c38'], [75, 29, 6, '#ffdf78'],
    [74, 26, 5, '#593756'], [74, 23, 4, hue], [74, 20, 3, '#ffeeb5']]) oval(g, 88, y, w, h, col)
  for (let j = 0; j < 20; j++) {
    const a = j * 3.1 + t
    const y = 74 - (j * 29 + t * 13) % 60
    shine(g, 88 + cos(a) * (20 + j % 15), y, round(1 + sin(a * 3)), j % 2 ? '#fffcd2' : hue)
  }
  gfIcon(g, 88, 40 + round(sin(t * 2.6) * 2), n, quality, t, quality === 1 ? 1.65 : 1.43, r, mutation)
}
