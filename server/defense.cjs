const { check, index } = require('./check.cjs')

function defense(state, rules, time) {
  const { invasion, townCombat, T } = rules
  const guard = invasion.state

  function squad(picks) {
    check(Array.isArray(picks) && picks.length > 0 && picks.length <= 4)
    check(new Set(picks).size === picks.length && picks.every(id => guard.unlocked.includes(id)))
  }

  return {
    recruit(id) {
      check(typeof id === 'string' && Object.hasOwn(townCombat.heroes, id))
      check(!guard.unlocked.includes(id) && !guard.battle && state.farm.cash >= townCombat.heroes[id].price)
      invasion.recruit(id)
    },
    raid() {
      check(!guard.alert && !guard.battle && !guard.report && !guard.practice)
      check(time.now + 1000 >= state.nextRaid)
      invasion.advance(guard.remaining)
    },
    practice(picks) {
      squad(picks)
      check(invasion.practice(picks))
    },
    deploy(picks) {
      squad(picks)
      check(!guard.battle)
      invasion.deploy(picks)
    },
    turn(move, target) {
      check(guard.battle && (move === null || move === 'basic' || move === 'skill'))
      check(target == null || (Number.isInteger(target) && target >= -1 && target < 4))
      check(townCombat.act(guard.battle, move ?? undefined, target))
    },
    finishRaid() {
      check(guard.alert || guard.battle)
      const practice = guard.practice
      invasion.finish()
      if (!practice) state.nextRaid = time.now + guard.remaining
    },
    dismissRaid() {
      check(guard.report)
      guard.report = null
    },
    rebuild(i) {
      index(i, 144)
      const ruin = T.grid[i]
      check(ruin?.k === 'ruin' && state.farm.cash >= invasion.cost(ruin))
      invasion.rebuild(i)
    },
  }
}

module.exports = { defense }
