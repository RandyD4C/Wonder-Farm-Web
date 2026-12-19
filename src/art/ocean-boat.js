// The launch and its skipper share a native pixel grid. The rod and the line
// use the same tip coordinates even on a mirrored or bobbing boat.
const skiffArt = (() => {
  const { sin, cos, round, abs, max, sqrt, PI } = Math
  const ink = '#322340', wine = '#882d42', red = '#dc3842', scarlet = '#ff6148',
    tea = '#994624', oak = '#d27933', gold = '#ffbd35', light = '#ffe880',
    white = '#fffef0', cream = '#ffedc1', gray = '#c9c6ce', slate = '#677494',
    deep = '#24436a', teal = '#227994', blue = '#31c1d1', foam = '#b6f6f5'
  function pen(g) {
    function r(x,y,w,h,color) {
      g.fillStyle = color
      g.fillRect(round(x),round(y),w,h)
    }
    function e(x,y,w,h,color) {
      for (let j = -h; j <= h; j++) {
        const z = round(w*sqrt(1-(j/(h+.1))**2))
        r(x-z,y+j,2*z+1,1,color)
      }
    }
    function l(x,y,u,v,color,width=1) {
      const n = max(1,round(max(abs(u-x),abs(v-y))))
      for (let i=0;i<=n;i++) r(x+(u-x)*i/n,y+(v-y)*i/n,width,width,color)
    }
    function frame(x,y,w,h,color,border=ink) {
      r(x,y,w,h,border)
      r(x+1,y+1,w-2,h-2,color)
    }
    function star(x,y) {
      r(x-2,y,5,1,light)
      r(x,y-3,1,7,light)
      r(x,y,1,1,white)
    }
    return {r,e,l,frame,star}
  }
  function lifeRing(p,x,y) {
    const {e,r} = p
    e(x,y,7,7,ink)
    e(x,y,6,6,gray)
    e(x,y-1,6,5,white)
    r(x-2,y-6,5,4,scarlet)
    r(x-2,y+3,5,4,red)
    r(x-6,y-2,4,5,red)
    r(x+3,y-2,4,5,scarlet)
    e(x,y,3,3,ink)
    e(x,y+1,2,2,tea)
    r(x-5,y-2,2,1,'#ffb99e')
    r(x-2,y-5,4,1,'#ffb99e')
  }
  function glass(p,x,y,w,h) {
    const {r,frame,l} = p
    frame(x,y,w,h,teal)
    r(x+1,y+2,w-2,h-4,blue)
    r(x+1,y+h-3,w-2,2,foam)
    l(x+1,y+5,x+4,y+2,foam)
    l(x+2,y+5,x+5,y+2,foam)
    l(x+w-4,y+h-4,x+w-2,y+h-6,white)
  }
  let cabin, hull
  function layer(draw) {
    const cv = document.createElement('canvas')
    cv.width=86
    cv.height=62
    const g = cv.getContext('2d')
    g.translate(43,61)
    draw(pen(g))
    return cv
  }
  function wheelhouse(p) {
    const {r,e,l,frame} = p
    // Mast, radio aerial, exhaust and turning light.
    l(-21,-54,-3,-36,deep)
    frame(-23,-58,3,25,oak)
    e(-22,-57,2,2,ink)
    r(-23,-58,3,2,gold)
    frame(-31,-41,7,14,wine)
    r(-30,-38,4,7,red)
    r(-29,-38,1,7,scarlet)
    frame(-32,-42,9,4,slate)
    frame(-14,-43,7,6,scarlet)
    r(-13,-42,2,3,light)
    // White pilothouse with brass struts and striped canvas awning.
    frame(-31,-35,27,20,cream)
    r(-30,-33,5,15,gray)
    r(-24,-33,18,14,white)
    r(-31,-25,26,2,oak)
    glass(p,-29,-32,8,10)
    glass(p,-19,-32,12,10)
    r(-18,-20,11,1,oak)
    frame(-34,-38,33,5,scarlet)
    r(-32,-39,29,1,ink)
    r(-31,-38,27,1,red)
    r(-32,-37,29,1,'#ffae73')
    for (let i=0;i<6;i++) {
      const x=-33+i*5
      r(x,-36,5,4,ink)
      r(x,-36,5,3,i%2?white:scarlet)
      r(x+1,-33,3,1,i%2?gray:red)
    }
    frame(-39,-20,6,14,slate)
    r(-38,-18,4,2,red)
    r(-36,-15,3,8,deep)
    frame(-34,-19,70,10,tea)
    r(-32,-18,65,3,oak)
    r(29,-22,2,6,ink)
    r(27,-23,6,2,ink)
    r(28,-22,4,1,light)
  }
  function bow(p) {
    const {r,e,l} = p
    for (let j=0;j<=19;j++) {
      const a = -36+Math.floor(j*.33)+max(0,j-15)
      const b = 39-Math.floor(j*.47)-max(0,j-13)
      const color = j===0||j===19?ink:j===1?light:j===2?oak:j===3?tea:j===4?ink:
        j<9?white:j<11?gray:j===11?wine:j===12?scarlet:j<16?red:j===16?wine:deep
      for (let x=a; x<=b; x++) {
        const y=-17+j-round(max(0,x-7)**2*(19-j)/4100)
        r(x,y,1,j===19 ? 1 : 2,x===a||x===b?ink:color)
      }
    }
    r(-26,2,52,1,ink)
    l(-32,-12,-30,-8,gray,2)
    for(const x of [-4,7,18]) {
      const y=x===18?-11:-10
      e(x,y,3,3,ink)
      e(x,y,2,2,gold)
      r(x-1,y-1,3,3,teal)
      r(x-1,y-1,2,1,foam)
    }
    l(-10,-4,21,-4,'#ff895e')
    l(22,-4,28,-6,'#ff895e')
    r(26,-13,4,2,tea)
    r(26,-13,3,1,light)
    lifeRing(p,-19,-12)
  }
  function captain(p,t,phase) {
    const {r,e,l,frame} = p
    const bite=phase==='bite', pull=phase==='reeling', happy=phase==='caught', lost=phase==='lost'
    const lift=happy?-round(3*abs(sin(t*6))):bite?-2:lost?2:pull?round(sin(t*13)):0
    const x=10+(pull?-2:lost?2:0), y=-34+lift
    // Shirt and fluttering bandana.
    e(x,-19,8,9,ink)
    e(x,-19,7,8,blue)
    r(x-5,-23,3,5,foam)
    const tailY=round(sin(t*6)*1.4)
    l(x-7,y+9,x-14,y+7+tailY,wine,4)
    l(x-7,y+9,x-13,y+7+tailY,scarlet,2)
    e(x,y+9,8,3,ink)
    e(x,y+9,7,2,red)
    r(x-5,y+8,10,1,scarlet)
    l(x+3,y+10,x+5,y+13,wine,3)
    l(x+4,y+10,x+5,y+12,scarlet,2)
    // Orange tabby, with white cheeks and three forehead stripes.
    e(x,y,11,9,ink)
    e(x,y,10,8,'#ff9833')
    e(x,y+3,10,6,ink)
    e(x,y+3,9,5,cream)
    e(x+1,y+3,8,4,white)
    e(x,y-1,10,5,'#ffad42')
    e(x+1,y+3,4,4,white)
    for (const i of [-1,1]) {
      r(x+i*8-1,y,3,1,tea)
      r(x+i*8-1,y+2,2,1,oak)
      r(x+i*7,y+3,3,1,'#ff8e78')
      r(x+i*10-1,y+4,4,1,ink)
      r(x+i*4-1,y-6,2,3,oak)
    }
    r(x,y-6,2,4,oak)
    for (const dx of [-4,5]) {
      const u=x+dx
      if (happy||lost||t%3.6<.12) {
        r(u-1,y+1,4,1,ink)
        if (happy) r(u,y,2,1,ink)
        if (lost) r(u,y+2,1,2,blue)
      } else {
        e(u,y,bite?2:1,bite?3:2,ink)
        r(u,y-1,1,1,white)
        if (bite) r(u+1,y+1,1,1,foam)
      }
    }
    r(x,y+2,2,1,'#a44246')
    if(bite||happy) {
      e(x+1,y+5,1,1,wine)
      r(x,y+5,2,1,scarlet)
    } else {
      r(x,y+3,1,1,ink)
      r(x-2,y+4,2,1,ink)
      r(x+1,y+4,2,1,ink)
    }
    // Straw hat with ears poking through its wide brim.
    const h=y-7
    e(x-1,h-2,8,6,ink)
    e(x-1,h-2,7,5,gold)
    r(x-5,h-6,7,2,light)
    r(x-6,h-4,2,1,oak)
    r(x+2,h-5,1,2,oak)
    r(x-8,h-3,15,3,red)
    r(x-6,h-3,8,1,scarlet)
    for (const d of [-1,1]) {
      for(let j=0;j<6;j++) {
        const a=x+d*9-(d>0?j:0)
        r(a,h-6+j,j+1,1,ink)
        if(j>=2) r(a+1,h-6+j,j-1,1,j>3?'#ff9974':gold)
      }
    }
    e(x-1,h,14,2,ink)
    r(x-13,h-1,25,2,gold)
    r(x-10,h-1,16,1,light)
    r(x-11,h+1,21,1,oak)
    for (let i=-8;i<10;i+=4) r(x+i,h,2,1,oak)
    r(x+3,h-3,3,2,teal)
    if (bite||happy) {
      if (bite) {
        frame(x+11,h-11,5,8,light)
        frame(x+11,h-2,5,4,light)
      } else {
        p.star(x+14,h-5)
        p.star(x-13,h-8)
      }
    }
    // Rod bend grows under load. Both paws and the brass reel follow the handle.
    const lean = pull ? sin(t*11)*.20 : sin(t*2.5)*.045
    const angle=({casting:1.08,waiting:.57,bite:.38,reeling:.83,caught:1.25,lost:.26}[phase]??.82)+lean
    const force = pull ? .75 + .16*sin(t*14) : bite ? .63 : .18
    const ax=x+11,ay=y+11
    let tx=ax,ty=ay
    const shaft=[]
    l(ax-6,ay+4,ax,ay,ink,3)
    for(let i=0;i<40;i++) {
      const a=angle-force*i/40
      tx+=cos(a)
      ty-=sin(a)
      r(tx-1,ty-1,i<12?3:2,i<12?3:2,ink)
      if(i<29) shaft.push([tx,ty])
    }
    shaft.forEach(([x,y],i)=>r(x,y,1,1,i%8<2?white:gold))
    e(ax+2,ay+3,3,3,ink)
    e(ax+2,ay+3,2,2,gold)
    r(ax+2,ay+3,1,1,tea)
    for(const d of [0,1]) {
      const a=ax-7+d*6, b=ay+3-d*3
      e(a,b,3,3,ink)
      e(a,b,2,2,white)
      r(a-1,b+2,3,1,'#ffa136')
    }
    e(tx,ty,1,1,wine)
    r(tx,ty,1,1,white)
    return [round(tx),round(ty)]
  }
  function boat(g,x,y,t=0,facing=1,speed=0,phase='idle') {
    if (!cabin) {
      cabin=layer(wheelhouse)
      hull=layer(bow)
    }
    const side=facing<0?-1:1
    const u=round(x), v=round(y)
    const b=round(sin(t*3)*1.15+speed*sin(t*9))
    const p=pen(g), {r,e}=p
    g.save()
    g.imageSmoothingEnabled=false
    g.translate(u,v)
    g.scale(side,1)
    e(-2,1,36,4,'#14245073')
    for(let i=0;i<24;i++) {
      const f=(t*(.42+speed*.72)+i*.213)%1
      const direction=i%2?-1:1
      const dx=30+14*f+speed*45*f
      const dy=1+sin(i*9)*3+f*3
      r(-dx,dy,round(2+5*(1-f)),1,i%3?foam:white)
      if(i<14) r(33+f*10,dy,3,1,i%2?white:foam)
      if(speed>.12) r(28+13*f,(dy-3)-sin(PI*f)*(5+i%5)*speed,2,1,white)
      if(i<8) r(direction*(i*4+f*3),5+sin(i*23+t),4,1,foam)
    }
    g.translate(0,b)
    g.drawImage(cabin,-43,-61)
    for(let i=0;i<14;i++) {
      const dy=round(sin(i*.4-t*6)*i/9)
      const h=8-Math.floor(i/2)
      r(-24-i,-57+dy,1,h+1,wine)
      r(-24-i,-57+dy,1,h,i%7===5?light:scarlet)
    }
    const [tx,ty]=captain(p,t,phase)
    g.drawImage(hull,-43,-61)
    for(let i=0;i<8;i++) r(-29+i*8,2+sin(t*5+i),5,1,'#acfaffcc')
    g.restore()
    return {x:u+tx*side,y:v+b+ty}
  }

  function makeIcon(id) {
    const cv=document.createElement('canvas')
    cv.width=cv.height=36
    const g=cv.getContext('2d')
    g.translate(18,18)
    const p=pen(g),{r,e,l,frame}=p
    if (id==='boat') {
      frame(-8,-14,3,12,gold)
      r(-15,-13,7,5,ink)
      r(-14,-12,6,3,scarlet)
      frame(-11,-7,16,13,cream)
      glass(p,-9,-6,11,9)
      frame(-13,-9,19,4,red)
      for(let i=0;i<11;i++) {
        const z=16-Math.floor(i*.62)
        r(-z,i+1,z*2,1,ink)
        if(i>0&&i<10) r(1-z,i+1,z*2-2,1,i===1?gold:i<6?white:red)
      }
      for(const n of [-6,0,6]) e(n,5,1,1,deep)
      for(let i=-15;i<=15;i++) {
        const offset=round(sin(i*.6))
        r(i,11+offset,1,3,teal)
        r(i,11+offset,1,1,foam)
      }
    } else if(id==='rod') {
      l(-13,11,3,-12,ink,4)
      l(-12,12,4,-11,gold,2)
      l(3,-12,11,-14,ink,3)
      l(4,-11,11,-13,gold)
      l(-14,11,-9,4,ink,5)
      l(-13,12,-8,5,tea,3)
      e(-4,7,5,5,ink)
      e(-4,7,4,4,teal)
      e(-4,7,2,2,light)
      r(12,-12,1,15,ink)
      e(12,5,4,6,ink)
      e(12,5,3,5,white)
      r(9,3,7,3,red)
      r(10,2,5,1,scarlet)
      r(12,11,1,3,ink)
      p.star(-8,-8)
    } else if (id==='basket') {
      e(0,-3,11,12,ink)
      e(0,-3,10,11,gold)
      e(0,-3,8,9,ink)
      e(0,-3,7,8,cream)
      for(const a of [-9,1]) {
        e(a+4,-3,6,5,ink)
        e(a+4,-3,5,4,a>0?scarlet:blue)
        r(a+1,-4,2,2,ink)
        r(a+4,-6,3,1,white)
      }
      for(let j=0;j<12;j++) {
        const w=14-Math.floor(j/4)
        r(-w,j+2,w*2,1,ink)
        if(j<11) r(1-w,j+2,w*2-2,1,j%3===1?tea:j>7?oak:gold)
      }
      for(let k=-9;k<=9;k+=3)r(k,3,1,10,oak)
      frame(-16,-1,32,5,oak)
      r(-15,0,30,1,light)
      frame(-3,3,6,5,light)
    } else if(id==='book') {
      frame(-12,-12,25,27,red)
      frame(-11,7,24,6,cream)
      r(-8,10,19,1,oak)
      frame(-14,-15,27,24,teal)
      frame(-11,-14,23,21,blue)
      r(-9,-13,20,2,foam)
      r(-13,-14,2,21,deep)
      e(0,-3,6,5,ink)
      e(0,-3,5,4,gold)
      r(1,-4,2,2,ink)
      r(-2,-6,3,1,light)
      r(-8,-6,2,7,ink)
      r(-7,-5,3,5,gold)
      r(4,9,5,7,wine)
      r(5,9,3,6,scarlet)
    } else {
      e(0,0,16,16,ink)
      e(0,0,15,15,oak)
      e(0,-1,14,14,light)
      e(0,0,12,12,ink)
      e(0,0,11,11,cream)
      for(let i=0;i<8;i++)r(round(9*cos(i*PI/4))-1,round(9*sin(i*PI/4))-1,2,2,tea)
      for(let j=-9;j<=9;j++) {
        const w=round(4*(1-abs(j)/9))
        r(-j-w,j,2*w+1,1,ink)
        if(w>0)r(1-j-w,j,2*w-1,1,j<0?red:blue)
      }
      e(0,0,3,3,ink)
      e(0,0,2,2,gold)
      r(-1,-1,2,1,white)
    }
    return cv
  }
  const icons=new Map()
  function icon(g,id,x,y,size=36) {
    if(!icons.has(id)) icons.set(id,makeIcon(id))
    g.save()
    g.imageSmoothingEnabled=false
    g.drawImage(icons.get(id),round(x-size/2),round(y-size/2),size,size)
    g.restore()
  }
  return {boat,icon}
})()
function drawOceanBoat(g,x,y,t,facing,speed,phase) {
  return skiffArt.boat(g,x,y,t,facing,speed,phase)
}
function drawOceanIcon(g,id,x,y,size) {
  skiffArt.icon(g,id,x,y,size)
}
