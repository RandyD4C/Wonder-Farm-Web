// Both the village and the server use the same combinations and crop times.
const fifthCatalog = (() => {
  const crops = {
    pumpkin: 35,
    berry: 20,
    wheat: 15,
    snowPear: 40,
    iceLotus: 50,
    lanternFruit: 45,
    moonPeach: 55,
    galaxyLily: 60,
    starfruit: 60,
    melon: 25,
  }
  const buildings = {
    pumpkinBakery: ['pumpkin', 'wheat'],
    berryBakery: ['berry', 'wheat'],
    pumpkinCreamery: ['pumpkin', 'milk'],
    berryCreamery: ['berry', 'milk'],
    spa: ['snowPear', 'iceLotus'],
    cafe: ['lanternFruit', 'moonPeach'],
    observatory: ['galaxyLily', 'starfruit'],
  }
  const earnedDecor = ['frostbloom', 'cowHedge', 'fishKite']
  const decor = ['path', 'fence', 'flowers', 'cherry', 'lamp', 'bench', ...earnedDecor]

  function unlocked(game, piece) {
    return !earnedDecor.includes(piece) || !!game[piece]
  }

  const activities = ['fish', 'guitar', 'bake', 'sleep']
  const together = ['kitchen', 'fishing', 'herd', 'sky']
  const adventures = ['ocean', 'heist', 'ufo']
  const dishes = {
    soup: ['篝火炖汤', 'Campfire soup'],
    pumpkinBakery: ['南瓜派', 'Pumpkin pie'],
    berryBakery: ['草莓酥', 'Berry tart'],
    pumpkinCreamery: ['南瓜冰淇淋', 'Pumpkin ice cream'],
    berryCreamery: ['草莓冰淇淋', 'Berry ice cream'],
  }
  const shoals = [
    { name: ['鎏金锦鲤', 'Golden koi'], sprite: 6, weight: 9 },
    { name: ['彩虹飞鱼', 'Rainbow flier'], sprite: 13, weight: 7 },
    { name: ['星斑鲸鲨', 'Whale shark'], sprite: 18, weight: 260 },
    { name: ['星海龙鱼', 'Astral dragonfish'], sprite: 19, weight: 120 },
  ]
  const gifts = ['pumpkin', 'berry', 'wheat', 'milk', 'snowPear', 'moonPeach', 'starfruit']
  const residents = {
    chestnut: ['timber', 'wheat', 'berry'],
    pip: ['iceLotus', 'melon', 'snowPear'],
    luna: ['lanternFruit', 'moonPeach', 'galaxyLily'],
  }
  const festivals = {
    spring: ['berry', 'iceLotus', 'wheat'],
    summer: ['melon', 'iceLotus', 'lanternFruit'],
    autumn: ['pumpkin', 'pumpkin', 'wheat'],
    winter: ['snowPear', 'lanternFruit', 'berry'],
  }
  const surprises = ['iceLotus', 'starfruit', 'moonPeach', 'galaxyLily']
  const seasons = ['spring', 'summer', 'autumn', 'winter']
  const fortnight = 14 * 86400000

  function seasonAt(now) {
    const round = Math.floor((now - Date.UTC(2026, 10, 1)) / fortnight)
    const season = seasons[((round % 4) + 4) % 4]
    return { season, round, end: Date.UTC(2026, 10, 1) + (round + 1) * fortnight }
  }

  // An unfinished party waits for the same season to come around again.
  function fair(game, now) {
    const { season, round, end } = seasonAt(now)
    const previous = game.festivals[season]
    let event = previous || { steps: [], round }
    if (event.round !== round) {
      event = { steps: event.finished ? [] : event.steps, round }
      if (!previous.finished && previous.wrapped) event.wrapped = previous.wrapped
    }
    return { season, round, end, event }
  }

  function recipes(lots, crop) {
    return Object.keys(buildings).filter(key =>
      buildings[key][0] === crop && !lots.some(lot => lot?.building === key),
    )
  }

  function canPlant(lots, crop) {
    const starters = lots.filter(lot => lot?.crop === crop && !lot.building)
    return recipes(lots, crop).length > starters.length
  }

  function has(game, building) {
    return game.lots.some(lot => lot?.building === building)
  }

  return {
    crops, buildings, recipes, canPlant, has, decor, unlocked, activities, together, adventures, gifts, seasonAt,
    dishes, shoals, residents, festivals, surprises, fair,
  }
})()

if (typeof module !== 'undefined') module.exports = fifthCatalog
