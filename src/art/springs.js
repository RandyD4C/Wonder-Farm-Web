// A second outcrop below the orchard. Use the same art on the deed,
// in the restoration list and on the farm, including printed postcards.
const springArt = (() => {
  const x = 240, y = 307
  const ink = '#3c2441', gold = '#ffb328', light = '#fff398', water = '#28dcef'
  const wood = '#9a4937', plank = '#ef954b', snow = '#fffbea'
  const turf = [
    ['#1b6353', '#69bb4d', '#cced76'], ['#a43a45', '#fa8c37', '#ffda61'],
    ['#405b9b', '#86cafa', '#f9fdff'], ['#572c83', '#ad6feb', '#ffc7ff'],
  ]
  function draw(g, r, stage, t = 0, night = false) {
    const { box, line, ball, spark, glow } = portPaint(g)
    const [shade, mid, rim] = turf[r], full = stage === 2
    // Rock, copper basin and the two spills.
    for (let i = -4; i <= 4; i++) {
      const u = i*8, h = [23, 16, 19, 11, 6][Math.abs(i)]
      box(u - 4, 0, 10, h, ink)
      box(u - 3, 0, 7, h - 2, '#684162')
      box(u - 3, 0, 3, h - 4, r === 2 ? '#9dcce6' : '#ae6b72')
    }
    ball(0, 0, 39, 11, ink)
    ball(0, -1, 38, 10, shade)
    ball(0, -4, 37, 10, rim)
    ball(0, -5, 36, 9, mid)
    ball(0, -6, 30, 8, ink)
    ball(0, -6, 29, 7, full ? gold : '#c78b65')
    ball(0, -6, 27, 6, stage ? '#286bc5' : '#82475c')
    if (stage) {
      ball(0, -5, 26, 5, water)
      for (let i = 0; i < stage; i++) {
        const u = i ? 16 : -16
        for (let j = 0; j < 7; j++) {
          const h = 21 + (j % 3)*3 + 3*Math.sin(t*3+j)
          box(u+j-3, -2, 1, h, ['#2a7cd9','#4eddfa','#befdff'][j % 3])
          box(u+j-3, (t*15+j*4)%18, 1, 4, '#ebffff')
        }
        ball(u, -2, 5, 1, '#edffff')
        spark(u-2, 24 + 3*Math.sin(t*4+i), 2, '#c9fbff')
      }
    }
    if (!full) {
      for (const u of [-23, 21]) {
        box(u, -26, 5, 24, ink)
        box(u+1, -25, 3, 21, plank)
        box(u-1, -21, 7, 3, gold)
      }
      line(-20, -19, 22, -15, wood, 2)
      for (let i = 0; i < 5; i++) {
        const u = i*8 - 18
        box(u, -20 + i, 6, 7, ink)
        box(u+1, -19 + i, 4, 5, i%2 ? snow : '#ed6756')
      }
      return
    }
    if (night) glow(0, -22, 32, '#f9de6e78')
    if (r === 0) {
      // Flowering lily, with a little frog on the second pad.
      for (const u of [-18, 14, 0]) {
        ball(u, -6, 11, 3, '#185a56')
        ball(u, -7, 10, 2, '#94dc54')
      }
      for (const [u, v] of [[0,-39],[-13,-33],[13,-33],[-19,-24],[19,-24],[-5,-25],[5,-25]]) {
        for (const edge of [2,0]) {
          for (let j = v; j <= -9; j++) {
            const a = (j-v)/(-9-v), w = Math.round(Math.sin(Math.PI*a)*7)+edge
            const color = a < .28 ? '#fff7dc' : a < .6 ? '#ff9cb7' : '#e43e79'
            box(u*(1-a)-w, j, 2*w+1, 1, edge ? '#87254f' : color)
          }
        }
      }
      ball(0, -13, 6, 4, gold)
      spark(1, -15, 3, light)
      const v = Math.round(1.5*Math.sin(t*3))-10
      ball(23, v, 7, 4, ink)
      ball(23, v, 6, 3, '#76ce47')
      for (const u of [20,26]) {
        ball(u, v-4, 2, 2, ink)
        box(u-1, v-5, 2, 2, snow)
        box(u, v-4, 1, 2, ink)
      }
    } else if (r === 1) {
      ball(0, -24, 21, 21, ink)
      ball(0, -24, 20, 20, gold)
      ball(0, -24, 17, 17, wood)
      ball(0, -24, 15, 15, '#ffdd82')
      for (let i = 0; i < 8; i++) {
        const a = t*.8 + i*Math.PI/4, dx = Math.cos(a), dy = Math.sin(a)
        line(-1,-25,17*dx-1,17*dy-25,wood,3)
        ball(20*dx,20*dy-24,4,4,ink)
        ball(20*dx,20*dy-24,3,3,'#ff7818')
        box(20*dx-1,20*dy-27,3,2,light)
      }
      ball(0,-24,7,7,ink)
      ball(0,-24,6,6,gold)
      ball(0,-24,3,3,snow)
      for (const u of [-27,27]) {
        ball(u,-12,6,7,'#32844d')
        ball(u,-12,4,4,gold)
      }
    } else if (r === 2) {
      for (const u of [-23,23]) {
        box(u-2,-34,5,29,wood)
        for (let i=0;i<3;i++) {
          ball(u,-17-i*8,11-i*2,6,'#21616a')
          ball(u,-20-i*8,10-i*2,6,'#4689bd')
          ball(u,-20-i*8,9-i*2,5,snow)
        }
      }
      ball(0,-10,22,9,ink)
      ball(0,-12,20,8,plank)
      box(-18,-9,37,2,wood)
      ball(0,-15,20,6,light)
      ball(0,-15,18,5,'#46cad1')
      for (let i=0;i<3;i++) {
        const u = 12*i-12
        for (let j=0;j<15;j++) box(u+2*Math.sin(t*3+j/3),-21-j,3,1,'#fffefaac')
      }
      ball(5,-20,6,4,gold)
      ball(2,-24,4,4,gold)
      box(-4,-24,4,2,'#eb682e')
      box(1,-26,2,2,ink)
    } else {
      for (const u of [-20,20]) {
        box(u-3,-33,7,29,ink)
        box(u-2,-32,4,26,'#bc82ec')
        for (const v of [-31,-10]) box(u-5,v,11,4,gold)
      }
      for (let j=0;j<15;j++) {
        const w=2*j+2
        box(-w,j-46,2*w+1,3,ink)
        box(-w+1,j-46,2*w-1,2,j%4 ? '#834dce' : '#e1acff')
      }
      box(-30,-32,61,3,gold)
      const v = -17 + Math.sin(t*2)*2
      glow(0,v,16,'#ffef96c0')
      ball(0,v,9,9,light)
      ball(3,v-3,8,8,'#673a94')
      spark(4,v-4,4,snow)
      spark(0,-47,5,light)
    }
    spark(-30, -19+3*Math.sin(t*3), 2, light)
    spark(25, -31+4*Math.sin(t*2), 2, snow)
  }
  function paint(g, r, t, night) {
    if (!springs.funded(r)) return
    const lift = Math.round(2*Math.sin(1.5*t))
    g.save()
    g.translate(x,y+lift)
    draw(g,r,springs.stage(r),t,night)
    g.restore()
  }
  const hit = (u,v) => Math.abs(u-x) <= 39 && v >= y-47 && v <= y+23
  return { draw, paint, hit, base: y }
})()
