const { randomInt } = require('node:crypto')
const { ApiError } = require('./profile.cjs')
const { playAdventure } = require('./island-adventures.cjs')
const { playOuting } = require('./island-outings.cjs')
const { kitchen } = require('./island-party.cjs')
const { fishing } = require('./island-fishing.cjs')
const { portrait, remember, photos, befriend, festival, unwrap, ritual, take } = require('./island-community.cjs')
const catalog = require('../src/fifth/catalog.js')
const geometry = require('../src/fifth/geometry.js')

function createGame(id, now) {
  return {
    started: now,
    plots: Array(geometry.plots.length).fill(null),
    lots: Array(geometry.lots.length).fill(null),
    chest: {
      pumpkin: 2, berry: 2, wheat: 2, milk: 2, timber: 4, melon: 0,
      snowPear: 0, iceLotus: 0, lanternFruit: 0, moonPeach: 0, galaxyLily: 0, starfruit: 0,
    },
    decor: {},
    gifts: [],
    away: { [id]: 'sleep' },
    villagers: {},
    festivals: {},
    album: [],
    photos: [],
    adventures: {},
    outings: {},
  }
}

function check(condition) {
  if (!condition) throw new ApiError()
}

function current(condition) {
  if (!condition) throw new ApiError('changed', 409)
}

function membersChanged(game, members) {
  const ids = members.map(m => m.id)
  game.away = Object.fromEntries(ids.map(id => [id, game.away[id] || 'sleep']))
  const winter = game.festivals.winter
  if (winter?.wrapped) {
    for (const code of Object.keys(winter.wrapped)) {
      if (!ids.includes(code)) delete winter.wrapped[code]
    }
  }
  for (const [code, gift] of Object.entries(game.winterGifts || {})) {
    if (ids.includes(code)) continue
    if (!gift.opened) game.chest[gift.item]++
    delete game.winterGifts[code]
  }
  const summer = game.festivals.summer
  if (summer?.contest) {
    for (const code of Object.keys(summer.contest)) {
      if (!ids.includes(code)) delete summer.contest[code]
    }
  }
  // An unclaimed present returns to the chest if either player leaves.
  game.gifts = game.gifts.filter(gift => {
    if (ids.includes(gift.from) && ids.includes(gift.to)) return true
    game.chest[gift.item]++
    return false
  })
}

function field(game, move, id, members, now) {
  const { index, crop, type } = move
  check(Number.isInteger(index) && index >= 0 && index < game.plots.length)
  const plot = game.plots[index]

  if (type === 'sow') {
    check(typeof crop === 'string' && Object.hasOwn(catalog.crops, crop))
    current(!plot)
    game.plots[index] = {
      crop, by: id, sownAt: now, readyAt: now + catalog.crops[crop] * 1000, watered: false,
    }
    return
  }

  current(plot && plot.sownAt === move.sownAt)
  if (type === 'water') {
    current(!plot.watered && plot.readyAt > now)
    plot.watered = true
    plot.wateredBy = id
    plot.readyAt = now + Math.ceil((plot.readyAt - now) / 2)
    return
  }

  current(plot.readyAt <= now)
  const teamwork = plot.by !== id || (plot.watered && plot.wateredBy !== id)
  const weight = randomInt(50, 301) + (teamwork ? 100 : 0)
  let quantity = teamwork ? 3 : 2
  if (game.tea) {
    quantity++
    game.tea--
  }
  game.chest[plot.crop] += quantity
  game.chest.timber++
  game.plots[index] = null
  game.lastHarvest = { by: id, index, sownAt: plot.sownAt, crop: plot.crop, weight, quantity }
  const { season } = catalog.seasonAt(now)
  if (season === 'summer' && plot.crop === 'melon') {
    const { event } = catalog.fair(game, now)
    event.contest ??= {}
    event.contest[id] = Math.max(weight, event.contest[id] || 0)
    game.festivals.summer = event
  }
  if (!game.record || weight > game.record.weight) {
    game.record = {
      ...portrait(game, members, now),
      event: 'record',
      name: members.find(m => m.id === id).name,
      crop: plot.crop,
      weight,
    }
  }
  remember(game, 'harvest', members, now, { crop: plot.crop })
}

