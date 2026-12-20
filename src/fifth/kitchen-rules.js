// A sorting network gives every ingredient a route to every stove. Each switch
// crosses two neighbouring belts. Rows are numbered from the top.
const fifthKitchenRules = (() => {
  const courses = [
    { lanes: 2, trays: 2, minFlips: 1, swing: 2400, zone: .22, beats: 1 },
    { lanes: 3, trays: 3, minFlips: 1, swing: 2200, zone: .19, beats: 1 },
    { lanes: 4, trays: 3, minFlips: 2, swing: 2000, zone: .16, beats: 1 },
    { lanes: 4, trays: 4, minFlips: 3, swing: 1850, zone: .15, beats: 2 },
  ]
  const trays = courses.reduce((sum, course) => sum + course.trays, 0)
  const beats = courses.reduce((sum, course) => sum + course.trays * course.lanes * course.beats, 0)
  const goals = { tidy: Math.ceil(trays * .75), gold: Math.ceil(beats / 2), handoffs: trays }
  const switches = {
    2: [{ column: 0, row: 0 }],
    3: [{ column: 0, row: 0 }, { column: 1, row: 1 }, { column: 2, row: 0 }],
    4: [
      { column: 0, row: 0 }, { column: 0, row: 2 }, { column: 1, row: 1 },
      { column: 2, row: 0 }, { column: 2, row: 2 }, { column: 3, row: 1 },
    ],
  }

  function route(input, mask) {
    const output = input.slice()
    for (const [i, gate] of switches[input.length].entries()) {
      if (!(mask & (1 << i))) continue
      const row = gate.row
      const top = output[row]
      output[row] = output[row + 1]
      output[row + 1] = top
    }

    return output
  }

  function matched(prep, mask = prep.mask) {
    return route(prep.input, mask).filter((item, i) => item === prep.target[i]).length
  }

  // There are at most 64 switch patterns. The shortest solution sets the
  // clean-route bonus and can reveal one nudge without solving the whole tray.
  function solution(prep) {
    const gates = switches[prep.input.length]
    let best
    for (let mask = 0; mask < 2 ** gates.length; mask++) {
      if (matched(prep, mask) !== prep.input.length) continue
      const moves = []
      for (let i = 0; i < gates.length; i++) {
        if ((mask ^ prep.mask) & (1 << i)) moves.push(i)
      }

      if (!best || moves.length < best.length) best = moves
    }

    return best
  }

  // A pre-upgrade order has already spent its crop. Once prep has begun,
  // keep its original three plates so the cooks can finish what they started.
  function reserved(order) {
    return !!order?.plates && !order.finished && order.plates.every(plate => !plate.prepared)
  }

  function hot(order) {
    return order.pots.some(pot => !pot.done)
  }

  // Time is measured from each pot's last successful action. A missed beat
  // comes back around, even after the whole crew logs off for the night.
  function gauge(order, pot, now) {
    const { swing, zone } = courses[order.course]
    const elapsed = Math.max(0, now - pot.at)
    const step = (elapsed / swing) % 2
    const marker = 1 - Math.abs(1 - step)
    const center = pot.beat ? 1 - pot.center : pot.center
    const width = zone + (order.perk === 'steady' ? .05 : 0) + pot.misses * .05
    const gold = order.clean ? .105 : .065
    const distance = Math.abs(marker - center)
    const perfect = !pot.misses && distance <= gold
    const assisted = pot.misses >= 2
    return { marker, center, width, gold, perfect, assisted, hit: assisted || distance <= width }
  }

  return { courses, goals, switches, route, matched, solution, reserved, hot, gauge }
})()

if (typeof module !== 'undefined') module.exports = fifthKitchenRules
