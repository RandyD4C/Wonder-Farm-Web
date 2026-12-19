// The water and aquascape are cached as one pixel layer per exhibit.
// Only suspended particles, fronds and reflections need the live clock.
const drawOceanTank = (() => {
  const { sin, cos, round, floor, abs, max, sqrt, PI } = Math
  const cache = []
  let viewport
  const water = [
    ['#a1ffeb','#16c7cd','#148cc1','#125292','#1c7cb3','#1a629a','#244881'],
    ['#fff4a6','#49c2b5','#18839e','#254779','#277a91','#245e7a','#253f6c'],
    ['#79dbff','#5b69d1','#33308f','#16134f','#36308d','#292075','#1c1257']
  ]
  const weed = [
    ['#14375d','#0b7c81','#35ce8d','#c8ff8d'],
    ['#263651','#267b6b','#9bc556','#fff28b'],
    ['#24104e','#862e94','#ee6ed1','#ffb9ed']
  ]
  function brush(g) {
    function box(x,y,w,h,color) {
      g.fillStyle=color
      g.fillRect(round(x),round(y),round(w),round(h))
    }
    function oval(x,y,rx,ry,color) {
      for (let i=-ry;i<=ry;i++) {
        const w=round(rx*sqrt(1-i*i/(ry+.25)**2))
        box(x-w,y+i,2*w+1,1,color)
      }
    }
    function line(x,y,u,v,color,r=1) {
      const d=max(1,abs(u-x),abs(v-y))
      for(let i=0;i<=d;i++) box(x+(u-x)*i/d,y+(v-y)*i/d,r,r,color)
    }
    return { box,oval,line }
  }
  function paint(k) {
    const board=document.createElement('canvas')
    board.width=360
    board.height=200
    const g=board.getContext('2d')
    const {box,oval,line}=brush(g)
    let seed=941+k
    function roll(n) {
      seed=(Math.imul(1664525,seed)+1013904223)>>>0
      return floor(seed*n/4294967296)
    }
    const ruins=k===1, deep=k===2, w=water[k], alg=weed[k]
    const depth=g.createLinearGradient(0,0,0,182)
    ;[0,.20,.62,1].forEach((p,i)=>depth.addColorStop(p,w[i]))
    box(0,0,360,200,depth)
    // Flecks of light from a rippled surface.
    for(let j=0;j<3;j++) {
      for(let i=0;i<245;i++) {
        const y=roll(14+j*3)
        const c=deep?'#bfe4ff':ruins?'#fff3a7':'#ebfff9'
        box(roll(360),y,roll(13)+1,1+roll(2),c+(y<8?'53':'24'))
      }
    }
    function glow(x,y,r,color) {
      const light=g.createRadialGradient(x,y,0,x,y,r)
      light.addColorStop(0,color+'9a')
      light.addColorStop(.55,color+'48')
      light.addColorStop(1,color+'00')
      box(x-r,y-r,2*r,2*r,light)
    }
    function frond(x,y,h,p) {
      const dir=roll(2)?1:-1
      const wave=roll(6)
      for(let i=0;i<h;i++) {
        const u=x+dir*(sin(i*.17+wave)*2+sin(i*.06)*3)
        box(u,y-i,2,2,p[0])
        if(i%5===0) {
          const s=i%10===0?1:-1
          const r=round((1-i/h)*3+2)
          line(u,y-i,u+s*r,y-i-r*1.5,p[0],3)
          line(u,y-i-1,u+s*r,y-i-r*1.5,p[2],2)
          box(u+s*r,y-i-r*1.5,1,1,p[3])
        }
      }
    }
    function coral(x,y,len,a,depth,p) {
      const u=x+len*sin(a),v=y-len*cos(a)
      const r=depth+1
      line(x,y,u,v,p[0],r+2)
      line(x+1,y,u+1,v,p[1],r)
      line(x+1,y,u+1,v,p[2],1)
      if (!depth) {
        oval(u+1,v,2,2,p[1])
        box(u,v-1,2,1,p[3])
        return
      }
      coral(u,v,len*.77,a*.67-.32-roll(5)*.09,depth-1,p)
      coral(u,v,len*.68,a*.62+.4+roll(5)*.09,depth-1,p)
    }
    // Successive underwater ridges give the tank depth without darkening the fish.
    for(let j=0;j<3;j++) {
      const color=w[4+j]
      for(let x=-8;x<370;x+=3) {
        const h=95+23*j+sin(x*.045+j*8)*9+sin(x*.081+j)*5-27*(abs(x-177)/178)**2+roll(6)
        box(x,h,5,170-h,color)
        if(roll(10)===0) coral(x,h+6,4+roll(7),.35,2,[color,color,color,color])
        if(roll(13)===0) frond(x,h+9,13+roll(22),[color,color,color,color])
      }
    }
    // Sunken gateways, with curved stone courses and fluted pillars.
    function arch(x,y,r,back) {
      const p=back?['#236581','#256f88','#28778e','#327f91','#3f8a95','#529a9e']:
        ['#27335a','#575175','#936779','#d59269','#ffce64','#fff3a8']
      const b=round(r*.43)
      for(let i=-r-b;i<=r+b;i++) {
        const top=sqrt(max(0,(r+b)**2-i*i))
        const low=sqrt(max(0,r*r-i*i))
        box(x+i,y-top,1,top-low+2,p[0])
        if(top-low>4) {
          box(x+i,y-top+2,1,top-low-3,p[2])
          box(x+i,y-top+2,1,3,p[4])
          box(x+i,y-low-3,1,2,p[3])
        }
      }
      for(let i=0;i<=12;i++) {
        const a=PI*i/12
        line(x+r*cos(a),y-r*sin(a),x+(r+b-1)*cos(a),y-(r+b-1)*sin(a),p[0])
      }
      for(const side of [-1,1]) {
        const col=round(x+side*(r+b/2))
        const stripe=(v,y1,y2,c)=>box(col-v,y+y1,2*v+1,y2,c)
        stripe(b/2,0,166-y,p[0])
        stripe(b/2-1,0,166-y,p[2])
        for(let dx=-b/2+2;dx<b/2;dx+=4) {
          box(col+dx,y,1,166-y,p[3])
          box(col+dx+1,y,2,166-y,p[1])
        }
        for(let h of [-2,13,round((145-y)/2),140-y,150-y]) {
          stripe(b/2+3,h,7,p[0])
          stripe(b/2+2,h+1,4,p[3])
          stripe(b/2+2,h+1,1,p[5])
          stripe(b/2+1,h+3,2,p[4])
        }
        if(!back) for(let i=0;i<10;i++){
          const u=col-b/2+roll(b)
          box(u,y-3,2,roll(16),alg[1])
          box(u,y-5,2,2+roll(5),alg[2])
        }
      }
      oval(x,y-r-b/2,6,7,p[0])
      oval(x,y-r-b/2,5,6,p[4])
      oval(x,y-r-b/2,3,4,back?p[3]:'#21d9be')
      box(x-1,y-r-b/2-3,2,2,p[5])
    }
    if(ruins) {
      for(const x of [99,154,209,264]) arch(x,115,19,true)
      arch(37,87,32,false)
      arch(324,86,30,false)
      for(let i=0;i<4;i++) {
        box(116-i*7,142+i*5,133+i*14,5,'#24456a')
        box(116-i*7,142+i*5,133+i*14,2,'#467c92')
      }
    }
    if(deep) {
      for(let x=0;x<360;x+=3) {
        const reach=max(0,1-Math.min(x,360-x)/87)
        const r=round(reach*(42+sin(x*.38)*10+sin(x*.2)*15+roll(14)))
        box(x,0,4,r,'#1a1849')
        box(x,r-2,4,4,'#6331a0')
      }
    }
    // Thick and thin rays travel further apart towards the floor.
    for(const [sx,width] of [[29,10],[66,3],[121,11],[145,34],[185,5],[242,17],[288,5],[328,27]]) {
      for(let y=0;y<175;y+=2) {
        const shift=(sx/630-.57)*y
        g.globalAlpha=.22*(1-y/175)
        box(sx+shift,y,width*(1+y/199),2,deep?'#d0baff':ruins?'#fff3b0':'#c1ffff')
      }
    }
    g.globalAlpha=1
    const sand=deep?['#403398','#7761c1','#a375d5','#dc99ec']:ruins?
      ['#83606c','#c4816b','#edb66e','#ffdf86']:['#44899c','#92bfaa','#f1ca87','#ffe7a1']
    for(let x=0;x<360;x++) {
      const y=154+4*sin(x*.049)+2*sin(x*.086)
      box(x,y,1,55,sand[0])
      for(let i=1;i<=3;i++)box(x,154+i*7+sin(x*.045+i*3)*6,1,58,sand[i])
      box(x,190+sin(x*.04)*4,1,18,sand[2])
    }
    for(let i=0;i<480;i++) {
      const x=roll(360), y=162+roll(38)
      box(x,y,roll(4)+1,1,roll(2)?'#fff8df77':'#52438a59')
    }
    const rocks=deep?['#151541','#302163','#542884','#9b5cc4']:ruins?
      ['#222952','#394565','#686078','#b88a7b']:['#163260','#195078','#357b97','#54b6ae']
    function stone(x,y,r) {
      const h=round(r*.61)
      oval(x,y,r,h,rocks[0])
      oval(x,y-2,r-1,h-1,rocks[1])
      oval(x-2,y-h*.48,r*.86,round(h*.62),rocks[2])
      oval(x-3,y-h*.78,r*.65,round(h*.32),rocks[3])
      for(let i=0;i<r;i++) box(x+roll(r)-r/2,y+roll(h)-h*.92,2,2,rocks[roll(3)+1])
    }
    for(const s of [-1,1]){
      const origin=s===1?0:359
      for(let i=0;i<16;i++) {
        const d=roll(98)
        stone(origin+d*s,132+d*.49+roll(21),9+roll(18))
      }
    }
    function jewel(x,y,h,lean,p) {
      const span=round(h*.155)
      for(let i=0;i<h;i++){
        const dx=x+lean*i
        const r=round(span*Math.min(1,(h-i)*4/h))
        box(dx-r-1,y-i,r*2+3,1,'#222057')
        box(dx-r,y-i,r*2,1,p[0])
        box(dx-r,y-i,r,1,i<h*.75?p[1]:p[2])
        box(dx-r,y-i,2,1,p[3])
        box(dx+1,y-i,1,1,p[2])
        box(dx+r-1,y-i,1,1,p[1])
      }
    }
    const mint=['#164294','#266de4','#6effed','#cffffc']
    const rose=['#751774','#e33ea2','#ffa3cb','#fff5da']
    const amber=['#854158','#e8784c','#ffbb51','#fff49a']
    if(deep) {
      for(const [x,y,h] of [[18,158,77],[78,177,38],[291,180,30],[333,168,87],[358,136,46]]) {
        glow(x,y-h*.65,h*.73,'#905fff')
        jewel(x-9,y,h*.7,-.36,rose)
        jewel(x+8,y,h*.82,.37,mint)
        jewel(x,y,h,-.06,mint)
        jewel(x,y,h*.47,.18,rose)
      }
      for(let i=0;i<8;i++) {
        const x=48+roll(270), y=130+roll(40)
        glow(x,y,12,'#df62ff')
        box(x-2,y,4,1,'#ffe8ff')
        box(x,y-2,1,4,'#ffe8ff')
      }
    } else {
      if(!ruins) {
        coral(22,159,23,-.1,4,rose)
        coral(60,176,15,.2,3,amber)
        coral(342,159,26,-.32,4,amber)
        coral(303,167,16,-.21,3,rose)
      } else {
        coral(20,160,15,.4,3,rose)
        coral(318,174,13,-.3,3,amber)
      }
    }
    for(const [x,y,h] of [[6,170,93],[39,181,62],[54,182,34],[97,186,27],[276,181,21],[333,179,57],[357,163,96]]) {
      frond(x,y,h,alg)
      frond(x-5,y,h*.69,alg)
    }
    for(let i=0;i<38;i++) {
      const d=roll(105)
      stone(i%2?d:360-d,181+d*.19+roll(7),6+roll(12))
    }
    for(let i=0;i<18;i++) {
      const x=74+roll(218), y=176+roll(21)
      oval(x,y,3+roll(3),2,rocks[1])
      oval(x-1,y-1,3,1,rocks[3])
    }
    if(ruins) {
      const x=96, y=169, wood='#793843',ink='#442341',gold='#ffc842'
      oval(x,y+16,28,4,'#995568')
      glow(x,y-8,41,'#ffd855')
      oval(x,y-7,21,11,ink)
      oval(x,y-7,19,9,gold)
      oval(x,y-6,17,7,wood)
      box(x-21,y,43,17,ink)
      box(x-19,y+2,39,12,wood)
      for(let i=0;i<3;i++)box(x-18,y+2+i*4,37,2,'#bd6051')
      for(let i of [-16,12])box(x+i,y,5,15,gold)
      box(x-21,y-1,43,3,gold)
      box(x-20,y,41,1,'#fff3a1')
      box(x-4,y+1,9,8,gold)
      box(x-1,y+3,3,4,ink)
      for(let i=0;i<25;i++){
        const a=roll(34)-16
        const b=y-3-roll(5)
        oval(x+a,b,3,2,gold)
        box(x+a-1,b-1,3,1,'#fffad1')
      }
      jewel(x+7,y-3,11,.3,mint)
      for(let i=0;i<14;i++) {
        const a=roll(44)+109, b=182+roll(12)
        oval(a,b,4,2,'#ca7037')
        oval(a,b-1,4,1,gold)
      }
    } else {
      // Pearl in a scalloped shell.
      const x=245,y=183
      glow(x,y-9,29,deep?'#79ffff':'#ffc9de')
      for(let d=-3;d<=3;d++){
        const u=x+d*5,v=y-18+abs(d)*3
        oval(u,v,5,6,rose[0])
        oval(u,v,4,5,rose[2])
        line(u,v,x,y,rose[1],3)
      }
      oval(x,y,19,5,rose[0])
      oval(x,y-2,18,4,rose[2])
      oval(x,y-7,8,8,'#805697')
      oval(x,y-8,7,7,'#6bd5f3')
      oval(x-1,y-10,6,5,'#ddfaff')
      oval(x-3,y-11,2,2,'#ffffff')
    }
    for(const [x,y] of [[155,180],[215,193],[306,182],[52,189]]) {
      const p=deep?mint:rose
      for(let j=0;j<5;j++){
        const a=j*PI*.4+.3
        line(x,y,x+8*sin(a),y+6*cos(a),p[0],3)
        line(x,y,x+7*sin(a),y+5*cos(a),p[1],2)
        line(x,y,x+5*sin(a),y+4*cos(a),p[2])
      }
      box(x,y,3,2,p[3])
    }
    return board
  }
  return function drawOceanTank(g,t,theme=0) {
    const k=theme===2?2:theme===1?1:0
    const {box,oval}=brush(g)
    g.save()
    if (!viewport) {
      viewport=new Path2D()
      viewport.rect(0,0,360,200)
    }
    g.clip(viewport)
    g.imageSmoothingEnabled=false
    g.drawImage(cache[k]??=paint(k),0,0)
    // Waterline and short moving caustic streaks.
    for(let i=0;i<55;i++) {
      const x=(i*139+sin(t*.87+i*.53)*8+368)%360
      box(x,4+(i*23)%18+sin(t*1.9+i)*2,6+3*cos(i+t*1.7),1,'#ebffff70')
      if (i<22) box(93+i*8+8*sin(t*.72+i),158+(i*31)%39,6+4*sin(t+i),1,'#ffffea88')
    }
    for(let i=0;i<64;i++) {
      const x=i*113%343+8+cos(t*.8+i*41)*6
      const y=200-((i*173+t*6)%200)
      const h=sin(t*2+i)
      if (h>.96) {
        box(x-2,y,5,1,'#fffde0ad')
        box(x,y-2,1,5,'#fffde0ad')
      } else box(x,y,1,1,h>0?'#ecfaffb2':'#f5fff84e')
    }
    for(const [x,y] of [[37,172],[112,154],[272,166],[336,172]]) {
      for(let j=0;j<7;j++) {
        const a=(t*(.06+j*.004)+j*.137+x*.128)%1
        const u=x+sin(t*1.1+j+x)*4+cos(x+a*10)*6, v=y*(1-a)
        const r=j%3+1
        if (r>1) {
          box(u-1,v+r,3,1,'#beffff87')
          box(u-r,v-r+1,1,2*r-1,'#c2ffff80')
          box(u+r,v-r+1,1,2*r-1,'#c2ffff80')
          oval(u,v,r-1,r-1,'#a0edfc2b')
          box(u-r+1,v-r+1,1,1,'#f6ffff')
          box(u+r-1,v+r-1,1,1,'#f6ffffa0')
        }
        box(u-1,v-r,2,1,'#f7fffd')
      }
    }
    const p=weed[k]
    for(const [x,y,h] of [[13,197,55],[67,199,31],[93,200,20],[290,201,29],[332,193,47],[349,201,66]]) {
      for(let j=-1;j<=1;j++) {
        const n=round(h*(1-abs(j)*.29)/3)
        for(let i=0;i<n;i++){
          const f=i/n, r=round(.4+2.7*sin(f*PI))
          const u=x+f*(j*13+6*sin(t*1.3+x+f*4+j*.6))
          box(u-r-1,y-i*3,r*2+2,3,p[0])
          box(u-r,y-i*3,r*2,3,p[1])
          box(u-r,y-i*3,r,3,f>.86?p[3]:p[2])
        }
      }
    }
    g.restore()
  }
})()
