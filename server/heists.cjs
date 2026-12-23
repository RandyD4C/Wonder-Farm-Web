const { heistGame: game } = require('./game.cjs')
const { check } = require('./check.cjs')

function replay(state, now, place, level, attempts, loot) {
  const { heist, heistStars } = state.farm
  check(place === 'bakery' || place === 'ranch')
  check(Number.isSafeInteger(level) && level >= 1 && level <= heist[place] + 1)
  check(Array.isArray(attempts) && attempts.length > 0 && attempts.length <= 5)

  const run = game.start(level, place)
  let routes = 0
  for (const inputs of attempts) {
    check(Array.isArray(inputs) && inputs.length > 0 && inputs.length <= game.limit * 3)
    if (run.phase === 'next') game.next(run)
    check(run.phase === 'ready')
    for (const control of inputs) {
      check(run.phase === 'ready' || run.phase === 'play')
      check(Array.isArray(control) && (control.length === 1 || control.length === 3))
      const [name, x, y] = control
      if (name === 'go') {
        check(++routes <= 1000)
        check(Number.isInteger(x) && x >= 1 && x <= 13 && Number.isInteger(y) && y >= 1 && y <= 9)
        game.go(run, { x, y })
      } else if (name === 'step' && control.length === 3) {
        check([-1, 0, 1].includes(x) && [-1, 0, 1].includes(y) && (x || y))
        game.step(run, { x, y })
      } else {
        check(control.length === 1 && ['step', 'use', 'cluck', 'cancelWalk', 'park'].includes(name))
        game[name](run)
      }
    }
  }
  check(run.phase === 'won')
  const frames = run.records.reduce((total, bird) => total + bird.frames.length, run.frames.length)
  check(now - state.lastWin + 1000 >= frames * 1000 / game.hz)
  const stars = heistStars[place]
  const earned = loot.grant(state.farm, place, level > heist[place], level)
  check(earned || run.stars > (stars[level] || 0))
  heist[place] = Math.max(heist[place], level)
  stars[level] = Math.max(stars[level] || 0, run.stars)
  state.lastWin = now
}

module.exports = { replay }
