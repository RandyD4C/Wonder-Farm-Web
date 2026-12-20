// Each chicken travels for up to 900 ticks. Keep its controls as one string
// instead of storing game frames or nested arrays in the island document.
const heistRelay = (() => {
  const codes = { cluck: 'c', park: 'p', use: 'u', cancelWalk: 'x', step: '.' }
  const names = Object.fromEntries(Object.entries(codes).map(([name, code]) => [code, name]))

  function encode(inputs) {
    return inputs.map(([name, x, y]) => {
      if (name === 'go') return 'g' + x.toString(16) + y.toString(16)
      // The eight directions occupy a 3 × 3 grid with the centre omitted.
      if (name === 'step' && x != null) return String(4 + x + y * 3)
      return codes[name]
    }).join('')
  }

  function play(h, route) {
    if (typeof route !== 'string' || !route.length || route.length > heistGame.limit * 3) return false
    let taps = 0

    for (let i = 0; i < route.length; i++) {
      if (h.phase !== 'ready' && h.phase !== 'play') return false
      const code = route[i]

      if (code === 'g') {
        const x = parseInt(route[++i], 16)
        const y = parseInt(route[++i], 16)
        if (!(x >= 1 && x <= 13 && y >= 1 && y <= 9) || ++taps > 300) return false
        if (!heistGame.go(h, { x, y })) return false
      } else if (code >= '0' && code <= '8' && code !== '4') {
        const n = Number(code)
        heistGame.step(h, { x: n % 3 - 1, y: Math.floor(n / 3) - 1 })
      } else {
        if (!names[code] || (h.phase === 'ready' && code !== 'c')) return false
        heistGame[names[code]](h)
      }
    }

    return h.phase === 'next' || h.phase === 'won' || h.phase === 'lost'
  }

  function replay(place, level, routes) {
    const h = heistGame.start(level, place)
    for (const { route } of routes) {
      heistGame.next(h)
      if (!play(h, route)) return null
    }

    return h
  }

  return { encode, replay }
})()
