const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { compileFunction } = require('node:vm')

// Classic scripts share a lexical scope in the browser. Compile the same rules
// once at startup. Only checked-in sources enter the compiler. Each call gets
// its own game state, clock and random draws.
const rules = [
  'core/initial', 'islands/progression', 'farm/mutations', 'core/adventures', 'core/manor', 'farm/growth', 'farm/fields',
  'port/orders', 'port/contracts', 'port/projects', 'port/flavors', 'port/mastery', 'port/star-shows', 'port/shows', 'port/demand',
  'port/spring-channels', 'port/springs',
  'ranch/pens', 'town/state', 'market/club', 'farm/garden',
  'market/catalog', 'welcome/rewards', 'port/workshop', 'social/exchange',
  'town/production', 'town/deliveries', 'ranch/fair', 'ranch/care',
  'town/combat', 'town/invasion', 'ocean/fishing', 'ocean/expedition', 'port/sling',
]
const games = [
  'town/heist-grid', 'town/heist-levels', 'town/heist-ranch', 'town/heist',
  'town/combat', 'fifth/adventures-routes', 'port/spring-channels',
]
const file = name => 'src/' + name + '.js'
const sources = names => names.map(name => readFileSync(join(__dirname, '..', file(name)), 'utf8')).join('\n')

const initial = compileFunction(sources(['core/initial']) + '\nreturn newFarm')()
const engines = compileFunction(sources(games) + '\nreturn { heistGame, townCombat, heistRelay, springChannels }')()
const simulate = compileFunction(`
  'use strict'
  const location = { hash: '' }
  const bookState = s.journal
  const market = { earn(amount, type) { recordGems(s.market, amount, type, 0) } }
  const staleBook = false
  const olderJournal = () => false
  function refresh() {}
  function save() {}
  function chime() {}
  function ding() {}
  function tReset() {}
  const tCap = k => ['home', 'wheat', 'mill', 'bakery', 'dairy', 'park'].includes(k)
  let selected = -1
  ${sources(rules)}
  initializePlots()
  return {
    crops, plantMutations, manor, adoptionFee, advance, weather, ripe, plant, cost, canRescue, collectCrop,
    owned, isleOf, annex, nextLand, readyZone, costLand, recipeFor, fieldsIn,
    P, T, barn, farmClub, createGarden, journeyRewards, adventureLoot, slingGame, outfits, gemPacks, recordGems,
    useGoods, findGoods, storage, contracts, islandProjects, islandShows, islandDemand, farmMastery, starShows, springs,
    acceptOrder, charms, recipes, jamPrice, startBatch, instantBatch, clockHand, works,
    invasion, townCombat, createFishery, createExpedition, nearShoal, roundRandom,
    stateOf, seconds, animalType, ranchPrice, newResident, barnTake, barnFeed, pastureFair,
    tName, tPlan, tRequest, tEmpty, isRail, isWater, townKinds, exchangeGood, exchangeName,
  }
`, ['s', 'globalThis'], { filename: 'wonder-farm-rules.js' })

function game(state) {
  const farmCloud = {
    rolls: state.rolls,
    now: () => state.last,
    day: () => Math.floor((state.last - state.offset * 60000) / 86400000),
    record() {},
  }
  return simulate(state.farm, { farmCloud })
}

module.exports = { game, initial, ...engines, files: [...new Set([...rules, ...games])].map(file) }
