$('toFarm').onclick = () => ranchSwitch(false)
$('toRanch').onclick = () => ranchSwitch(true)
$('animalMain').onclick = () => tend(spot, $('animalMain').dataset.mode)
$('animalExtra').onclick = () => tend(spot, $('animalExtra').dataset.mode, true)
$('ranchHelp').onclick = ranchManual
$('buyFeed').onclick = () => {
  if (s.cash < 60) return note('金币不足，收获作物也能得到饲料。')
  s.cash -= 60
  barn.feed += 5
  ding(524)
  refresh()
  note('饲料已补充 5 份。')
}
$('feedAll').onclick = () => {
  let n = penList('hungry').filter((i) => barnFeed(i)).length
  refresh()
  if (n) chime([392, 523, 659])
  note(
    n
      ? '已喂食 ' + n + ' 只动物。' + (penList('hungry').length ? '还需要更多饲料。' : '')
      : '饲料不足，收获作物也能补充。',
  )
}
$('takeAll').onclick = () => {
  let ids = penList('ready')
  if (!ids.length) return
  ids.forEach((i) => barnTake(i))
  refresh()
  chime([523, 659, 784, 1046])
  note('已收取 ' + ids.length + ' 份牧场产品，全部放入仓库。')
}
$('toDairy').onclick = () => port(1)
$('ware').onclick = () => port(2)
window.addEventListener('hashchange', () =>
  ranchSwitch(location.hash === '#ranch', false, location.hash === '#town'),
)
ranchDrawIcons(document)
