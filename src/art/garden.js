// Garden sprites share a ground pivot. Rotating one quarter turn reverses the
// projected axis, while a half turn exposes the other face of its details.
const drawGardenItem = (() => {
  const { abs, cos, floor, max, round, sin, sqrt, PI } = Math
  const ink = '#49283d', bark = '#8b4937', wood = '#c8713f', sand = '#faaf56'
  const gold = '#ffbd28', lemon = '#fff495', cream = '#fff9d9', snow = '#fffef3'
  const pine = '#1d4d45', leaf = '#35834c', grass = '#82c940', lime = '#e5f675'
  const navy = '#27466a', lake = '#2789c1', sky = '#5cdef2', foam = '#dcfffa'
  const berry = '#9e3555', scarlet = '#e03e4d', coral = '#ff8780'
  const cache = new Map()

  function paint(g, id, phase, night, back, stars) {
    function box(x, y, w, h, color) {
      g.fillStyle = color
      g.fillRect(round(x), round(y), w, h)
    }
    function oval(x, y, rx, ry, color) {
      for (let j = -ry; j <= ry; j++) {
        const r = round(rx * sqrt(1 - (j / (ry + 0.25)) ** 2))
        box(x - r, y + j, 2 * r + 1, 1, color)
      }
    }
    function line(x, y, u, v, color, size = 1) {
      const n = max(1, round(max(abs(u - x), abs(v - y))))
      for (let i = 0; i <= n; i++)
        box(x + (u - x) * i / n, y + (v - y) * i / n, size, size, color)
    }
    function star(x, y, r = 1) {
      box(x - r, y, 1 + r * 2, 1, lemon)
      box(x, y - r, 1, 1 + r * 2, lemon)
      box(x, y, 1, 1, snow)
    }
    function bush(x, y, r, blossom = false) {
      const p = blossom
        ? ['#792950','#b94074','#ef6f9a','#ffabc2','#fff3dd']
        : [pine, leaf, '#5dac42', grass, lime]
      oval(x, y, r, r - 1, p[0])
      oval(x, y - 1, r - 1, r - 2, p[1])
      oval(x, y - 2, r - 1, r - 3, p[2])
      oval(x - 1, y - r / 2, r - 2, floor(r / 3), p[3])
      for (let i = 0; i < 2 * r; i++) {
        const a = i * 5, dy = sin(a) * (r - 2)
        box(x + cos(a) * (r - 2) - 1, y + dy - 1, 2, 1, p[dy < -1 ? 4 : 3])
      }
    }
    function bloom(x, y, white) {
      oval(x, y + 1, 3, 2, white ? '#bd6c4b' : berry)
      oval(x, y, 2, 2, white ? cream : scarlet)
      box(x - 2, y - 1, 2, 2, white ? snow : coral)
      box(x, y, 2, 1, white ? gold : lemon)
      box(x, y - 2, 1, 1, snow)
    }
    function flowerbed(x, y, r) {
      for (let i = -r; i <= r; i += 4) {
        const v = y + sin(i) * 1.5
        oval(x + i, v, 3, 2, pine)
        oval(x + i, v - 1, 2, 2, grass)
        box(x + i - 1, v - 2, 2, 1, lime)
        if ((i + r) % 8 === 0) bloom(x + i, v - 3, i < 0)
      }
    }
    function glow(x, y, r) {
      if (!night) return
      const light = g.createRadialGradient(x, y, 0, x, y, r)
      light.addColorStop(0, '#ffed7e98')
      light.addColorStop(1, '#ffb73200')
      box(x - r, y - r, 2 * r, 2 * r, light)
    }
    const a = phase * 2 * PI
    const shadow = night ? '#29204f94' : '#3e34385c'
    switch (id) {
      case 'path': {
        // Half-open rows tessellate when neighbouring centers differ by (16, 8).
        for (let j = -8; j < 8; j++) {
          const r = 16 - abs(2 * j + 1)
          for (let i = -r; i < r; i++) {
            const u = floor((i + 16) / 2 + j + 8), v = floor((15 - i) / 2 + j + 8)
            const row = floor(v / 8)
            const col = u + ((row + Number(back)) % 2) * 8
            const seam = v % 8 === 0 || col % 16 === 0
            const color = seam ? '#90563d' : v % 8 === 1 || col % 16 === 1 ? '#ffe39b' :
              v % 8 === 7 ? '#cb7941' : ['#f4bc69','#e39d58','#ffcb79'][(row + floor(col / 16)) % 3]
            box(i, j, 1, 1, color)
          }
        }
        break
      }
      case 'fence': {
        for (let i = -16; i < 16; i++) {
          const v = floor(i / 2)
          box(i, v, 2, 2, shadow)
          for (const h of [6, 12]) {
            box(i, v - h, 1, 5, ink)
            box(i, v - h + 1, 1, 3, '#d48e58')
            box(i, v - h + 1, 1, 2, cream)
          }
        }
        for (let i = -16; i <= 16; i += 16) {
          const v = i / 2
          box(i - 2, v - 15, 5, 16, ink)
          box(i - 1, v - 14, 3, 14, '#e3a363')
          box(i - 1, v - 14, 2, 13, cream)
          box(i - 3, v - 15, 7, 3, ink)
          box(i - 2, v - 15, 5, 2, cream)
          box(i - 1, v - 16, 3, 1, snow)
        }
        for (let j = -12; j <= 12; j += 2) {
          const v = j / 2 - 9 + 3 * sin(j * .27)
          box(j, v, 3, 3, pine)
          box(j, v, 2, 2, j % 4 ? grass : leaf)
        }
        bloom(-9, -16, back)
        bloom(7, -3, !back)
        break
      }
      case 'roses':
        oval(0, 1, 15, 5, shadow)
        bush(0, -9, 8)
        bush(-8, -5, 7)
        bush(8, -6, 7)
        bush(0, -2, 7)
        for (const [i, j] of [[-10,-6],[-7,-11],[3,-12],[10,-7],[-2,-6],[5,-3]])
          bloom(i, j, back ? i > 0 : i === 3 || i === -10)
        bloom(-2, -15, false)
        break
      case 'hedge':
        for (let i = -14; i <= 14; i += 2) {
          const v = floor(i * .38)
          oval(i, v + 1, 3, 2, shadow)
          box(i - 2, v - 10, 5, 12, pine)
          box(i - 1, v - 10, 3, 11, i % 6 ? leaf : '#296544')
          box(i, v - 8, 1, 3, grass)
        }
        for (let i = -12; i <= 12; i += 6) bush(i, i * .38 - 10, 6)
        for (let j = -10; j < 14; j += 6) {
          box(j, j * .38 - 3, 2, 1, grass)
          if (back) box(j, j * .38 - 5, 2, 2, lemon)
        }
        break
      case 'bench': {
        oval(0, 0, 16, 5, shadow)
        for (const i of [-10, 10]) {
          for (const j of [-3, 3]) {
            const y = round(i * .37 + j)
            box(i - j - 1, y - 8, 3, 9, ink)
            box(i - j, y - 8, 1, 7, '#787081')
          }
        }
        for (let i = -12; i < 12; i++) {
          const y = floor(i * .4)
          if (back) continue
          box(i + 3, y - 20, 1, 10, ink)
          for (const j of [-19,-15]) {
            box(i + 3, y + j, 1, 3, wood)
            box(i + 3, y + j, 1, 1, '#ffca73')
          }
        }
        for (let i = -12; i <= 12; i++) {
          const y = floor(i * .4)
          for (const j of [-3, 0, 3]) {
            box(i - j, y - 10 + j, 1, 5, ink)
            box(i - j, y - 9 + j, 1, 2, j ? sand : '#ffcc70')
          }
        }
        if (back) {
          for (let i = -12; i < 12; i++) {
            const y = floor(i * .4)
            box(i - 3, y - 15, 1, 10, ink)
            for (const j of [-14,-10]) {
              box(i - 3, y + j, 1, 3, bark)
              box(i - 3, y + j, 1, 1, sand)
            }
          }
        }
        for (const i of [-11, 11]) {
          const y = round(i * .4)
          line(i + 2, y - 14, i - 4, y - 10, ink, 3)
          line(i + 2, y - 13, i - 3, y - 10, sand)
        }
        break
      }
      case 'bellLight':
      case 'sunLight':
      case 'snowLight':
      case 'starLight': {
        const [dark, color, shine] = {
          bellLight: [pine, '#20ba8e', '#a0ffb1'],
          sunLight: [berry, '#fa6a25', lemon],
          snowLight: [navy, lake, foam],
          starLight: ['#482479', '#bd63eb', '#ffd8fd'],
        }[id]
        const arch = stars === 3, y = -23 + round(sin(a))
        oval(0,1,arch ? 21 : 14,5,shadow)
        if (arch) {
          // The third festival suspends the light in a gilded gate.
          oval(0,-3,21,6,ink)
          oval(0,-4,20,5,gold)
          oval(0,-5,18,4,dark)
          oval(0,-5,13,3,color)
          oval(0,-6,10,2,shine)
          for (const dir of [-1,1]) {
            const x = dir*16
            box(x-3,-36,7,33,ink)
            box(x-2,-35,5,30,scarlet)
            box(x-1,-35,2,30,coral)
            for (const v of [-32,-10,-6]) {
              box(x-4,v,9,4,ink)
              box(x-3,v,7,2,gold)
              box(x-2,v,3,1,lemon)
            }
          }
        } else {
          oval(0,-2,10,4,ink)
          oval(0,-3,9,3,gold)
          oval(0,-4,7,2,dark)
          box(-3,-17,7,14,ink)
          box(-2,-16,4,12,color)
          box(-1,-16,1,12,shine)
        }
        glow(0,y,19+stars*2)
        oval(0,y,12,13,ink)
        oval(0,y,11,12,dark)
        oval(0,y-1,10,10,color)
        oval(0,y-1,8,9,shine)
        if (id === 'bellLight') {
          oval(0,y-2,4,5,dark)
          box(-5,y,11,3,dark)
          oval(0,y+4,2,1,wood)
          box(-2,y-5,2,4,cream)
        } else if (id === 'sunLight') {
          for (let i=0; i<8; i++) {
            const b = i*PI/4 + a/8
            line(4*sin(b),y-1+4*cos(b),6*sin(b),y-1+6*cos(b),scarlet)
          }
          oval(0,y-1,3,3,scarlet)
        } else if (id === 'snowLight') {
          for (let i=0; i<6; i++) {
            const b = i*PI/3 + a/6
            line(0,y-1,6*sin(b),y-1+6*cos(b),lake,2)
          }
          star(0,y,1)
        } else {
          oval(0,y-1,6,7,dark)
          star(0,y-1,5)
          star(-3,y-4)
        }
        const top = arch ? -47 : y-17
        const height = arch ? 12 : 6
        for (let i=0; i<height; i++) {
          const w=round(4+(stars===1 ? 10 : 17)*i/(height-1))
          box(-w,top+i,w*2+1,2,ink)
          box(-w+1,top+i,w*2-1,1,i===height-1 ? gold : dark)
          box(-w+2,top+i,w,1,i===height-1 ? lemon : color)
        }
        for (let i=0; i<stars; i++) {
          const u=(2*i-stars+1)*8
          const v = top + (arch && u ? 4 : 0)
          oval(u,v,4,4,ink)
          oval(u,v,3,3,gold)
          star(u,v,2)
        }
        for (const dir of [-1,1]) {
          if (stars === 1) {
            const end = dir*13 + round(sin(a)*2)
            line(dir*13,y-11,end,y-1,wood)
            box(end-1,y-2,3,6,scarlet)
            box(end-1,y-1,3,2,gold)
          } else {
            const end = dir*17 + round(sin(a)*2), v = y - 1 + dir*round(cos(a)*2)
            line(dir*16,-36,dir*22,-40,ink,2)
            line(dir*16,-37,dir*22,-41,gold)
            line(dir*18,-35,end,v,ink)
            glow(end,v,10)
            box(end-1,v+5,3,5,scarlet)
            oval(end,v,5,7,ink)
            oval(end,v,4,6,arch ? gold : color)
            oval(end,v,3,5,arch ? lemon : shine)
            box(end-3,v-6,7,2,gold)
            box(end-3,v+5,7,2,gold)
            star(end,v,2)
            if (arch) star(10*dir, -10 + sin(a)*3,2)
          }
        }
        break
      }
      case 'lamp': {
        oval(1, 1, 8, 3, shadow)
        oval(0, 0, 6, 3, ink)
        oval(0, -1, 5, 2, wood)
        box(-2, -22, 5, 22, ink)
        box(-1, -21, 2, 20, '#735267')
        box(-1, -18, 1, 15, sand)
        for (const y of [-19,-6,-3]) {
          box(-3, y, 7, 3, ink)
          box(-2, y, 5, 1, gold)
        }
        glow(0, -25, 14 + round(2 * sin(a)))
        box(-5, -31, 11, 12, ink)
        box(-4, -30, 9, 10, '#ff962b')
        box(-3, -29, 7, 8, gold)
        box(-2, -28, 4, 6, cream)
        box(2, -29, 1, 8, wood)
        for (let j = 0; j <= 5; j++) {
          box(-j - 1, -35 + j, 3 + 2 * j, 1, ink)
          box(-j, -35 + j, j, 1, j % 2 ? '#7783aa' : '#4e6282')
        }
        oval(0, -36, 2, 2, ink)
        box(-1, -37, 2, 2, gold)
        box(-6, -30, 13, 1, gold)
        star(-1, -25, sin(a) > 0 ? 2 : 1)
        box(-4, -15, 9, 3, scarlet)
        line(2, -14, 7, -12 + sin(a), berry, 2)
        bloom(3, -15, back)
        break
      }
      case 'pond': {
        oval(0, 0, 22, 8, shadow)
        oval(0, -2, 21, 9, pine)
        oval(0, -3, 19, 8, lake)
        oval(0, -2, 18, 6, '#26c8d4')
        for (let i = 0; i < 18; i++) {
          const u = 19 * cos(i * PI / 9), v = -2 + 8 * sin(i * PI / 9)
          oval(u, v, 3, 2, navy)
          oval(u, v - 1, 3, 2, i % 2 ? '#8689a5' : '#aea4b5')
          box(u - 2, v - 2, 3, 1, cream)
        }
        for (let i = 0; i < 2; i++) {
          const u = 9 * cos(a + PI * i), v = -3 + 3 * sin(2 * a + PI * i)
          const sign = sin(a + PI * i) > 0 ? 1 : -1
          box(u + sign * 3, v - 1, 2, 3, coral)
          oval(u, v, 3, 1, snow)
          box(u - (sign > 0 ? 2 : 0), v - 1, 3, 2, '#ff692a')
          box(u - sign * 3, v, 1, 1, navy)
          box(u - 5, v - 2, 4, 1, foam)
        }
        for (const [u, v] of [[-11,0],[-5,3],[12,-6]]) {
          oval(u, v, 4, 2, pine)
          oval(u, v - 1, 4, 2, grass)
          line(u - 3, v - 2, u, v - 1, lime)
        }
        bloom(-11, -3, back)
        for (let i = 0; i < 5; i++) {
          const h = 4 + (i * 5 % 7), u = i * 2 - 12
          line(u, -9, u - 1, -9 - h, pine, 2)
          line(u, -9, u, -9 - h, grass)
          if (i % 2) box(u - 1, -10 - h, 2, 4, bark)
        }
        star(7, 0, sin(a) > 0 ? 1 : 0)
        break
      }
      case 'fountain': {
        oval(0, 1, 21, 7, shadow)
        for (const [r, y] of [[20,-2],[11,-17],[6,-27]]) {
          const h = floor(r / 3)
          oval(0, y + 2, r, h + 1, ink)
          oval(0, y + 2, r - 1, h, '#7183a9')
          box(-r + 3, y + 1, 3, 3, '#bfd4ea')
          oval(0, y, r, h + 1, navy)
          oval(0, y, r - 1, h, cream)
          oval(0, y, r - 3, h - 1, lake)
          oval(0, y, r - 4, h - 1, sky)
          if (r > 6) {
            oval(0, y, 4, 2, navy)
            box(-3, y - 10, 7, 10, navy)
            box(-2, y - 9, 5, 9, '#8c9ac2')
            box(-2, y - 9, 2, 9, cream)
            box(-4, y - 4, 9, 2, gold)
          }
        }
        for (const [r,y,h] of [[12,-14,13],[6,-25,9],[4,-34,7]]) {
          for (const dir of [-1,1]) {
            for (let j = 0; j < h; j++) {
              const u = dir * (r + sin(j / h * PI / 2) * 3)
              box(u - 1, y + j, 3, 1, lake)
              box(u - 1, y + j, 2, 1, (j + floor(phase * 20)) % 5 < 2 ? foam : sky)
            }
            oval(dir * (r + 3), y + h, 2, 1, foam)
            box(dir * (r + 5), y + h - 2 - 2 * cos(a * 2), 1, 2, snow)
          }
        }
        oval(0, -31, 4, 4, navy)
        oval(0, -31, 3, 3, gold)
        star(-1, -32, 1)
        for (const dir of [-1,1]) {
          for (let j = 0; j <= 5; j++) {
            const v = -34 - 6 * sin(j * PI / 5)
            box(j * dir - 1, v, 3, 3, sky)
            box(j * dir, v, 1, 2, foam)
          }
          box(dir * 8, -38 + 2 * sin(a), 1, 2, foam)
        }
        bloom(back ? 3 : -3, 5, back)
        break
      }
      case 'cherry': {
        oval(1, 0, 19, 6, shadow)
        for (const dir of [-1,1]) {
          line(0, -20, dir * 11, -29, ink, 5)
          line(1, -19, dir * 11, -28, wood, 2)
          line(-1, -7, dir * 7, -1, ink, 4)
          line(0, -6, dir * 6, 0, wood, 2)
        }
        for (let i = 0; i < 27; i++) {
          const u = round(sin(i * .3) * 1.7)
          box(u - 4, -i, 9, 1, ink)
          box(u - 3, -i, 6, 1, bark)
          box(u - 3, -i, 2, 1, wood)
        }
        flowerbed(-7, 2, 5)
        for (const [u,v,r] of [[-4,-30,12],[8,-29,12],[-13,-24,10],[14,-22,9],
               [0,-23,10],[-11,-34,9],[8,-35,9],[-1,-38,10]]) bush(u, v, r, true)
        for (const [u,v] of [[-15,-25],[3,-26],[12,-30],[-6,-37],[6,-39]]) bloom(u,v,true)
        const side = back ? 1 : -1
        line(13 * side,-21,13 * side,-11,bark)
        box(13 * side - 1,-15,3,6,gold)
        box(13 * side - 1,-14,3,2,scarlet)
        for (let i = 0; i < 9; i++) {
          const p = (phase + i / 9) % 1
          const u = sin(i * 4.7) * 15 + 5 * cos(8 * p + i)
          const v = p * 31 - 26
          box(u - 1, v, 3, 1, '#f86ba1')
          box(u, v - 1, 2, 1, '#ffd6da')
        }
        break
      }
      case 'mill': {
        oval(0, 0, 18, 6, shadow)
        for (let j = 0; j < 27; j++) {
          const w = 13 - floor(j / 6)
          box(-w, -j, 2*w+1, 1, ink)
          box(1-w, -j, 2*w-1, 1, '#d18052')
          box(2-w, -j, round(w*1.4), 1, j % 4 ? cream : '#fce2ac')
          if (j % 4 === 1) box(j % 13 - 8, -j, 3, 1, '#e7b982')
        }
        for (let i = 0; i < 14; i++) {
          box(-i, i-38, i*2+1, 1, ink)
          box(1-i, i-38, i*2-1, 1, berry)
          box(1-i, i-38, i, 1, scarlet)
          box(1-i, i-38, floor(i/2), 1, i%3 ? coral : scarlet)
        }
        box(-14,-26,29,3,ink)
        box(-13,-25,25,1,sand)
        oval(-2,-7,5,5,ink)
        box(-7,-7,11,8,ink)
        box(-5,-7,7,7,back ? navy : bark)
        box(-4,-9,5,4,night ? lemon : sky)
        box(-2,-10,1,6,ink)
        box(-5,-8,7,1,ink)
        if (back) box(-5,-5,7,4,night ? gold : lake)
        box(0,-3,1,1,lemon)
        flowerbed(9,0,5)
        flowerbed(-11,1,3)
        for (let j = 0; j < 4; j++) {
          const u = cos(a/4 + j*PI/2), v = sin(a/4 + j*PI/2)
          for (let k = 1; k <= 19; k++) {
            for (let m = 0; m <= (k < 7 ? 0 : 5); m++) {
              const edge = m === 0 || m === 5 || k === 19 || k === 7
              box(k*u - m*v - 2, -27 + k*v + m*u, 2, 2,
                edge ? ink : m === 1 || k % 4 === 3 ? sand : cream)
            }
          }
        }
        oval(-1,-26,4,4,ink)
        oval(-1,-26,3,3,gold)
        box(-2,-28,2,2,lemon)
        break
      }
      case 'gazebo': {
        oval(1,1,20,7,shadow)
        oval(0,0,19,6,ink)
        oval(0,-2,18,6,wood)
        oval(0,-3,18,5,cream)
        oval(0,-4,15,4,'#b56246')
        for (const u of [-10,10,-16,16]) {
          const y = abs(u) === 10 ? -5 : 0
          box(u-2,-27,5,28+y,ink)
          box(u-1,-27,3,27+y,sand)
          box(u-1,-26,2,25+y,cream)
          for (const j of [-22,-18,y-4]) box(u-2,j,5,2,gold)
        }
        for (let j = 0; j < 3; j++) {
          box(-7-j,1+2*j,15+2*j,2,bark)
          box(-7-j,1+2*j,15+2*j,1,cream)
        }
        for (let j = 0; j <= 17; j++) {
          const w = 1 + round(20 * (j / 17)**1.5)
          box(-w,j-42,w*2+1,2,ink)
          box(-w+1,j-42,w*2-1,1,navy)
          box(-w+1,j-42,w,1,'#198c90')
          box(-w+2,j-42,floor(w*.5),1,'#67e0bc')
          for (const dx of [-.5,.5]) box(w*dx,j-42,1,1,gold)
        }
        oval(0,-25,22,4,ink)
        oval(0,-26,21,3,'#207788')
        box(-18,-25,37,1,'#6fe1b7')
        for (let i = -20; i <= 20; i += 5) {
          oval(i,-23 - abs(i)*.12,2,2,ink)
          box(i-1,-24 - abs(i)*.12,3,2,sand)
        }
        oval(0,-43,3,3,ink)
        oval(0,-43,2,2,gold)
        star(-1,-44)
        box(0,-21,1,4,ink)
        glow(0,-14,10)
        oval(0,-15,3,4,ink)
        oval(0,-15,2,3,back ? scarlet : gold)
        box(-1,-16,2,3,lemon)
        for (const dir of [-1,1]) {
          flowerbed(14*dir,1,4)
          for (let j = 0; j < 3; j++) bloom(dir * (16 + sin(j * 3)), -17+4*j, back !== (j===1))
        }
        break
      }
      case 'chimes': {
        oval(0, 1, 19, 5, shadow)
        for (const x of [-12, 12]) {
          box(x-3,-30,6,32,ink)
          box(x-2,-29,4,29,berry)
          box(x-2,-27,3,26,scarlet)
          box(x-2,-27,1,26,coral)
          box(x-3,-8,6,2,gold)
          flowerbed(x,-1,4)
        }
        box(-16,-27,33,4,ink)
        box(-15,-26,31,2,sand)
        for (let x=-18;x<=18;x++) {
          const y = round(-33-2*(x/18)**4)
          box(x,y,1,6,ink)
          box(x,y+1,1,3,pine)
          box(x,y+1,1,1,x%4 ? '#56c6a5' : foam)
          box(x,y+4,1,1,gold)
        }
        for (const i of [-1,0,1]) {
          const x = i*6+round(sin(a+i)*1.5), y = i ? -19 : -15
          line(i*6,-23,x,y,ink)
          line(x,y,x+sin(a)*2,y+8,berry,2)
          box(x,y+5,2,4,back ? sky : scarlet)
          oval(x,y,3,3,bark)
          oval(x,y,2,2,gold)
          box(x-1,y-2,1,3,lemon)
          box(x-3,y+1,7,2,ink)
          box(x-2,y+1,5,1,sand)
          box(x,y+3,1,1,gold)
          glow(x,y,7)
        }
        star(-2,-31,2)
        break
      }
      case 'cart': {
        oval(0,1,20,5,shadow)
        for (const x of [-12,11]) {
          box(x,-26,3,27,ink)
          box(x+1,-26,1,25,sand)
        }
        line(9,-7,20,-10,bark,3)
        box(-15,-13,31,11,ink)
        box(-14,-12,29,8,wood)
        for (let y=-12;y<-3;y+=4) box(-14,y,29,1,sand)
        for (let i=-2;i<=2;i++) {
          const x=i*5
          oval(x,-13,3,3,bark)
          oval(x,-14,3,2,i%2 ? '#ff9724' : gold)
          box(x-1,-15,2,1,lemon)
          line(x,-16,x+2,-17,leaf,2)
        }
        for (let x=-16;x<16;x++) {
          const y = round(-28-5*(1-abs(x)/16))
          const stripe = floor((x+16)/4)%2
          box(x,y,1,-21-y,ink)
          box(x,y+1,1,-24-y,stripe ? gold : cream)
          box(x,-24,1,2,stripe ? '#de6323' : sand)
        }
        for (let i=-14;i<16;i+=4) oval(i,-22,2,2,i%8===2 || i%8===-6 ? '#e76824' : cream)
        for (const x of [-9,9]) {
          oval(x,-3,5,5,ink)
          oval(x,-3,4,4,sand)
          oval(x,-3,3,3,bark)
          box(x-3,-3,7,1,wood)
          box(x,-6,1,7,wood)
          oval(x,-3,1,1,lemon)
        }
        bush(back ? -6 : 6,-30,5)
        star(10,-16,sin(a)>0?1:0)
        break
      }
      case 'fox': {
        const ice = '#97dcff', shade = '#657aca'
        oval(0,1,17,5,shadow)
        oval(0,-2,15,5,navy)
        oval(0,-3,14,4,sky)
        oval(0,-4,13,3,foam)
        // A curled blue tail and a white winter coat.
        const tip = -17+round(sin(a))
        oval(8,-11,8,9,navy)
        oval(9,-12,6,8,shade)
        oval(11,tip,5,6,ice)
        oval(13,tip-3,3,4,snow)
        oval(-2,-11,9,9,navy)
        oval(-2,-11,8,8,ice)
        oval(-4,-11,5,7,snow)
        for (const x of [-7,0]) oval(x,-5,3,1,snow)
        box(-10,-16,16,4,berry)
        box(-10,-16,16,2,scarlet)
        box(2,-15,3,7,gold)
        for (const d of [-1,1]) {
          for (let j=0;j<10;j++) {
            const x = -3+d*9, w = floor(j*.5)
            box(x-w,-34+j,w*2+1,1,navy)
            if (w) box(x-w+1,-34+j,w*2-1,1,j<5 ? ice : coral)
          }
        }
        oval(-3,-22,12,8,navy)
        oval(-3,-22,11,7,ice)
        oval(-4,-23,9,6,snow)
        if (!back) {
          for (const x of [-9,0]) {
            box(x,-23,2,phase>.9?1:3,navy)
            box(x-1,-20,3,1,coral)
          }
          box(-5,-20,3,2,ink)
          star(-4,-26,2)
        }
        glow(8,-10,11)
        star(14,-27+sin(a)*2,1)
        star(-16,-14,cos(a)>0?2:1)
        break
      }
      case 'moonship': {
        const y = round(sin(a)*1.5)
        oval(0,1,16,4,shadow)
        g.save()
        g.translate(0,y)
        // The pennant and sail sit inside a floating crescent hull.
        box(-3,-38,3,26,ink)
        box(-2,-38,1,26,sand)
        for (let i=0;i<10;i++) box(-1+i,-38+round(cos(a+i*.3)),1,5-floor(i/2),scarlet)
        for (let j=0;j<18;j++) {
          const w = 2+round(12*sin(j*.1))
          box(0,-32+j,w,1,navy)
          if (w>2) box(1,-32+j,w-2,1,back ? lake : '#8b75ef')
          if (w>4) box(w-4,-32+j,2,1,sky)
        }
        star(5,-21,2)
        for (let i=-18;i<=18;i++) {
          const h = 1-(i/18)**2, y = -19+round(7*h)
          const depth = 2+round(7*Math.sqrt(h))
          box(i,y,1,depth,ink)
          if (depth>2) box(i,y+1,1,depth-2,'#d47538')
          if (depth>4) box(i,y+1,1,depth-4,gold)
          box(i,y+1,1,1,lemon)
        }
        for (let i=-1;i<=1;i++) {
          oval(i*7,-8-i*i*2,2,2,navy)
          oval(i*7,-8-i*i*2,1,1,foam)
        }
        star(-18,-19,2)
        star(-11,-27,cos(a)>0?2:1)
        star(15,-31,1)
        glow(0,-10,18)
        g.restore()
        break
      }
      case 'castle': {
        const plum = '#402650', slate = '#8272ac', stone = '#c3b6da'
        const tile = '#5541b0', iris = '#826afa', jade = '#50d6f7'
        const glass = night ? gold : lake
        const pane = (x, y) => {
          box(x - 2, y - 2, 5, 6, plum)
          box(x - 1, y - 3, 3, 6, plum)
          box(x - 1, y - 1, 3, 4, glass)
          box(x, y - 2, 1, 4, night ? cream : jade)
          box(x - 2, y + 4, 5, 1, gold)
          glow(x, y, 7)
        }
        const tower = (x, y, r, base) => {
          const h = base - y
          box(x - r, y, 2*r + 1, h, plum)
          box(x - r + 1, y, 2*r - 1, h - 1, slate)
          box(x - r + 1, y, 2*r - 3, h - 2, stone)
          box(x - r + 2, y, r, h - 2, cream)
          for (let i = 4; i < h - 2; i += 4) {
            box(x - r + (i % 8 ? 1 : 3), y + i, 2, 1, '#f2c589')
            box(x + r - 3, y + i - 1, 2, 1, '#aea0cf')
          }
          pane(x - 1, y + 6)
          // Blue slate roof, gold trim and a brass finial.
          for (let j = 0; j <= r + 2; j++) {
            const w = 1 + round((r + 1) * (j / (r + 2)) ** 1.4), v = y - r - 4 + j
            box(x - w, v, w*2 + 1, 1, plum)
            box(x - w + 1, v, 2*w - 1, 1, tile)
            box(x - w + 1, v, w, 1, iris)
            box(x - w + 1, v, floor(w/2), 1, j % 3 ? jade : sky)
          }
          box(x - r - 2, y - 1, 2*r + 5, 3, plum)
          box(x - r - 1, y, 2*r + 3, 1, gold)
          box(x - r, y, r, 1, cream)
          oval(x, y - r - 4, 2, 2, plum)
          box(x - 1, y - r - 5, 3, 3, gold)
          box(x - 1, y - r - 5, 2, 1, lemon)
        }
        oval(0, 1, 22, 6, shadow)
        oval(0, -1, 20, 6, plum)
        oval(0, -2, 19, 5, stone)
        tower(0, -29, 7, -8)
        // Floating crown star.
        const y = -42 + round(sin(a))
        glow(0, y, 9)
        for (const [r, color] of [[4, plum],[3, gold],[2, lemon]]) {
          for (let j = -r; j <= r; j++) {
            const w = j === 0 ? r : floor((r - abs(j)) / 1.4)
            box(-w, y+j, 2*w + 1, 1, color)
          }
        }
        star(0, y, 1)
        for (const d of [-1, 1]) {
          const x = 13*d
          tower(x, -19, 5, 1)
          box(x, -35, 1, 6, plum)
          for (let i = 1; i <= 8; i++) {
            const v = -35 + sin(2*a - i*.55 + d) * (i / 6)
            const h = 6 - floor(i*.6)
            box(x + i*d, v, 1, h + 1, berry)
            box(x + i*d, v + 1, 1, h - 1, scarlet)
            box(x + i*d, v + 1, 1, 1, i === 3 ? lemon : coral)
          }
          star(d*9, -38 + cos(a + d), sin(a+d)>0 ? 1 : 0)
          bush(d*16, -2, 5)
          bloom(d*17, -5, d < 0)
        }
        // Battlements and the front portcullis or rear rose window.
        box(-10, -13, 21, 16, plum)
        box(-9, -12, 19, 14, stone)
        box(-8, -11, 16, 11, cream)
        for (let x = -9; x <= 9; x += 6) {
          box(x - 2, -17, 5, 5, plum)
          box(x - 1, -16, 3, 4, cream)
        }
        box(-10, -13, 21, 1, gold)
        box(-10, -12, 21, 1, bark)
        oval(0, -6, 6, 5, plum)
        oval(0, -6, 5, 4, gold)
        oval(0, -6, 4, 3, back ? glass : bark)
        if (back) {
          star(0, -6, 3)
          glow(0, -6, 9)
          flowerbed(0, 2, 8)
        } else {
          box(-6, -6, 13, 8, plum)
          box(-5, -6, 11, 8, gold)
          box(-4, -6, 9, 8, bark)
          for (let j = -3; j <= 3; j += 2) box(j, -7, 1, 9, wood)
          box(0, -9, 1, 11, plum)
          box(-2, -4, 1, 2, lemon)
          box(2, -4, 1, 2, lemon)
          for (let i = 0; i < 3; i++) {
            box(-6-i, 2+2*i, 13+2*i, 2, slate)
            box(-6-i, 2+2*i, 13+2*i, 1, cream)
            box(-3, 2+2*i, 7, 2, scarlet)
            box(-3, 3+2*i, 7, 1, berry)
          }
        }
        break
      }
      case 'statue': {
        oval(0,1,15,5,shadow)
        for (const [r,v] of [[13,2],[10,-2]]) {
          oval(0,v,r,4,ink)
          oval(0,v-1,r-1,3,'#65547e')
          oval(0,v-2,r-1,2,gold)
          oval(0,v-2,r-3,2,navy)
        }
        const coin = (u,v,r,h) => {
          oval(u,v,r,h,ink)
          oval(u,v,r-1,h-1,'#d77224')
          oval(u-1,v-1,r-2,h-2,gold)
          box(u-r+2,v-2,2,3,lemon)
        }
        coin(9,-9,5,5)
        coin(0,-11,9,10)
        coin(-5,-6,5,3)
        coin(5,-6,5,3)
        coin(-10,-14,4,7)
        coin(-11,-19,4,4)
        coin(5,-12,4,5)
        box(-7,-18,15,4,ink)
        box(-6,-17,13,2,scarlet)
        for (const dir of [-1,1]) {
          for (let j = 0; j < 9; j++) {
            const u = (9-j*.3)*dir
            const w = 1+floor(j/2)
            box(u-w,j-33,w*2+1,1,ink)
            box(u-w+1,j-33,w*2-1,1,gold)
            if (j>3) box(u-w+2,j-33,w*2-3,1,coral)
          }
        }
        coin(0,-23,11,8)
        if (!back) {
          oval(0,-20,5,3,lemon)
          for (const dir of [-1,1]) {
            box(dir*5-1,-24,3,1,ink)
            box(dir*5-2,-23,1,2,ink)
            box(dir*5+2,-23,1,2,ink)
            box(dir*7-1,-20,3,1,coral)
          }
          box(-1,-22,3,2,berry)
          box(-2,-19,2,1,ink)
          box(1,-19,2,1,ink)
          coin(0,-14,3,3)
        } else {
          for (let i = -4; i <= 4; i += 4) box(i,-29,2,i ? 4 : 6,wood)
          coin(0,-16,4,3)
        }
        star(8,-30,sin(a)>.5?2:1)
        star(-15,-10,cos(a)>0?1:0)
        break
      }
    }
    if (night && !stars) {
      g.globalCompositeOperation = 'source-atop'
      box(-24,-54,48,64,id === 'lamp' ? '#29225c11' : '#36276b33')
    }
  }

  // Lazy sprite strips. Repeated items share the same frames on the map and in the catalog.
  const frames = { lamp: 12, fountain: 16, pond: 24, cherry: 24, mill: 20, gazebo: 1, statue: 10, castle: 16,
    chimes: 20, cart: 12, fox: 20, moonship: 24 }
  return function drawGardenItem(g, id, x, y, t = 0, night = false, turn = 0, previewNext = false) {
    const lantern = id.endsWith('Light') && festivalDesigns.find(item => item.id === id)
    const stars = lantern ? Math.max(1, Math.min(3, festivalsHeld(P, lantern.host) + Number(previewNext))) : 0
    const count = lantern ? 16 : frames[id] || 1
    const frame = floor(abs(t) * (id === 'mill' ? 14 : 8)) % count
    const back = !!(turn & 2)
    const key = id + stars + (night ? 2 : 0) + Number(back)
    let strip = cache.get(key)
    if (!strip) {
      const canvas = document.createElement('canvas')
      canvas.width = 48 * count
      canvas.height = 64
      strip = { canvas, drawn: [] }
      cache.set(key, strip)
    }
    if (!strip.drawn[frame]) {
      const ctx = strip.canvas.getContext('2d')
      ctx.save()
      ctx.translate(48 * frame + 24, 54)
      paint(ctx, id, frame / count, night, back, stars)
      ctx.restore()
      strip.drawn[frame] = true
    }
    g.save()
    g.translate(round(x), round(y))
    if (turn & 1) g.scale(-1, 1)
    g.imageSmoothingEnabled = false
    g.drawImage(strip.canvas, frame * 48, 0, 48, 64, -24, -54, 48, 64)
    g.restore()
  }
})()
