function plotPoint(i) {
  i = i % 16
  return [240 + ((i % 4) - Math.floor(i / 4)) * 40, 124 + ((i % 4) + Math.floor(i / 4)) * 20]
}
const sortedFields = (r) =>
  Array.from({ length: 16 }, (_, i) => r * 16 + i).sort((a, b) => plotPoint(a)[1] - plotPoint(b)[1])
const ix = sortedFields(s.isle)
function px(x, y, w, h, col) {
  rect(c, x, y, w, h, col)
}

function diamond(x, y, h, col, ctx = c) {
  for (let j = -h; j <= h; j++) {
    let w = 2 * (h - abs(j))
    rect(ctx, x - w, y + j, 2 * w + 2, 1, col)
  }
}

// The soil pattern repeats every four plots, with wet and dry palettes.
const soilTiles = new Map()
function soilTile(i, wet) {
  const key = (i % 4) * 2 + Number(wet)
  let tile = soilTiles.get(key)
  if (tile) return tile

  tile = document.createElement('canvas')
  tile.width = 78
  tile.height = 41
  const g = tile.getContext('2d')
  const x = 38, y = 19
  diamond(x, y + 2, 19, '#6c4027', g)
  diamond(x, y, 19, '#e8a457', g)
  diamond(x, y, 17, wet ? '#5f3c30' : '#99502f', g)
  for (let a = -3; a <= 3; a++)
    for (let j = -3; j <= 3; j++) {
      let u = x + a * 5 + j * 4 - 2,
        v = y + a * 2 - j * 2,
        light = (j + 9) % 2
      rect(g, u, v, 6, 2, wet ? (light ? '#724533' : '#693c32') : light ? '#ad6136' : '#ba7140')
      if ((j * a + i) % 4 === 0) rect(g, u + 1, v, 2, 1, wet ? '#a37556' : '#da8e54')
    }
  soilTiles.set(key, tile)
  return tile
}

