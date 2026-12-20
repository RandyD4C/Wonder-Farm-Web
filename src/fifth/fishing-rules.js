// Survey, strike and landing share a 5 × 4 cutaway of the water. The boat
// owns the column and the line owns the depth. Only a completed fight run
// crosses the network, so neither player needs a fast connection to steer.
const fifthFishingRules = (() => {
  const columns = 5
  const rows = 4
  const tickMs = 50
  const waters = [
    { hooks: 1, swimMs: 3700, waves: 2, gates: 6, ticks: 48 },
    { hooks: 2, swimMs: 3300, waves: 3, gates: 7, ticks: 44 },
    { hooks: 2, swimMs: 2900, waves: 4, gates: 8, ticks: 40 },
    { hooks: 3, swimMs: 2500, waves: 5, gates: 9, ticks: 37 },
  ]

  // Early voyages kept first catches in the album and only the most recent
  // weight on the boat. Bring both records onto the new chart.
  function records(game) {
    const trip = game.fishing
    if (trip?.records) return trip.records
    const best = {}
    for (const entry of game.album) {
      if (entry.fish != null) best[entry.fish] = entry.weight
    }

    if (trip?.weight) best[trip.fish] = Math.max(best[trip.fish] || 0, trip.weight)
    return best
  }

  function cell(trip) {
    return trip.lane + columns * trip.depth
  }

  function distance(a, b) {
    return Math.abs(a % columns - b % columns) + Math.abs(Math.floor(a / columns) - Math.floor(b / columns))
  }

  function candidates(readings) {
    const remaining = []
    for (let i = 0; i < columns * rows; i++) {
      if (readings.every(ping => distance(i, ping.cell) === ping.distance)) remaining.push(i)
    }

    return remaining
  }

  // Each strike begins a new swimming pattern. Both screens see the same
  // path, even if one player joins halfway through the chase.
  function swim(trip, now) {
    const { swimMs } = waters[trip.fish]
    const elapsed = Math.max(0, now - trip.since) / swimMs
    const beat = Math.floor(elapsed)
    const fraction = elapsed - beat
    const step = [7, 3, 9, 13][trip.fish]
    const stride = trip.seed % 2 ? step : columns * rows - step
    function spot(index) {
      return (trip.start + (index + 1) * stride) % (columns * rows)
    }

    const target = spot(beat)
    const ready = fraction >= 0.22 && target === cell(trip)
    return { target, next: spot(beat + 1), previous: spot(beat - 1), fraction, ready }
  }

  function wave(trip) {
    const { gates, ticks } = waters[trip.fish]
    const lanes = []
    const currents = []
    let lane = 2
    let seed = trip.seed + 877 * trip.leg
    for (let i = 0; i < gates; i++) {
      seed = (seed * 48271) % 2147483647
      const reach = trip.fish === 0 ? 1 : trip.fish === 3 ? 3 : 2
      const step = (seed % reach) + 1
      const direction = seed % 7 < 3 ? -1 : 1
      lane = Math.max(0, Math.min(4, lane + step * direction))
      if (lane === (lanes.at(-1) ?? 2)) lane -= direction
      lanes.push(lane)
      const crosswind = trip.fish >= 2 && i % 2 === 1 && i < gates - 1
      currents.push(crosswind ? (lane < 2 ? 1 : -1) : 0)
    }

    return {
      ticks, lanes, currents, duration: ticks * gates,
      // Finishing a station helps the other player recover from a miss.
      required: gates - (trip.cleared.rod ? 2 : 1),
      aim: 0.12 + trip.fish * 0.008 + (trip.cleared.helm ? 0.055 : 0),
      drift: (trip.seed % 31) / 5 + trip.leg * 0.81,
      speed: 0.067 + trip.fish * 0.012,
    }
  }

  // Replaying the same small input tape gives the server and the live HUD
  // identical results regardless of rendering speed or device frame rate.
  function run(wave, role, inputs, until = wave.duration) {
    const helm = role === 'helm'
    const tick = Math.min(wave.duration, until)
    let lane = 2
    let tension = 0.5
    let target = 0.5
    let held = false
    let hit = 0
    let cursor = 0
    let passed = false

    for (let i = 0; i < tick; i++) {
      if (inputs[cursor]?.[0] === i) {
        const value = inputs[cursor++][1]
        if (helm) lane = Math.max(0, Math.min(4, lane + value))
        else held = value === 1
      }

      if (helm) {
        if ((i + 1) % wave.ticks !== 0) continue
        const gate = Math.floor(i / wave.ticks)
        passed = lane === wave.lanes[gate]
        if (passed) hit++
        lane = Math.max(0, Math.min(4, lane + wave.currents[gate]))
      } else {
        const tide = i * wave.speed + wave.drift
        target = 0.5 + 0.22 * Math.sin(tide) + 0.08 * Math.sin(tide * 0.56)
        tension = Math.min(1, Math.max(0, tension + (held ? 0.025 : -0.019)))
        if (Math.abs(tension - target) <= wave.aim) hit++
      }
    }

    const needed = helm ? wave.required : Math.ceil(wave.duration * 0.48)
    return { tick, lane, tension, target, hit, passed, needed, done: tick === wave.duration, won: hit >= needed }
  }

  function validTape(wave, role, inputs) {
    if (!Array.isArray(inputs) || !inputs.length || inputs.length > 96) return false
    let previous = -1
    for (const event of inputs) {
      if (!Array.isArray(event) || event.length !== 2) return false
      const [tick, value] = event
      if (!Number.isInteger(tick) || tick <= previous || tick >= wave.duration) return false
      if (value !== 1 && value !== (role === 'helm' ? -1 : 0)) return false
      previous = tick
    }

    return true
  }

  // In the reef, a fish glides until it reaches a rock or the edge. A float
  // can be brushed in passing, but the fish has to stop inside the net.
  const reefs = [
    { start: 10, goal: 2, floats: [7], rocks: [19, 1] },
    { start: 0, goal: 3, floats: [9], rocks: [4, 7] },
    { start: 12, goal: 3, floats: [6, 2], rocks: [9, 1, 17] },
    { start: 6, goal: 10, floats: [12, 4], rocks: [2, 18, 7] },
    { start: 6, goal: 16, floats: [7, 3, 18], rocks: [17, 15, 2, 4] },
    { start: 3, goal: 18, floats: [0, 4, 8], rocks: [1, 19, 15, 6] },
    { start: 16, goal: 8, floats: [10, 2, 13, 11], rocks: [15, 1, 4, 7] },
    { start: 3, goal: 7, floats: [6, 10, 19, 2], rocks: [0, 4, 17, 8] },
  ]
  const directions = { left: -1, right: 1, up: -columns, down: columns }

  function reef(trip) {
    const index = trip.fish * 2 + (trip.seed + trip.leg) % 2
    const { start, goal, floats, rocks } = reefs[index]
    return { position: start, goal, floats, rocks }
  }

  function slide(board, direction) {
    const step = directions[direction]
    if (!Number.isInteger(step)) return null
    let position = board.position
    let floats = board.floats

    while (true) {
      const next = position + step
      if (next < 0 || next >= rows * columns || distance(position, next) !== 1 || board.rocks.includes(next)) break
      position = next
      if (floats.includes(position)) floats = floats.filter(value => value !== position)
    }

    if (position === board.position) return null
    return { ...board, floats, position }
  }

  function landed(board) {
    return board.position === board.goal && board.floats.length === 0
  }

  // A hint works from the current position, including after an unexpected
  // partner move. Solve only on request and show just one direction.
  function hint(board) {
    const queue = [{ board }]
    const seen = new Set()
    for (const current of queue) {
      if (landed(current.board)) return current.first
      const key = current.board.position + ':' + current.board.floats.join(',')
      if (seen.has(key)) continue
      seen.add(key)

      for (const direction of Object.keys(directions)) {
        const next = slide(current.board, direction)
        if (next) queue.push({ board: next, first: current.first || direction })
      }
    }
  }

  return {
    columns, rows, waters, tickMs, records, cell, distance, candidates, swim,
    wave, run, validTape, reef, slide, landed, hint,
  }
})()

if (typeof module !== 'undefined') module.exports = fifthFishingRules
