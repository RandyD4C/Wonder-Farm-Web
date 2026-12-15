const TIconName = ['loaf', 'engine', 'mail', 'road', 'flour', 'cheese', 'wheat', 'brick', 'wood']
function tIcon(g, kind) {
  g.clearRect(0, 0, 36, 36)
  g.imageSmoothingEnabled = false
  const p = (x, y, w, h, c) => rect(g, x, y, w, h, c),
    brown = '#673737',
    gold = '#f5a52c',
    white = '#fff3c5',
    dark = '#382c43'
  if (kind === 'engine') {
    g.save()
    g.beginPath()
    g.rect(0, 0, 36, 36)
    g.clip()
    g.translate(17, 27)
    g.scale(0.63, 0.63)
    townTrain(g, 0, 0, 0.4, false, false)
    g.restore()
  } else if (kind === 'wheat') {
    for (let i = 0; i < 3; i++) {
      g.save()
      g.translate(17, 32)
      g.rotate((i - 1) * 0.4)
      p(-1, -25, 3, 26, brown)
      p(0, -27, 1, 27, gold)
      for (let j = 0; j < 4; j++) {
        let x = j % 2 ? -5 : 0
        p(x, -27 + j * 4, 6, 6, '#b56625')
        p(x + 1, -27 + j * 4, 4, 5, gold)
        p(x + 1, -27 + j * 4, 3, 2, '#fff375')
      }
      g.restore()
    }
    p(11, 23, 14, 4, brown)
    p(11, 23, 14, 2, '#e0542c')
  } else if (kind === 'loaf') {
    oval(g, 18, 20, 16, 10, brown)
    oval(g, 17, 18, 15, 9, '#c66822')
    oval(g, 16, 16, 13, 7, gold)
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) p(10 + j * 6 - i, 10 + i * 2, 3, 3, white)
  } else if (kind === 'flour') {
    oval(g, 18, 22, 12, 11, brown)
    oval(g, 18, 21, 10, 10, '#f3cf96')
    p(11, 3, 14, 9, brown)
    p(13, 4, 10, 7, white)
    p(10, 10, 16, 4, brown)
    p(11, 10, 14, 2, '#de5335')
    oval(g, 17, 21, 7, 7, white)
    p(16, 17, 2, 9, gold)
    p(13, 19, 8, 3, gold)
  } else if (kind === 'cheese') {
    for (let i = 0; i < 12; i++) p(4, 15 - i, 28 - i * 2, 12 + i, '#844529')
    p(5, 15, 25, 10, gold)
    for (let i = 0; i < 10; i++) p(5, 14 - i, 24 - i * 2, 1, '#ffe459')
    for (let [x, y] of [
      [11, 10],
      [10, 21],
      [25, 20],
      [18, 17],
    ])
      oval(g, x, y, 2, 2, '#c26825')
  } else if (kind === 'mail') {
    p(4, 8, 28, 21, brown)
    p(6, 10, 24, 17, white)
    for (let i = 0; i < 12; i++) {
      p(6 + i, 10 + i * 0.8, 2, 2, '#c27b5a')
      p(28 - i, 10 + i * 0.8, 2, 2, '#c27b5a')
    }
    oval(g, 18, 20, 4, 4, '#c12d43')
    p(17, 17, 2, 3, '#ff9693')
  } else if (kind === 'wood') {
    for (let [x, y] of [
      [5, 22],
      [13, 24],
      [9, 14],
    ]) {
      for (let i = 0; i < 13; i++) p(x + i, y - i * 0.48, 6, 10, i % 4 ? '#8e4726' : brown)
      oval(g, x + 2, y + 5, 5, 5, brown)
      oval(g, x + 2, y + 5, 4, 4, '#f3bf71')
      oval(g, x + 2, y + 5, 2, 2, '#cc7e46')
    }
  } else if (kind === 'brick') {
    for (let [x, y] of [
      [2, 19],
      [17, 19],
      [9, 10],
    ]) {
      p(x, y, 16, 10, brown)
      p(x + 1, y + 1, 14, 6, '#cb5535')
      p(x + 1, y + 1, 13, 2, '#fead71')
    }
  } else {
    for (let i = 0; i < 4; i++) {
      let x = 5 + i * 4
      p(x, 24 - i * 6, 15, 7, dark)
      p(x + 1, 25 - i * 6, 12, 4, '#ab9e9b')
      p(x + 2, 25 - i * 6, 10, 1, white)
    }
  }
}
function tIcons(el) {
  el.querySelectorAll('[data-item]').forEach((cv) => {
    cv.width = cv.height = 36
    tIcon(cv.getContext('2d'), cv.dataset.item)
  })
  el.querySelectorAll('[data-thumb]').forEach((cv) => tThumb(cv, cv.dataset.thumb))
}
function tWheat(g, x, y, stage = 2, t = 0) {
  let p = (a, b, w, h, c) => rect(g, x + a, y + b, w, h, c)
  for (let j = -16; j <= 16; j++) {
    let w = 2 * (16 - Math.abs(j))
    p(-w, j, w + 1, 1, '#774329')
    if (w > 3) p(-w + 2, j, w * 2 - 4, 1, '#a96734')
  }
  for (let j = -2; j <= 2; j++)
    for (let i = -2; i <= 2; i++) {
      let u = 6 * (i - j),
        v = 3 * (i + j)
      p(u - 2, v, 6, 2, '#743824')
      let h = stage === 2 ? 14 : stage === 1 ? 9 : 5,
        lean = round(sin(t * 3.2 + x * 0.03 + u * 0.12 + v * 0.08) * 2)
      p(u, v - h, 2, h, '#6c7a21')
      p(u - 3, v - h / 2, 3, 3, '#9db13c')
      if (stage) {
        u += lean
        p(u - 1, v - h - 4, 5, 9, stage === 2 ? '#d1831c' : '#639e3a')
        p(u - 1, v - h - 5, 3, 8, stage === 2 ? '#ffc734' : '#9aca51')
        p(u, v - h - 6, 2, 4, stage === 2 ? '#fff594' : '#cede60')
      }
    }
}
function tThumb(cv, k, t = 1.2) {
  cv.dataset.subject = k || ''
  let g = cv.getContext('2d')
  g.clearRect(0, 0, cv.width, cv.height)
  g.imageSmoothingEnabled = false
  if (k === 'wheat') tWheat(g, 40, 50, 2, t)
  else if (k === 'road' || !k) {
    g.save()
    g.translate(8, 10)
    g.scale(1.75, 1.75)
    tIcon(g, k === 'road' ? 'road' : 'wood')
    g.restore()
  } else townBuilding(g, 40, cv.height - 17, k, t, false, 0)
}
// Road markings depend on the tile index, and junctions change when a neighbor is edited.
const roadTiles = new Map()
function tRoadShape(g, x, y, k, night, bridge) {
  const key = k * 2 + Number(night)
  let tile = roadTiles.get(key)
  if (!tile) {
    tile = document.createElement('canvas')
    tile.width = 80
    tile.height = 48
    paintRoadTile(tile.getContext('2d'), 40, 24, k, night, bridge)
    roadTiles.set(key, tile)
  }
  g.drawImage(tile, x - 40, y - 24)
}

