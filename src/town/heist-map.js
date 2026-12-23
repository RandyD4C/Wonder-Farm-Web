function heistLevelMap(root, place, focus, keys, play) {
  const t = labelOf, { best, bestStars, latest, canPlay } = heistProgress
  const stops = [
    [60, 260], [175, 242], [290, 262], [410, 240],
    [357, 151], [235, 164], [117, 154],
    [65, 82], [181, 78], [295, 86],
  ]
  const size = stops.length
  let first

  function show(level) {
    const end = latest(place)
    first = level - (level - 1) % size
    const nodes = stops.map(([x, y], i) => {
      const n = first + i
      if (!Number.isSafeInteger(n)) return ''
      const cleared = n <= best[place], locked = n > end
      const stars = cleared ? bestStars(place, n) : 0
      const claimed = cleared && adventureLoot.levelClaimed(place, n)
      const rating = stars ? t('，最高 ' + stars + ' 星', ', best ' + stars + ' out of 3 stars') : ''
      const label = cleared ? t('重玩第 ' + n + ' 关', 'Replay level ' + n) + rating
        : locked ? t('第 ' + n + ' 关未解锁', 'Level ' + n + ', locked') : t('第 ' + n + ' 关', 'Level ' + n)
      const digits = String(n).length
      const pass = claimed ? t('，今日交付券已领', ', delivery pass earned today') : ''
      return `<button data-level="${n}" aria-label="${label + pass}" class="${digits > 3 ? 'wide' : ''}"
        style="left:${x / 480 * 100}%;top:${y / 320 * 100}%;--digits:${digits}"
        ${locked ? 'disabled' : cleared ? '' : 'aria-current="step"'}>
        <span>${n}</span>${stars ? heistView.stars(stars) : ''}
        ${claimed ? `<small class="passClaimed">${t('交付券', 'Pass')} ✓</small>` : ''}
        ${!locked && !cleared ? '<canvas width="32" height="40" aria-hidden="true"></canvas>' : ''}</button>`
    }).join('')
    root.innerHTML = `<div id="heistRoute"><canvas width="480" height="320" aria-hidden="true"></canvas>${nodes}</div>
      ${end > size ? `<form>
        <button type="button" data-page="-1" aria-label="${t('上一页', 'Previous page')}" ${first === 1 ? 'disabled' : ''}>‹</button>
        <label>${t('关卡', 'Level')} <input type="number" inputmode="numeric" min="1" max="${end}" required placeholder="1–${end}"></label>
        <button>${t('开始', 'Play')}</button>
        <button type="button" data-page="1" aria-label="${t('下一页', 'Next page')}" ${first + size > end ? 'disabled' : ''}>›</button>
      </form>` : ''}`
    const route = root.firstElementChild
    const marker = route.querySelector('button canvas')
    if (marker) heistCast.chicken(marker.getContext('2d'), 16, 28)
    drawHeistRoute(route.firstElementChild.getContext('2d'), place, stops, end - first)
    route.querySelector(`[data-level="${level}"]`).focus({ preventScroll: true })
  }

  function page(direction) {
    const target = direction < 0 ? first - 1 : first + size
    if (canPlay(place, target)) show(target)
  }

  // Follow the direction on screen even where the trail doubles back.
  function move(level, [dx, dy]) {
    const [x, y] = stops[level - first]
    let nearest, distance = Infinity
    for (const stop of root.querySelectorAll('[data-level]:enabled')) {
      const [u, v] = stops[stop.dataset.level - first]
      const across = Math.abs((u - x) * dy - (v - y) * dx)
      if ((u - x) * dx + (v - y) * dy <= across) continue
      const length = Math.hypot(u - x, v - y)
      if (length < distance) {
        nearest = stop
        distance = length
      }
    }
    nearest?.focus({ preventScroll: true })
  }
  root.onclick = e => {
    const button = e.target.closest('button')
    if (button?.dataset.level) play(+button.dataset.level)
    if (button?.dataset.page) page(+button.dataset.page)
  }
  root.onsubmit = e => {
    e.preventDefault()
    play(e.target.querySelector('input').valueAsNumber)
  }
  root.onkeydown = e => {
    if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.target.dataset.level && keys[e.code]) move(+e.target.dataset.level, keys[e.code])
    else if (e.key === 'Home') show(1)
    else if (e.key === 'End') show(latest(place))
    else if (e.key === 'PageUp') page(-1)
    else if (e.key === 'PageDown') page(1)
    else return
    e.preventDefault()
  }
  show(focus)
}
