function refreshIsland() {
  const el = $('isleGo')
  if (inTown || grazing) return
  const alerts = islandNames.some((_, r) => readyZone(r))
  const total = totalCount()
  const key = [s.isle, bookState.language, s.land, alerts, total].join('/')
  if (el.dataset.info === key) return
  el.dataset.info = key
  el.innerHTML =
    '<span>' +
    (regionCount(s.isle) === 36 ? '★ ' : '') +
    isleName(s.isle) +
    '</span><b>' +
    s.land +
    '/64</b><i>›</i>' +
    (alerts ? '<em></em>' : '')
  el.title = labelOf('群岛地图 · 选择农场', 'Island map · Choose a farm')
  el.setAttribute('aria-label', el.title)
  $('atlasNo').textContent = total + '/144'
}
const islandSheet = $('isleSheet'),
  L = labelOf
let lastIsleFrame = -1000
function islandSky(r, night) {
  bg.save()
  const gradient = bg.createLinearGradient(0, 0, 0, W.height)
  gradient.addColorStop(
    0,
    (night ? ['', '#8f345c', '#164384', '#44277c'] : ['', '#ffac63', '#819ff0', '#7658d6'])[r],
  )
  gradient.addColorStop(
    0.78,
    (night ? ['', '#ff8459', '#5ce7e1', '#cc6dec'] : ['', '#ffe585', '#f0fcff', '#ffadd8'])[r],
  )
  bg.globalAlpha = night ? 0.34 : 0.49
  bg.fillStyle = gradient
  bg.fillRect(0, 0, W.width, W.height)
  bg.restore()
}
function paintIsles(ms) {
  if (!islandSheet.open) return
  const hasPreview = $('mutationLab') || $('ultimateArt')
  if (ms - lastIsleFrame < (hasPreview && !reduce ? 80 : 170)) return
  lastIsleFrame = ms
  const t = sceneClock(ms)
  if ($('mutationLab')) return greenhouse.paint(t)
  if ($('ultimateArt')) return ultimateAlbum.paint(t)
  for (const canvas of islandSheet.querySelectorAll('[data-island]')) {
    const r = +canvas.dataset.island,
      g = canvas.getContext('2d')
    g.clearRect(0, 0, 480, 380)
    if (r) farmRegion(g, t, false, 0, r)
    else giLandscape(g, t, false, 0, 0.5)
    if (regionCount(r) === 36) koiFlag(g, t, r)
    for (let i = 0; i < 5; i++) {
      const [x, y] = plotPoint([5, 6, 10, 9, 14][i])
      gfIcon(g, x, y - 7 + Math.round(2 * Math.sin(t * 3 + i)), i, 0, t, 1.2, r)
    }
  }
}
function sheet(title, body, back = '', stat = '', action = '') {
  islandSheet.innerHTML =
    '<div class="iskHead">' +
    (back ? '<button data-a="' + back + '" aria-label="' + L('返回', 'Back') + '">‹</button>' : '') +
    '<h2 id="isleTitle">' +
    title +
    '</h2>' +
    (stat ? '<span>' + stat + '</span>' : action) +
    '<button data-a="close" aria-label="' +
    L('关闭', 'Close') +
    '">×</button></div><div class="iskBody">' +
    body +
    '</div>'
  icons(islandSheet)
  if (!islandSheet.open) islandSheet.showModal()
  lastIsleFrame = -1000
  paintIsles(performance.now())
}
function islandMap() {
  advance(gameTime())
  const cards = islandNames
    .map((_, r) => {
      const unlocked = s.zones[r],
        ready = readyZone(r),
        now = s.isle === r
      const todo = unlocked ? [] : conditions(r),
        mature = localReady(r).length
      const state = now
        ? L('所在岛', 'Here')
        : unlocked
          ? L('前往', 'Go')
          : ready
            ? L('开岛', 'Unlock')
            : L('看条件', 'Goals')
      const next = todo.find((x) => x[2] < x[3])
      const desc = unlocked
        ? mature
          ? L('可收获 ', 'Ready ') + mature
          : L('空田 ', 'Empty ') + fieldsIn(r).filter((i) => !s.plots[i]).length
        : ready
          ? L('新岛赠送 2 块田', '2 free fields')
          : !s.zones[r - 1]
            ? L('先解锁 ', 'Open ') + isleName(r - 1)
            : next
              ? next[1] + ' ' + next[2] + '/' + next[3]
              : ''
      return `<button data-a="${unlocked ? 'visit' : 'gate'} ${r}" class="iskCard zone${r} ${now || ready ? 'now' : ''}">
   <div class="iskScene"><canvas width="480" height="380" data-island="${r}"></canvas><b>${state} ›</b></div>
   <div class="iskName"><strong>${regionCount(r) === 36 ? '★ ' : ''}${isleName(r)}</strong><span>${desc}</span></div>
   <div class="iskTrait">${islandTrait(r)}</div>
   ${demandSummary(r)}
   <div class="iskDesc">${L('土地', 'Fields')} ${fieldsIn(r).length}/16<span>${L('图鉴', 'Found')} ${regionCount(r)}/36</span></div></button>`
    })
    .join('')
  sheet(
    L('云海群岛', 'Cloud Islands'),
    '<div class="iskCards">' +
      cards +
      '</div>' +
      (cloudFarm ? `<button data-a="fifth" class="fiEntry">${plotIcon(2, 0, 0)}
        <b>${L('第五座岛', 'The Fifth Island')}</b> ›</button>` : '') +
      '<div class="iskFoot"><span>' +
      L('四座个人岛屿共享种子和花粉。', 'Your four farms share seeds and pollen.') +
      '</span><button data-a="atlas ' +
      s.isle +
      '">' +
      L('图鉴', 'Album') +
      ' ›</button></div>',
    '',
    '',
    `<button data-a="contracts">${L('岛屿合约', 'Contracts')}${contracts.offer(s.isle).ready ? ' ✓' : ' ›'}</button>`,
  )
}
function listNeeds(rows) {
  return (
    '<div class="iskNeeds">' +
    rows
      .map(([text, have, need]) => {
        const ok = have >= need
        return `<div class="${ok ? 'met' : ''}"><b>${ok ? '✓' : '·'}</b><div>${text}<i style="--progress:${Math.min(100, (100 * have) / need)}%"></i></div><span>${num(have)} / ${num(need)}</span></div>`
      })
      .join('') +
    '</div>'
  )
}
function gate(r) {
  if (s.zones[r]) return islandMap()
  const rows = conditions(r).map((q) => q.slice(1))
  if (!s.zones[r - 1]) rows.unshift([L('先解锁', 'Unlock ') + isleName(r - 1), 0, 1])
  const ready = readyZone(r)
  sheet(
    isleName(r) + ' · ' + L('开岛条件', 'Island goals'),
    `<div class="iskBanner zone${r}"><canvas width="480" height="380" data-island="${r}"></canvas>
 <div><strong>${L('开岛赠送 2 块田', '2 free fields')}</strong><p>${L('特产', 'Specialties')}</p>${fruitRows[r].map((_, n) => fruitLabel(r, n)).join(' · ')}</div></div>` +
      listNeeds(rows) +
      `<div class="iskFoot"><button data-a="atlas ${r}">${L('查看图鉴', 'Album')}</button><button class="iskGo" data-a="open ${r}" ${ready ? '' : 'disabled'}>${ready ? L('解锁并前往', 'Unlock & go') : L('尚未达成', 'Locked')}</button></div>`,
    'map',
  )
}
function islandTabs(r, action = 'atlas', count = regionCount, capacity = 36) {
  return islandNames
    .map(
      (_, i) =>
        `<button data-a="${action} ${i}" aria-pressed="${r === i}">${isleName(i)}<small>${count(i)}/${capacity}</small></button>`,
    )
    .join('')
}
function albumTabs(r, active) {
  const tabs = [
    ['atlas', L('作物品质', 'Quality')],
    ['mutations', L('变异图鉴', 'Mutations')],
    ['ultimate', L('终极图鉴', 'Ultimate')],
  ]
  if (active === 'lab') tabs[0] = ['lab', L('定向变异', 'Cultivate')]
  return '<div class="mtTabs">' + tabs.map(([key, text]) =>
    `<button aria-pressed="${key === active}" data-a="${key} ${r}">${text}</button>`,
  ).join('') + '</div>'
}
function openAtlas(r) {
  const tabs = islandTabs(r)
  const rows = fruitRows[r]
    .map(
      (_, n) =>
        `<strong>${fruitLabel(r, n)}</strong>` +
        kinds
          .map((kind, k) => {
            const found = visits(r, n, k),
              target = recipeFor(r, n, k),
              inField = !found && target.pending != null
            const cls = found ? 'found k' + k : inField ? 'waiting' : target.ok ? 'available' : 'missing'
            const text = found
              ? L('已收获 ', 'Harvests ') + found
              : inField
                ? L('已播种', 'Planted')
                : target.ok
                  ? L('可培育', 'Ready to grow')
                  : L('未收集', 'Missing')
            const label = fruitLabel(r, n) + ' · ' + L(kind, qualityEN[k]) + ' · ' + text
            return `<button class="${cls}" data-a="recipe ${r} ${n} ${k}" aria-label="${label}" title="${label}">${found ? plotIcon(n, k, r) : inField ? '◷' : target.ok ? '+' : '?'}</button>`
          })
          .join(''),
    )
    .join('')
  const tip = !s.zones[r]
    ? L('开岛后可种植这里的特产。', 'Unlock this island to grow its fruit.')
    : regionCount(r) === 36
      ? L('★ 本岛图鉴已集齐，已升起锦鲤旗！', '★ Complete! Your koi flag is flying.')
      : L('点暗格看配方，集齐本岛 36 格升起锦鲤旗。', 'Tap for recipes. Collect all 36 to fly a koi flag.')
  sheet(
    L('品质图鉴', 'Crop album'),
    `${albumTabs(r, 'atlas')}
    <div class="iskTabs">${tabs}</div>
 <div class="iskGrid"><strong>${L('作物', 'Fruit')}</strong>${kinds.map((name, k) => '<b>' + L(name, ['Base', 'Giant', 'Ice', 'Prism', 'Gold', 'Star'][k]) + '</b>').join('')}${rows}</div>
 <div class="iskLegend"><span><i>?</i> ${L('未收集', 'Missing')}</span><span><i>+</i> ${L('可培育', 'Ready')}</span><span><i>◷</i> ${L('田里已有', 'In field')}</span></div>
 <div class="iskFoot"><span>${tip}</span><button data-a="${s.zones[r] ? 'map' : 'gate ' + r}">${s.zones[r] ? L('群岛', 'Islands') : L('开岛条件', 'Goals')} ›</button></div>`,
    '',
    totalCount() + '/144',
  )
}
function recipe(r, n, k, changed = false, mutation) {
  const x = recipeFor(r, n, k),
    found = visits(r, n, k),
    pending = x.pending != null,
    locked = !s.zones[r]
  const title = L(kinds[k], qualityEN[k]) + ' ' + fruitLabel(r, n)
  const combo = plantMutations.valid(mutation)
  const back = combo ? `specimen ${r} ${n} ${k} ${mutation}` : 'atlas ' + r
  let hint = '',
    act = '',
    body = ''
  if (found) {
    hint = L('已收获 ' + found + ' 次 · 图鉴已点亮', 'Harvested ' + found + ' times · Collected')
    act = `<button class="iskGo" data-a="atlas ${r}">${L('回到图鉴', 'Album')}</button>`
  } else if (locked) {
    hint = L('解锁' + isleName(r) + ' 后可培育。', 'Unlock ' + isleName(r) + ' to grow this fruit.')
    act = `<button class="iskGo" data-a="gate ${r}">${L('开岛条件', 'Goals')}</button>`
  } else if (pending) {
    hint = L(
      '第 ' + fieldNumber(x.pending) + ' 块田已有这株作物，收获后点亮。',
      'Already planted in field ' + fieldNumber(x.pending) + '. Harvest to collect.',
    )
    act = `<button class="iskGo" data-a="visit ${r} ${x.pending}">${L('查看田块', 'View field')}</button>`
  } else {
    hint =
      r && k >= 4
        ? L(
            '首次获得该品质需要定向培育，之后可自然变异。',
            'Grow this quality once with a recipe to unlock natural mutations.',
          )
        : L('可自然长出，也可按配方定向培育。', 'Grow naturally or follow this recipe.')
    body = listNeeds(x.needs)
    const lack = n === 5 && !s.bag[5]
    const explain = changed
      ? L('种子价格有变化，请重新确认。', 'Seed price changed. Please check again.')
      : x.land == null
        ? L('本岛没有空地，先收获或开垦。', 'Harvest or clear a field first.')
        : lack
          ? L('杂交种子需要两种不同花粉。', 'Breed a seed from two kinds of pollen.')
          : !x.ok
            ? L(
                '收获同类作物得花粉，货运列车带回木材和砖块。',
                'Harvest for pollen. Send trains for wood and bricks.',
              )
            : L(
                '播种消耗所列材料和一粒种子，收获时点亮。',
                'Uses the materials and one seed. Harvest to collect.',
              )
    const follow = combo ? L(
      ' 播种后会打开温室，再单独确认' + plantMutations.name(mutation) + '变异和花粉用量。',
      ' After planting, review the ' + plantMutations.name(mutation) + ' pollen cost in the Lab and confirm separately.',
    ) : ''
    body += '<div class="iskInfo">' + explain + follow + '</div>'
    const left =
      x.land == null
        ? ['visit ' + r, L('去田里', 'Fields')]
        : lack
          ? ['mix ' + r, L('去杂交', 'Breed')]
          : [back, L('回到图鉴', 'Album')]
    act = `<button data-a="${left[0]}">${left[1]}</button><button class="iskGo" data-a="sow ${r} ${n} ${k} ${x.need}${combo ? ' ' + mutation : ''}" ${x.ok ? '' : 'disabled'}>${L('定向播种', 'Grow') + (x.need ? ' · ' + x.need + L(' 金币', ' coins') : '')}</button>`
  }
  sheet(
    isleName(r) + ' · ' + (found ? L('收集记录', 'Collection') : L('培育配方', 'Recipe')),
    `<div class="iskHero">${plotIcon(n, k, r)}<div><strong>${title}</strong><div>${hint}</div></div></div>${body}<div class="iskFoot">${act}</div>`,
    back,
  )
}
function sowRecipe(r, n, k, shown, mutation) {
  advance(gameTime())
  const x = recipeFor(r, n, k)
  if (!x.ok || x.need !== shown) return recipe(r, n, k, x.need !== shown, mutation)
  if (staleBook || olderJournal()) {
    islandSheet.close()
    return note(L('其他页面已更新存档，请刷新。', 'Another tab saved progress. Refresh first.'))
  }
  enterFields(r, x.land)
  seed = n
  ui()
  action(false, k, x)
  if (s.plots[x.land]?.aim !== k) return recipe(r, n, k, true, mutation)
  if (plantMutations.valid(mutation)) return greenhouse.open(x.land, mutation, n)
  islandSheet.close()
}
islandSheet.onclick = (e) => {
  if (e.target === islandSheet) {
    const box = islandSheet.getBoundingClientRect()
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      return islandSheet.close()
  }
  const target = e.target.closest('button[data-a]')
  if (!target || target.disabled) return
  const [a, ...params] = target.dataset.a.split(' '),
    [r, n, k, value, mutation] = params.map(Number)
  if (a === 'close') islandSheet.close()
  if (a === 'contracts') {
    islandSheet.close()
    return contractBoard()
  }
  if (a === 'fifth') {
    islandSheet.close()
    return fifthIsland.open()
  }
  if (a === 'map') islandMap()
  if (a === 'gate') gate(r)
  if (a === 'open' && discover(r)) islandSheet.close()
  if (a === 'atlas') openAtlas(r)
  if (a === 'mutations') greenhouse.album(r)
  if (a === 'ultimate') ultimateAlbum.open(r, n)
  if (a === 'specimen') ultimateAlbum.detail(r, n, k, value)
  if (a === 'recipe') recipe(r, n, k, false, value)
  if (a === 'sow') sowRecipe(r, n, k, value, mutation)
  if (a === 'visit' || a === 'mix') {
    islandSheet.close()
    enterFields(r, n)
    refresh()
    if (a === 'mix') mix()
    else if (n != null) sceneDetails.select()
  }
}
$('isleGo').onclick = islandMap