function field(i, t, night, editing = false) {
  let [x, y] = plotPoint(i),
    sel = selected === i,
    over = hover === i,
    p = s.plots[i]
  if (owned(i)) {
    c.drawImage(soilTile(i, !!p?.wet), x - 38, y - 19)
    if (!p && !printing && !editing) {
      px(x - 5, y - 1, 11, 3, '#f6d795')
      px(x - 1, y - 5, 3, 11, '#f6d795')
    }
  } else {
    for (let j = 0; j < 18; j++) {
      let a = ((i * 23 + j * 17) % 29) - 14,
        b = ((i * 31 + j * 7) % 27) - 13
      let u = x + a + b,
        v = y + 0.5 * (a - b)
      px(
        u,
        v,
        3,
        1,
        (night ? ['#345e49', '#845348', '#6081b0', '#463a88'] : ['#6ca33a', '#b47730', '#8cb5de', '#6750ad'])[
          s.isle
        ],
      )
      px(
        u + 2,
        v - 2,
        1,
        2,
        (night ? ['#628d55', '#ce9a60', '#a2e4f6', '#b099ee'] : ['#b9dc57', '#ffdd70', '#edfaff', '#dca7fa'])[
          s.isle
        ],
      )
      if ((i + j) % 10 === 0) {
        px(u - 1, v - 3, 4, 2, '#fff3bb')
        px(u, v - 4, 2, 3, '#ffb45d')
      }
    }
    if (!printing && !editing && (i === nextLand() || over || sel)) {
      px(x - 1, y - 6, 3, 11, '#724930')
      px(x - 8, y - 13, 17, 12, '#72412c')
      px(x - 7, y - 12, 15, 9, '#d4934b')
      px(x, y - 11, 1, 7, '#fff7ca')
      px(x - 3, y - 8, 7, 1, '#fff7ca')
    }
  }
  if (!printing && !editing && (over || sel)) {
    for (let a of [-1, 1])
      for (let b of [-1, 1])
        for (let j = 0; j < 20; j++) {
          let col = sel ? (j < 5 || j > 14 ? '#fffbe0' : '#ffe362') : '#fefac7ab'
          px(x + (19 - j) * 2 * a - 1, y + j * b, 4, sel ? 2 : 1, col)
        }
  }
}
function cat(t) {
  let x = 120 + round(sin(t * 0.32) * 20),
    y = 215 + round((x - 120) * 0.46),
    turn = cos(t * 0.32) < 0 ? -1 : 1
  c.save()
  c.translate(x, y)
  c.scale(turn, 1)
  oval(c, 0, 0, 11, 3, '#49273866')
  for (let j = 0; j < 6; j++) {
    px(-9 - j, -4 - j + sin(t * 4 + j * 0.4), 4, 4, j > 3 ? '#ffeab7' : '#cc672b')
  }
  for (let q of [-1, 1]) px(q * 4 - 1, -4 + sin(t * 8) * q, 4, 5, '#fff1b3')
  oval(c, -1, -6, 9, 5, '#ed8936')
  c.translate(2, -10 + round(sin(t * 5)))
  c.scale(0.64, 0.64)
  c.drawImage(catPic, -16, -16)
  c.restore()
}
const catPic = document.createElement('canvas')
drawIcon(catPic, 'cat')
function burst(i, type, p) {
  let [x, y] = plotPoint(i)
  fx.push({ x, y, type, p, at: performance.now() })
}
function effects(ms) {
  fx = fx.filter((f) => ms - f.at < 1800)
  for (let f of fx) {
    let { x, y, type, p } = f,
      u = Math.max(0, (ms - f.at) / 1800),
      a = Math.min(1, u * 2)
    c.save()
    c.globalAlpha = Math.min(1, (1 - u) * 3)
    if ((type === 'gold' || type === 'stock') && farmClub.worn('harvest') === 'spark') {
      for (let j = 0; j < 14; j++) {
        const v = u * 1.42 - j * 0.026
        if (v <= 0 || v > 1) continue
        const cx = x + sin(j * 2.3) * v * 68, cy = y - 13 - (55 + j % 4 * 9) * sin(v * PI)
        shine(c, cx, cy + 7, 2, '#ffffc6')
        oval(c, cx, cy, round(1 + 3 * abs(cos(v * 19))), 5, '#b95a22')
        oval(c, cx, cy, round(1 + 2 * abs(cos(v * 19))), 4, '#ffdc39')
        px(cx - 1, cy - 2, 1, 4, '#fff8a7')
      }
    }
    if (type === 'sow' && farmClub.worn('seed') === 'sprout') {
      for (let j = 0; j < 12; j++) {
        const angle = j * PI / 6 + u * 9
        shine(c, x + 26 * cos(angle), y - u * 63 + sin(angle) * 10, round(4 * (1 - u)), j % 2 ? '#c0ffff' : '#f7b9ff')
      }
    }
    if (type === 'rain') {
      for (let j = 0; j < 30; j++) {
        let v = u * 1.65 - j * 0.02
        if (v > 0 && v < 1) px(x + sin(j * 4) * 17 + (1 - v) * 6, y - 45 + v * 45, 2, 4, '#84e3ff')
      }
    } else if (type === 'stock') {
      let dst = 1 - (1 - u) ** 3
      gfIcon(
        c,
        x + (438 - x) * dst,
        y - 18 + (86 - y) * dst - 77 * sin(dst * PI),
        p.n,
        p.kind,
        ms / 1000,
        1.18 - 0.6 * dst,
        p.region,
        p.mutation,
      )
    } else if (type === 'gold') {
      gfIcon(c, x, y - 24 - sin(u * PI) * 38, p.n, p.kind, ms / 1e3, 1.2 * (1 - u), p.region, p.mutation)
      for (let j = 0; j < 9; j++) {
        let q = u * 1.5 - j * 0.06
        if (q > 0 && q < 1) {
          let cx = x + sin(j * 2.4) * q * 50,
            cy = y - 17 - 65 * sin(q * PI * 0.86)
          oval(c, cx, cy, round(1 + abs(cos(q * 13)) * 3), 4, '#ffa120')
          px(cx - 1, cy - 3, 2, 5, '#fff3a0')
        }
      }
      c.font = 'bold 15px monospace'
      c.textAlign = 'center'
      c.lineWidth = 3
      c.strokeStyle = '#663620'
      c.fillStyle = '#fff988'
      c.strokeText('+' + num(p.value), x, y - 49 - u * 54)
      c.fillText('+' + num(p.value), x, y - 49 - u * 54)
    } else {
      for (let i = 0; i < 22; i++) {
        let h = type === 'wish' ? 2.2 : 1
        shine(
          c,
          x + cos(i * 3.8) * a * 20 * h,
          y - 23 * a * h + sin(i * 3.8) * a * 14 * h,
          round(2 * (1 - u)),
          type === 'soil' ? '#de924e' : i % 2 ? '#fff496' : '#fffef8',
        )
      }
    }
    c.restore()
  }
}
