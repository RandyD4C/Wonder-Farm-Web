// The browser and the save verifier both use the completed show ledger.
// Each kite records a technique, and its position identifies the host.
const farmMastery = (() => {
  const abilities = ['plan', 'infusion', 'courier']
  function stats(beforeAward = null) {
    const history = P.events?.kites ?? []
    const kites = beforeAward == null ? history : history.slice(0, -1)
    const styles = new Set(kites)
    const stamps = new Set(kites.map((style, i) => i % 4 * 3 + style + 1))
    const [a, b] = P.events?.servings ?? [0, 0]
    const pantry = a - Number(beforeAward?.orchard === false), fresh = b - Number(beforeAward?.orchard === true)
    const stars = a + 2 * b + (P.events?.pantryMatches ?? 0) + (P.events?.adaptations ?? 0) - (beforeAward?.stars ?? 0)
    const count = kites.length
    const earned = []
    if (count >= 8) {
      earned.push('plan')
      if (stars >= 2 && styles.size === 3) earned.push('infusion')
      if (stars >= 6 && pantry && fresh && stamps.size >= 5) earned.push('courier')
    }
    const variety = Math.min(pantry, fresh)
    const slots = variety >= 4 && stars >= 20 && stamps.size === 12 ? 3 :
      variety >= 2 && stars >= 10 && stamps.size >= 8 ? 2 : 1
    return { count, stamps, styles, stars, pantry, fresh, earned, slots }
  }
  function valid(skills) {
    const { earned, slots } = stats()
    return Array.isArray(skills) && skills.length <= slots && new Set(skills).size === skills.length &&
      skills.every(skill => earned.includes(skill))
  }
  const active = skill => P.events?.run?.skills?.includes(skill) ?? false

  // A topping joins its two notes in either direction.
  const notes = ['fresh', 'tart', 'rich', 'floral']
  const toppings = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]
    .map(pair => pair.map(i => notes[i]))
  function request(run = islandShows.progress()) {
    if (!run?.sponsored || run.turn < 8 || !run.picked || run.style != null) return null
    // Existing saves partway through a show have no first-pick sample.
    const sample = run.turn + (run.sample ?? 0)
    // Rotate between a route ingredient and a flavor worth growing or
    // bringing from storage. Different hosts get each kind of request.
    const picked = run.picks.map(chefMenu.note)
    const outside = notes.filter(n => !picked.includes(n))
    const options = run.turn % 3 === 1 || !outside.length ? picked.slice(1) : outside
    const fruit = options[sample % options.length]
    const goal = notes.filter(n => n !== fruit)[Math.floor(sample / 3) % 3]
    // Keep every link between the three non-target notes. A three-step
    // path may need any one of them in the middle, depending on the base.
    const endings = toppings.map((_, i) => i).filter(i => toppings[i].includes(goal))
    const absent = endings[Math.floor(sample / 9) % endings.length]
    return { fruit, goal, absent, variation: Math.floor(sample / 27) }
  }
  function follow(request, from, steps) {
    const used = new Set()
    for (const i of steps) {
      if (!Number.isInteger(i) || i === request.absent || used.has(i) || !toppings[i]?.includes(from)) return null
      used.add(i)
      from = toppings[i].find(n => n !== from)
    }
    return from
  }
  // Keep the first move and enumerate the two or three moves still open.
  // Don't offer a request solved by just adding a tile to the old answer.
  function change(order, start, first, orchard) {
    const current = follow(order, start, [first])
    if (!current || (orchard && start !== order.fruit)) return null
    const last = P.events?.lastGuest
    const paths = []
    function visit(note, used, left) {
      toppings.forEach((pair, i) => {
        if (used.includes(i) || !pair.includes(note)) return
        const next = pair.find(n => n !== note)
        if (left > 1) return visit(next, [...used, i], left - 1)
        // After a round trip, the guest can ask for the original finish
        // via a different route, but never another return to the start.
        if (next === (last?.loop ? start : order.goal)) return
        const shortcut = note === order.goal && !used.includes(order.absent)
        paths.push({ goal: next, steps: [...used, i], shortcut })
      })
    }
    visit(current, [first], orchard ? 2 : 3)
    // Avoid the last accepted request even if the guest would ask
    // to skip the topping they previously wanted. Try the other kind
    // of request when a short Orchard route leaves just one choice.
    const avoid = order.variation % 2 === 1
    for (const skip of [avoid, !avoid]) {
      const choices = []
      for (const goal of notes) {
        for (let i = 0; i < toppings.length; i++) {
          if (i === first || i === last?.topping || (skip && i === order.absent)) continue
          const fits = paths.filter(p => p.goal === goal && p.steps.includes(i) !== skip)
          if (fits.length && !fits.some(p => p.shortcut)) choices.push(skip ? { goal, absent: i } : { goal, required: i })
        }
      }
      if (choices.length) return choices[(order.variation + first) % choices.length]
    }
  }
  // Either serving can match the guest's preferred starting flavor.
  // Pantry can also start elsewhere and still earn a star.
  function points(order, from, adapt = false) {
    return (from === order.fruit ? 2 : 1) + Number(adapt)
  }
  function judge(items, plate) {
    const run = islandShows.progress()
    const order = request(run)
    if (!order || !Array.isArray(plate.steps) || ![0, 1, 2].includes(plate.lead)) return null
    const orchard = plate.lead === 2
    const adapt = plate.adapt === true
    if (orchard !== (items.length === 3) || plate.steps.length !== (orchard ? 2 : 3) + Number(adapt)) return null
    const from = chefMenu.note(items[plate.lead])
    if (orchard && from !== order.fruit) return null
    if (adapt) {
      const guest = change(order, from, plate.steps[0], orchard)
      if (!guest || (guest.required != null && !plate.steps.includes(guest.required)) ||
          follow(guest, from, plate.steps) !== guest.goal) return null
      return { orchard, stars: points(order, from, true), adapt: true,
        guest: { topping: guest.required ?? guest.absent, loop: from === guest.goal } }
    }
    if (follow(order, from, plate.steps) !== order.goal) return null
    const result = { orchard, stars: points(order, from) }
    if (run.theme) result.keep = plate.lead
    return result
  }
  return { abilities, stats, valid, active, toppings, request, follow, change, points, judge }
})()