function paintRoadTile(g, x, y, k, night, bridge) {
  let [a, b] = [k % 12, Math.floor(k / 12)],
    mid = night ? '#a29384' : '#edcb92',
    edge = night ? '#69505a' : '#b98858'
  let dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].filter(
    ([i, j]) =>
      a + i >= 0 && a + i < 12 && b + j >= 0 && b + j < 12 && T.grid[tCell(a + i, b + j)]?.k === 'road',
  )
  for (let thick of [12, 10]) {
    let col = thick === 12 ? edge : mid
    for (let i = -thick; i <= thick; i++) {
      let h = 2 * (thick - abs(i))
      rect(g, x - h, y + i, 2 * h + 1, 1, col)
    }
    for (let [i, j] of dirs)
      for (let l = -thick; l <= thick; l++) {
        let u = (i - j) * l,
          v = (-(i + j) * l) / 2
        for (let d = 0; d <= 10; d++) {
          let x1 = (i - j) * d * 2,
            y1 = (i + j) * d
          rect(g, x + u + x1 - 1, y + v + y1, 3, 1, col)
        }
      }
  }
  for (let r = 0; r < 5; r++) rect(g, x + cos(k * 4 + r * 7) * 10, y + sin(r + k) * 6, 4, 1, edge)
  if (bridge)
    for (let sign of [-1, 1])
      for (let i = -10; i <= 10; i++) {
        let u = x + i * 2 + sign * 12,
          v = y + i - sign * 6
        rect(g, u, v - 5, 3, 3, '#844637')
        rect(g, u, v - 6, 3, 1, '#ffd789')
        if (i % 5 === 0) rect(g, u, v - 7, 3, 8, '#904f2a')
      }
}
