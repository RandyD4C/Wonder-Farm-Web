const { randomInt } = require('node:crypto')
const { ApiError } = require('./profile.cjs')
const { buildings } = require('../src/fifth/catalog.js')
const { courses, goals, switches, solution, matched, gauge, hot } = require('../src/fifth/kitchen-rules.js')

function current(condition) {
  if (!condition) throw new ApiError('changed', 409)
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    const item = items[i]
    items[i] = items[j]
    items[j] = item
  }

  return items
}

function nextTray(order) {
  const { lanes, trays, minFlips } = courses[order.course]
  if (order.sent === trays) return null

  const staples = buildings[order.recipe] || ['pumpkin', 'milk']
  const extras = ['berry', 'pumpkin', 'melon', 'wheat', 'milk', 'starfruit', 'snowPear']
  const basket = shuffle(extras.filter(key => !staples.includes(key)))
  const input = shuffle([...staples, ...basket].slice(0, lanes))
  const target = shuffle(input.slice())
  const prep = { input, target, mask: 0, flips: 0 }
  prep.par = solution(prep).length
  // Reversal swaps every ordered pair. It turns a too-easy draw into a
  // challenge without retrying a random shuffle until it happens to fit.
  if (prep.par < minFlips) {
    target.reverse()
    prep.par = solution(prep).length
  }

  return prep
}

function startCourse(order, course, perk) {
  order.course = course
  order.perk = perk
  order.sent = 0
  order.pots = []
  order.prep = nextTray(order)
}

function startService(game, recipe, round, id) {
  const order = {
    recipe, round, by: id, score: 0, chain: 0, handoffs: 0, gold: 0, tidy: 0,
    best: game.kitchen?.best || {},
  }
  startCourse(order, 0, null)
  game.kitchen = order
}

function sendTray(order, id, now) {
  const { prep } = order
  current(prep && !hot(order) && matched(prep) === prep.input.length)
  order.sender = id
  order.sent++
  order.clean = prep.flips === prep.par
  if (order.clean) order.tidy++
  order.score += order.clean ? 100 : 50

  // Stagger the targets so one cook can cover every pan, or several cooks
  // can divide them up. Prep can work on the next tray at the same time.
  const centers = shuffle([.34, .66, .45, .55].slice(0, prep.input.length))
  order.pots = prep.target.map((item, index) => ({
    item, at: now, center: centers[index], beat: 0, misses: 0, attempts: 0,
  }))
  order.prep = nextTray(order)
}

function stir(order, move, id, now) {
  if (!Number.isInteger(move.index) || !Number.isSafeInteger(move.at)) throw new ApiError()
  const pot = order.pots[move.index]
  if (!pot) throw new ApiError()
  current(!pot.done && move.attempts === pot.attempts)

  // Credit the instant the player tapped, within a bounded transit allowance.
  // The client never supplies the position of the needle or the resulting grade.
  const at = Math.max(now - 650, Math.min(now, move.at))
  const { hit, perfect } = gauge(order, pot, at)
  pot.attempts++
  if (!hit) {
    pot.misses++
    order.chain = 0
    return
  }

  const handoff = id !== (pot.chef || order.sender)
  order.chain++
  if (perfect) order.gold++
  if (handoff) order.handoffs++

  const combo = Math.min(10, order.chain) * 2
  order.score += 20 + combo + (perfect ? 30 : 0) + (handoff ? 10 : 0)
  pot.chef = id
  pot.beat++
  pot.perfect = perfect
  pot.at = now
  pot.misses = 0
  pot.done = pot.beat === courses[order.course].beats
}

function finish(game, order, now) {
  order.stars = 1 + Number(order.tidy >= goals.tidy) + Number(order.gold >= goals.gold)
  const milk = (order.recipe === 'soup' ? 1 : 2) + Number(game.villagers.chestnut?.hearts === 3)
  order.loot = { milk: milk + Number(order.handoffs >= goals.handoffs), timber: order.stars }
  if (order.stars === 3) order.loot.starfruit = 1
  for (const [item, quantity] of Object.entries(order.loot)) game.chest[item] += quantity

  order.best[order.recipe] = Math.max(order.score, order.best[order.recipe] || 0)
  order.finished = now
  game.celebrateUntil = now + 60000
  return 'kitchen'
}

// Separate checks for the belts and each pot let concurrent actions commute.
// A stale tap must never land on a new tray or replay an earlier beat.
function kitchenTurn(game, move, id, now) {
  const order = game.kitchen
  current(!order.finished && move.course === order.course && move.sent === order.sent)
  const { prep } = order

  if (move.action === 'flip') {
    const { index } = move
    current(prep)
    if (!Number.isInteger(index) || !switches[prep.input.length][index]) throw new ApiError()
    const bit = 1 << index
    current(move.crossed === Boolean(prep.mask & bit))
    prep.mask ^= bit
    prep.flips++
    prep.by = id
  } else if (move.action === 'send') {
    sendTray(order, id, now)
  } else if (move.action === 'stir') {
    stir(order, move, id, now)
    if (!prep && !hot(order) && order.course === courses.length - 1) return finish(game, order, now)
  } else if (move.action === 'next') {
    current(!prep && !hot(order) && order.course < courses.length - 1)
    if (!['guide', 'steady'].includes(move.perk)) throw new ApiError()
    startCourse(order, order.course + 1, move.perk)
  } else {
    throw new ApiError()
  }
}

module.exports = { startService, kitchenTurn }
