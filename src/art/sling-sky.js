function drawSlingSky(g, course) {
  const [zenith, horizon, shade, cloud, rim] = [
    ['#4daeea', '#c1f3f8', '#99d7f0', '#ddf6ff', '#fffef0'],
    ['#37b8ce', '#ccf9da', '#8cd7db', '#dcf9ef', '#fffddd'],
    ['#888bd8', '#ffc59a', '#dc9fc0', '#ffdbc2', '#fff1c5'],
  ][course]
  g.save()
  const sky = g.createLinearGradient(0, 0, 0, 320)
  sky.addColorStop(0, zenith)
  sky.addColorStop(0.72, horizon)
  sky.addColorStop(1, shade)
  rect(g, 0, 0, 480, 320, sky)

  const sun = [65, 395, 72][course]
  const glow = g.createRadialGradient(sun, 42, 15, sun, 42, 81)
  glow.addColorStop(0, '#fff8aa93')
  glow.addColorStop(1, '#fff8aa00')
  rect(g, 0, 0, 480, 130, glow)
  for (const r of [43, 27]) oval(g, sun, 42, r, r, '#fffdae30')
  oval(g, sun, 42, 17, 17, '#fffaba')

  // Paint whole banks in passes so overlapping puffs share a sunlit edge.
  function bank(x, y, k, opacity) {
    const puffs = [
      [-61, -2, 12, 3], [-47, -4, 11, 6], [-33, -5, 13, 11],
      [-22, -13, 9, 8], [-9, -12, 16, 18], [4, -11, 9, 11],
      [17, -7, 15, 13], [34, -4, 10, 8], [44, -2, 7, 5],
      [2, 1, 65, 5],
    ]
    g.globalAlpha = opacity
    for (const [offset, color] of [[0, rim], [3, cloud], [11, shade]]) {
      for (const [dx, dy, w, h] of puffs) {
        const r = round((h - offset * 0.6) * k)
        if (r > 0) oval(g, x + dx * k, y + (dy + offset * 0.6) * k, w * k, r, color)
      }
    }
    oval(g, x + 5 * k, y + 4 * k, 49 * k, round(3 * k), shade)
    rect(g, x + 35 * k, y + 4 * k, 28 * k, k, rim)
    rect(g, x - 61 * k, y + 8 * k, 18 * k, k, cloud)
    rect(g, x - 36 * k, y + 8 * k, 6 * k, k, cloud)
    g.globalAlpha = 1
  }
  bank(40, 65, 0.88, 0.82)
  bank(438, 52, 1.12, 0.76)
  bank(310, 104, 0.45, 0.16)
  bank(496, 175, 1.35, 0.58)
  bank(2, 153, 1.05, 0.46)
  for (const [x, y] of [[99, 81], [112, 77], [120, 86]]) {
    rect(g, x - 3, y, 2, 1, '#536f9b83')
    rect(g, x - 1, y + 1, 3, 1, '#536f9b83')
    rect(g, x + 2, y, 2, 1, '#536f9b83')
  }

  // Smaller wooded isles disappear into the cloud bank.
  function grove(x, y, w) {
    g.globalAlpha = 0.35
    for (let i = -4; i <= 4; i++) {
      const u = round(x + i * w / 5)
      const h = round(w * (0.89 - 0.15 * abs(i) + 0.14 * sin(i * 4)))
      rect(g, u - w / 10, y, Math.ceil(w / 5), h, '#6f6585')
      rect(g, u - w / 10, y, w / 10, h - 1, '#b2b0ab')
    }
    oval(g, x, y + 2, w, round(w / 5), '#489d86')
    oval(g, x, y, w, round(w / 6), '#afdc68')
    for (const i of [-2, -1, 1, 2]) {
      const u = round(x + i * w * 0.34)
      const h = Math.max(2, round(w * (0.28 - 0.15 * sin(i * 5))))
      rect(g, u, y - h, 1, h, '#836e8d')
      oval(g, u, y - h, round(w / 6), h - 1, '#398886')
      oval(g, u - 1, y - h - 1, round(w / 7), round(h * 0.6), '#87cf81')
    }
    g.globalAlpha = 1
  }
  grove(367, 192, 27)
  grove(415, 173, 11)
  for (let i = 0; i < 6; i++) bank(i * 103, 256 + sin(i * 2) * 14, 1.6, 0.55)

  // Scale the title island as one layer, including its windmill and waterfall.
  const island = document.createElement('canvas')
  island.width = 420
  island.height = 294
  welcomeArt(island.getContext('2d'), 0.6 + course)
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.globalAlpha = 0.48
  g.drawImage(island, 50, 196, 150, 105)
  g.globalAlpha = 1

  rect(g, 0, 309, 480, 11, cloud)
  bank(164, 304, 0.61, 1)
  bank(43, 302, 1.78, 1)
  bank(177, 321, 1.04, 1)
  bank(274, 307, 1.49, 1)
  bank(435, 300, 2, 1)
  g.restore()
}
