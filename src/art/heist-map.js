function drawHeistRoute(g, place, stops, cleared) {
  const ranch = place === 'ranch'
  const paint = portPaint(g), { box, ball, spark, glow } = paint
  g.imageSmoothingEnabled = false

  // A slice of the same hillside and river you see in Town.
  g.save()
  g.translate(285, -155)
  g.scale(1.65, 1.55)
  townGround(g, 0, true)
  g.restore()
  box(0, 0, 480, 320, ranch ? '#0a4a5699' : '#67254db8')
  const sky = ranch ? '#203052' : '#44294c'
  box(0, 0, 480, 46, sky)
  for (let i = 0; i < 45; i++) box((i * 181) % 480, (i * 37) % 43, 2, 1, '#ffeaca')
  for (const x of [34, 157, 239, 333]) spark(x, 6 + x % 23, 2, '#fff2bd')
  glow(114, 19, 38, '#ffda9780')
  ball(114, 19, 12, 12, '#fff1b7')
  ball(119, 15, 10, 10, sky)
  for (let x = -5; x < 510; x += 18) {
    ball(x, 44, 24, 8 + x * x % 13, ranch ? '#203c50' : '#573658')
    ball(x - 8, 52, 21, 8 + x * x % 11, ranch ? '#245354' : '#67465d')
  }
  for (const [x, y] of [[6, 96], [22, 162], [5, 194], [463, 159], [479, 189], [460, 316], [10, 333]]) {
    townBuilding(g, x, y, 'tree', 1, true)
  }
  if (!ranch) {
    tWheat(g, 22, 222)
    tWheat(g, 128, 306)
  }

  // Curve through the centres of the actual buttons, including the page entrance.
  g.save()
  g.lineJoin = g.lineCap = 'round'
  const road = [[-20, 284], ...stops, [412, 84]]
  function trail(color, width, count = road.length) {
    g.strokeStyle = color
    g.lineWidth = width
    g.beginPath()
    g.moveTo(...road[0])
    for (let i = 1; i < Math.min(count, road.length); i++) {
      const [a, b] = road[i - 1], [x, y] = road[i]
      const [u, v] = road[i - 2] || road[0], [s, t] = road[i + 1] || road[i]
      g.bezierCurveTo(a + (x - u) / 5, b + (y - v) / 5, x - (s - a) / 5, y - (t - b) / 5, x, y)
    }
    g.stroke()
  }
  trail('#30203c88', 29)
  trail('#684052', 24)
  trail('#ab7b72', 20)
  trail('#c59178', 14)
  trail('#eea94e', 20, cleared + 2)
  trail('#ffdb88', 14, cleared + 2)
  g.setLineDash([4, 9])
  trail('#fff1bd', 3)
  g.restore()

  glow(412, 70, 72, '#ffbd6566')
  if (ranch) {
    heistRanchArt.stall(paint, 412)
    heistRanchArt.cow(g, 412, 54, 0, 1, 0)
    heistRanchArt.latch(g, 412, false)
  } else {
    g.save()
    g.translate(412, 80)
    g.scale(1.7, 1.7)
    townBuilding(g, 0, 0, 'bakery', 1, true)
    heistCast.pie(g, 12, 9)
    g.restore()
  }
}
