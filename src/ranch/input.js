$('toFarm').onclick = () => ranchSwitch(false)
$('toRanch').onclick = () => ranchSwitch(true)
$('animalMain').onclick = () => tend(spot, $('animalMain').dataset.mode)
$('animalExtra').onclick = () => tend(spot, $('animalExtra').dataset.mode, true)
$('ranchHelp').onclick = ranchManual
$('buyFeed').onclick = () => {
  if (s.cash < 60) return note('金币不足，收获作物也能得到饲料。')
  globalThis.farmCloud?.record('feedBag')
  s.cash -= 60
  barn.feed += 5
  ding(524)
  refresh()
  note('饲料已补充 5 份。')
}
$('feedAll').onclick = () => {
  if (!pastureUI.current()) return
  const before = barn.feed
  const fed = penList('hungry').filter((i) => barnFeed(i))
  const n = fed.length
  const returned = fed.reduce((sum,i) => sum + animalType(i) + 1, 0) - (before - barn.feed)
  if (n) bookState.revision++
  refresh()
  if (n) chime([392, 523, 659])
  note(
    n
      ? labelOf('已喂食 ' + n + ' 只动物。', 'Fed ' + n + '. ') +
        (returned ? labelOf('养殖返还饲料 +' + returned + '。', 'Feed refund +' + returned + '. ') : '') +
        (penList('hungry').length ? labelOf('还需要更多饲料。','More feed needed.') : '')
      : labelOf('饲料不足，收获作物也能补充。', 'Short on feed. Harvest crops for more.'),
  )
}
$('takeAll').onclick = () => {
  if (!pastureUI.current()) return
  let ids = penList('ready')
  if (!ids.length) return
  let count = 0, extra = 0
  for (const i of ids) {
    const item = barnTake(i)
    count += item.count
    extra += item.bonus
  }
  const bonus = pastureUI.collect(count)
  bookState.revision++
  refresh()
  chime([523, 659, 784, 1046])
  note(labelOf('已入库 ' + count + ' 份牧场产品', count + ' ranch products stored') +
    (extra ? labelOf('（含养殖加成 +' + extra + '）', ' (includes +' + extra + ' from Ranch)') : '') + bonus)
}
$('toDairy').onclick = () => port(1)
$('ware').onclick = () => port(2)
window.addEventListener('hashchange', () =>
  ranchSwitch(location.hash === '#ranch', false, location.hash === '#town', location.hash === '#ocean'),
)
ranchDrawIcons(document)
