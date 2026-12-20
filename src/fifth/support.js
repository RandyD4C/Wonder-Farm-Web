// Matching adjacent supplies powers a teammate's next turn. Empty spaces
// fill from above, so taking a small pair can join two larger groups.
const fifthSupport = (() => {
  const columns = 5
  const supplies = ['pumpkin', 'berry', 'iceLotus']

  function cluster(board, index) {
    if (!Number.isInteger(index) || !board[index]) return []
    const group = new Set([index])
    for (const cell of group) {
      const adjacent = [cell - columns, cell + columns]
      if (cell % columns !== 0) adjacent.push(cell - 1)
      if (cell % columns !== columns - 1) adjacent.push(cell + 1)
      for (const next of adjacent) {
        if (board[next] === board[index]) group.add(next)
      }
    }
    return [...group]
  }

  function refill(board, taken, pick) {
    const next = Array(15)
    for (let col = 0; col < columns; col++) {
      let bottom = next.length - columns + col
      for (let i = bottom; i >= 0; i -= columns) {
        if (!board[i] || taken.includes(i)) continue
        next[bottom] = board[i]
        bottom -= columns
      }
      for (; bottom >= 0; bottom -= columns) next[bottom] = pick(supplies)
    }
    if (!next.some((_, index) => cluster(next, index).length >= 2)) next[0] = next[1]
    return next
  }

  function power(item, count) {
    if (item === 'berry') return count * 3
    if (item === 'iceLotus') return Math.min(3, Math.floor(count / 3) + 1)
    return Math.min(4, Math.floor(count / 2))
  }

  return { cluster, refill, power }
})()

if (typeof module !== 'undefined') module.exports = fifthSupport
