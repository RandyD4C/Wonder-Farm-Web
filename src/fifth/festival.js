const fifthFestival = (() => {
  const { fair, festivals, surprises } = fifthCatalog
  const { name, icon, nickname, date, line, button, tile, hint } = fifthUI
  const t = labelOf

  function stages(season) {
    const tasks = {
      spring: t(['种下草莓花', '与冰晶莲杂交', '烤野餐面包', '铺开野餐垫'],
        ['Plant berry blossoms', 'Cross with a lotus', 'Bake picnic rolls', 'Spread the picnic blanket']),
      summer: t(['切西瓜', '冰镇果汁', '装填烟火', '点燃烟火'],
        ['Slice the melon', 'Chill the punch', 'Pack the fireworks', 'Light the fireworks']),
      autumn: t(['种下南瓜', '培育巨型南瓜', '擀派皮', '举办丰收盛宴'],
        ['Plant a pumpkin', 'Grow a giant pumpkin', 'Roll the pastry', 'Serve the harvest feast']),
      winter: t(['堆雪人', '挂彩灯', '装饰礼物树', '交换礼物'],
        ['Build a snowman', 'Hang the lights', 'Decorate the tree', 'Exchange gifts']),
    }
    return tasks[season]
  }

  function gift(present) {
    if (!present) return ''
    if (present.opened) {
      const sender = present.from ? nickname(present.from) : name('village')
      return line(icon(present.item), name(present.item) + ' +1', '', t('来自 ', 'From ') + sender)
    }
    return line(icon('emote1'), t('冬日礼物', 'Winter gift'),
      button('unwrap ' + present.round, t('打开', 'Unwrap'), 'fiMain'))
  }

  function winter({ game, me }, event, round) {
    if (event.finished) return gift(game.present)
    const previous = game.present && !game.present.opened ? gift(game.present) : ''
    if (event.wrapped?.includes(me)) {
      return previous + hint(t('礼物已包好，庆典上将随机送给一位岛友。',
        'Your surprise is wrapped for a mystery pal.'))
    }
    const choices = surprises.map(key => tile('wrap ' + round + ' ' + key, key, name(key)))
    return previous + `<h3>${t('为神秘岛友选一份礼物', 'Pick a surprise for a mystery pal')}</h3>
      <div class="fiDecor fiGifts">${choices.join('')}</div>` +
      hint(t('庆典免费提供礼物，未选择时将随机包装。', 'The festival provides the gifts and chooses for absent pals.'))
  }

  function summer({ members }, event) {
    const entries = Object.entries(event.contest || {}).sort((a, b) => b[1] - a[1])
    const leaders = entries.map(([code, weight]) =>
      line(icon('melon'), nickname(members.find(p => p.id === code)), (weight / 100).toFixed(2) + ' kg'))
    return `<h3>${t('西瓜大赛', 'Watermelon contest')}</h3>` + leaders.join('') +
      hint(t('收获的西瓜自动参赛。请朋友帮忙浇水，西瓜会更重。',
        'Harvest a melon to enter. A pal watering it adds weight.')) +
      `<div class="fiActions">${button('open plots', t('种西瓜', 'Grow melons'))}
        ${button('open fishing', t('海边钓鱼', 'Beach fishing'))}</div>`
  }

  function view(api) {
    const { game, members } = api
    const { season, round, end, event } = fair(game, gameTime())
    const labels = stages(season)
    const step = event.steps.length
    const item = festivals[season][step]
    const command = `festival ${round} ${step}`
    let work
    if (event.finished) {
      const rewards = `${name('timber')} +3 · ${name('starfruit')} +1`
      work = line(icon('book'), t('庆典纪念照', 'Festival postcard'),
        button('open memory ' + season, t('查看', 'View'), 'fiMain'), rewards)
    } else if (item) {
      const quantity = game.chest[item]
      const action = quantity ? button(command, t('添入', 'Add'), 'fiMain') : button('open plots', t('种植', 'Grow'))
      work = line(icon(item), labels[step], action, `${name(item)} ×1 · ${t('库存 ', 'In chest ')}${quantity}`)
    } else {
      work = button(command, labels[step], 'fiMain fiWide')
    }

    const steps = festivals[season].map((key, index) => {
      const code = event.steps[index]
      const label = code ? nickname(members.find(p => p.id === code)) : name(key)
      return `<div class="${code ? 'fiDone' : ''}">${icon(key)}<span>${code ? '✓ ' : ''}${label}</span></div>`
    })
    let extra = ''
    if (season === 'spring') {
      if (game.frostbloom) {
        extra = line(icon('frostbloom'), name('frostbloom'), button('open decor', name('decor')))
      } else if (!event.finished) {
        extra = hint(t('两位岛友参与野餐筹备，就能培育出霜莓花。',
          'Prepare the picnic with another pal to breed Frostbloom for your garden.'))
      }
    }
    if (season === 'summer') extra = summer(api, event)
    if (season === 'winter') extra = winter(api, event, round)
    return `<canvas id="fiFestival" width="480" height="170" aria-hidden="true"></canvas>
      <div class="fiPartyTitle"><b>${name(season)}</b><span>${t('结束于 ', 'Ends ')}${date(end)}</span></div>
      <div class="fiProgress">${steps.join('')}</div>${work}${extra}`
  }

  function paint(root, api, ms) {
    const canvas = root.querySelector('#fiFestival')
    const { season, event } = fair(api.game, gameTime())
    fifthFestivalArt.draw(canvas.getContext('2d'), {
      season, members: api.members, count: event.steps.length, finished: !!event.finished,
    }, sceneClock(ms))
  }

  async function handle(api, action, value, arg) {
    const round = Number(value)
    const move = { type: action, round }
    if (action === 'wrap') move.item = arg
    if (action === 'festival') move.step = Number(arg)
    if (!await api.send(move)) return
    if (action === 'unwrap') {
      const { item } = api.game.present
      api.flash(name(item) + ' +1')
    }
    if (move.step === 3) chime([523, 659, 784, 1047, 1319])
    else chime([659, 784])
  }

  return { view, paint, handle, gift }
})()
