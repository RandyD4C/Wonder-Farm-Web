const { round, sin, cos, abs, PI } = Math
const mod = (x, a) => ((x % a) + a) % a
function rect(g, x, y, w, h, col) {
  g.fillStyle = col
  g.fillRect(round(x), round(y), round(w), round(h))
}
function oval(g, x, y, w, h, col) {
  for (let i = -h; i <= h; i++) {
    let z = round(w * Math.sqrt(1 - (i * i) / (h * h)))
    rect(g, x - z, y + i, z * 2 + 1, 1, col)
  }
}
function shine(g, x, y, n, col) {
  rect(g, x - n, y, n * 2 + 1, 1, col)
  rect(g, x, y - n, 1, n * 2 + 1, col)
}
function cloudy(x, y, k, night) {
  bg.save()
  bg.translate(round(x), round(y))
  bg.scale(k, k)
  let clouds = [
    [-36, 0, 24, 6],
    [-21, -5, 17, 11],
    [0, -9, 21, 18],
    [20, -4, 16, 11],
    [34, 0, 20, 6],
  ]
  for (let layer = 0; layer < 3; layer++)
    for (let [a, b, r, h] of clouds) {
      let col = night ? ['#625890', '#7d75ac', '#aaa3ce'][layer] : ['#a9e4f5', '#ddf7f8', '#fffef0'][layer]
      oval(bg, a - layer * 2, b - layer * 2, r - layer * 2, Math.max(2, h - layer * 2), col)
    }
  bg.restore()
}
function skyIsland(x, y, t, night) {
  bg.save()
  bg.translate(round(x), round(y))
  for (let j = 0; j < 29; j++) {
    let r = round((29 - j) * 1.15 + sin(j * 0.6) * 2)
    rect(bg, -r, j, r * 2, 1, night ? '#4c5083' : '#7eb3be')
    rect(bg, -r, j, r * 0.76, 1, night ? '#666c97' : '#a2c7c2')
  }
  oval(bg, 0, 0, 33, 6, night ? '#6c7090' : '#81c492')
  for (let z of [-20, -12, 16, 20]) oval(bg, z, -6, 5, 8, night ? '#534e84' : '#62b596')
  rect(bg, -6, -22, 12, 21, night ? '#8977a3' : '#ffe4b6')
  rect(bg, -8, -24, 16, 5, night ? '#9b77b4' : '#db8b73')
  rect(bg, -2, -7, 4, 6, '#836785')
  for (let a = 0; a < 4; a++)
    for (let q = 2; q < 17; q++) {
      let progress = t * 0.32 + (a * PI) / 2
      rect(
        bg,
        q * cos(progress),
        -20 + q * sin(progress),
        q > 6 ? 3 : 1,
        q > 6 ? 3 : 1,
        night ? '#fff0d9' : '#fff9dd',
      )
    }
  bg.restore()
}
