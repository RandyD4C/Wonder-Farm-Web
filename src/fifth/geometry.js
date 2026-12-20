// World coordinates are the feet of each sprite. Only presence uses fractions.
const fifthGeometry = (() => {
  const width = 640
  const height = 416
  const lots = [
    { x: 320, y: 116 },
    { x: 208, y: 132 },
    { x: 432, y: 132 },
    { x: 117, y: 151 },
    { x: 523, y: 151 },
    { x: 104, y: 243 },
    { x: 536, y: 243 },
  ]
  const plots = Array.from({ length: 6 }, (_, i) => ({
    x: 168 + 40 * (i % 3),
    y: i < 3 ? 242 : 278,
  }))
  const pond = { x: 460, y: 274 }
  const camp = { x: 320, y: 213 }
  const fire = { x: 320, y: 267 }
  const dock = { x: 67, y: 273 }
  const villagers = {
    chestnut: { x: 162, y: 205 },
    pip: { x: 539, y: 278 },
    luna: { x: 478, y: 197 },
  }
  const starts = [[228, 207], [412, 207], [279, 318], [361, 318]]

  // Shared shoreline for painting, hit testing and the server's movement bounds.
  const shore = [
    [43, 211, 211], [51, 181, 243], [77, 148, 267], [109, 124, 290],
    [158, 104, 309], [208, 88, 324], [271, 76, 337], [320, 74, 343],
    [379, 78, 339], [434, 89, 328], [486, 103, 314], [529, 125, 295],
    [568, 152, 269], [591, 181, 243], [598, 211, 211],
  ]
  const back = []
  const front = []
  for (let i = 1; i < shore.length; i++) {
    const [x1, b1, f1] = shore[i - 1]
    const [x2, b2, f2] = shore[i]

    for (let x = x1; x <= x2; x++) {
      const ratio = (x - x1) / (x2 - x1)
      back[x] = Math.round(b1 + ratio * (b2 - b1) + 2 * Math.sin(x * 0.24))
      front[x] = Math.round(f1 + ratio * (f2 - f1) + Math.sin(x * 0.42) + 2 * Math.sin(x * 0.14))
    }
  }

  function onLand(x, y) {
    const col = Math.round(x)
    return y >= back[col] && y <= front[col]
  }

  function inPond(x, y, extra = 0) {
    const dx = (x - pond.x) / (57 + extra)
    const dy = (y - pond.y) / (30 + extra)
    return dx * dx + dy * dy <= 1 || (Math.abs(x - pond.x) <= 19 + extra && y >= pond.y)
  }

  function free(x, y, margin) {
    if (x < 68 || x > 572 || y < 125 || y > front[x] - 11 - margin) return false
    if (inPond(x, y, 4 + margin)) return false
    if (x >= 145 - margin && x <= 270 + margin && y >= 223 - margin && y <= 293 + margin) return false
    if (Math.abs(x - camp.x) < 54 + margin && y >= 191 - margin && y <= 222 + margin) return false
    if (Math.abs(x - fire.x) < 23 + margin && Math.abs(y - fire.y) < 15 + margin) return false

    for (const lot of lots) {
      if (Math.abs(x - lot.x) <= 47 + margin && y <= lot.y + 12 + margin) return false
    }

    return true
  }

  function walkable(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false
    return free(Math.round(x * width), Math.round(y * height), 0)
  }

  function normalized(x, y) {
    return { x: x / width, y: y / height }
  }

  function home(i) {
    return normalized(...(starts[i] || starts[0]))
  }

  // Only snap clicks inside a feature or beyond a cliff. The ring scan stops
  // at the first clear space, so ordinary movement doesn't need a path grid.
  function destination(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return home(0)

    x = Math.round(Math.max(68, Math.min(572, x)))
    y = Math.round(Math.max(125, Math.min(332, y)))
    if (free(x, y, 0)) return normalized(x, y)

    for (let distance = 2; distance < width; distance += 2) {
      for (let dx = 0; dx <= distance; dx += 2) {
        const dy = distance - dx
        if (free(x + dx, y + dy, 0)) return normalized(x + dx, y + dy)
        if (free(x - dx, y + dy, 0)) return normalized(x - dx, y + dy)
        if (free(x + dx, y - dy, 0)) return normalized(x + dx, y - dy)
        if (free(x - dx, y - dy, 0)) return normalized(x - dx, y - dy)
      }
    }

    return home(0)
  }

  const cells = []
  for (let y = 147; y <= 315; y += 24) {
    for (let x = 96; x <= 544; x += 32) {
      if (!free(x, y, 8)) continue
      if (Object.values(villagers).some(p => Math.abs(p.x - x) < 30 && Math.abs(p.y - y) < 22)) continue

      cells.push({ x, y, index: cells.length })
    }
  }

  function cell(index) {
    return Number.isInteger(index) ? cells[index] ?? null : null
  }

  function cellAt(x, y) {
    const match = cells.find(p => Math.abs(p.x - x) <= 16 && Math.abs(p.y - y) <= 12)
    return match?.index ?? null
  }

  return {
    width, height, lots, plots, pond, camp, fire, dock, villagers,
    back, front, onLand, inPond, walkable, destination, home, cells, cell, cellAt,
  }
})()

if (typeof module !== 'undefined') module.exports = fifthGeometry
