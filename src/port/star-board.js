function starKite(theme) {
  const names = labelOf(['回声蝙蝠', '彩虹鳐', '晨曦凤凰'], ['Echo bat', 'Prism ray', 'Dawn phoenix'])
  return names[starShows.themes.indexOf(theme)]
}
function starRule(theme) {
  const t = labelOf
  if (theme === 'echo') return t('任选前三种之一开场，再按镜像顺序采摘。', 'Start with any of the first three crops, then follow the mirrored order.')
  if (theme === 'prism') return t('按风味采摘。任何岛屿的同风味水果都算。', 'Pick by flavor. Any fruit of that flavor counts on any island.')
  return t('先采两种水果。甜品做法决定最后的岛屿与采摘次数。', 'Pick two crops. Your cooking technique sets the final island and pick count.')
}
function starDoor() {
  return `<button id="starDoor" class="plateLink">${labelOf('星光风筝会 · 可用 ', 'Star shows · ')}${starShows.balance()} ★${labelOf('', ' available')} ›</button>`
}
function starBoard() {
  const t = labelOf, { themes } = starShows
  const turn = islandShows.kites().length, available = starShows.balance()
  const fee = starShows.fee(turn)
  const title = t('星光风筝会 · ', 'Star shows · ') + fee + ' ★'
  modal(title, `<div class="showBoard starBoard" data-intl-ignore>
    <b>${t('可用 ', 'Available ') + available + ' ★ · ' + t('下场 ', 'Next ') +
      isleName((turn + 1) % 4) + ' ' + starShows.fee(turn + 1)} ★</b>
    <p>${available < fee ?
      t('参加普通风筝会，完成加餐赚星星。', 'Earn ★ with a second serving at a regular show.') :
      t('同款风筝集齐三种做法，永久加冕。', 'Win a kite with all 3 techniques to crown it forever.')}</p>
    ${springBoard.door()}
    ${themes.map(theme => {
      const count = starShows.ribbons(theme).size
      return `<button class="showReward" data-trial="${theme}">${kiteIcon(turn, theme)}
        <span><b>${starKite(theme)} · ${count === 3 ? t('已加冕', 'Crowned') : count + '/3'} ›</b>
        <small>${starRule(theme)}</small></span>
      </button>`
    }).join('')}
    <button id="regularShow" class="mainbtn">‹ ${t('普通风筝会', 'Regular show')}</button>
  </div>`)
  paintKites()
  for (const b of $('body').querySelectorAll('[data-trial]')) b.onclick = () => showBoard(true, '', b.dataset.trial)
  $('regularShow').onclick = () => showBoard()
}

function phoenixLabel(turn, style) {
  const { count, region } = starShows.finale(turn, style)
  return count + ' × ' + isleName(region)
}
