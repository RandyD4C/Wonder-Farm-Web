// The next lineup is a preference. Sponsoring locks a verified copy for
// that show, so changing the next lineup cannot stack benefits mid-show.
function nextSkills() {
  const { earned, slots } = farmMastery.stats()
  const saved = bookState.showSkills
  return farmMastery.valid(saved) ? saved : earned.slice(0, slots)
}

function skillName(id) {
  const t = labelOf
  return {
    plan: t('种植计划', 'Crop Plan'), infusion: t('调香', 'Infusion'), courier: t('快递', 'Courier'),
  }[id]
}

function masteryLink(run, gained = null) {
  const t = labelOf, { count, stars, earned, slots } = farmMastery.stats()
  const skills = run ? run.skills || [] : nextSkills()
  const progress = count < 8 ? count + '/8' : stars + '★'
  let benefit = skills.length === 3 ? t('已选全部能力', 'All 3 equipped') : skills.map(skillName).join(' + ')
  if (gained != null) {
    const before = farmMastery.stats(gained)
    const unlock = earned.find(id => !before.earned.includes(id))
    if (unlock) benefit = t('解锁 ', 'Unlocked ') + skillName(unlock)
    else if (slots > before.slots) benefit = t('能力栏 +1', 'New ability slot')
    else benefit = ''
    if (gained) benefit = '+' + gained.stars + ' ★ · +' + gained.stars + (gained.stars === 1 ? t(' 邮票', ' stamp') :
      t(' 邮票', ' stamps')) + (benefit ? ' · ' + benefit : '')
  }
  return `<button id="masteryLink">${t('专精', 'Mastery')} ${progress} ›${benefit ? '<small>' + benefit + '</small>' : ''}</button>`
}

function masteryBoard(back = showBoard) {
  const t = labelOf
  const { count, stamps, styles, stars, pantry, fresh, earned, slots } = farmMastery.stats()
  const run = islandShows.progress()
  const selected = nextSkills()
  const names = [t('冰镇', 'Chill'), t('青柠拌', 'Lime mix'), t('糖渍', 'Glaze')]
  const skillText = {
    plan: t('混种优先种植清单与甜品。连划保留后续采摘所需的水果。', 'Mixed plants show and dish crops first. Sweep saves fruit for later picks.'),
    infusion: t('两种水果各中一种风味，做法自动补齐第三种。', 'Match two flavors with fruit. Any technique can add the third.'),
    courier: t('首采后，可用同风味的普通水果代替一次采摘。仅限无变异和额外效果的库存。', 'Skip one later pick with plain Common fruit of the same flavor.'),
  }
  const variety = t('岛屿搭配', 'pairs')
  const both = t('两种加餐各一次', 'both servings')
  const need = {
    plan: t('完成 8 场风筝会', 'Finish 8 shows'),
    infusion: '2 ★ · ' + styles.size + '/3 ' + t('做法', 'techniques'),
    courier: '6 ★ · 5 ' + variety + ' · ' + both,
  }
  const techniques = `<table class="masteryGrid"><thead><tr><th>${stamps.size}/12</th>
    ${names.map(name => '<th>' + name + '</th>').join('')}</tr></thead><tbody>
    ${islandNames.map((_, i) => `<tr><th>${isleName(i)}</th>${names.map((name, j) =>
      `<td>${stamps.has(i*3+j) ? '✓' : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  const current = run?.sponsored ? t('本场 · ', 'This show · ') +
    (run.skills?.map(skillName).join(' + ') || t('无', 'None')) : ''
  const title = t('农场专精', 'Farm mastery')
  modal(title + ' · ' + stars + ' ★', `<div class="showBoard masteryBoard" data-intl-ignore>
    <div class="masteryList">
    ${current ? '<p>' + current + '</p>' : ''}
    <div class="row"><b>${current ? t('下场能力', 'Next show') : t('已选', 'Equipped')} · ${selected.length}/${slots}</b>
      <small>${t('免费切换', 'Switch for free')}</small></div>
    ${farmMastery.abilities.map(id => {
      const on = selected.includes(id), open = earned.includes(id)
      return `<button class="skillRow" data-skill="${id}" aria-pressed="${on}" ${open ? '' : 'disabled'}>
        <b>${skillName(id)}</b><strong>${open ? (on ? t('已选 ✓', 'Equipped ✓') : t('选择', 'Equip')) : need[id]}</strong>
        <small>${skillText[id]}</small></button>`
    }).join('')}
    </div>
    <div class="masteryProgress">
    <p>${t('完成整场后，加餐每颗星另得一枚邮票。', 'At show end, each ★ earns 1 stamp.')}</p>
    <div class="row"><b>${t('调味', 'Pantry')} ×${pantry} · 1–3 ★</b><b>${t('鲜果', 'Orchard')} ×${fresh} · 2–3 ★</b></div>
    ${techniques}
    ${slots === 3 ? (!run ? starDoor() : '') : `<p>${slots === 1 ?
      t('双能力 · 10 ★，8 种岛屿搭配，两种加餐各 2 次', 'Two slots · 10 ★, 8 island and technique pairs and 2 of each serving') :
      t('三能力 · 20 ★，全部 12 种搭配，两种加餐各 4 次', 'Three slots · 20 ★, all 12 pairs and 4 of each serving')}</p>`}
    </div>
    <button class="mainbtn" id="masteryBack">‹ ${t('风筝会', 'Kite show')}</button>
  </div>`)
  $('masteryBack').onclick = () => back()
  if ($('starDoor')) $('starDoor').onclick = starBoard
  for (const b of $('body').querySelectorAll('[data-skill]')) b.onclick = () => {
    if (staleBook || olderJournal()) return
    const skill = b.dataset.skill
    const next = selected.includes(skill) ? selected.filter(id => id !== skill) :
      [...selected, skill].slice(-slots)
    if (!farmMastery.valid(next)) return
    bookState.showSkills = next
    bookState.revision++
    save()
    masteryBoard(back)
    $('body').querySelector('[data-skill="' + skill + '"]').focus({ preventScroll: true })
  }
}

// Don't offer to send a planned ingredient or a special crop as a delivery.
function courierStock(run) {
  const q = run.picks[run.picked]
  if (!q || !run.picked || run.sent || !farmMastery.active('courier')) return null
  const reserved = new Set()
  findGoods(plannedDish() || [], reserved)
  return P.store.filter(p => islandShows.canSend(p, q) && !reserved.has(p.id)).sort((a, b) => a.v - b.v)[0]
}

// Shown only when no spare is available. A matching Common fruit can
// still be protected by its effects or already set aside for cooking.
function courierHint(pick) {
  const t = labelOf, note = chefMenu.note(pick), flavor = flavorName(note)
  if (P.store.some(q => islandShows.canSend(q, pick))) {
    return t('快递 · ' + flavor + '水果已留给甜品', 'Courier · ' + flavor + ' fruit held for dish')
  }
  return P.store.some(q => q.n < 6 && chefMenu.note(q) === note) ?
    t('快递仅收无变异、无效果的普通' + flavor + '水果', 'Courier · Common ' + flavor + ' only, no effects') :
    t('快递 · 入库普通' + flavor + '水果', 'Courier · Store plain ' + flavor + ' fruit')
}
