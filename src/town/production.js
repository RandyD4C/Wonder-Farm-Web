function tPlan(i) {
  let b = T.grid[i],
    r = recipesTown[b?.k]
  if (!r) return
  let mat = r[0] === null ? null : findGoods([r[0]])[0]
  return { ...b, mat, input: r[0], out: r[1], dur: islandProjects.townSeconds(r), value: (mat?.v || 0) + r[3] }
}
function tWork(i) {
  let b = T.grid[i],
    r = tPlan(i)
  if (!r) return
  if (b.run) {
    if (!tReady(b)) return
    globalThis.farmCloud?.record('work', i)
    let item = { id: P.serial++, name: tName(r.out), n: r.out, v: b.run.v }
    P.store.push(item)
    delete b.run
    T.xp++
    T.collected++
    farmClub.gain(10)
    tFlash(i)
    chime([523, 659, 784])
    return item.name + '入库 · 经验 +1'
  }
  if (r.input !== null && !r.mat) return
  globalThis.farmCloud?.record('work', i)
  if (r.mat) useGoods([r.mat])
  b.run = { start: tNow(), end: tNow() + 1000 * r.dur, v: r.value }
  tFlash(i)
  return '开始生产' + tName(r.out) + '，' + r.dur + ' 秒后完成。'
}
function tGoSource(n) {
  closeModal()
  if (n < 9) return seek(n)
  if (n === 10 || n === 11) return ranchLink(n)
  let k = Object.keys(recipesTown).find((k) => recipesTown[k][1] === n)
  if (!k) return port(1)
  let ids = tTiles.filter((i) => T.grid[i]?.k === k)
  if (!ids.length) {
    const ruin = invasion.ruins().find(i => T.grid[i].building.k === k)
    if (ruin != null) return tFocus(ruin)
    tPick(k)
    return note('先找一块空地建造' + townKinds[k][0] + '。')
  }
  let i = ids.find((j) => tReady(T.grid[j])) ?? ids.find((j) => !T.grid[j].run) ?? ids[0]
  tFocus(i)
}
function tOpenWorks(msg = '') {
  let builds = tTiles.filter((i) => recipesTown[T.grid[i]?.k])
  const scroll = $('workStatus') ? $('modal').scrollTop : 0
  tDialog(
    '生产工坊',
    '<p id="workStatus" role="status" class="tiny' + (msg ? ' success' : '') + '">' +
      (msg || '生产完成后点击入库。工厂离线时也会继续运作。') + '</p>' +
      builds
        .map((i) => {
          let r = tPlan(i),
            done = tReady(r),
            lack = !r.run && r.input !== null && !r.mat
          let info = r.run
            ? done
              ? '已完成 · ' + num(r.run.v) + ' 金币'
              : '生产中 · <span data-left="' + r.run.end + '">' + tLeft(r.run.end) + ' 秒</span>'
            : (r.input === null ? '不消耗原料' : (lack ? '缺少' : '消耗') + tName(r.input) + ' × 1') +
              ' · ' +
              r.dur +
              ' 秒'
          return (
            '<div class="townJob"><div class="lineItem"><canvas class="storePic" width="80" height="74" data-thumb="' +
            r.k +
            '"></canvas><div><b>' +
            townKinds[r.k][0] +
            ' · ' +
            tName(r.out) +
            '</b><small>' +
            info +
            '</small></div><button class="secondary" onclick="' +
            (lack ? 'tGoSource(' + r.input + ')' : 'tDo(' + i + ')') +
            '" ' +
            (r.run && !done ? 'disabled' : '') +
            '>' +
            (r.run ? (done ? '入库' : '等待') : lack ? labelOf('找原料', 'Find') : r.k === 'wheat' ? '播种' : '生产') +
            '</button></div></div>'
          )
        })
        .join('') +
      (builds.length ? '' : '请先建造一座工厂。') +
      '<button class="mainbtn" onclick="tTakeReady()">全部成品入库</button>',
  )
  $('modal').scrollTop = scroll
}
function tDo(i) {
  let msg = tWork(i)
  townCommit()
  tOpenWorks(msg)
}
function tTakeReady() {
  let n = 0
  for (let i of tTiles) if (tReady(T.grid[i]) && tWork(i)) n++
  townCommit()
  tOpenWorks(n ? n + ' 份成品已入库。' : '还没有完成的产品。')
}
