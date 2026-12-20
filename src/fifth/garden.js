const fifthGarden = (() => {
  const { name, icon, nickname, button, tile, grid, line, hint, timeLeft } = fifthUI
  const { crops, buildings, decor, recipes, canPlant } = fifthCatalog
  const t = labelOf

  function clock(plot) {
    const left = plot.readyAt - gameTime()
    return left > 0 ? `<time data-ripe="${plot.readyAt}">${timeLeft(left)}</time>` : t('可收获', 'Ready')
  }

  function fields(game) {
    return grid(game.plots.map((plot, index) =>
      tile('open plot ' + index, plot ? plot.crop : 'spade',
        (index + 1) + ' · ' + (plot ? name(plot.crop) : t('播种', 'Sow')),
        plot ? clock(plot) : '', plot && plot.readyAt <= gameTime())))
  }

  function field(island, index) {
    const plot = island.game.plots[index]
    if (!plot) {
      return grid(Object.entries(crops).map(([crop, seconds]) =>
        tile('sow ' + index + ' ' + crop, crop, name(crop), seconds + t('秒', 's'))))
    }
    const farmer = island.members.find(p => plot.by === p.id)
    const harvest = plot.readyAt <= gameTime()
    const action = harvest ? button('harvest ' + index + ' ' + plot.sownAt, t('收获', 'Harvest'), 'fiMain') :
      button('water ' + index + ' ' + plot.sownAt, plot.watered ? t('已浇水', 'Watered') : t('浇水', 'Water'),
        'fiMain', plot.watered)
    return line(icon(plot.crop), name(plot.crop) + ' · ' + clock(plot), action,
      t('播种人 ', 'Planted by ') + nickname(farmer)) +
      hint(t('邀请岛友浇水或采收，多收一份。', 'Get an extra crop when a pal waters or harvests.'))
  }

  function lots(game) {
    return grid(game.lots.map((lot, index) => {
      const item = lot?.building || lot?.crop
      const label = item ? name(item) : t('空地', 'Open lot') + ' ' + (index + 1)
      return tile('open lot ' + index, item || 'spade', label, lot && !lot.building ?
        t('等岛友接力', 'Needs a pal') : '', lot && !lot.building)
    }))
  }

  function startLot(game, index) {
    const starters = [...new Set(Object.values(buildings).map(([item]) => item))]
      .filter(crop => canPlant(game.lots, crop))
    return hint(t('种下一份果实，让另一位岛友添上第二份材料，长出新建筑。',
      'Plant one crop from the chest. A different pal adds the second ingredient to grow a building.')) +
      starters.map(crop => {
        const options = recipes(game.lots, crop).map(key => name(key)).join(' / ')
        const available = game.chest[crop]
        const sow = available ? button('plantLot ' + index + ' ' + crop, t('种下', 'Plant'), 'fiMain') :
          button('open plots', t('去农田', 'Grow'))
        return line(icon(crop), name(crop) + ' ×' + available, sow, options)
      }).join('')
  }

  function lot(island, index, me) {
    const { game, members, owner } = island
    const lot = game.lots[index]
    if (!lot) return startLot(game, index)

    const farmer = members.find(p => p.id === lot.by)
    if (lot.building) {
      const helper = members.find(p => p.id === lot.helpedBy)
      const food = lot.building.endsWith('Bakery') || lot.building.endsWith('Creamery')
      const action = food ? 'open kitchen ' + lot.building : 'open ritual ' + lot.building
      return line(icon(lot.building), name(lot.building), button(action, t('进入', 'Enter'), 'fiMain'),
        nickname(farmer) + ' + ' + nickname(helper))
    }

    const self = me === lot.by
    const options = recipes(game.lots, lot.crop).map(key => {
      const item = buildings[key][1]
      const supply = game.chest[item]
      let action = ''
      if (!self) {
        action = supply ? button(`build ${index} ${lot.plantedAt} ${item}`, t('添入', 'Add'), 'fiMain') :
          button('open ' + (item === 'milk' ? 'herd' : 'plots'), t('获取', 'Get'))
      }
      return line(icon(key), name(key), action, name(item) + ' ×1 · ' + t('库存 ', 'In chest ') + supply)
    }).join('')
    const reclaim = self || me === owner || !farmer ?
      button(`reclaim ${index} ${lot.plantedAt}`, t('收回材料', 'Return crop'), 'fiLink') : ''

    return line(icon(lot.crop), name(lot.crop), reclaim, t('播种人 ', 'Planted by ') + nickname(farmer)) +
      (self ? hint(t('现在轮到另一位岛友添入一份材料了。', 'Another pal can now add one ingredient.')) : '') +
      options + (self && members.length === 1 ? button('open members', t('邀请好友', 'Invite pals'), 'fiWide fiMain') : '')
  }

  function view(page, id, data) {
    const { island, me } = data
    const { game } = island
    switch (page) {
      case 'plots': return fields(game)
      case 'plot': return field(island, Number(id))
      case 'lots': return lots(game)
      case 'lot': return lot(island, Number(id), me)
      case 'chest':
        return `<div class="fiStock">${Object.entries(game.chest).map(([item, count]) =>
          `<div>${icon(item)}<span>${name(item)}</span><b>${count}</b></div>`).join('')}</div>
          <div class="fiActions fiGap">${button('open plots', t('种植作物', 'Grow crops'))}
          ${button('open herd', t('赶牛得牛奶', 'Herd for milk'))}</div>`
      case 'decor':
        const pieces = decor.filter(key => fifthCatalog.unlocked(game, key))
        return `<div class="fiStockLine">${icon('timber')}${game.chest.timber}
          <span>${t('每件用一份木材，收起返还。', 'One timber per piece. Store to get it back.')}</span></div>
          <div class="fiDecor">${[...pieces, 'erase'].map(piece =>
            tile('piece ' + piece, piece, name(piece), '', id === piece)).join('')}</div>`
    }
  }

  function move(action, args) {
    const [index, value, item] = args
    const data = { type: action, index: Number(index) }
    if (action === 'sow' || action === 'plantLot') data.crop = value
    if (action === 'water' || action === 'harvest') data.sownAt = Number(value)
    if (action === 'build' || action === 'reclaim') data.plantedAt = Number(value)
    if (action === 'build') data.item = item
    return data
  }

  return { view, move }
})()
