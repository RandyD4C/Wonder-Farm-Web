// Tiny ranch companions. Cache the few animation poses at their native pixel size.
const pasturePalFrame = (() => {
  const cache = new Map()
  const milk = '#fffef4', cream = '#fff1cc', pearl = '#ebd1c5', rose = '#f9757d',
    petal = '#ffb3a3', coal = '#251d38', slate = '#484064', gold = '#ffc341'
  // Fur colours run from deep shade to the highlight on the forehead.
  const fur = [
    ['#c56129','#f5901e','#ffc333','#ffe75d','#fff9ae'],
    ['#915962','#bb8585','#e3b9ac','#fff3dd',milk],
    ['#ab4664','#dd5771','#f8828f','#ffa4a4','#ffdbba'],
    ['#7f4042','#a95439','#d3733c','#fcaa57','#ffce77'],
    ['#704a91','#9065bb','#b382db','#e1baff','#ffe4ff'],
    ['#983735','#cf4220','#ff682c','#ff9736','#ffcf62'],
    ['#31294c','#625682','#b5abc8','#faf4ed',milk],
    ['#35569e','#168fba','#47cad7','#89f7e5','#d5fff6'],
  ]
  function make(id, pose, mood, blink) {
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 42
    const ctx = sprite.getContext('2d')
    let { r, d, e, l, draw, K } = ranchTile(42,42)
    function layer() {
      draw(ctx)
      ;({r,d,e,l,draw} = ranchTile(42,42))
    }
    const [dark, low, mid, base, light] = fur[id]
    const happy = mood === 'happy', nap = mood === 'sleep', walk = mood === 'walk'
    const swing = [0,1,0,-1][pose], up = pose % 2
    const duck = id === 0, lamb = id === 1, pig = id === 2, deer = id === 3,
      alpaca = id === 4, fox = id === 5, panda = id === 6, pony = id === 7
    const shaggy = lamb || alpaca
    const x = duck ? 23 : 22
    const bob = walk ? up : Number(pose >= 2)
    const y = (alpaca ? 17 : pony ? 22 : deer ? 21 : 20) + (nap ? 5 : 0) + bob
    const body = (nap || duck ? 30 : 29) + bob
    const dot = (x,y,color) => r(x,y,2,2,color)
    function highlight(a,b,color = milk) {
      r(a,b,4,2,color)
      r(a-2,b+2,2,1,color)
    }
    function roundFur(a,b,w,h,s,m,bg,hi) {
      e(a,b,w,h,s)
      e(a,b-1,w,h-1,m)
      e(a,b-2,w-1,h-2,bg)
      if (hi) highlight(a-Math.round(w/2),b-h+2,hi)
    }
    function fluff(a,b,size) {
      e(a,b,size,size,mid)
      e(a,b-1,size,size-1,base)
      e(a-1,b-2,size-2,size-2,light)
    }
    function eye(a,b) {
      if (blink || nap || happy) {
        r(a-2,b,5,1,panda ? cream : coal)
        r(a-1,b+(nap ? 1 : -1),3,1,panda ? cream : coal)
        return
      }
      e(a,b,2,3,coal)
      r(a-1,b+2,3,1,pony || alpaca ? '#7069b2' : '#945664')
      dot(a-1,b-2,milk)
      d(a+1,b,milk)
    }
    function heart(a,b) {
      for (const side of [-1,1]) e(a+side*2,b,2,2,'#b6285a')
      for (let j=0;j<5;j++) r(a-4+j,b+j,9-j*2,1,'#b6285a')
      for (const side of [-1,1]) e(a+side*2,b,1,1,'#ff5480')
      for (let j=0;j<3;j++) r(a-2+j,b+1+j,5-j*2,1,'#ff5480')
      r(a-2,b-1,2,1,'#fff2e3')
    }
    // Tails move independently from the feet.
    const ty = body - 4 + swing
    if (fox) {
      e(7,ty,5,8,dark)
      e(7,ty-1,5,7,mid)
      e(6,ty-3,4,6,base)
      e(6,ty-5,4,4,cream)
      l(3,ty-11,8,ty-6,milk,2)
      r(4,ty-9,3,4,milk)
      r(5,ty-3,2,3,cream)
    } else if (pig) {
      e(4,ty-1,3,3,mid)
      e(4,ty-1,2,2,0)
      l(4,ty-1,9,ty+4,low,2)
      r(2,ty-3,3,1,light)
    } else if (pony) {
      for (let i=0;i<3;i++) {
        const color = ['#7f60d9','#ed77c3','#ffd15b'][i]
        l(11,ty-3+i*2,4,ty+i*2,color,3)
        l(4,ty+i*2,1+i,ty+6+i*2,color,2)
        d(5,ty+i*2,milk)
      }
    } else if (shaggy) fluff(5,ty+1,4)
    else if (duck) {
      l(3,ty-1,9,ty+4,mid,4)
      l(3,ty-2,10,ty+3,base,3)
      r(3,ty-2,3,1,light)
    } else {
      e(5,ty+2,3,4,panda ? coal : dark)
      e(5,ty+1,2,3,panda ? slate : cream)
    }
    layer()
    function leg(a,front) {
      const dir = (a < 16) === front ? 1 : -1
      const step = walk ? dir * swing * 2 : 0
      const foot = 39 - (walk && (dir===1 ? pose===0 : pose===2) ? 2 : 0)
      const toe = duck ? '#f27c21' : panda || fox ? coal : dark
      const fur = duck ? '#f89b2c' : panda ? slate : front ? mid : low
      l(a-2,body+1,a-2+step,foot-4,fur,4)
      r(a-2+step,foot-2,5,3,toe)
      if (duck) r(a+step,foot-1,5,2,'#ff8b25')
      r(a-1+step,foot-2,3,1,duck ? gold : panda || fox ? slate : front ? low : dark)
    }
    if (duck) leg(22,false)
    else {
      leg(14,false)
      leg(27,false)
    }
    layer()
    leg(9,true)
    if (!duck) leg(21,true)
    roundFur(16,body,12,7,low,mid,base,light)
    if (panda) {
      e(21,body,7,7,coal)
      e(21,body,6,6,slate)
      e(14,body,6,6,pearl)
      e(13,body-1,6,5,milk)
    }
    if (shaggy) {
      for (const [a,b] of [[8,-4],[7,0],[10,3],[16,4],[23,3],[25,-2]]) fluff(a,body+b,4)
      if (alpaca) {
        r(17,y+4,10,body-y-1,mid)
        r(19,y+4,8,body-y-2,base)
        e(22,body-1,4,5,cream)
        r(16,body-2,12,3,'#cc347c')
        r(16,body-2,10,2,'#fe6382')
        e(23,body+1,2,2,dark)
        dot(22,body,gold)
      }
    }
    if (deer) {
      for (const [a,b] of [[6,-2],[9,1],[13,3],[7,4]]) dot(a,body+b,cream)
      e(23,body+2,4,4,cream)
    }
    if (fox) e(22,body+2,4,4,cream)
    if (duck || pony) {
      const flit = body + (happy ? -2 : 0) + swing
      if (pony) {
        for (let i=2;i>=0;i--) {
          const a=3+i, b=flit-11+i*5
          l(a,b,12,flit+1+i,low,4)
          l(a,b,12,flit+i,light,3)
          l(a,b,11,flit-1+i,milk,2)
        }
      } else {
        roundFur(11,flit,6,4,dark,mid,base,light)
        r(6,flit+1,2,1,light)
      }
    }
    layer()
    // The pair of ears and the fawn's small velvet antlers sit behind the face.
    for (const dir of [-1,1]) {
      const a=x+dir*10, b=y-7+(dir<0 ? swing : 0)
      if (panda) {
        e(a,b-1,5,5,coal)
        e(a,b-2,4,3,slate)
        r(a-2,b-4,2,1,'#82739c')
      }
      if (lamb || deer) {
        e(a+dir*3,b+2,5,3,lamb ? '#844245' : dark)
        e(a+dir*3,b+1,5,3,lamb ? '#ae6558' : base)
        e(a+dir*3,b+2,3,2,petal)
        if (deer) {
          const antler = x+dir*5
          l(antler,b-1,antler+dir*2,b-9,dark,2)
          l(antler+dir,b-4,antler+dir*4,b-6,dark,2)
          r(antler+dir*2,b-9,1,3,'#ffcd85')
        }
      }
      if (pig) {
        e(a,b,4,5,low)
        e(a,b-1,4,4,base)
        e(a+dir,b,3,3,'#f46476')
        r(a+dir*3,b,2,4,mid)
        r(a-2,b-4,3,1,light)
      }
      if (alpaca || fox || pony) {
        const tip = b - (alpaca ? 7 : 8)
        if (alpaca) {
          e(a,b-2,3,5,mid)
          e(a,b-3,3,4,base)
          r(a-1,tip+2,2,5,'#fd90b8')
        } else {
          for (let i=0;i<12;i++) {
            r(a+dir*2-(dir>0 ? i : 0),tip+i,i+2,1,i<3 && fox ? coal : mid)
            if (i>=3) r(a+dir*2-(dir>0 ? i-2 : -1),tip+i,i-1,1,fox ? cream : '#ff99c1')
          }
        }
      }
    }
    layer()
    if (duck) {
      l(x-4,y-10,x-7,y-14,base,2)
      l(x-3,y-10,x-2,y-14,base,2)
      dot(x-7,y-14,light)
    }
    const face = lamb ? ['#81434a','#a45c4e','#c37a58','#edab7b'] : [low,mid,base,light]
    roundFur(x,y,duck ? 13 : 12,10,...face)
    if (shaggy || fox || panda) {
      if (fox) {
        for (const dir of [-1,1]) {
          const a=x+dir*8
          e(a,y+4,6,4,pearl)
          e(a,y+3,6,4,cream)
          e(a,y+3,5,3,milk)
          dot(a+dir*5,y,cream)
        }
        e(x,y+6,7,3,cream)
      } else if (panda) {
        for (const dir of [-1,1]) {
          e(x+dir*6,y+1,4,5,slate)
          e(x+dir*7,y+2,4,4,coal)
        }
      } else {
        for (const dir of [-1,1]) fluff(x+dir*9,y-6,4)
        for (let i=-1;i<=1;i++) fluff(x+i*5,y-9+Math.abs(i),4)
      }
    }
    if (deer) {
      for (const dir of [-1,1]) {
        e(x+dir*5,y+3,5,5,cream)
        dot(x+dir*4,y-6,cream)
        dot(x+dir*8,y-4,cream)
      }
      e(x,y+6,5,3,cream)
      dot(x,y-4,cream)
    }
    if (pony) {
      for (let i=0;i<3;i++) {
        const a=x-8+i*4, b=y-6-i+(i===0 ? swing : 0)
        e(a,b,4,5,'#7962c9')
        e(a,b-1,4,4,['#f185cb','#ad81ed','#6cb1ff'][i])
        r(a-2,b-3,3,1,milk)
      }
      for (let i=0;i<11;i++) {
        const a=x+5-Math.floor(i*.58)
        r(a,y-18+i,3+Math.floor(i*.53),1,K)
        if (i>0 && i<10) r(a+1,y-18+i,1+Math.floor(i*.53),1,i%3 ? gold : '#ed8821')
      }
      r(x+4,y-14,1,4,milk)
    }
    for (const dir of [-1,1]) {
      const a=x+dir*6+1
      r(a+dir*2-2,y+4,4,2,pig ? '#f15a76' : rose)
      r(a+dir*2-2,y+4,2,1,petal)
      eye(a,y)
    }
    const nose=x+1
    if (duck) {
      e(nose+1,y+5,5,2,'#b9401c')
      e(nose+1,y+4,5,2,'#fc751c')
      r(nose-3,y+3,10,2,'#ff9e24')
      r(nose-2,y+3,4,1,'#ffe77d')
    } else if (pig) {
      e(nose,y+4,5,3,dark)
      e(nose,y+3,5,3,'#f97087')
      r(nose-2,y,5,1,petal)
      for (const dir of [-1,1]) r(nose+dir*2-1,y+2,2,3,'#9b3e5e')
    } else if (pony) {
      e(nose+1,y+5,6,3,light)
      d(nose-1,y+4,dark)
      d(nose+4,y+4,dark)
      r(nose,y+6,3,1,K)
    } else {
      if (alpaca || lamb) e(nose,y+4,5,4,cream)
      r(nose-1,y+2,3,2,coal)
      d(nose,y+4,K)
      r(nose-2,y+5,2,1,K)
      r(nose+1,y+5,2,1,K)
    }
    if (happy) heart(5,6+up)
    else if (nap) {
      r(4,7-up,6,1,light)
      l(9,7-up,4,12-up,light)
      r(4,12-up,6,1,light)
    }
    draw(ctx)
    return sprite
  }
  return (id,t,mood) => {
    const pace = mood === 'walk' ? 10 : mood === 'happy' ? 8 : mood === 'sleep' ? 2 : 3
    const pose = Math.floor(t*pace+id) & 3
    const blink = t > 0 && (t+id*.27+.34) % 3.6 < .14 && (mood === 'idle' || mood === 'walk')
    const key = id+'-'+mood+'-'+pose+'-'+blink
    if (!cache.has(key)) cache.set(key,make(id,pose,mood,blink))
    return cache.get(key)
  }
})()

function drawPasturePal(g, id, x, y, size, t = 0, mood = 'idle', facing = 1) {
  if (!Number.isInteger(id) || id < 0 || id > 7) return
  const frame = pasturePalFrame(id,t,mood)
  const hop = mood === 'happy' ? Math.round(3*Math.abs(Math.sin(t*7))) : 0
  g.save()
  g.imageSmoothingEnabled = false
  g.translate(Math.round(x), Math.round(y))
  g.scale((facing < 0 ? -1 : 1)*size/42, size/42)
  g.fillStyle = '#41253b45'
  g.fillRect(-14,-3,25,3)
  g.fillRect(-11,-4,19,4)
  g.drawImage(frame,-21,-41-hop)
  g.restore()
}
