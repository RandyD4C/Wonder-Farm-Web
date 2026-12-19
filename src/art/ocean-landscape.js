// The fishing lanes are open below the harbor. Cache the coastline, reefs and water
// colors once per light setting; moving highlights and wildlife use the scene clock.
const drawOceanLandscape = (() => {
  const { sin, cos, abs, round, floor, sqrt, max, min, PI } = Math
  const cache = []
  function build(night) {
    const layer = document.createElement('canvas')
    layer.width = 480
    layer.height = 380
    const g = layer.getContext('2d')
    let seed = 1024
    const roll = n => floor((((seed = Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296) * n)
    const box = (x,y,w,h,c) => {
      g.fillStyle = c
      g.fillRect(round(x),round(y),round(w),round(h))
    }
    const dot = (x,y,c) => box(x,y,1,1,c)
    function oval(x,y,w,h,c) {
      h = max(1,round(h))
      for (let i=-h;i<=h;i++) {
        const n = round(w*sqrt(1-i*i/((h+.22)**2)))
        box(x-n,y+i,n*2+1,1,c)
      }
    }
    function line(x,y,u,v,c,r=1) {
      const n = max(1,round(max(abs(x-u),abs(y-v))))
      for (let i=0;i<=n;i++) box(x+(u-x)*i/n,y+(v-y)*i/n,r,r,c)
    }
    const mix = (a,b,t) => a.map((v,i)=>round(v*(1-t)+b[i]*t))
    const sky = night ? [[21,21,73],[70,59,153],[193,121,204]] :
      [[46,161,233],[100,213,250],[255,248,199]]
    for (let i=0;i<40;i++) {
      const j = i<20?0:1
      box(0,2*i,480,2,'rgb('+mix(sky[j],sky[j+1],(i%20)/20).join(',')+')')
    }
    if (night) {
      for (let i=0;i<160;i++) dot(roll(480),roll(65),'#fff6de99')
      seed = 1024 // The positions of island details must stay fixed at sunset.
    }
    const glow = night ? '#c1dcff' : '#fffdc3'
    for (const r of [45,36,28,24,21,18]) oval(286,38,r,r,glow+'39')
    oval(286,38,16,16,glow)
    oval(286,38,14,14,'#fffde5')
    if (night) {
      oval(281,31,3,2,'#dadcf2')
      oval(295,40,2,3,'#dadcf2')
      oval(283,46,4,3,'#e8e8f7')
    }
    // Stacked cloud banks.
    function cloud(x,y,w) {
      const color = night ? ['#554d99','#8266bf','#b088dd','#ffbcdb'] :
        ['#99e2fa','#cef5ff','#f6fff5','#fffad5']
      const puffs = [[.01,.05],[.15,.1],[.25,.09],[.41,.18],[.59,.12],[.70,.069],[.82,.096],[.96,.058]]
      for(let k=0;k<3;k++) for(const [u,size] of puffs) {
        const h=max(2,round(w*size))
        oval(x+w*u+k,y-h-k*1.5,h+max(2,w*.04)-k,h,color[k])
      }
      for(let i=0;i<10;i++) {
        const u=(i+roll(4)/5)*.09
        oval(x+w*u,y-1-roll(4),w*.085,roll(4)+1,color[1])
      }
      box(x-w*.06,y-1,w*1.14,3,color[0])
      box(x+w*.37,y+2,w*.45,1,color[3])
      for (let i=0;i<9;i++) box(x+roll(w)-6,y+roll(6),4+roll(19),1,color[1])
    }
    cloud(-22,36,84)
    cloud(139,46,69)
    cloud(208,59,34)
    cloud(324,38,44)
    cloud(382,51,105)
    cloud(42,56,60)
    const mountains = night ? ['#9562ba','#584a9c','#414188'] : ['#9adddf','#68bfcf','#419db7']
    for (let i=0;i<3;i++) {
      for (let x=0;x<480;x++) {
        const r = 13+i*4 + 12*sin(x*.025+i*2.1)+3*sin(x*.14+i)+roll(2)
        const y = round(74 + i*6 + 6*sin(x*.021+2) - r*min(1,abs(x-279)/120))
        if (y<79) box(x,y,1,80-y,mountains[i])
      }
    }
    box(0,79,480,2,night?'#ebb5f2':'#fffebd')

    // Raised sand bars and refraction soften the two changes in water depth.
    const sea = g.createImageData(480,300)
    const shallows = night ? [[46,148,189],[18,94,138],[19,59,126]] :
      [[64,227,223],[51,205,197],[15,147,174]]
    const reef = night ? [[65,126,202],[45,60,155],[39,29,107]] :
      [[66,199,242],[11,151,211],[13,88,169]]
    const trench = night ? [[87,105,198],[45,39,126],[25,16,76]] :
      [[77,167,230],[29,95,192],[32,46,128]]
    for (let y=0;y<300;y++) {
      const p = y/300, j=p<.5?0:1
      const rgb = a => mix(a[j],a[j+1],(p*2-j))
      const bands = [rgb(shallows),rgb(reef),rgb(trench)]
      const x1 = 153+sin(y*.052)*14+sin(y*.113)*5
      const x2 = 322+sin(y*.04+1)*15+sin(y*.133)*6
      for (let x=0;x<480;x++) {
        const d = x<240 ? x-x1 : x-x2, k=x<240?0:1
        const a = bands[k], b = bands[k+1]
        const f = min(1,max(0,round((d+roll(6)+32)/9)/8))
        const r = sin(x*.067+y*.134) + sin(y*.179-x*.045) + sin(x*.09+y*.33)
        const light = (r>1.85?7:r< -1.85?-6:0) + max(0,1-y/22)*40
        const i = (y*480+x)*4
        for(let m=0;m<3;m++) sea.data[i+m]=a[m]+(b[m]-a[m])*f+light
        sea.data[i+3]=255
      }
    }
    g.putImageData(sea,0,80)
    for(let i=0;i<28;i++) {
      const x = roll(550), w=3+roll(23)
      g.fillStyle=night?'#c7ccff0a':'#fff9cf0d'
      g.beginPath()
      g.moveTo(x,80);g.lineTo(x+w,80)
      g.lineTo(x-102+w,380);g.lineTo(x-145,380)
      g.fill()
    }
    const ink = '#372746', gold='#ffb343', foam='#c1ffff', lit='#ffefad'
    function coral(x,y,k,hot) {
      const c=hot?'#e74173':'#19c3b7', hi=hot?'#ffad92':'#95f9a4'
      for (const dir of [-1,1,0]) {
        const dx=round(k*.33*dir),dy=round(k*(dir ? .45 : 1))
        const v=y-dy
        line(x,y,x+dx,v,'#503467',4)
        line(x,y,x+dx,v,c,3)
        line(x+dx,v,x+dx,v-k*.26,c,3)
        line(x+dx,v,x+dx,v-k*.26,hi)
        for (const j of [-1,1]) {
          const u = x+dx+j*k*.22
          line(x+dx,v+1,u,v-k*.19,c,2)
          line(u,v-k*.19,u,v-k*.36,hi,2)
        }
      }
    }
    function stone(x,y,r,bottom) {
      const colors = bottom ? ['#282655','#433980','#6063ab','#8baed9'] :
        ['#383852','#5e5066','#aa7b7d','#e5b690']
      oval(x,y,r,r*.54,colors[0])
      oval(x,y-2,r-1,r*.51,colors[1])
      oval(x+1,y-r*.29,r*.8,r*.32,colors[2])
      oval(x+2,y-r*.48,r*.58,r*.16,colors[3])
      box(x-r*.35,y-r*.43,r*.46,1,colors[1])
    }
    function bed(x,y,w) {
      oval(x,y,w,w*.37,'#165274')
      for(let i=0;i<14;i++) {
        const u=x-w*.82+roll(w*1.6),v=y-roll(w*.36)
        stone(u,v,w*.18+roll(4),true)
        if(i%4===0)coral(u,v-2,round(w*.25)+roll(6),i%8===0)
      }
      for(let i=0;i<28;i++) {
        const u=x+roll(w*2)-w,v=y+roll(w*.4)
        box(u,v,roll(4)+1,1,i%2?'#84e0ea':'#e8fca9')
      }
    }
    g.globalAlpha=.22
    for(const [x,y,w] of [[24,231,29],[152,192,24],[203,307,32],[264,216,21],[328,294,28],[461,189,20],[100,322,25]]) bed(x,y,w)
    g.globalAlpha=1
    for(let i=0;i<510;i++) {
      const y=81+roll(299)
      box(roll(480),y,roll(y<120?13:8)+1,1,i%5?'#cefff338':'#3a30881a')
    }
    for(let i=0;i<160;i++) {
      const y=roll(150),w=roll(16)+2
      box(286+(roll(100)-50)*(.26+y*.007),81+y,w,1,night?'#eccaff46':'#fff8b957')
    }
    // Harbor and palm cay.
    function cay(x,y,w,h) {
      oval(x,y+8,w+8,h+3,'#14539675')
      oval(x,y+4,w+4,h+2,foam)
      oval(x,y+2,w,h+2,'#ffb772')
      oval(x,y,w,h+2,'#ffe79f')
      oval(x,y-7,w-7,h,'#84b54b')
      oval(x,y-9,w-10,h-1,'#c1ed61')
      for(let j=0;j<120;j++) {
        const a=roll(630)*.01
        const u=x+w*cos(a),v=y+h*sin(a)
        if (j%4===0)stone(u,v,3+roll(5),false)
        box(u+roll(9)-4,v+7+roll(5),roll(7)+2,1,'#fafce5')
      }
    }
    function bush(x,y,r) {
      oval(x,y,r,r,'#185967')
      oval(x,y-1,r-1,r-1,'#1c8b61')
      for(let i=0;i<12;i++) {
        const u=roll(r*1.4)-r*.7,v=roll(r)
        oval(x+u,y-v*.7,r*.3,r*.23,['#279849','#6cc548','#a1d745'][i%3])
      }
      oval(x+2,y-r*.9,r*.46,r*.18,'#cfe959')
    }
    function palm(x,y,h,dir) {
      const u=x+h*.23*dir,v=y-h
      for(let i=0;i<h;i++) {
        const r=i/h
        const a=round(x+r*r*(u-x))
        box(a-3,y-i,6,1,ink)
        box(a-2,y-i,4,1,i%5===0?'#874433':'#d37836')
        dot(a+1,y-i,lit)
      }
      for(let j=0;j<8;j++) {
        const d=j%2?1:-1, k=floor(j/2)
        for(let i=0;i<26;i++) {
          const f=i/25
          const px=u+d*round(h*(.55-.072*k)*f),py=v+round(h*(.12+sin(j*2)*.12)*f-h*(.15+.054*k)*sin(f*2.8)+k*1.7)
          const width=round(1+5*sin(PI*f)+(i%5===0?2:0))
          box(px,py,2,width+1,'#095457')
          box(px,py,2,width-1,['#27a855','#84c934','#209657','#48b43c'][k])
          box(px,py,2,1,'#ceee61')
        }
      }
      for(let j=0;j<3;j++) oval(u-5+j*5,v+4+j%2*4,3,3,'#864337')
    }
    function cottage(x,y,blue) {
      const red = blue ? '#1a85a7':'#ea4639'
      box(x-19,y-20,37,21,ink)
      box(x-17,y-19,33,18,'#f69956')
      box(x-16,y-18,20,17,'#ffda89')
      box(x-12,y-14,8,14,'#783137')
      box(x-11,y-13,6,12,'#a04a39')
      dot(x-7,y-7,gold)
      for(const j of [-1,8]) {
        box(x+j,y-14,7,8,'#703443')
        box(x+j+1,y-13,5,6,night?lit:'#5ac7e7')
        box(x+j+3,y-13,1,6,'#8f5342')
        box(x+j+1,y-11,5,1,'#8f5342')
        box(x+j-1,y-6,9,1,'#fcf2bb')
      }
      for(let k=0;k<15;k++) {
        box(x-9-k,y-33+k,16+2*k,2,ink)
        box(x-8-k,y-33+k,14+2*k,1,k%4?red:blue?'#48c6ce':'#ff8044')
        box(x-7-k,y-33+k,1,1,lit)
        box(x-6-k,y-33+k,2*k,1,'#ffdb85')
      }
      for(let k=0;k<4;k++)for(let j=0;j<3;j++)
        box(x-4+j*5+k,y-31+k*4,1,2,blue?'#54c3dd':'#ff8355')
      box(x-9,y-33,18,2,ink)
      box(x+8,y-38,5,6,ink)
      box(x+9,y-37,3,5,'#bd5550')
      box(x+7,y-39,7,2,ink)
      box(x+8,y-39,5,1,'#fed27f')
      box(x-10,y-26,6,6,ink)
      box(x-9,y-25,4,4,night?lit:'#41b7d8')
      box(x-22,y-19,43,2,'#6d343d')
      box(x-20,y-16,2,16,'#834339')
      box(x+17,y-16,2,16,'#834339')
      box(x-14,y,12,1,'#522f41')
      box(x-15,y+1,14,1,'#ffda89')
    }
    cay(445,107,76,19)
    cay(77,109,92,21)
    for (let i=0;i<16;i++) bush(4+i*9,86+roll(7),8+roll(9))
    for (let i=0;i<6;i++) bush(397+i*13,101+roll(5),9+roll(6))
    palm(438,102,51,1)
    palm(407,110,35,-1)
    palm(471,108,30,-1)
    for(let i=0;i<6;i++) bush(391+i*16,112+roll(2),5+roll(3))
    cottage(39,109,true)
    cottage(120,111,false)
    palm(15,110,43,1)
    // Tapered banded tower, lantern room and pointed roof.
    for(let i=0;i<50;i++) {
      const w=10+floor(i*.12),y=51+i
      const red=floor(i/11)%2===1
      box(77-w,y,w*2+1,1,ink)
      box(78-w,y,w*2-1,1,red?'#ca3041':'#aeaecf')
      box(73,y,w+4,1,red?'#f64a35':'#fff5d3')
      box(74+w,y,2,1,red?'#ff9962':'#ffffff')
    }
    for(const y of [59,76,92]) {
      box(74,y-4,7,8,'#9e5161')
      box(75,y-3,5,7,ink)
      box(76,y-2,3,4,night?lit:'#419dbb')
      box(74,y+4,7,1,'#ffbc85')
    }
    for (const [x,y] of [[68,58],[81,58],[71,69],[83,83],[67,88],[84,96],[83,74]]) {
      box(x,y,3,1,'#99463d70')
      box(x-2,y-1,2,1,'#99463d70')
    }
    box(64,35,27,16,ink)
    box(66,36,23,13,gold)
    box(70,37,15,10,lit)
    box(74,38,7,7,'#ffffed')
    for(const x of [69,84])box(x,36,2,15,ink)
    box(60,49,35,5,ink)
    box(61,50,33,2,'#f47c40')
    box(58,45,39,1,ink)
    for(let j=0;j<10;j++)box(59+j*4,45,1,5,ink)
    for(let j=0;j<12;j++) {
      box(74-j,23+j,7+2*j,2,ink)
      box(76-j,23+j,3+2*j,1,j%3?'#fb5740':'#c92d40')
      box(78,23+j,j,1,'#ff9160')
    }
    box(76,15,2,9,ink)
    oval(77,15,2,2,gold)
    box(60,99,34,6,ink)
    box(62,100,30,3,'#715577')
    for(const x of [20,57,65,91,101,137,148])bush(x,109+roll(3),6+roll(4))
    for(let i=0;i<12;i++)stone(6+i*11,117+roll(6),4+roll(6),false)
    // Boardwalk.
    box(111,130,76,10,'#275c8380')
    box(109,119,76,13,ink)
    box(110,128,74,3,'#985033')
    for(let i=0;i<13;i++) {
      const x=110+i*6
      box(x,120,5,8,'#e88a49')
      box(x,120,4,5,lit)
      box(x+1,121+roll(5),2,1,'#db7534')
    }
    for(const x of [113,136,159,182]) {
      box(x-2,117,6,19,ink)
      box(x-1,118,4,17,'#b86939')
      box(x,118,2,15,gold)
      box(x-2,117,6,3,lit)
      box(x-2,132,6,1,ink)
      box(x-5,136,11,1,foam)
    }
    for(const x of [119,124,129]){
      box(x,112,8,10,'#63324a')
      box(x+1,113,6,8,'#bc5431')
      box(x+2,113,4,8,'#ef9949')
      box(x+1,114,6,1,ink)
      box(x+1,119,6,1,ink)
      box(x,112,8,1,lit)
    }
    oval(148,129,6,6,ink)
    oval(148,129,5,5,'#fff1ce')
    box(147,124,3,11,'#ef473c')
    box(143,128,11,3,'#ef473c')
    oval(148,129,2,2,ink)
    oval(148,129,1,1,'#ad7348')
    // Small lamp on the end of the jetty.
    box(174,103,2,17,ink)
    box(171,99,8,9,ink)
    box(172,100,6,6,gold)
    box(173,101,4,5,lit)
    box(173,97,4,2,ink)
    for(const [x,y,w] of [[3,359,44],[49,377,38],[102,394,42],[156,390,32],[319,394,42],[389,379,42],[439,365,40],[475,352,42]]) {
      bed(x,y,w)
      for(let i=0;i<8;i++) {
        const u=x+roll(w)-w/2,h=7+roll(20)
        for(let j=0;j<h;j++) {
          const a=u+3*sin(j*.28+i)
          box(a,y+4-j,3,1,i%2?'#2e8298':'#3479b1')
          dot(a,y+4-j,'#71daa9')
        }
      }
      coral(x+5,y+3,17,true)
    }
    if (night) {
      box(0,0,480,380,'#230f553a')
      for(const [x,y] of [[77,42],[175,103],[122,101],[41,98]]) {
        for (let j=0;j<5;j++) oval(x,y,5+j*3,5+j*3,'#ffbd4e16')
        oval(x,y,2,2,'#fffcaf')
      }
    }
    return layer
  }
  return function drawOceanLandscape(g,t,night) {
    const id = night ? 1 : 0
    g.save()
    g.imageSmoothingEnabled = false
    g.drawImage(cache[id] ??= build(night),0,0)
    function box(x,y,w,h,c) {
      g.fillStyle=c
      g.fillRect(round(x),round(y),round(w),round(h))
    }
    function star(x,y,r) {
      box(x-r,y,2*r+1,1,'#fffceb')
      box(x,y-r,1,2*r+1,'#fffceb')
    }
    if (night) {
      const f = max(0,sin(t*.72))
      if(f>.01) {
        g.globalAlpha=f*.32
        g.beginPath()
        g.moveTo(76,40);g.lineTo(76+390*f,25);g.lineTo(76+390*f,77);g.lineTo(76,44)
        const grad=g.createLinearGradient(76,0,76+390*f,0)
        grad.addColorStop(0,'#ffeb8e');grad.addColorStop(1,'#ffefbb00')
        g.fillStyle=grad
        g.fill()
        g.globalAlpha=1
      }
      for(let i=0;i<14;i++) if(sin(t*2+i*8)>.84)star(i*29+41,i*31%42+4,1)
    }
    // Moving water crests use stable seeds, so the scene clock can slow down smoothly.
    for (let i=0;i<286;i++) {
      const u=t*1.75+i*5, v=sin(u)
      if (v<-.55) continue
      const x=(i*317)%480+sin(u*.5)*5, y=144+(i*107%223)+sin(t+i)*2
      const n=round((1+v)*(1+i%6))
      if(n<1) continue
      box(x,y,n,1,i%3?'#b4fff562':'#faffffbc')
      if(n>5) box(x+n-2,y+1,n*.65,1,'#d9fff280')
      if(n>8 && i%4===0)star(x+2,y,max(1,n-9))
    }
    for(let i=0;i<63;i++) {
      const y=i*17%141, u=t*2+i, w=round((1+sin(u))*6)
      if(w<1)continue
      const x=286+cos(i*67+t*.2)*(12+y*.29)
      box(x-w/2,y+82+cos(u),w,1,night?'#e3d1ff9e':'#fffaccb5')
      if(w>10 && i%3===0)star(x,82+y,1)
    }
    for(let i=0;i<4;i++) {
      const x=(t*7+226+i*17)%550-36, y=19+i*7+3*sin(t*1.25+i*5)
      const flap=round(sin(t*4+i)*2)
      for(const d of [-1,1])for(let n=0;n<6;n++){
        const h=y-round(1.3*sin(n*.6)-flap*n*.2)
        box(x+n*d,h+1,1,1,'#3d5282')
        box(x+n*d,h,1,1,'#fffdeb')
      }
    }
    for(let j=0;j<8;j++) box(77-j,16+j%2+sin(t*4+j*.6),1,4-j*.34,'#f73441')
    g.restore()
  }
})()
