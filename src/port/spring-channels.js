// One hex digit per tile. Bits are north, east, south and west.
// The same layouts run in solo play, friends' contributions and cloud replay.
const springChannels = (() => {
  const sources = [0, 3, 5, 12, 7, 10, 22, 12]
  const valid = id => Number.isInteger(id) && id >= 0 && id < sources.length
  const rotate = tile => ((tile << 1) & 15) | (tile >> 3)
  const tiles = board => Array.from(board, ch => parseInt(ch, 16))
  // Grow one connected network from the source, then scramble it. Save
  // the starting tiles once so every helper plays the owner's layout.
  function create(id, random) {
    const width = [3,3,4,4,4,5,5,5][id]
    const cells = Array(width * width).fill(0), edges = []
    for (let i = 0; i < cells.length; i++) {
      if (i % width < width - 1) edges.push([i, i + 1, 2, 8])
      if (i + width < cells.length) edges.push([i, i + width, 4, 1])
    }
    const used = new Set([sources[id]])
    while (used.size < cells.length) {
      const choices = edges.filter(([i, j]) => used.has(i) !== used.has(j))
      const [i, j, a, b] = choices[Math.floor(random() * choices.length)]
      cells[i] |= a
      cells[j] |= b
      used.add(i).add(j)
    }
    return cells.map((tile, i) => {
      for (let n = Math.floor(random() * 4); n > 0; n--) tile = rotate(tile)
      // At least one piece must need a turn, even on a tiny board.
      if (i === 0 && !(tile & 9)) tile = rotate(rotate(tile))
      return tile.toString(16)
    }).join('')
  }
  // Every board is a tree. Connected tiles use all available ends, so
  // full coverage also rules out leaks, off-board ends and disconnected loops.
  function flow(id, board) {
    const cells = tiles(board), width = Math.sqrt(cells.length)
    const wet = new Set([sources[id]])
    for (const i of wet) {
      const join = (bit, j, opposite) => {
        if ((cells[i] & bit) && (cells[j] & opposite)) wet.add(j)
      }
      join(1, i - width, 4)
      if (i % width !== width - 1) join(2, i + 1, 8)
      join(4, i + width, 1)
      if (i % width) join(8, i - 1, 2)
    }
    return wet
  }
  function legal(start, board) {
    if (!start || typeof board !== 'string' || board.length !== start.length || /[^1-9a-f]/.test(board)) return false
    const initial = tiles(start)
    return tiles(board).every((tile, i) => {
      for (let turn = 0; turn < 4; turn++) {
        if (tile === initial[i]) return true
        tile = rotate(tile)
      }
      return false
    })
  }
  const solved = (id, start, board) => valid(id) && legal(start, board) && flow(id, board).size === board.length
  return { sources, valid, create, tiles, rotate, legal, flow, solved }
})()
