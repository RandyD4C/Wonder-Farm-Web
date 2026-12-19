// A page shows one fruit, with quality down the rows and mutation across the columns.
const ultimateAlbum = (() => {
  const m = plantMutations, t = labelOf
  const quality = k => t(kinds[k], qualityEN[k])
  const title = (r, n, k, id) => [quality(k), m.name(id), fruitLabel(r, n)].join(t('', ' '))
  const serial = (r, n, k, id) => String(((r * 6 + n) * 6 + k) * 6 + id + 1).padStart(3, '0')
  const field = (r, n, k, id) => fieldsIn(r).find(i => {
    const p = s.plots[i]
    return p?.n === n && (p.g === 1 ? p.kind === k && p.mutation === id : p.aim === k && p.infusion === id)
  })
  const status = (record, plot) => record ? t('已收集', 'Collected') :
    plot != null ? t('田里已有', 'In field') : t('未收集', 'Missing')
  const command = (r, n, k, id) => `specimen ${r} ${n} ${k} ${id}`
  const multiplier = (k, id) => '×' + num(m.comboFactor(k, id))
  function banner(r, n, k, id, featured) {
    const record = m.combo(r, n, k, id)
    const label = status(record, field(r, n, k, id))
    const tag = featured ? 'button' : 'div'
    const action = featured ? ` data-a="${command(r,n,k,id)}"` : ''
    return `<${tag} class="uaShow${record ? ' owned' : ''}"${action}>
      <canvas id="ultimateArt" width="192" height="104" data-specimen="${r} ${n} ${k} ${id}" aria-hidden="true"></canvas>
      <span><small>№ ${serial(r,n,k,id)} &nbsp;·&nbsp; ${label}</small>
      <strong>${title(r,n,k,id)}</strong>
      <b>${featured ? t('查看详情 ›', 'Details ›') : t('品质与变异', 'Combined bonus') + ' ' + multiplier(k,id)}</b></span>
    </${tag}>`
  }
  function paint(time) {
    const canvas = $('ultimateArt')
    const [r,n,k,id] = canvas.dataset.specimen.split(' ').map(Number)
    paintUltimate(canvas, time, r, n, k, id, !!m.combo(r,n,k,id))
  }

  function open(r, n) {
    if (n == null) {
      const picked = s.isle === r ? s.plots[selected]?.n ?? seed : 0
      n = m.comboCount(r, picked) ? picked : crops.findIndex((_, i) => m.comboCount(r, i))
      if (n < 0) n = picked
    }
    const fruitTabs = crops.map((_, i) => {
      const count = m.comboCount(r, i)
      const name = fruitLabel(r,i)
      return `<button data-a="ultimate ${r} ${i}" aria-pressed="${i === n}" aria-label="${name} · ${count}/36" title="${name}">
        ${plotIcon(i, 0, r)}<span>${name}</span><small>${count === 36 ? '★ ' : ''}${count}/36</small></button>`
    }).join('')
    let feature, pending
    const rows = kinds.map((_, k) => {
      const cells = m.types.map((_, id) => {
        const record = m.combo(r, n, k, id), plot = field(r,n,k,id)
        if (record) feature = [k,id]
        else if (plot != null) pending = [k,id]
        const state = record ? 'own' : plot != null ? 'waiting' : 'unknown'
        const description = title(r,n,k,id) + ' · ' + status(record,plot)
        return `<button data-a="${command(r,n,k,id)}" class="uaCell ${state} mt${id}" title="${description}" aria-label="${description}">
          ${record || plot != null ? plotIcon(n,k,r,id) : '<span aria-hidden="true">?</span>'}
          ${state === 'waiting' ? '<i>◷</i>' : ''}</button>`
      }).join('')
      return `<strong class="uaQ uaQ${k}">${quality(k)}</strong>${cells}`
    }).join('')
    const heads = m.types.map((_, id) =>
      `<b title="${m.name(id)}"><canvas width="18" height="16" data-bud="${id}"></canvas>${m.name(id)}</b>`).join('')
    const tip = !s.zones[r] ? t('解锁岛屿后，才能在这里培育。', 'Unlock the island to grow these crops.') :
      m.comboCount(r,n) === 36 ? t('★ 这株作物的 36 种组合已集齐！', '★ All 36 combinations collected!') :
      t('点格子查看培育方法。亲手收获才能点亮组合。', 'Tap a cell for tips. Harvest your own crops to collect.')
    sheet(t('终极变异图鉴','Ultimate album'), `
      <div id="uaAlbum">
        ${albumTabs(r, 'ultimate')}
        <div class="iskTabs">${islandTabs(r, 'ultimate', m.comboCount, 216)}</div>
        <div class="uaFruit">${fruitTabs}</div>
        ${banner(r,n,...(pending || feature || [5,5]),true)}
        <div class="uaGrid">
          <strong>${t('品质','Quality')}</strong>${heads}${rows}
        </div>
        <div class="uaHelp">${tip}</div>
      </div>`, '', m.comboCount() + '/864')
    for (const el of islandSheet.querySelectorAll('[data-bud]')) cropMutationArt.bud(el.getContext('2d'),9,8,0,+el.dataset.bud)
  }

  // Only a ripe pair or a seedling with both traits guaranteed counts as in the field.
  // The Lab can guarantee a mutation on its own, but quality may still be random.
  function guide(r,n,k,id) {
    const visit = i => `<button class="iskGo" data-a="visit ${r} ${i}">${t('查看田块', 'View plot')}</button>`
    const lab = i => `<button class="iskGo" data-mt="grow ${i} ${id} ${n}">${t('去温室', 'Open Lab')}</button>`
    if (!s.zones[r]) return [t('先解锁', 'Unlock ') + isleName(r) + t('，再培育这里的特产。', ' to grow this fruit.'),
      `<button class="iskGo" data-a="gate ${r}">${t('开岛条件', 'Island goals')}</button>`]
    const i = field(r,n,k,id)
    if (i != null) return [
      t(`第 ${fieldNumber(i)} 块田已有这株作物。成熟后出售或入库即可记录。`,
        `Already in plot ${fieldNumber(i)}. Sell or store it when ripe to record it.`), visit(i)]
    const plots = fieldsIn(r).filter(j => s.plots[j]?.n === n)
    const exact = plots.find(j => m.eligible(s.plots[j]) && s.plots[j].aim === k)
    if (exact != null) return [
      t('已按品质配方播种。趁这株幼苗还在生长，到温室锁定变异。',
        'The quality is set. Apply this mutation in the Lab before the crop ripens.'), lab(exact)]
    const needQuality = !visits(r,n,k)
    const recipeButton = `<button data-a="recipe ${r} ${n} ${k} ${id}">${t('品质配方', 'Recipe')}</button>`
    if (r !== 0 && k >= 4 && needQuality) return [
      t('本岛首次获得这个品质需按配方播种，再到温室锁定变异。',
        'Use a recipe to unlock this quality on this island. Then apply the mutation in the Lab.'), recipeButton]
    const trial = plots.find(j => {
      const p = s.plots[j]
      return p.g < 1 && p.aim == null && p.infusion === id
    })
    if (trial != null) return [
      t('田里已有锁定这种变异的幼苗，成熟时才知道品质。', 'This mutation is set on a growing crop. Its quality is rolled at ripening.'), visit(trial)]
    const target = plots.find(j => m.eligible(s.plots[j]) && s.plots[j].aim == null) ?? openGround(r)
    const other = needQuality ? recipeButton : ''
    if (target == null) return [
      t('没有合适的幼苗或空田。先收获一株或开垦新田。', 'Harvest a crop or clear a field to start growing.'),
      `<button class="iskGo" data-a="visit ${r}">${t('去田里', 'Fields')}</button>`]
    return [
      needQuality ? t('先查看品质配方再锁定变异。直接去温室只锁定变异，品质随机。',
        'Start with a quality recipe, then apply a mutation. The Lab alone leaves quality to chance.') :
        t('温室可以锁定变异，品质在成熟时随机决定。',
          'Lock the mutation in the Lab. Quality is rolled at ripening.'),
      other + lab(target)]
  }
  function detail(r,n,k,id) {
    const best = m.combo(r,n,k,id), [hint, actions] = guide(r,n,k,id)
    const climate = ['in sunshine','in the rain','during a storm','in the snow','under a full moon','during a meteor shower'][id]
    const flip = (delta, label) => {
      const next = (k * 6 + id + delta + 36) % 36
      return `<button data-a="${command(r,n,Math.floor(next/6),next%6)}" aria-label="${label}">${delta < 0 ? '‹' : '›'}</button>`
    }
    sheet(t('组合详情', 'Combination'), `
      <div id="uaDetail">
        ${banner(r,n,k,id,false)}
        <div class="uaFlip">${flip(-1,t('上一个组合','Previous combination'))}
          <strong>${fruitLabel(r,n)} · ${m.comboCount(r,n)}/36</strong>${flip(1,t('下一个组合','Next combination'))}</div>
        <div class="uaStats">
          <div>${t('最重纪录','Best weight')}<b>${best ? best.w.toFixed(2) + ' kg' : '—'}</b></div>
          <div>${t('最高价值','Best value')}<b>${best ? num(best.v) + t(' 金币',' coins') : '—'}</b></div>
        </div>
        <div class="uaHow"><b>${quality(k)} ×${mult[k]}　·　${m.name(id)} ×${m.factor(id)}</b>
          <p>${t(`${sky[id]}时成熟，有机会获得${m.name(id)}变异。收获同一株兼具这两种特征的作物即可点亮，购买不计入图鉴。`,
            `Ripening ${climate} can give ${m.name(id)}. Harvest both traits on one crop. Purchases do not count.`)}</p>
          <p>${hint}</p>
        </div>
        <div class="iskFoot">${actions}</div>
      </div>`, 'ultimate ' + r + ' ' + n, isleName(r))
  }
  function land() {
    if (location.hash === '#ultimate') open(s.isle)
  }
  window.addEventListener('hashchange', land)
  return { open, detail, paint, land }
})()
