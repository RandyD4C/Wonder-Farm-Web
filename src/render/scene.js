function animatedCards(t, ms) {
  if (sailing) return
  if (ms - lastPaintIcons < (reduce ? 155 : 83)) return
  lastPaintIcons = ms
  if (inTown) {
    for (let el of $('catalog').querySelectorAll('[data-kind]')) tThumb(el.firstChild, el.dataset.kind, t)
    if ($('nowThumb').dataset.subject) tThumb($('nowThumb'), $('nowThumb').dataset.subject, t)
    if ($('tSketch') && $('modal').open) {
      let g = $('tSketch').getContext('2d')
      g.clearRect(0, 0, 144, 92)
      townTrain(g, 110, 68, t, false, !!T.train && T.train.end > tNow())
    }
  } else if (grazing) {
    for (let i = 0; i < 6; i++) if (barn.pens[i]) animalThumb($('animal' + i).firstChild, i, true, t)
    if (barn.pens[spot]) animalThumb($('animalThumb'), spot, false, t)
  } else {
    let cv = $('seeds').querySelector('button.on canvas[data-n]')
    if (cv) {
      let g = cv.getContext('2d')
      g.clearRect(0, 0, cv.width, cv.height)
      gfIcon(g, 23, 23 + round(1.75 * sin(t * 3.8)), +cv.dataset.n, 0, t, 1, s.isle)
    }
  }
}

let printing = false
function render(ms) {
  baseRender(ms)
  if (!sailing) market.draw(sceneClock(ms))
}
function baseRender(ms) {
  let t = sceneClock(ms),
    clock = gameTime(),
    night = isNight(clock),
    w = weather(clock)
  skyDraw(t, w, night)
  c.clearRect(0, 0, 480, 380)
  c.imageSmoothingEnabled = false
  if (sailing) return oceanGame.frame(t, ms, night, w)
  if (inTown) {
    c.clearRect(0, 0, C.width, C.height)
    townDraw(t, ms, night, w)
    if (!printing && invasion.state.alert) townGuard.paintRaid()
    return
  }
  if (grazing) {
    ranchScene(t, ms, night, w)
    return
  }
  let magic = (ms - flashStart) / 5000
  if (magic < 1) {
    c.save()
    c.globalAlpha = sin(magic * PI) * 0.9
    for (let j = 0; j < 6; j++) {
      c.beginPath()
      c.arc(240, 205, 198 - j * 6, PI, 2 * PI)
      c.strokeStyle = ['#ff818a', '#ffc84b', '#fff886', '#72dc83', '#75e6ff', '#d1adff'][j]
      c.lineWidth = 7
      c.stroke()
    }
    c.restore()
  }
  if (farmClub.worn('theme') === 'moon') {
    const sky = bg.createLinearGradient(0, 0, 0, W.height)
    sky.addColorStop(0, '#150e4d')
    sky.addColorStop(0.62, '#49319cc9')
    sky.addColorStop(1, '#d291d76b')
    bg.fillStyle = sky
    bg.fillRect(0, 0, W.width, W.height)
    for (let i = 0; i < 95; i++)
      shine(bg, (i * 103) % W.width, (i * 53) % W.height, round(1 + sin(t * 2 + i)), '#fffbd0')
    drawMoonFarm(c, t, night, w)
  } else if (s.isle) {
    islandSky(s.isle, night)
    farmRegion(c, t, night, w, s.isle)
  } else giLandscape(c, t, night, w, 0.5)
  if (manor.level() === 100 && manor.state.aurora) auroraBloom(t)
  portDeco(c, t, night, P.show)
  drawPort(t, night)
  projectArt.paint(c, s.isle, t, night)
  springArt.paint(c, s.isle, t, night)
  kiteArt.fly(c, t)
  if (regionCount(s.isle) === 36) koiFlag(c, t, s.isle)
  if (printing) c.drawImage($('balloon'), 401, 4, 65, 86)
  const editing = !printing && $('gardenRoom').open
  for (let i of ix) field(i, t, night, editing)
  const decorate = gardenStudio.painter(t, night, editing)
  // Keep fruit visible through a tall foreground gate during play. The
  // garden editor and postcards keep the player's original depth order.
  if (!editing && !printing) decorate(Infinity)
  for (let i of ix) {
    let p = s.plots[i]
    if (p) {
      let [x, y] = plotPoint(i)
      decorate(y)
      gfCrop(c, x, y, p, t, !printing && !editing && i === selected)
    }
  }
  decorate(Infinity)
  if (s.pet) cat(t)
  let [x, y] = plotPoint(selected)
  if (!printing && !editing && (farmSweep.active() || bookState.mixedAhead)) farmSweep.paint()
  if (!printing && !editing && !farmSweep.active() && owned(selected)) {
    let y1 = y - (s.plots[selected]?.kind === 1 ? 62 : s.plots[selected] ? 43 : 15) + round(sin(t * 4) * 2)
    for (let j = 0; j <= 6; j++) {
      px(x - 7 + j, y1 + j, 15 - 2 * j, 1, '#5a302b')
      if (j > 0 && j < 6) px(x - 5 + j, y1 + j, 11 - 2 * j, 1, '#fff59d')
    }
  }
  for (let i = 0; i < 5; i++) {
    let a = 94 + i * 73 + 23 * sin(t * 0.6 + i),
      b = 139 + cos(t * 0.93 + i * 4) * 36
    if (night) {
      oval(c, a, b, 5, 5, '#ffed8133')
      shine(c, a, b, 1, '#faff87')
    } else {
      for (let k of [-1, 1])
        oval(c, a + k * (2 + sin(13 * t + i)), b, 2, 3, ['#fffccd', '#63faf2', '#ff96ba'][i % 3])
      px(a, b - 1, 1, 4, '#602c50')
    }
  }
  if (w === 1 || w === 2 || w === 3)
    for (let i = 0; i < 70; i++)
      px(
        mod(i * 97 + sin(t + i) * 5 - t * 9, 480),
        mod(i * 37 + t * (w === 3 ? 16 : 139), 380),
        1,
        w === 3 ? 2 : 5,
        '#efffffaa',
      )
  if (!printing) effects(ms)
  if (editing) gardenStudio.paint(t, night, ms)
}
