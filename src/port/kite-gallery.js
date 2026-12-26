function kiteSpecies(id) {
  const names = labelOf(['燕子', '锦鲤', '雪鸮', '月蛾', '桃花狐', '太阳狮', '独角鲸', '星龙'],
    ['Swallow', 'Koi', 'Snow owl', 'Moon moth', 'Blossom fox', 'Sun lion', 'Narwhal', 'Star dragon'])
  return names[id % names.length]
}
function kiteStyle(id, theme) {
  const draft = bookState.dish?.ticket === 'show' + id && bookState.dish.theme === theme ? bookState.dish.style : 0
  return islandShows.kites()[id] ?? islandShows.progress()?.style ?? draft
}
function kiteName(id, theme = starShows.edition(id)) {
  const second = kiteArt.partner(id, kiteStyle(id, theme))
  const name = (theme ? starKite(theme) : kiteSpecies(id)) +
    (second == null ? labelOf('风筝', ' kite') : ' + ' + kiteSpecies(second))
  return name + ' · №' + (id + 1)
}
const kiteIcon = (id, theme = starShows.edition(id)) =>
  `<canvas width="60" height="60" data-kite="${id}" data-theme="${theme || ''}" aria-hidden="true"></canvas>`

function paintKites() {
  for (const cv of $('body').querySelectorAll('[data-kite]')) {
    const id = +cv.dataset.kite
    const g = cv.getContext('2d')
    g.clearRect(0, 0, cv.width, cv.height)
    const theme = cv.dataset.theme || undefined
    kiteArt.draw(g, id, kiteStyle(id, theme), 30, 20, 0, theme)
  }
}

function kiteWon(id, receipt = '', gained = 0) {
  const t = labelOf, region = id % 4
  const theme = starShows.edition(id)
  const count = theme && starShows.ribbons(theme).size
  modal(t('风筝会圆满结束', 'Kite show complete'), `
    <div class="showBoard kiteWin" data-intl-ignore>
      ${kiteIcon(id)}<b>${kiteName(id)}</b>
      ${theme ? `<p>${count === 3 ? t('已加冕', 'Crowned') : t('已收集做法 ', 'Techniques ') + count + '/3'} · ${starShows.balance()} ${t('★ 可用', '★ available')}</p>` : ''}
      ${receipt ? `<p role="status">${receipt}</p>` : ''}
      ${id >= 7 ? masteryLink(null, gained) : ''}
      ${count === 3 ? springBoard.door() : ''}
      <button class="mainbtn" id="seeKite">${t('前往', 'View on ') + isleName(region)} ›</button>
      <div class="row"><button id="kiteShelf">${t('风筝收藏', 'My kites')} ›</button>
        <button id="moreShows">${t('下一场', 'Next show')} ›</button></div>
    </div>`)
  paintKites()
  chime([392, 523, 659, 784, 1047])
  $('seeKite').onclick = () => visitFields(region)
  $('kiteShelf').onclick = () => kiteGallery(region)
  $('moreShows').onclick = () => showBoard()
  if ($('masteryLink')) $('masteryLink').onclick = () => masteryBoard(() => kiteWon(id, receipt, gained))
}

function kiteGallery(region = s.isle, page = 0) {
  const t = labelOf, total = islandShows.kites().length, current = islandShows.flying(region)
  const pages = Math.ceil(total / 4), first = total - 1 - 4 * page
  modal(t('风筝收藏', 'My kites') + ' · ' + total, `
    <div class="showBoard kiteGallery" data-intl-ignore>
      <div class="row"><select id="kiteRegion" aria-label="${t('放飞岛屿', 'Fly on island')}">
        ${islandNames.map((_, r) => `<option value="${r}" ${region === r ? 'selected' : ''}>${isleName(r)}</option>`).join('')}
      </select><button id="seeKite">${t('查看岛屿', 'View island')} ›</button></div>
      ${Array.from({ length: Math.min(4, first + 1) }, (_, i) => {
        const id = first - i, used = current === id
        return `<div class="showReward">${kiteIcon(id)}
          <span><b>${kiteName(id)}</b><small>${isleName(id % 4)}</small></span>
          <button class="secondary" data-fly="${used ? -1 : id}">
            ${used ? t('收起', 'Take down') : t('放飞', 'Fly')}</button></div>`
      }).join('')}
      ${pages > 1 ? `<div class="row">
        <button id="newerKites" ${!page ? 'disabled' : ''}>‹ ${t('上一页', 'Newer')}</button>
        <small>${page+1} / ${pages}</small>
        <button id="olderKites" ${page+1 === pages ? 'disabled' : ''}>${t('下一页', 'Older')} ›</button></div>` : ''}
      <button id="showDoor">${t('风筝会', 'Kite shows')} ›</button>
    </div>`)
  paintKites()
  $('kiteRegion').onchange = e => kiteGallery(+e.target.value, page)
  $('seeKite').onclick = () => visitFields(region)
  $('showDoor').onclick = () => showBoard()
  if (pages > 1) {
    $('newerKites').onclick = () => kiteGallery(region, page - 1)
    $('olderKites').onclick = () => kiteGallery(region, page + 1)
  }
  for (const b of $('body').querySelectorAll('[data-fly]')) b.onclick = () => {
    if (eventAction('flyKite', region, +b.dataset.fly)) kiteGallery(region, page)
  }
}