function build(game, move, id, members, now) {
  const { index, crop, item } = move
  check(Number.isInteger(index) && index >= 0 && index < game.lots.length)
  const lot = game.lots[index]

  if (move.type === 'plantLot') {
    check(typeof crop === 'string')
    current(!lot && catalog.canPlant(game.lots, crop))
    take(game, crop)
    game.lots[index] = { crop, by: id, plantedAt: now }
    return
  }

  current(lot && !lot.building && lot.plantedAt === move.plantedAt)
  if (move.type === 'reclaim') {
    check(id === lot.by || id === members[0].id || !members.some(m => m.id === lot.by))
    game.chest[lot.crop]++
    game.lots[index] = null
    return
  }

  if (id === lot.by) throw new ApiError('need_friend', 409)
  const building = catalog.recipes(game.lots, lot.crop).find(key => catalog.buildings[key][1] === item)
  current(building)
  take(game, item)
  Object.assign(lot, { building, helpedBy: id, builtAt: now })
  if (building.endsWith('Bakery')) game.villagers.chestnut ??= { moved: false, hearts: 0 }
  if (building === 'observatory') game.villagers.luna ??= { moved: false, hearts: 0 }
  remember(game, building, members, now)
}

function decorate(game, move) {
  const { index, piece } = move
  check(geometry.cell(index))
  check(piece === null || catalog.decor.includes(piece))
  current(catalog.unlocked(game, piece))
  const old = game.decor[index] || null
  current(old === move.previous && old !== piece)
  if (old) game.chest.timber++

  if (piece) {
    take(game, 'timber')
    game.decor[index] = piece
  } else {
    delete game.decor[index]
  }
}

function gift(game, move, id, members, now) {
  const { target, item } = move
  check(id !== target && members.some(m => m.id === target))
  if (move.type === 'gift') {
    check(catalog.gifts.includes(item))
    current(!game.gifts.some(g => g.from === id && g.to === target))
    take(game, item)
    game.gifts.push({ from: id, to: target, at: now, item })
    return
  }

  const present = game.gifts.find(g => g.from === target && g.to === id && g.at === move.at)
  current(present)
  game.gifts.splice(game.gifts.indexOf(present), 1)
  game.chest[present.item]++
  game.chest.timber++
  remember(game, 'gift', members, now, { item: present.item })
}

function applyMove(game, move, id, members, now) {
  check(move && members.some(m => m.id === id))
  switch (move.type) {
    case 'sow':
    case 'water':
    case 'harvest':
      return field(game, move, id, members, now)
    case 'plantLot':
    case 'reclaim':
    case 'build':
      return build(game, move, id, members, now)
    case 'decorate':
      return decorate(game, move)
    case 'gift':
    case 'openGift':
      return gift(game, move, id, members, now)
    case 'away':
      check(catalog.activities.includes(move.activity))
      game.away[id] = move.activity
      return
    case 'photo':
    case 'removePhoto':
      return photos(game, move, id, members, now)
    case 'befriend':
      return befriend(game, move, id, members, now)
    case 'festival':
    case 'wrap':
      return festival(game, move, id, members, now)
    case 'unwrap':
      return unwrap(game, move, id)
    case 'ritual':
      return ritual(game, move, id, now)
    case 'kitchen':
      if (kitchen(game, move, id, now)) {
        remember(game, 'kitchen', members, now, { recipe: game.kitchen.recipe })
      }
      return
    case 'fishing':
      if (fishing(game, move, id, now)) {
        const { fish, weight } = game.fishing
        game.villagers.pip ??= { moved: false, hearts: 0 }
        remember(game, 'fishing' + fish, members, now, { fish, weight })
      }
      return
    case 'outing': {
      const result = playOuting(game, move, id, members, now)
      if (result?.win) {
        for (const [item, qty] of Object.entries(game.outings[move.kind].loot)) {
          game.chest[item] += qty
        }
        if (result.win === 'sky') game.villagers.luna ??= { moved: false, hearts: 0 }
        remember(game, result.win, members, now)
      }
      return
    }
    case 'adventure': {
      const result = playAdventure(game, move, id, members, now)
      if (move.kind === 'heist' && move.action === 'record' &&
          game.adventures.heist[move.place].status === 'lost') {
        remember(game, 'caught', members, now)
      }
      if (result?.win) {
        game.chest.timber += 3
        game.chest.starfruit++
        remember(game, result.place || result.win, members, now)
      }
      return
    }
    default:
      throw new ApiError()
  }
}

module.exports = { createGame, membersChanged, applyMove }
