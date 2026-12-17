// Town renders at two canvas pixels per world pixel before camera zoom.
const townMidY = () => C.height / 4

function townDraw(t, ms, night, w) {
  let g = c,
    cam = tView,
    z = cam.z
  g.save()
  g.scale(2, 2)
  g.translate(240, townMidY())
  g.scale(z, z)
  g.translate(-cam.x, -cam.y)
  townGround(g, t, night, w)
  townWaterlife(g, t, night)
  let actors = [],
    tgt = tCandidate >= 0 ? tCandidate : tHover
  for (let id of tTiles) {
    let b = T.grid[id],
      [x, y] = tPoint(id)
    if (isRail(id)) {
      townTrack(g, x, y, night, isWater(id))
      continue
    }
    if (b?.k === 'road') tRoadShape(g, x, y, id, night, isWater(id))
    if (
      !printing &&
      ((tChoice && tEmpty(id)) ||
        (tChoice === 'road' && b?.k === 'road') ||
        id === tSel ||
        id === tHover ||
        id === tgt)
    ) {
      let sel = (id === tSel && !tChoice) || (id === tgt && tChoice),
        high = id === tHover || sel
      g.beginPath()
      g.moveTo(x - 39, y)
      g.lineTo(x, y - 19)
      g.lineTo(x + 39, y)
      g.lineTo(x, y + 19)
      g.closePath()
      g.fillStyle = high ? '#fff58370' : '#faffcc32'
      g.fill()
      g.strokeStyle = high ? '#fff8a3' : '#fffada99'
      g.lineWidth = high ? 3 : 1.4
      g.stroke()
    }
    if (b && b.k !== 'road') actors.push({ x, y, id, b })
  }
  if (tChoice && tChoice !== 'road' && tEmpty(tgt))
    actors.push({ x: tPoint(tgt)[0], y: tPoint(tgt)[1], id: tgt, b: { k: tChoice }, ghost: true })
  townParade(actors, t, townGuard.playing())
  townLocomotive(actors, t)
  actors.sort((a, b) => a.y - b.y)
  let tags = []
  for (let a of actors) {
    let { x, y, id, b } = a
    if (a.walker) {
      tCitizen(g, a, t, night)
      continue
    }
    if (a.train) {
      g.save()
      g.globalAlpha = a.alpha
      townTrain(g, x, y, t, night, a.moving, a.tour)
      g.restore()
      continue
    }
    if (a.ghost || (id === tMove && tChoice)) {
      g.save()
      g.globalAlpha = 0.62
    }
    if (b.k === 'tree') {
      g.save()
      g.translate(x, y)
      g.transform(1, 0, sin(t * 2 + x * 0.043 + y * 0.007) * 0.048, 1, 0, 0)
      g.translate(-x, -y)
    }
    if (b.k === 'ruin') drawTownRuin(g, x, y, t, night)
    else if (b.k === 'wheat') tWheat(g, x, y, tReady(b) ? 2 : b.run ? 1 : 0, t)
    else townBuilding(g, x, y, b.k, t, night, b.run && !tReady(b) ? 1 : 0)
    if (b.k === 'tree') g.restore()
    if (a.ghost || (id === tMove && tChoice)) g.restore()
    if (!printing && !a.ghost && !tChoice) {
      if (tReady(b) || (b.k === 'station' && T.train && T.train.end <= tNow()))
        tags.push([x, y - (b.k === 'wheat' ? 42 : 72), true])
      else if (id === tSel) tags.push([x, y - (b.k === 'wheat' || b.k === 'ruin' ? 40 : 71), false])
    }
  }
  townLife(g, t, night)
  for (let [x, y, ok] of tags) {
    let v = y + 2 * sin(t * 4)
    if (ok) {
      oval(g, x, v, 11, 11, '#80462c')
      oval(g, x, v, 9, 9, '#fff2ab')
      for (let i = 0; i < 5; i++) rect(g, x - 6 + i, v - 1 + i, 3, 3, '#297655')
      for (let i = 0; i < 8; i++) rect(g, x - 3 + i, v + 3 - i, 3, 3, '#297655')
    } else {
      for (let i = 0; i < 9; i++) {
        rect(g, x - 9 + i, v + i, 19 - 2 * i, 1, '#59342f')
        if (i > 0 && i < 7) rect(g, x - 7 + i, v + i, 15 - 2 * i, 1, '#ffdc49')
      }
    }
  }
  tPuff = tPuff.filter((q) => ms - q.time < 800)
  if (!printing)
    for (let a of tPuff) {
      let u = Math.max(0, (ms - a.time) / 800)
      for (let j = 0; j < 12; j++)
        shine(
          g,
          a.x + sin(j * 34) * 38 * u,
          a.y - 40 * u + cos(j * 34) * 20 * u,
          round((1 - u) * 4),
          '#fff899',
        )
    }
  g.restore()
}
let pathState = null
function townPaths() {
  if (pathState) return pathState
  let list = []
  for (let dir of [0, 1])
    for (let i = 0; i < 12; i++) {
      let row = []
      for (let j = 0; j <= 12; j++) {
        let id = dir ? tCell(i, j) : tCell(j, i)
        if (j < 12 && T.grid[id]?.k === 'road') row.push(id)
        else {
          if (row.length >= 2) list.push(row)
          row = []
        }
      }
    }
  return (pathState = list)
}

function tReset() {
  tChoice = ''
  tMove = -1
  tCandidate = -1
  tHover = -1
  tOld = ''
}
