// Time is measured in playable Town milliseconds. No wall-clock deadline runs offline.
const invasion = (() => {
  const heroes = townCombat.heroes
  const reward = 450
  const responseTime = 30000
  const starters = Object.keys(heroes).filter((id) => !heroes[id].price)
  const state = (T.defense ??= {
    remaining: 20000 + guardDraw() * 20000,
    alert: false,
    unlocked: [],
    squad: starters.slice(0, 4),
    battle: null,
    report: null,
  })
  // Grant new free defenders to existing towns without changing their lineup.
  for (const id of starters) if (!state.unlocked.includes(id)) state.unlocked.push(id)
  // A countdown saved before randomized crews still belongs to the original four.
  if (state.alert) state.lineup ??= ['scout', 'slime', 'medic', 'captain']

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
    globalThis.farmCloud?.record('recruit', id)
    s.cash -= hero.price
    state.unlocked.push(id)
    bookState.revision++
    refresh()
    chime([523, 659, 784])
  }

  function deploy(picks) {
    if (picks.length > 4 || new Set(picks).size !== picks.length) return
    if (!picks.length || !picks.every((id) => state.unlocked.includes(id)) || !canChange()) return
    globalThis.farmCloud?.record('deploy', picks.slice())
    const roster = state.practice ?? state
    roster.squad = picks.slice()
    if (state.alert) {
      state.battle = townCombat.create(picks, state.lineup)
      state.alert = false
    }
    bookState.revision++
    save()
  }

  // Leave wheat and permanent infrastructure intact so a town can always recover.
  const eligible = (i) => tCap(T.grid[i]?.k) && T.grid[i].k !== 'wheat'
  function destroy() {
    const sites = tTiles.filter(eligible)
    const damaged = []
    const count = Math.min(sites.length, guardDraw() < 0.5 ? 1 : 2)
    while (damaged.length < count) {
      const [i] = sites.splice(Math.floor(guardDraw() * sites.length), 1)
      T.grid[i] = { k: 'ruin', building: T.grid[i], destroyedAt: tNow() }
      damaged.push(i)
    }
    tReset()
    return damaged
  }

  function finish() {
    if ((!state.alert && !state.battle) || !canChange()) return
    globalThis.farmCloud?.record('finishRaid')
    const { battle } = state
    const won = battle && townCombat.outcome(battle) === 'win'
    state.report = {
      result: won ? 'win' : state.alert ? 'missed' : 'loss',
      damage: won || state.practice ? [] : destroy(),
    }
    if (state.practice) {
      state.report.practice = true
      state.report.squad = state.practice.squad
      state.remaining = state.practice.remaining
      state.practice = null
    } else {
      if (won) {
        s.cash += reward
        state.report.farmReward = adventureLoot.grant(s, 'guard')
        if (typeof farmClub !== 'undefined') farmClub.gain(60)
      }
      state.remaining = 120000 + guardDraw() * 180000
    }
    state.battle = null
    state.alert = false
    bookState.revision++
    refresh()
    chime(won ? [523, 659, 784, 1047] : [392, 311, 196])
    // Only this live encounter celebrates. A reload opens the saved report directly.
    if (!battle) return state.lineup
    return (won ? battle.team : battle.enemies).filter(unit => unit.hp > 0).map(unit => unit.id)
  }

  function summon() {
    state.lineup = townCombat.rollLineup(state.lineup)
    state.alert = true
    state.scouted = false
    state.remaining = responseTime
    save()
    chime([622, 415, 622, 415])
  }

  function practice(picks = state.squad) {
    if (state.alert || state.battle || state.report || !canChange()) return false
    // Keep the interrupted wait and trial lineup across saves, including mid-battle.
    globalThis.farmCloud?.record('practice', picks.slice())
    state.practice = { remaining: state.remaining, squad: picks.slice() }
    bookState.revision++
    summon()
    return true
  }

  function advance(elapsed) {
    if (state.battle || state.report) return
    state.remaining -= elapsed
    if (state.remaining > 0) return
    if (state.alert) return finish()
    globalThis.farmCloud?.record('raid')
    summon()
  }

  const cost = (ruin) => townKinds[ruin.building.k][1] / 2
  const ruins = () => tTiles.filter((i) => T.grid[i]?.k === 'ruin')
  function rebuild(i) {
    const ruin = T.grid[i]
    if (ruin?.k !== 'ruin' || s.cash < cost(ruin) || !canChange()) return
    globalThis.farmCloud?.record('rebuild', i)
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
  return { state, reward, responseTime, advance, practice, recruit, deploy, finish, eligible, ruins, cost, rebuild, canChange }
})()
