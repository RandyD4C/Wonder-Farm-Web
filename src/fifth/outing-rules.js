// The server and the controls use the same movement rules. Each activity has
// its own revision, so a turn in the sky never interrupts the pasture.
const fifthOutingRules = (() => {
  // Five columns. The top row has open pens at 0, 2 and 4.
  const pastures = [
    { cows: [21, 17, 23], troughs: [11, 13] },
    { cows: [6, 8, 22], troughs: [11, 13, 17] },
    { cows: [20, 22, 24], troughs: [10, 12, 14] },
    { cows: [20, 21, 22], troughs: [6, 13, 15, 17, 19] },
    { cows: [15, 17, 19], troughs: [11, 13], pens: [4, 0, 2] },
    { cows: [9, 21, 18], troughs: [8, 16], pens: [0, 2, 4] },
    { cows: [6, 23, 20], troughs: [13, 15, 17], pens: [2, 0, 4] },
    { cows: [22, 23, 14], troughs: [10, 11, 18], pens: [0, 4, 2] },
    { cows: [10, 14, 22], troughs: [8, 16, 17], pens: [4, 0, 2] },
    { cows: [21, 7, 20], troughs: [10, 12, 14, 18], pens: [2, 4, 0] },
    { cows: [15, 18, 24], troughs: [11, 12, 16, 19], pens: [4, 2, 0] },
    { cows: [24, 23, 22], troughs: [6, 11, 14, 16, 17], pens: [0, 2, 4] },
  ]
  const flights = [
    { fruit: [4, 0, 2], wind: 0 },
    { fruit: [2, 3, 0], wind: 1 },
    { fruit: [4, 1, 3], wind: -1 },
    { fruit: [4, 0, 2], winds: [1, 1, -1, 0, -1] },
    { fruit: [3, 2, 0], winds: [-1, -1, 1, 1, 0] },
    { fruit: [1, 3, 4], winds: [1, -1, 1, -1, 1] },
    { fruit: [4, 3, 0], winds: [-1, 0, 1, 0, -1], storm: [1] },
    { fruit: [4, 2, 1], winds: [0, 1, 1, -1, 1], storm: [0, 3] },
    { fruit: [0, 1, 2], winds: [1, -1, 0, -1, 1], storm: [0, 2] },
    { fruit: [2, 4, 0], winds: [1, 1, -1, -1, 1], storm: [0, 1, 4] },
    { fruit: [3, 0, 2], winds: [-1, 1, 1, -1, -1], storm: [2, 3, 4] },
    { fruit: [0, 2, 4], winds: [-1, 0, 1, 1, 0], storm: [0, 1, 4] },
  ]

  const stages = pastures.length
  const prizes = { herd: 'cowHedge', sky: 'fishKite' }
  const pars = {
    herd: [8, 9, 14, 15, 14, 13, 15, 13, 17, 13, 17, 18],
    sky: [18, 17, 15, 17, 15, 15, 17, 16, 15, 17, 16, 17],
  }

  function par(kind, round) {
    return pars[kind][(round - 1) % pars[kind].length]
  }

  // Every opportunity repeats. Missing the bright band still lands the
  // catch. A pal can return to an aligned target at any time.
  function rhythm(state, now) {
    const stage = (state.round - 1) % pastures.length
    const swing = 2000 - Math.floor(stage / 4) * 200
    const phase = Math.max(0, now - (state.beatAt || 0)) / swing
    const position = Math.abs((phase + 1) % 2 - 1)
    return { position, perfect: Math.abs(position - .5) <= .17 }
  }

  function begin(kind, round = 1, revision = 0, records = []) {
    const state = { round, revision, turns: 0, records, perfect: 0, assists: 0 }
    if (kind === 'herd') {
      const pasture = pastures[(round - 1) % pastures.length]
      return { ...state, ...pasture }
    }

    const flight = flights[(round - 1) % flights.length]
    const wind = flight.winds?.[2] ?? flight.wind
    return { ...state, ...flight, wind, balloon: 2, train: 1, cargo: null }
  }

  function progress(state) {
    if (state.cows) return state.cows.filter(cell => cell < 5).length
    return state.fruit.filter(column => column === null).length
  }

  function herd(state, { action, cow }, id) {
    const cows = [...state.cows]
    if (action === 'hold') {
      if (!state.pens || !Number.isInteger(cow) || !(cows[cow] >= 5)) return null
      return { ...state, held: state.held === cow ? null : cow, roper: id }
    }

    if (action === 'rope') {
      if (!Number.isInteger(cow) || cow < 0 || cow > 2 || cows[cow] < 5) return null
      const pen = cows[cow] % 5
      if (state.pens && state.pens[cow] !== pen) return null
      if (pen === 1 || pen === 3) return null
      for (let cell = pen; cell < cows[cow]; cell += 5) {
        if (cows.includes(cell) || state.troughs.includes(cell)) return null
      }

      cows[cow] = pen
      return { ...state, cows, held: state.held === cow ? null : state.held, roper: id }
    }

    const delta = { up: -5, down: 5, left: -1, right: 1 }[action]
    if (!Number.isInteger(delta)) return null

    // Move the front cow first so the others can follow into a vacated cell.
    const order = [0, 1, 2].sort((a, b) => (cows[b] - cows[a]) * delta)
    let moved = false
    for (const index of order) {
      const from = cows[index]
      if (from < 5 || index === state.held) continue
      if (delta === -1 && from % 5 === 0) continue
      if (delta === 1 && from % 5 === 4) continue

      const to = from + delta
      if (to < 5 || to >= 25 || state.troughs.includes(to) || cows.includes(to)) continue
      cows[index] = to
      moved = true
    }

    return moved ? { ...state, cows, rider: id } : null
  }

  function drift(state, column, reverse = state.reverse) {
    if (!state.winds) return state.wind
    return state.winds[column] * (reverse ? -1 : 1)
  }

  function aligned(state) {
    return state.cargo != null && !state.storm?.includes(state.balloon) &&
      state.balloon + state.wind === state.train + state.cargo
  }

  function sky(state, { action }, id) {
    const { balloon, train, cargo, fruit, wind } = state
    if (action === 'left' || action === 'right') {
      const to = balloon + (action === 'left' ? -1 : 1)
      if (to < 0 || to > 4) return null
      return { ...state, balloon: to, wind: drift(state, to), pilot: id }
    }

    if (action === 'reverse' && state.winds) {
      return { ...state, reverse: !state.reverse, wind: -wind, crew: id }
    }

    if (action === 'rollLeft' && train > 0) return { ...state, train: train - 1, crew: id }
    if (action === 'rollRight' && train < 2) return { ...state, train: train + 1, crew: id }

    if (action === 'catch' && cargo === null && fruit.includes(balloon)) {
      return { ...state, cargo: fruit.indexOf(balloon), pilot: id }
    }

    // Each fruit has its own basket. Wind displaces the falling cargo by a
    // lane, so the ground crew can compensate without moving the balloon.
    if (action === 'drop' && aligned(state)) {
      const remaining = [...fruit]
      remaining[cargo] = null
      const next = { ...state, fruit: remaining, cargo: null, crew: id }
      if (state.winds) {
        // The front advances after each delivery. Choose an order that
        // leaves a clear lane for the next load.
        next.winds = [...state.winds.slice(1), state.winds[0]]
        next.wind = drift(next, balloon)
      }
      return next
    }

    return null
  }

  function completeTrail(records) {
    // Crews from older saves may have started earning stars mid-trail.
    return records?.filter(Boolean).length === stages
  }

  function retryStage(records) {
    if (!completeTrail(records)) return 0
    return records.findIndex(stars => stars < 3) + 1
  }

  function turn(state, kind, move, id) {
    if (typeof move.action !== 'string') return null
    if (progress(state) === 3) {
      if (move.action === 'next') return begin(kind, state.round + 1, state.revision + 1, state.records)
      if (move.action !== 'retry') return null

      const stage = retryStage(state.records)
      if (!stage) return null
      const ahead = (stage - state.round % stages + stages) % stages
      return begin(kind, state.round + (ahead || stages), state.revision + 1, state.records)
    }

    const next = kind === 'herd' ? herd(state, move, id) : sky(state, move, id)
    if (!next) return null
    next.turns++
    next.revision++
    return next
  }

  return { begin, progress, turn, drift, aligned, rhythm, par, stages, prizes, completeTrail, retryStage }
})()

if (typeof module !== 'undefined') module.exports = fifthOutingRules
