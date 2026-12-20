const fifthVillage = (() => {
  const { button, icon, name, nickname, line, hint, timeLeft } = fifthUI
  const { residents, fair } = fifthCatalog
  const t = labelOf

  function welcome(key) {
    if (key === 'chestnut') return t('建造面包房', 'Grow a bakery')
    if (key === 'pip') return t('钓到第一条鱼', 'Catch a fish')
    return t('完成空中快递或建造天文台', 'Finish a sky delivery or grow an observatory')
  }

  function bonus(key) {
    if (key === 'chestnut') return t('每次聚餐额外获得一份牛奶', '+1 milk at every supper')
    if (key === 'pip') return t('每次钓鱼额外获得一朵冰晶莲', '+1 Ice Lotus per catch')
    return t('每次空中快递额外获得一颗紫月桃', '+1 Moon Peach per sky delivery')
  }

  function hearts(count) {
    return `<span class="fiHearts" aria-label="${count}/3">${'♥'.repeat(count)}${'♡'.repeat(3 - count)}</span>`
  }

  function village({ game }) {
    const { season, event } = fair(game, gameTime())
    const progress = event.finished ? t('纪念照已收录', 'Postcard saved') : event.steps.length + '/3'
    const party = line(icon('festival'), name(season), button('open festival', name('festival'), 'fiMain'), progress)
    const neighbors = Object.keys(residents).map(key => {
      const pal = game.villagers[key]
      const action = { chestnut: 'lots', luna: 'sky', pip: 'fishing' }[key]
      const visit = pal ? button('open villager ' + key, t('交谈', 'Talk'), pal.moved ? '' : 'fiMain') :
        button('open ' + action, t('前往', 'Go'))
      return line(icon(key), name(key), visit, pal ? hearts(pal.hearts) : welcome(key))
    })
    const gift = game.present && !game.present.opened ? fifthFestival.gift(game.present) : ''
    return party + gift + `<h3>${t('邻居', 'Neighbors')}</h3>` + neighbors.join('')
  }

  function dialogue(key, level) {
    const messages = {
      chestnut: t([
        '我只能看见柜台的底！能帮我做张小凳子吗？这样我就能留下来烤面包了。',
        '脚下有凳子了！我还差一把小麦来揉面。',
        '闻到了吗？只要加一颗草莓，今天的挞就完美了。',
        '早安！我每天都会给大家的餐桌多准备一瓶牛奶。',
      ], [
        'All I can see is the underside of the counter! Build me a stool and I’ll stay as your baker.',
        'I can reach! A handful of wheat and I’ll start my first loaf.',
        'Smell that? A berry on top would make this tart just right.',
        'Morning! I set aside an extra bottle of milk for every supper.',
      ]),
      pip: t([
        '这里的水好清！能给我一朵冰晶莲做枕头吗？我想住在池塘边。',
        '我捞上来一只大靴子！想用它跟你换块西瓜。',
        '带一颗雪梨，我们去码头边吃边看鱼吧！',
        '我知道冰晶莲藏在哪里啦！每次出海，我都会给你们带回一朵。',
      ], [
        'What a clear pond! Find me an Ice Lotus for a pillow and I’ll move in.',
        'I fished up an enormous boot! Trade you for a slice of melon?',
        'Bring a Snow Pear and we can watch the fish from the dock.',
        'I found a secret patch of Ice Lotuses. I’ll bring one back with every catch!',
      ]),
      luna: t([
        '我想在这里画星图。一颗灯笼果就能照亮我的新家。',
        '我把月亮画扁了。能给我一颗圆圆的紫月桃当模特吗？',
        '还差一朵银河花，我就能调出夜空的颜色了。',
        '星图完成了！我会为每次空中快递多装一颗紫月桃。',
      ], [
        'I’d love to chart the stars from here. A Lantern Fruit would light my new home.',
        'My moon looks a bit flat. Could I sketch a nice round Moon Peach?',
        'One Galaxy Lily and I can mix the perfect midnight blue.',
        'The chart is done! I’ll pack an extra Moon Peach for each flight.',
      ]),
    }
    return messages[key][level]
  }

  function villager(key, { game }) {
    const level = game.villagers[key].hearts
    const item = residents[key][level]
    const talk = `<div class="fiTalk">${icon(key)}<div>${hearts(level)}
      <p>${dialogue(key, level)}</p></div></div>`
    if (!item) {
      const go = { chestnut: 'kitchen', pip: 'fishing', luna: 'sky' }[key]
      return talk + button('open ' + go, name(go), 'fiMain fiWide')
    }
    const amount = game.chest[item]
    const task = item === 'timber' ? t('做小凳子', 'Build stool') : t('赠送', 'Give')
    const action = amount ? button(`befriend ${key} ${level}`, task, 'fiMain') :
      button('open plots', item === 'timber' ? t('收获获得木材', 'Harvest for timber') : t('种植', 'Grow'))
    return talk + line(icon(item), name(item) + ' ×1', action, t('库存 ', 'In chest ') + amount) +
      hint(t('三颗心 · ', 'At three hearts · ') + bonus(key))
  }

  function observatory({ game, members }) {
    const { lit, round, by } = game.stars || { lit: [], round: 0 }
    const points = [[50, 14], [89, 41], [74, 84], [26, 84], [11, 41]]
    const left = game.starsUntil - gameTime()
    const active = left > 0
    const stars = active ? [0, 2, 4, 1, 3, 0] : lit
    const path = stars.map(i => points[i].join(',')).join(' ')
    const empty = !lit.length && !game.chest.starfruit
    const sky = `<div class="fiStars"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polyline points="${path}" fill="none" stroke="#fff6a4" stroke-width="1.3" /></svg>` +
      points.map(([x, y], i) => {
        const bright = stars.includes(i)
        return `<button class="${bright ? 'fiBright' : ''}" style="left:${x}%;top:${y}%"
          data-fi="star ${round} ${lit.length} ${i}" aria-label="${t('星星 ', 'Star ')}${i + 1}"
          ${bright || empty ? 'disabled' : ''}>★</button>`
      }).join('') + '</div>'
    if (active) {
      return sky + line(icon('galaxyLily'), name('galaxyLily') + ' +2',
        `<time data-ripe="${game.starsUntil}">${timeLeft(left)}</time>`, t('流星雨', 'Meteor shower'))
    }

    const instructions = hint(t('从任意星星开始，每次顺时针跳过一颗，连成五角星。',
      'Start on any star. Skip one clockwise each time to draw a five-pointed star.'))
    if (lit.length) {
      return sky + instructions + line(icon('starfruit'), nickname(members.find(p => p.id === by)), lit.length + '/5')
    }
    return sky + instructions + line(icon('starfruit'), name('starfruit') + ' ×1',
      empty ? button('open plots', t('种植', 'Grow')) : '', t('库存 ', 'In chest ') + game.chest.starfruit)
  }

  function ritual(key, api) {
    if (key === 'observatory') return observatory(api)
    const { game } = api
    const spa = key === 'spa'
    const item = spa ? 'snowPear' : 'moonPeach'
    const effect = spa ? t('使所有作物立即成熟。', 'Ripen every crop in the fields.') :
      t('接下来三次收获各多一份作物。', 'Add one extra crop to each of the next three harvests.')
    const intro = `<div class="fiTalk">${icon(key)}<p>${effect}</p></div>`
    if (!spa && game.tea) {
      return intro + line(icon(item), t('剩余次数 ', 'Harvests left ') + game.tea, button('open plots', name('fields')))
    }
    const growing = game.plots.filter(p => p?.readyAt > gameTime())
    if (spa && !growing.length) return intro + button('open plots', t('先种植作物', 'Plant crops first'), 'fiWide')
    const label = spa ? t('泡温泉', 'Take a soak') : t('泡茶', 'Brew tea')
    const amount = game.chest[item]
    const action = amount ? button('ritual ' + key, label, 'fiMain') : button('open plots', t('种植', 'Grow'))
    return intro + line(icon(item), name(item) + ' ×1', action, t('库存 ', 'In chest ') + amount)
  }

  function view(page, id, api) {
    if (page === 'village') return village(api)
    if (page === 'villager') return villager(id, api)
    if (page === 'ritual') return ritual(id, api)
  }

  async function handle(api, action, key, level, value) {
    let move
    if (action === 'befriend') {
      move = { type: action, resident: key, hearts: Number(level) }
    } else if (action === 'ritual') {
      move = { type: action, building: key }
    } else if (action === 'star') {
      const lit = api.game.stars?.lit
      const star = Number(value)
      if (lit?.length && (lit.at(-1) + 2) % 5 !== star) {
        return api.flash(t('顺时针跳过一颗再点下一颗。', 'Skip one star clockwise, then tap the next.'))
      }
      move = { type: 'ritual', building: 'observatory', round: Number(key), step: Number(level), star }
    } else return

    if (await api.send(move)) {
      if (action === 'star' && move.step < 4) ding(523 + move.step * 130)
      else chime([523, 659, 784, 1047])
      if (action === 'ritual' && key === 'spa') api.open('plots')
    }
  }

  return { view, handle }
})()
