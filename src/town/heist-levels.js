// Only the job and level choose the layout. No clock, account or global random state.
const heistLevels = (() => {
  const { at } = heistGrid
  function dice(level, salt) {
    let seed = Math.imul(level, 0x9e3779b1) ^ Math.floor(level / 4294967296) ^ salt
    return (lo, hi) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return lo + Math.floor(seed * (hi - lo + 1) / 4294967296)
    }
  }

  function bakery(level) {
    const roll = dice(level, 37)
    const spread = Math.min(2, level - 1)
    const gate = 5 + roll(-spread, spread)
    const upper = level % 2 === 1
    const exit = at(roll(level < 3 ? 2 : 1, 2), 5 + roll(-spread, spread))
    const plateY = upper ? 2 : 8
    const offAisle = level >= 3 && Math.abs(gate - plateY) >= 3
    const plate = at(offAisle ? roll(1, 4) : exit.x, plateY)
    const milk = at(roll(level < 3 ? 10 : 9, 10), gate)
    const reach = Math.min(4, level - 1)
    const pie = at(roll(12, 12 + Math.min(1, spread)), Math.max(2, Math.min(8, gate + roll(-reach, reach))))
    const baker = at(milk.x, gate + (pie.y >= gate ? -1 : 1))
    const hide = [at(exit.x, upper ? 8 : 2), at(pie.x, pie.y < 5 ? 8 : 2)]
    const blocks = []
    // Reserve a path to the switch and milk. The last stretch may turn around a counter.
    for (const left of [true, false]) {
      const start = left ? 1 : 8, aisle = left ? exit.x : pie.x
      const count = 3 + Math.min(2, Math.floor(level / 4))
      for (let i = 0, placed = 0; i < 48 && placed < count; i++) {
        const w = roll(1, 3), h = w === 1 ? roll(1, 3) : 1
        const x = roll(start, start + 6 - w), y = roll(1, 10 - h)
        const across = column => column >= x && column < x + w
        const covers = row => row >= y && row < y + h
        if (across(aisle) || (covers(gate) && x <= milk.x)) continue
        if (left ? covers(plate.y) : across(milk.x) || covers(pie.y)) continue
        if (blocks.some(b => x <= b.x + b.w && b.x <= x + w && y <= b.y + b.h && b.y <= y + h)) continue
        blocks.push({ x, y, w, h })
        placed++
      }
    }
    return { level, gate, exit, plate, milk, pie, hide, dog: at(6, gate), baker, blocks }
  }

  function ranch(level) {
    const roll = dice(level, 83)
    const spread = Math.min(1, level - 1)
    const middle = 7 + roll(-spread, spread)
    const lanes = [roll(2, Math.min(middle - 4, 2 + spread)), middle, roll(Math.max(middle + 4, 12 - spread), 12)]
    const exit = at(7 + (level % 2 ? 1 : -1) * roll(spread, Math.min(2, level - 1)), 9)
    const plates = [2, 12].map(x => at(x + roll(-spread, spread), 8 + roll(-spread, spread)))
    const hide = [1, 13].map(x => at(x, 5 + roll(-spread, spread)))
    const patrols = [lanes[0], lanes[2]].map((x, i) => {
      const end = i ? 8 : 6
      return [at(x, 4), at(end, 4), at(end, 6), at(x, 6)]
    })
    const blocks = [{ x: 1, y: 1, w: 13, h: 2 }]
    // Troughs sit between the charge lanes, clear of patrol turns and the two switches.
    for (const side of [0, 1]) {
      const count = 1 + Number(level >= 4 && (level % 2 === side || level >= 10))
      for (let i = 0, placed = 0; i < 24 && placed < count; i++) {
        const x = roll(lanes[side] + 1, lanes[side + 1] - 2), y = roll(5 - spread, 5 + spread * 2)
        const plate = plates[side]
        if (plate.y === y && plate.x >= x && plate.x <= x + 1) continue
        // A detour on the first patrol leg would run straight at a nearby switch.
        if (plate.y === 7 && y === 4) continue
        if (patrols[side].some(p => p.y === y && p.x >= x && p.x <= x + 1)) continue
        if (blocks.some(b => Math.abs(b.y - y) <= 1 && Math.abs(b.x - x) <= 2)) continue
        blocks.push({ x, y, w: 2, h: 1 })
        placed++
      }
    }
    return { level, spawn: at(7, 8), exit, pens: lanes.map(x => at(x, 3)), plates, hide, blocks, patrols }
  }
  return { bakery, ranch }
})()
