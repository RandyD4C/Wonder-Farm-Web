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

  const chefTip = 3600
  const gap = ([a, b]) => Math.abs(sweetness(a.n) - sweetness(b.n))
  const same = (a, b) => a.n === b.n && (a.region ?? 0) === (b.region ?? 0)
  function meets(items, goal) {
    if (!goal || items.length !== 2) return false
    return goal.gap != null ? gap(items) === goal.gap : items.some(q => same(q, goal))
  }

  // A pair that covers two different notes has exactly one possible
  // finish for the third. Two techniques therefore require different fruit.
  function challenges(order) {
    const { turn, host, guest, picks } = order
    if (host == null || turn < 8 || !picks) return null
    const notes = request(order), goals = [null, null, null]
    const listed = q => picks.some(p => same(q, p))
    // Rotate the score rule independently of the four hosts. If it doesn't
    // work on this menu, feature a different ingredient on each technique.
    const desiredGap = 2 - turn % 3
    // Prefer local answers. A single-host show allows a second origin if
    // the picking list already covers every local answer for one technique.
    const origins = guest != null ? [guest] : new Set([host, ...fruit.keys()])
    let count = 0
    for (const region of origins) {
      const recipes = [[], [], []]
      for (let a = 0; a < 5; a++) {
        for (let b = host === region ? a + 1 : 0; b < 5; b++) {
          const items = [{ n: a, region: host }, { n: b, region }]
          const remaining = notes.filter(flavor => !items.some(q => note(q) === flavor))
          if (remaining.length !== 1) continue
          const slot = finishes.indexOf(remaining[0])
          if (slot !== -1) recipes[slot].push(items)
        }
      }
      for (let i = 0; i < 3; i++) {
        const slot = (turn + i) % 3
        if (goals[slot]) continue
        const dishes = recipes[slot]
        const visiting = guest == null && region !== host
        const matches = dishes.filter(pair => gap(pair) === desiredGap)
        if (!visiting && !goals.some(g => g?.gap != null) &&
            matches.length && !matches.some(pair => pair.every(listed))) {
          goals[slot] = { gap: desiredGap }
        } else {
          const featured = dishes.flat().filter(q => !listed(q) && (!visiting || q.region === region) &&
            !goals.some(g => g && same(g, q)))
          if (!featured.length) continue
          goals[slot] = featured[(turn + i) % featured.length]
        }
        if (++count === 2) return goals
      }
    }
    return null
  }

  function taste(items, style, order, goals = challenges(order)) {
    const notes = request(order)
    const present = [...items.map(note), finish(style)]
    // A mastered cook can keep the chosen technique (and its kite partner)
    // while infusing the one note that two distinct ingredients lack.
    if (order.infusion && items.length === 2) {
      const missing = notes.filter(n => !items.some(q => note(q) === n))
      if (missing.length === 1) present[2] = missing[0]
    }
    const total = items.reduce((sum, q) => sum + sweetness(q.n), style)
    const sweet = items.length === 2 && total === order.target
    const paired = notes.every(n => present.includes(n))
    const missing = [order.host, order.guest].find(r => r != null && !items.some(q => (q.region ?? 0) === r))
    const [pairTip, fullTip] = order.host == null ? [300, 500] : [1200, 2400]
    const chef = paired && missing == null && meets(items, goals?.[style + 1])
    const tip = chef ? chefTip : paired ? (sweet ? fullTip : pairTip) : sweet ? 100 : 0
    const value = tip && missing == null ? items[0].v + items[1].v + tip : null
    return { notes, present, total, sweet, paired, missing, pairTip, fullTip, tip, value, chef }
  }
  return { note, finish, sweetness, request, taste, challenges, chefTip }
})()
