function barnAt(i, t) {
  let [x, y] = ranchSpot[i],
    type = animalType(i),
    u = t * 0.76 + i * 2.5
  return [Math.round(x + Math.sin(u) * (type ? 8 : 10)), Math.round(y + Math.cos(u * 0.86) * 3)]
}
function ranchClick(x, y) {
  let t = sceneClock(performance.now()),
    hit = -1,
    best = 1.25
  if (pastureUI.petAt(x, y, t)) return
  for (let i of [5, 2, 1, 4, 0, 3]) {
    let [u, v] = barnAt(i, t),
      k = animalType(i),
      d = ((u - x) / (k ? 36 : 26)) ** 2 + ((v - y - (k ? 19 : 12)) / (k ? 29 : 24)) ** 2
    if (d < best && barn.pens[i]) {
      best = d
      hit = i
    }
  }
  if (hit >= 0) {
    if (hit !== spot || !sceneDetails.canRepeat()) {
      penSelect(hit)
      sceneDetails.select()
    } else tend(hit, $('animalMain').dataset.mode)
  } else if (sceneDetails.card()) sceneDetails.close()
  else if (y < 137) ranchManual()
}
function ranchScene(t, ms, night, w) {
  ranchLandscape(c, t, night, w)
  drawPort(t, night)
  if (printing) c.drawImage($('balloon'), 401, 4, 65, 86)
  petFx = petFx.filter((e) => ms - e.t < 1280)
  for (let i of [3, 0, 4, 1, 2, 5]) {
    let a = barn.pens[i]
    if (!a) continue
    let [x, y] = barnAt(i, t),
      type = animalType(i),
      mode = stateOf(a)
    if (!printing && spot === i) {
      oval(c, x, y + 1, type ? 29 : 21, 6, '#fff39b')
      oval(c, x, y + 1, type ? 26 : 18, 4, '#7dc655')
    }
    let happy = petFx.some((e) => e.i === i && ms - e.t < 650)
    ranchAnimal(c, x, y, type, t, happy ? 'happy' : mode, i, Math.cos(t * 0.76 + i * 2.5) >= 0 ? 1 : -1)
    if (printing) continue
    if (a.treat) pastureUI.doubleBadge(x + 16, y - (type ? 48 : 34))
    let h = y - (type ? 57 : 43) + round(1.6 * sin(t * 3 + i))
    if (mode === 'ready' || mode === 'hungry') {
      let color = mode === 'ready' ? '#fff19e' : '#fff8dd'
      diamond(x, h + 10, 4, '#654335')
      oval(c, x, h, 12, 11, '#634032')
      oval(c, x, h, 10, 9, color)
      ranchIcon(c, x, h, mode === 'ready' ? (type ? 'milk' : 'egg') : 'hay', 0.57)
    } else {
      px(x - 13, h - 1, 26, 5, '#543240')
      px(x - 12, h, 24, 3, '#ffdf94')
      px(
        x - 12,
        h,
        Math.max(0, Math.min(24, (24 * (Date.now() - a.start)) / (a.end - a.start))),
        3,
        '#59ca78',
      )
    }
  }
  pastureUI.drawPal(t, ms)
  if (w === 1 || w === 2 || w === 3)
    for (let i = 0; i < 62; i++)
      px(
        mod(i * 97 + sin(t + i) * 5 - t * 9, 480),
        mod(i * 37 + t * (w === 3 ? 16 : 139), 380),
        1,
        w === 3 ? 2 : 5,
        '#efffffaa',
      )
  if (printing) return
  for (let e of petFx) {
    let [x, y] = barnAt(e.i, t),
      u = Math.max(0, (ms - e.t) / 1280)
    c.save()
    c.globalAlpha = Math.min(1, (1 - u) * 3)
    y -= 25 + 47 * u
    if (e.kind === 'heart') {
      for (let j of [-1, 1]) {
        oval(c, x + j * 3, y, 4, 4, '#ed4163')
        px(x + j * 3 - 1, y - 2, 2, 1, '#ffdacd')
      }
      for (let j = 0; j < 7; j++) px(x - 6 + j, y + j, 13 - 2 * j, 1, '#ed4163')
    } else if (e.kind === 'coin') {
      oval(c, x, y, 7, 8, '#bd662b')
      oval(c, x, y, 6, 7, '#ffcf44')
      px(x - 1, y - 5, 2, 10, '#fffaaf')
    } else ranchIcon(c, x, y, e.kind, 0.79)
    for (let j = 0; j < 5; j++) shine(c, x + cos(j * 5) * 25 * u, y + sin(j * 5) * 24 * u, 2, '#fff9bf')
    c.restore()
  }
}
