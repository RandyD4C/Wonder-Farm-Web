// Each ingredient contributes one note. Chilling, mixing with lime and
// glazing each bring a different third note to the same pair of fruit.
const chefMenu = (() => {
  const fresh = 'fresh', tart = 'tart', rich = 'rich', floral = 'floral'
  const fruit = [
    [fresh, tart, rich, floral, floral, tart],
    [tart, rich, fresh, floral, rich, fresh],
    [fresh, tart, rich, tart, floral, floral],
    [fresh, floral, tart, rich, floral, fresh],
  ]
  const finishes = [fresh, tart, rich]
  const menus = [
    [fresh, floral, rich],
    [fresh, tart, floral],
    [tart, floral, rich],
    [fresh, tart, rich],
  ]
  const note = q => fruit[q.region ?? 0][q.n]
  const finish = style => finishes[style + 1]
  const sweetness = n => 1 + n % 3

  // A local order must have a perfect dish on Windbell alone. Guest
  // shows must have one using only ordinary fruit from the two islands.
  function canPrepare(menu, { target, host = 0, guest }) {
    for (let a = 0; a < 5; a++) {
      for (let b = 0; b < 5; b++) {
        const extra = finish(target - sweetness(a) - sweetness(b))
        if (!extra) continue
        const notes = [fruit[host][a], fruit[guest ?? host][b], extra]
        if (menu.every(n => notes.includes(n))) return true
      }
    }
    return false
  }
  function request(order) {
    // Rotate the house preference every two orders. Each show host
    // starts at a different menu and advances on the next circuit.
    const { turn, host } = order
    const start = host == null ? Math.floor(turn / 2) : Math.floor(turn / 4) + menus.length - host
    for (let i = 0; i < menus.length; i++) {
      const menu = menus[(start + i) % menus.length]
      if (canPrepare(menu, order)) return menu
    }
  }

  function taste(items, style, order) {
    const notes = request(order)
    const present = [...items.map(note), finish(style)]
    const total = items.reduce((sum, q) => sum + sweetness(q.n), style)
    const sweet = items.length === 2 && total === order.target
    const paired = notes.every(n => present.includes(n))
    const missing = [order.host, order.guest].find(r => r != null && !items.some(q => (q.region ?? 0) === r))
    const [pairTip, fullTip] = order.host == null ? [300, 500] : [1200, 2400]
    const tip = paired ? (sweet ? fullTip : pairTip) : sweet ? 100 : 0
    const value = tip && missing == null ? items[0].v + items[1].v + tip : null
    return { notes, present, total, sweet, paired, missing, pairTip, fullTip, tip, value }
  }
  return { note, finish, sweetness, request, taste }
})()
