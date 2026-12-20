const { randomInt } = require('node:crypto')
const { ApiError } = require('./profile.cjs')
const { residents, festivals, has, fair, surprises } = require('../src/fifth/catalog.js')

function current(condition) {
  if (!condition) throw new ApiError('changed', 409)
}

function take(game, item) {
  if (!game.chest[item]) throw new ApiError('supplies', 409)
  game.chest[item]--
}

// Store the art choices, not pixels, account identifiers or complete saves.
// Milestones are permanent. Manual photographs occupy separate album slots.
function portrait(game, members, now) {
  return {
    at: now,
    people: members.map(({ name, avatar }) => ({ name, avatar })),
    lots: game.lots.map(lot => lot?.building || lot?.crop || null),
    plots: game.plots.map(plot => {
      if (!plot) return null
      const { crop, readyAt, sownAt, watered } = plot
      return { crop, readyAt, sownAt, watered }
    }),
    decor: { ...game.decor },
    tidekeeper: !!game.adventures.ocean?.best,
    villagers: Object.fromEntries(Object.entries(game.villagers).map(([key, pal]) => [key, { moved: pal.moved }])),
    night: Math.floor((now - game.started) / 90000) % 2 === 1 || game.starsUntil > now,
  }
}

function remember(game, event, members, now, detail = {}) {
  if (game.album.some(memory => memory.event === event)) return
  game.album.push({ event, ...portrait(game, members, now), ...detail })
}

function photos(game, move, id, members, now) {
  if (move.type === 'photo') {
    current(game.photos.length < 12)
    game.photos.unshift({ ...portrait(game, members, now), by: id })
    return
  }

  const slot = game.photos.findIndex(photo => photo.at === move.at && photo.by === move.by)
  current(slot !== -1)
  if (move.by !== id && id !== members[0].id) throw new ApiError('not_owner', 403)
  game.photos.splice(slot, 1)
}

function befriend(game, move, id, members, now) {
  const key = move.resident
  if (typeof key !== 'string' || !Object.hasOwn(residents, key)) throw new ApiError()
  const friend = game.villagers[key]
  current(friend && friend.hearts === move.hearts && friend.hearts < residents[key].length)
  take(game, residents[key][friend.hearts])
  friend.hearts++
  friend.moved = true
  friend.last = id
  if (friend.hearts === 1) remember(game, key, members, now)
  if (friend.hearts === 3) game.chest.timber += 3
}

function exchange(game, members, event) {
  // A rotation pairs everyone with someone else. Fill in for absent pals.
  const offset = members.length > 1 ? randomInt(1, members.length) : 0
  game.winterGifts ??= {}
  for (const [index, member] of members.entries()) {
    const sender = members[(index + offset) % members.length]
    const item = event.wrapped?.[sender.id] || surprises[randomInt(surprises.length)]
    const old = game.winterGifts[member.id]
    if (old && !old.opened) game.chest[old.item]++
    const from = offset ? { name: sender.name, avatar: sender.avatar } : null
    game.winterGifts[member.id] = { round: event.round, from, item }
  }
  delete event.wrapped
}

function festival(game, move, id, members, now) {
  const { season, round, event } = fair(game, now)
  current(move.round === round && !event.finished)
  if (move.type === 'wrap') {
    current(season === 'winter' && !event.wrapped?.[id])
    if (!surprises.includes(move.item)) throw new ApiError()
    event.wrapped ??= {}
    event.wrapped[id] = move.item
    game.festivals.winter = event
    return
  }

  current(event.steps.length === move.step)
  const item = festivals[season][move.step]
  if (item) {
    take(game, item)
    event.steps.push(id)
    game.festivals[season] = event
    return
  }

  // Preparations carry over to the next visit of this season if the group
  // misses the party. Everyone shares the permanent festival postcard.
  event.finished = now
  game.festivals[season] = event
  game.celebrateUntil = now + 120000
  game.chest.timber += 3
  game.chest.starfruit++
  if (season === 'spring' && new Set(event.steps).size > 1) game.frostbloom = true
  if (season === 'winter') exchange(game, members, event)
  remember(game, season, members, now)
}

function unwrap(game, move, id) {
  const gift = game.winterGifts?.[id]
  current(gift && gift.round === move.round && !gift.opened)
  gift.opened = true
  game.chest[gift.item]++
}

function ritual(game, move, id, now) {
  const { building } = move
  if (!has(game, building) || !['spa', 'cafe', 'observatory'].includes(building)) throw new ApiError()
  if (building === 'spa') {
    const growing = game.plots.filter(plot => plot?.readyAt > now)
    current(growing.length)
    take(game, 'snowPear')
    for (const plot of growing) plot.readyAt = now
  } else if (building === 'cafe') {
    current(!game.tea)
    take(game, 'moonPeach')
    game.tea = 3
  } else {
    const sky = game.stars || { lit: [], round: 0 }
    current(!game.starsUntil || game.starsUntil <= now)
    current(move.round === sky.round && sky.lit.length === move.step)
    if (!Number.isInteger(move.star) || move.star < 0 || move.star > 4) throw new ApiError()
    current(!sky.lit.includes(move.star))
    if (sky.lit.length && (move.star + 5 - sky.lit.at(-1)) % 5 !== 2) throw new ApiError()
    if (move.step === 0) take(game, 'starfruit')
    sky.lit.push(move.star)
    sky.by = id
    if (sky.lit.length === 5) {
      sky.lit = []
      sky.round++
      game.starsUntil = now + 90000
      game.chest.galaxyLily += 2
    }
    game.stars = sky
  }
}

module.exports = { portrait, remember, photos, befriend, festival, unwrap, ritual, take }
