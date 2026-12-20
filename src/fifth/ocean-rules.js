// Compact charts keep a voyage save independent of the illustrated scenery.
// B / M are the boat and manta, G / S their gold and sea-green moorings.
// # is rock, + is a shallow coral bed and o is a pearl for the boat.
const fifthOcean = (() => {
  const width = 9
  const height = 6
  const directions = ['up', 'right', 'down', 'left']
  const turns = '^>v<'
  const chapters = [
    // Pearl Cay
    [
      [
        '..#...S..',
        '...+.....',
        'B...G....',
        '.+.....#.',
        'o.#......',
        '#....M.#.',
      ],
      [
        '#...#....',
        '..+...#..',
        'M.#..S.#.',
        '.G..+....',
        '.#.o..#..',
        '.B.#....#',
      ],
      [
        '..B.#....',
        '.##...+#.',
        '....#..S.',
        '.+..+.#..',
        '.G.#o..#.',
        'M....+...',
      ],
      [
        '.#..M.o#.',
        '...##....',
        '.#...+#G.',
        '..+.#....',
        '...#S.#..',
        '.B...+...',
      ],
    ],
    // Sun Ruins · jets redirect the boat
    [
      [
        '....##...',
        '.#..S..+.',
        'B...v..#.',
        '...o#....',
        '.#..>G..#',
        '....M....',
      ],
      [
        '..M...#..',
        '#...+..o#',
        '..#..v..G',
        'B.>....^.',
        '.#.....#.',
        '...S#...+',
      ],
      [
        '..v...#.M',
        '+...#.S..',
        '...#..v..',
        '.#G>.o..#',
        '.B...+#..',
        '...#...^.',
      ],
      [
        'M....vG.#',
        '...#..#..',
        '.#.^...+S',
        '#...+...<',
        '..#...#o.',
        '.B..>...#',
      ],
    ],
    // Star Isle · s raises g
    [
      [
        '...#G..M.',
        '..s#..#..',
        '..Sg....#',
        '.#.#o..+.',
        '.B.#..#..',
        '...#.....',
      ],
      [
        '..#....#.',
        '.B#.#G...',
        '...g..s.S',
        '##.#.##g#',
        'o...#....',
        '.M..#..+.',
      ],
      [
        '...#.oM..',
        '.#.#.##..',
        '...g..G+.',
        '#.##.##.#',
        'B..gS..s.',
        '...#..#..',
      ],
      [
        'M..g....#',
        '.+.##.#..',
        '...#..v..',
        '.#.+G...#',
        '...g..#.o',
        '.B.#..S.s',
      ],
    ],
    // Guardian’s Reach · x and y alternate
    [
      [
        '..#...M..',
        '..x.#.yG.',
        'B...+..#.',
        '..y..x...',
        '.#...#..+',
        '.S.#..o..',
      ],
      [
        'M..x.#...',
        '.#o#...y.',
        '...g..#G.',
        '...#+...s',
        '..y#..x..',
        '.B...#..S',
      ],
      [
        '..x#..M..',
        '...#..#.y',
        'B..g.v...',
        '.#.#.xG.s',
        '..y#..>#.',
        '.S.#..^o.',
      ],
    ],
  ]
  const length = chapters.reduce((sum, chapter) => sum + chapter.length, 0)
  const bonusGoal = 10

  function chart(island, bay, level) {
    let rows = chapters[island][bay]
    if ((level - 1) % 2) {
      rows = rows.map(row => [...row].reverse().join('').replace(/[<>]/g, jet => jet === '>' ? '<' : '>'))
    }

    if ((level - 1) % 4 >= 2) {
      rows = [...rows].reverse().map(row => row.replace(/[v^]/g, jet => jet === 'v' ? '^' : 'v'))
    }

    const tiles = rows.join('')
    return {
      tiles,
      gold: tiles.indexOf('G'),
      green: tiles.indexOf('S'),
      pearl: tiles.indexOf('o'),
      boat: tiles.indexOf('B'),
      ray: tiles.indexOf('M'),
    }
  }

  function nextCell(from, direction) {
    switch (direction) {
      case 'up': return from >= width ? from - width : -1
      case 'right': return from % width === width - 1 ? -1 : from + 1
      case 'down': return from < width * (height - 1) ? from + width : -1
      case 'left': return from % width === 0 ? -1 : from - 1
      default: return -1
    }
  }

  // A manta on the shell opens every arch. In the final chapter the
  // guardian raises a different set of tentacles after each boat glide.
  function barred(tile, board, state) {
    if (tile === 'g') return board.tiles[state.ray] !== 's'
    if (tile === 'x') return !state.tide
    if (tile === 'y') return state.tide
    return tile === '#' || tile === '+'
  }

  function course(board, state, role, direction, power = false) {
    const { tiles } = board
    if (role === 'ray') {
      let to = nextCell(state.ray, direction)
      if (power) {
        if (tiles[to] !== '#') return []
        to = nextCell(to, direction)
      }

      return to < 0 || to === state.boat || tiles[to] === '#' ? [] : [to]
    }

    if (role !== 'boat') return []
    const path = []
    let cell = state.boat
    while (true) {
      const next = nextCell(cell, direction)
      if (next < 0 || next === state.ray || barred(tiles[next], board, state)) return path
      // A circular jet stream has no landing spot.
      if (next === state.boat || path.includes(next)) return []
      path.push(next)
      if (power) return path
      const jet = turns.indexOf(tiles[next])
      if (jet !== -1) direction = directions[jet]
      cell = next
    }
  }

  function docked(board, state) {
    return state.boat === board.gold && state.ray === board.green
  }

  function glide(board, state, role, direction, power = false) {
    const captain = role === 'boat'
    const talent = captain ? 'anchor' : 'leap'
    if (power && !state[talent]) return null

    const path = course(board, state, role, direction, power)
    if (!path.length) return null
    if (power && captain && course(board, state, role, direction).length === 1) return null

    const next = { ...state, [role]: path.at(-1) }
    if (power) next[talent] = false
    if (captain) {
      next.tide = !state.tide
      if (next.boat === board.pearl) next.pearl = true
    }

    return next
  }

  function passageOptions(ship) {
    if (ship.bay + 1 < chapters[ship.island].length) return [ship.island]
    if (ship.relics.length === 3) return [3]
    return [1, 2].filter(island => !ship.relics.includes(island))
  }

  // A requested hint searches only this bay and preserves both single-use
  // abilities. The player sees one move, never an autoplaying solution.
  function route(board, position, seekPearl = false) {
    const queue = [{ position }]
    const seen = new Set([stateKey(position)])

    function stateKey(state) {
      const pair = state.boat * width * height + state.ray
      return pair * 4 + Number(state.tide) * 2 + Number(seekPearl && state.pearl)
    }

    for (let index = 0; index < queue.length; index++) {
      const step = queue[index]
      const state = step.position

      if (docked(board, state)) {
        if (seekPearl && !state.pearl) continue
        const path = []
        for (let node = step; node.previous; node = node.previous) path.push(node.move)
        return path.reverse()
      }

      for (const role of ['boat', 'ray']) {
        for (const direction of directions) {
          const next = glide(board, state, role, direction)
          if (!next) continue
          const key = stateKey(next)
          if (seen.has(key)) continue

          seen.add(key)
          const move = { role, direction, to: next[role] }
          queue.push({ position: next, previous: step, move })
        }
      }
    }

    return []
  }

  // The signal travels in both directions. The server stamps the start and
  // checks the response. Missing a note slows the next attempt at that note.
  function signal(ship) {
    const { island, bay, answered, missed, calledAt } = ship
    const beats = island === 3 ? 2 + bay : 1 + Number(bay === 3)
    const delay = 1100 + (island * 3 + bay + answered * 2) % 5 * 245
    const window = 2550 - island * 260 + Math.min(missed, 3) * 800
    const sender = answered % 2 ? 'ray' : 'boat'
    const receiver = sender === 'boat' ? 'ray' : 'boat'
    const opens = (calledAt ?? 0) + delay
    return { beats, sender, receiver, opens, closes: opens + window }
  }

  return {
    width, height, length, bonusGoal, directions, turns, chart, course, barred, docked, glide,
    passageOptions, signal, route,
    bays: island => chapters[island].length,
  }
})()

if (typeof module !== 'undefined') module.exports = fifthOcean
