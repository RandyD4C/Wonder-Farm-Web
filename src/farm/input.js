function plotAt(x, y, radius = 1) {
  return ix.find((i) => {
    let [u, v] = plotPoint(i)
    return abs(x - u) / 40 + abs(y - v) / 20 <= radius
  })
}
function pointer(e) {
  let b = C.getBoundingClientRect(),
    x = ((e.clientX - b.left) * 480) / b.width,
    y = ((e.clientY - b.top) * 380) / b.height
  let hit = plotAt(x, y)
  {
    let front = ix
      .slice()
      .reverse()
      .find((i) => {
        let p = s.plots[i]
        if (!p || p.g < 0.46) return false
        let [u, v] = plotPoint(i),
          r = p.kind === 1 ? 21 : 13
        return ((x - u) / r) ** 2 + ((y - v + r) / r) ** 2 <= 1
      })
    if (front !== undefined) hit = front
  }
  return [hit, x, y]
}
function farmTap(e) {
  let [i, x, y] = pointer(e)
  if (sailing) return oceanGame.move(x, y)
  if (grazing) return ranchClick(x, y)
  if (i === undefined) {
    if (kiteArt.hit(x, y)) return kiteGallery()
    if (springs.funded(s.isle) && springArt.hit(x, y)) return springBoard.site(s.isle)
    if (islandProjects.level(s.isle) && projectArt.hit(x,y)) {
      return islandProjects.level(s.isle) === 2 ? useProject(s.isle) : projectBoard(s.isle)
    }
    if (sceneDetails.card()) return sceneDetails.close()
    if (s.pet && abs(x - 120) < 34 && abs(y - 213) < 24) {
      chime([784, 1046])
      note('小满轻轻蹭了蹭你。')
    } else if (abs(x - 173) < 43 && y < 105) fields()
    return
  }
  let again = selected === i && sceneDetails.canRepeat()
  selected = i
  let p = s.plots[i]
  if (p?.g === 1 && (protectedHarvest(p) || pickLater(i))) {
    ui()
    sceneDetails.select()
    if (pickLater(i)) {
      note(labelOf('留给下轮需求。现在采摘将不计入下轮。', 'Picking now won’t count toward the next request.'))
    } else if (again || !sceneDetails.card()) {
      note(labelOf('珍稀作物请点「收获出售」或「收进仓库」。', 'Use Sell or Store for this protected crop.'))
    }
    return
  }
  if (again && owned(i) && (p || s.bag[seed])) return action()
  ui()
  ding(395 + i * 13, 0.025)
  sceneDetails.select()
  if (sceneDetails.card() && !again) return
  if (!owned(i)) note('这里可以开垦，费用 ' + price() + ' 金币。')
  else if (i === selected && p?.g === 1)
    note(nameOf(p) + ' · ' + num(p.value) + ' 金币，再点一次出售，或选收进仓库。')
  else if (!p) {
    if (s.bag[seed]) note('再次点击这块田，使用库存播种。')
    else {
      if (again && seed === 5) return mix()
      const a = $('action')
      note(
        seed === 5
          ? speciesName(5) + '需要杂交育种。'
          : a.disabled
            ? $('detail').textContent
            : '点「' + a.textContent.split('　')[0] + '」确认。',
      )
      if (again) {
        const target = sceneDetails.visibleTarget(a)
        target.scrollIntoView({ block: 'nearest' })
        target.focus({ preventScroll: true })
      }
    }
  }
}
