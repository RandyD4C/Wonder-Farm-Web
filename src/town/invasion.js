// Time is measured in playable Town milliseconds. No wall-clock deadline runs offline.
const invasion = (() => {
  const heroes = townCombat.heroes
  const reward = 450
  const starters = Object.keys(heroes).filter((id) => !heroes[id].price)
  const state = (T.defense ??= {
    remaining: 20000 + Math.random() * 20000,
    alert: false,
    unlocked: starters,
    squad: starters.slice(),
    battle: null,
    report: null,
  })

  // Use the same revision check as daily gifts. An older tab must not undo a purchase or battle.
  function canChange() {
    if (!staleBook && !olderJournal()) return true
    staleBook = true
    note(labelOf('其他页面已更新存档，请刷新。', 'Another tab saved progress. Refresh to sync.'))
    return false
  }

  function recruit(id) {
    const hero = heroes[id]
    if (!hero || state.unlocked.includes(id) || s.cash < hero.price || state.battle || !canChange()) return
    s.cash -= hero.price
    state.unlocked.push(id)
    bookState.revision++
    refresh()
    chime([523, 659, 784])
  }

  function deploy(picks) {
    if (!picks.length || !picks.every((id) => state.unlocked.includes(id)) || !canChange()) return
    state.squad = picks.slice()
    if (state.alert) {
      state.battle = townCombat.create(state.squad)
      state.alert = false
    }
    bookState.revision++
    save()
  }

  // Leave wheat and permanent infrastructure intact so a town can always recover.
  function destroy() {
    const sites = tTiles.filter((i) => tCap(T.grid[i]?.k) && T.grid[i].k !== 'wheat')
    const damaged = []
    const count = Math.min(sites.length, Math.random() < 0.5 ? 1 : 2)
    while (damaged.length < count) {
      const [i] = sites.splice(Math.floor(Math.random() * sites.length), 1)
      T.grid[i] = { k: 'ruin', building: T.grid[i], destroyedAt: tNow() }
      damaged.push(i)
    }
    tReset()
    return damaged
  }

  function finish() {
    if ((!state.alert && !state.battle) || !canChange()) return
    const won = state.battle && townCombat.outcome(state.battle) === 'win'
    state.report = {
      result: won ? 'win' : state.alert ? 'missed' : 'loss',
      damage: won ? [] : destroy(),
    }
    if (won) {
      s.cash += reward
      if (typeof farmClub !== 'undefined') farmClub.gain(60)
    }
    state.battle = null
    state.alert = false
    state.remaining = 120000 + Math.random() * 180000
    bookState.revision++
    refresh()
    chime(won ? [523, 659, 784, 1047] : [392, 311, 196])
  }

  function advance(elapsed) {
    if (state.battle || state.report) return
    state.remaining -= elapsed
    if (state.remaining > 0) return
    if (state.alert) return finish()
    state.alert = true
    state.remaining = 30000
    save()
    chime([622, 415, 622, 415])
  }

  const cost = (ruin) => townKinds[ruin.building.k][1] / 2
  const ruins = () => tTiles.filter((i) => T.grid[i]?.k === 'ruin')
  function rebuild(i) {
    const ruin = T.grid[i]
    if (ruin?.k !== 'ruin' || s.cash < cost(ruin) || !canChange()) return
    s.cash -= cost(ruin)
    const { building, destroyedAt } = ruin
    if (building.run) {
      const downtime = tNow() - destroyedAt
      building.run.start += downtime
      building.run.end += downtime
    }
    T.grid[i] = building
    tFlash(i)
    bookState.revision++
    townCommit()
    chime([392, 494, 659])
  }
  return { state, reward, advance, recruit, deploy, finish, ruins, cost, rebuild, canChange }
})()
