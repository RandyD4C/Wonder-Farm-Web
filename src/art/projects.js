// Each work sits on a small floating outcrop, clear of all 64 growing plots
// and of the tiles a player can decorate. The same sprite previews a build.
const projectArt = (() => {
  const x = 374, y = 260
  const ink = '#47243d', wood = '#985238', gold = '#ffb31c', light = '#fff4ab'
  const colors = [
    ['#19604d', '#3fa85d', '#a6eb62'],
    ['#9c2846', '#ef4549', '#ffa869'],
    ['#264986', '#3494cb', '#aeffff'],
    ['#4d2d8e', '#9863e0', '#f1bfff'],
  ]
  function draw(g, r, stage, t = 0, night = false) {
    const { box, line, ball, spark, glow } = portPaint(g)
    const [shade, mid, hi] = colors[r], full = stage === 2
    for (let i = 0; i < 7; i++) {
      const h = [8, 12, 15, 21, 16, 11, 7][i], u = i * 8 - 28
      box(u, 0, 9, h, ink)
      box(u+1, 2, 6, h-4, '#6c4761')
      box(u+1, 2, 2, h-5, '#a96a6b')
    }
    ball(0, 1, 30, 8, ink)
    ball(0, 0, 29, 7, shade)
    ball(0, -2, 29, 7, hi)
    ball(1, -3, 26, 6, mid)
    const w = r >= 2 ? 10 : 14, h = 18 + (full ? 7 : 0) + (r === 3 ? 5 : 0)
    box(-w-1, -h, w*2+3, h+2, ink)
    box(-w+1, -h, w*2-1, h, '#e68e48')
    box(-w+2, -h, w*2-6, h-1, '#ffdc88')
    for (let i = 4; i < h; i += 5) box(-w+1, -i, w*2-1, 1, '#c57947')
    if (r === 2) {
      for (const u of [-8, 5]) box(u,-h,2,h,wood)
      for (const v of [-4, -h+6]) box(-w,v,w*2+1,2,shade)
      box(w+2, -h-2, 2, h+3, ink)
      for (let v = -h; v < 0; v += 4) box(w-2,v,5,1,light)
    }
    box(-6,-12,11,13,ink)
    box(-5,-11,9,11,shade)
    box(-4,-10,7,4,night ? light : '#8cefff')
    box(-1,-11,1,5,ink)
    box(1,-4,2,2,gold)
    for (const u of [-w+2,w-5]) {
      box(u,-10,4,6,wood)
      box(u+1,-9,2,4,night ? light : '#edfffc')
    }
    if (r === 1) {
      box(w-6,-h-10,6,9,ink)
      box(w-5,-h-9,4,7,wood)
      for (let i=0; i<3; i++) {
        const rise = (t*7 + i*5) % 15
        ball(w-3+sin(t+rise/3)*2,-h-11-rise,3,2,'#fffbe5bb')
      }
    }
    const roof = full ? 13 : 8
    for (let i=0; i<=roof; i++) {
      const half = 2 + round((w+3)*i/roof)
      box(-half-1,-h-roof+i,half*2+3,3,ink)
      box(-half,-h-roof+i,half*2+1,1,shade)
      box(-half,-h-roof+i,round(half*1.45),1,i%4 ? mid : hi)
    }
    const top = -h-roof
    if (full) {
      box(-1,top-9,2,10,ink)
      box(1,top-9,9,5,gold)
      box(1,top-8,6,2,light)
      spark(-1,top-9,2,light)
    }
    if (r === 0) {
      box(-1,-h-6,2,8,shade)
      ball(-4,-h-5,4,2,hi)
      ball(3,-h-7,3,2,light)
      for (const u of [-20, 19]) {
        ball(u,-4,6,4,shade)
        ball(u,-6,5,3,hi)
        spark(u,-8,2,light)
      }
    } else if (r === 1) {
      for (let i=0; i<7; i++) {
        const u=-15+5*i
        box(u,-h,5,5,i%2 ? light : mid)
        ball(u+2,-h+5,2,1,i%2 ? '#ffcd59' : shade)
      }
      ball(-1,top+4,5,5,ink)
      ball(-1,top+4,4,4,gold)
      ball(1,top,3,1,'#7ad755')
    } else if (r === 2) {
      for (const u of [-18, -12]) {
        box(u-4,-7,9,8,wood)
        box(u-3,-6,7,5,gold)
        box(u,-6,1,5,light)
      }
      spark(0,-h+2,4,light)
    } else {
      ball(0,-h+4,8,8,ink)
      ball(0,-h+4,7,7,gold)
      ball(0,-h+4,6,6,light)
      line(0,-h+4,-3,-h+2,ink)
      line(0,-h+4,4*sin(t),-h+4-4*cos(t),shade)
    }
    if (full) {
      for (const u of [-22, 22]) {
        box(u,-15,2,18,ink)
        ball(u,-14,4,5,ink)
        ball(u,-14,3,4,gold)
        box(u-1,-16,3,5,light)
        if (night) glow(u,-14,12,'#ffe062bb')
      }
    }
  }
  function paint(g, r, t, night) {
    const stage = islandProjects.level(r)
    if (!stage) return
    const { line, box } = portPaint(g)
    const lift = round(sin(t*1.5)*2)
    line(x+17,209,x+9,236,ink,2)
    line(x+9,236,x+5,y+lift,ink,2)
    for (let i=0; i<3; i++) box(x+14-2*i,215+i*7,5,5,i%2 ? gold : light)
    g.save()
    g.translate(x, y+lift)
    draw(g,r,stage,t,night)
    g.restore()
  }
  const hit = (u,v) => abs(u-x) < 31 && v >= y-54 && v <= y+18
  return { draw, paint, hit, base: y }
})()
