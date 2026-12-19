// Layers tile vertically so that changing depth, even while surfacing, scrolls the reef.
;(() => {
  const { sin, cos, floor, round, sqrt, max, min, abs } = Math
  const mod = (v,n) => (v%n+n)%n
  const ink = '#1d1643', white = '#fffbe1', lemon = '#fff783'
  function picture(w,h,paint) {
    const cv = document.createElement('canvas')
    cv.width = w
    cv.height = h
    const ctx = cv.getContext('2d')
    ctx.imageSmoothingEnabled = false
    paint(ctx,brush(ctx))
    return cv
  }
  function brush(g) {
    function r(x,y,w,h,col) {
      g.fillStyle = col
      g.fillRect(round(x),round(y),w,h)
    }
    function oval(x,y,w,h,col) {
      for(let j=-h;j<=h;j++){
        const d = round(w * sqrt(1-(j/(h+.25))**2))
        r(x-d,y+j,2*d+1,1,col)
      }
    }
    function line(x,y,u,v,col,n=1) {
      const d = max(1,round(max(abs(x-u),abs(y-v))))
      for(let i=0;i<=d;i++) r(x+(u-x)*i/d,y+(v-y)*i/d,n,n,col)
    }
    function gleam(x,y,col) {
      r(x-2,y,5,1,col)
      r(x,y-2,1,5,col)
      r(x,y,1,1,white)
    }
    return {r,oval,line,gleam}
  }
  let water, shafts, hills, reef
  function build() {
    let seed = 3903
    function pick(n) {
      seed = (Math.imul(seed,1664525)+1013904223)>>>0
      return floor(seed*n/4294967296)
    }
    water = picture(360,260,(g,{r})=>{
      const colors = [[24,160,181],[15,114,163],[11,74,135],[18,51,114],[26,33,86]]
      for(let y=0;y<260;y+=4){
        const k = y/65, i = floor(k)
        const rgb = colors[i].map((c,n)=>round(c+(colors[i+1][n]-c)*(k-i)))
        const col = 'rgb('+rgb.join(',')+')'
        r(0,y,360,4,col)
        for(let j=0;j<21;j++) r(pick(360),y-1,1+pick(6),1,col)
      }
    })
    shafts = picture(432,260,(g,{r})=>{
      for (const [x,w] of [[-12,35],[42,6],[68,18],[112,60],[180,8],[213,34],[253,6],[320,50],[400,16]]){
        for(let y=0;y<260;y+=2){
          const left = x-y*.32
          g.globalAlpha = .093*(1-y/260)
          r(left,y,w+floor(y/32),2,'#95fff8')
          r(left+5,y,round(w*.52),2,'#bcfff0')
          r(left-9,y,4,2,'#8beeea')
        }
      }
    })
    hills = picture(360,480,(g,{r,line})=>{
      for(const side of [1,-1]){
        g.save()
        if(side===-1){ g.translate(360,0); g.scale(-1,1) }
        for(let k=0;k<2;k++){
          const col = k===0?'#154581':'#192e6a'
          let next = 0
          for(let y=0;y<480;y+=3){
            const w = 56-k*21 + round(sin(y*Math.PI/120+side*3)*18+sin(y*Math.PI/40+k)*9)+pick(5)
            r(0,y,w,3,col)
            if(y>next){
              next=y+18+pick(40)
              r(w-9,y,22,4,col)
              for(let j=0;j<5;j++){
                const x = w+pick(12), h = 9+pick(24)
                line(x,y,x+pick(12)-4,y-h,col,2)
                line(x,y-h*.4,x+5,y-h*.6,col,2)
              }
            }
          }
        }
        g.restore()
      }
    })
    reef = picture(360,520,(g,{r,oval,line})=>{
      function growth(x,y,type) {
        if(type===0){
          // Staghorn coral.
          for(const [col,weight] of [['#4e295d',4],['#d14065',3],['#ff9573',1]]){
            for(const [a,b,c,d] of [[0,0,2,-15],[1,-6,-6,-9],[-6,-9,-6,-15],[1,-4,8,-9],[8,-9,8,-14],[7,-8,11,-8],[11,-8,11,-11],[2,-11,-2,-14],[-2,-14,-2,-19],[2,-12,5,-15],[5,-15,5,-18]]) {
              line(x+a,y+b,x+c,y+d,col,weight)
            }
          }
          for(const [a,b] of [[-5,-15],[-1,-19],[6,-18],[9,-14],[12,-11]]) r(x+a-1,y+b,2,2,'#ffe6a1')
        } else if(type===1) {
          for(let i=0;i<4;i++){
            const h=6+pick(12),u=x+i*4-4
            r(u,y-h,5,h,'#332063')
            r(u+1,y-h,3,h-2,'#9938ba')
            r(u+1,y-h,1,h-4,'#e56abc')
            oval(u+2,y-h,3,2,'#ff99d9')
            r(u+1,y-h,3,2,'#733783')
          }
        } else {
          for(let i=-2;i<=2;i++){
            const h=12+pick(20)
            for(let j=0;j<h;j++){
              const u=x+i*2+j*i*.13+1.6*sin(j*.35+i)
              r(u,y-j,3,1,'#075273')
              r(u,y-j,1,1,j<h*.6?'#079f97':'#37e3ac')
              if(j===h-1)r(u,y-j,2,2,'#b4ffb9')
            }
          }
        }
      }
      for(const side of [1,-1]){
        g.save()
        if(side===-1){ g.translate(360,0); g.scale(-1,1) }
        r(0,0,10,520,'#131845')
        for(let y=0;y<520;y+=4){
          const w=13+round(sin(y*Math.PI/26)*3+sin(y*Math.PI/65)*4)+pick(4)
          r(0,y,w,4,'#1e2159')
          r(w-5,y,6,4,'#30377b')
          r(w,y,2,3,'#34609d')
        }
        for(let n=-1;n<10;n++){
          const y=45+n*52+(side===1?0:21)
          growth(11,y,mod(n+side,3))
          for(let i=0;i<8;i++){
            const u=i===0?16:pick(15), v=y+pick(22)
            const w=6+pick(8),h=6+pick(7)
            oval(u,v,w,h,'#0e153f')
            oval(u,v-1,w-1,h-2,'#292363')
            oval(u+1,v-3,w-2,3,'#384691')
            r(u-w+3,v-5,w+1,2,'#4069b7')
            r(u+w-3,v-3,2,5,'#4c62af')
            r(u-1,v,w-3,2,'#2d3676')
          }
          r(1,y,21,5,'#154875')
          r(0,y,25,2,'#1dacaa')
          for(let j=0;j<12;j++){
            const u=pick(24), v=y+pick(4)
            oval(u,v,2,1,'#1c888f')
            r(u,v-2,2,2,'#63e1bd')
          }
          for(let j=0;j<8;j++){
            const u=pick(17), v=y+7+pick(28)
            r(u,v,2,2,'#387dd3')
            r(u,v,1,1,'#6ffbf6')
          }
        }
        g.restore()
      }
    })
  }
  function scroll(g,layer,dy) {
    const start = mod(round(dy),layer.height)
    const h = min(260,layer.height-start)
    g.drawImage(layer,0,start,360,h,0,0,360,h)
    if(h<260) g.drawImage(layer,0,0,360,260-h,0,h,360,260-h)
  }
  function whale(g,x,y,t) {
    const {r,line,oval}=brush(g)
    const blue='#073763', tail=round(y+sin(t*1.7)*4)
    oval(x,y,24,7,blue)
    oval(x+14,y,11,6,blue)
    line(x-21,y-1,x-34,tail,blue,3)
    line(x-18,y-4,x-28,tail,blue,3)
    line(x-33,tail,x-39,tail-6,blue,2)
    line(x-33,tail,x-39,tail+4,blue,2)
    line(x-34,tail,x-36,tail-4,blue,2)
    line(x-13,y-5,x-16,y-9,blue,3)
    line(x+1,y+3,x-8,y+12,blue,3)
    line(x+4,y+3,x-4,y+11,blue,3)
    r(x+17,y-2,2,1,'#53bbc6')
  }
  globalThis.drawDiveDepths = function drawDiveDepths(g,t,depth) {
    if(!water) build()
    const d = min(1,max(0,depth/240))
    const {r,oval,gleam} = brush(g)
    g.save()
    const bounds = new Path2D()
    bounds.rect(0,0,360,260)
    g.clip(bounds)
    g.imageSmoothingEnabled = false
    g.drawImage(water,0,0)
    g.globalAlpha=.52
    scroll(g,hills,depth*.83)
    g.globalAlpha=.45
    whale(g,mod(145+t*9,470)-45,mod(116-depth*.38,330)-34+sin(t*.82)*4,t)
    whale(g,mod(345+t*6,470)-45,mod(258-depth*.38,330)-34+sin(t*.63)*4,t*.75)
    for(let i=0;i<17;i++) {
      const x=mod(63+i*89-t*(8+i%4),370)-5, y=mod(i*7+sin(t*2+i)*2-depth*.74+145,280)-10
      oval(x,y,3,1,'#073467')
      r(x+3,y-1,1,3,'#073467')
    }
    g.globalAlpha=1
    g.drawImage(shafts,-32+round(sin(t*.43)*9),0)
    g.globalAlpha=.11+d*.74
    r(0,0,360,260,'#08092f')
    g.globalAlpha=1
    scroll(g,reef,depth*3.1)
    g.globalAlpha=d*.18
    r(0,0,360,260,'#1f1351')
    for(let i=0;i<60;i++){
      const x = mod(i*139+sin(t*.9+i)*6,360)
      const y = mod(i*43-t*(3+i%8)-depth*(1+i%4*.5),274)-7
      g.globalAlpha = .36+.19*sin(t*2+i*.7)
      if(i%5===0){
        oval(x,y,2,2,'#8cfaff')
        oval(x,y,1,1,'#19639d')
        r(x-1,y-2,2,1,'#ffffff')
      } else if(i%9===0)gleam(x,y,'#8bfbfb')
      else r(x,y,i%2+1,1,'#affffa')
    }
    g.restore()
  }
  const sprites = new Map()
  function submarine({r,oval,line},step){
    const brass='#a74920', honey='#fa8b1f', gold='#ffd12f', blue='#39608a', ice='#bceef9'
    // Tail, screw and rudder.
    r(5,14,7,12,ink)
    r(6,15,5,10,honey)
    r(5,18,4,5,ink)
    r(2,19,6,3,blue)
    for(const side of [-1,1]){
      const h=[4,2,5,3][step]
      oval(2,20+side*h,2,h-1,ink)
      r(2,20+side*h-1,1,3,ice)
    }
    r(1,19,4,3,ink)
    r(2,20,2,1,gold)
    // Periscope and dorsal lamp.
    r(14,6,5,8,ink)
    r(15,7,3,7,blue)
    r(15,7,1,7,ice)
    r(14,5,9,5,ink)
    r(15,6,7,3,honey)
    r(15,6,6,1,lemon)
    r(20,4,4,7,ink)
    r(21,5,2,5,'#ff6045')
    r(10,9,4,4,ink)
    r(11,9,2,3,step%2?white:'#ff5447')
    oval(21,21,15,12,ink)
    oval(21,21,14,11,brass)
    oval(20,20,13,10,honey)
    oval(20,19,13,8,gold)
    r(12,12,14,2,lemon)
    r(11,13,4,2,white)
    r(9,15,2,2,lemon)
    for(const y of [17,20,23]){
      r(9,y,4,2,brass)
      r(9,y,4,1,ink)
    }
    r(13,28,7,2,brass)
    r(15,30,13,1,'#fc6740')
    // Landing skids and search lamp.
    for (const u of [15,28]){
      r(u,30,4,5,ink)
      r(u+1,31,2,4,blue)
    }
    r(10,34,24,3,ink)
    r(11,34,22,1,ice)
    r(34,19,5,9,ink)
    r(35,20,3,7,blue)
    r(36,21,4,5,lemon)
    r(37,22,3,3,white)
    // Domed window and kitten.
    oval(24,20,11,11,ink)
    oval(24,20,10,10,blue)
    oval(24,20,9,9,ice)
    oval(24,20,8,8,'#2394cd')
    oval(25,21,7,6,'#34d1db')
    for (const u of [18,28]) {
      r(u,15,4,7,ink)
      r(u+1,16,2,4,'#ff9b42')
      r(u+1,17,1,2,'#ff5168')
    }
    oval(25,22,7,5,ink)
    oval(25,22,6,4,'#ff9839')
    oval(26,24,5,2,'#ffe6b9')
    r(20,23,2,2,'#ff6657')
    r(30,23,2,1,'#ff6657')
    for(const u of [23,26])r(u,18,1,2,'#c85b22')
    for(const u of [22,28]) {
      r(u,21,2,3,ink)
      r(u,21,1,1,white)
    }
    r(25,23,2,1,ink)
    r(26,24,1,1,'#db4e68')
    line(17,18,21,13,white,2)
    r(17,21,1,2,ice)
    r(25,12,3,1,white)
    r(15,25,1,1,white)
  }
  function treasure(p,id,step) {
    const {r,oval,line,gleam}=p
    if(id==='jelly'){
      const red='#ee1754', pink='#ff73b0'
      for(const outline of [true,false]) {
        for(let i=0;i<5;i++) {
          const n = 9+(i%2)*3
          for(let j=0;j<n;j++) {
            const x=6+4*i+1.6*sin(j*.49+i+step*Math.PI/2)
            if(outline) r(x-1,14+j,4,3,ink)
            else {
              r(x,14+j,2,2,red)
              if(j%3===0)r(x,14+j,2,1,pink)
            }
          }
        }
      }
      oval(15,12,12,10,ink)
      oval(15,12,11,9,'#a71a62')
      oval(15,11,10,8,red)
      oval(15,8,8,5,pink)
      for(let i=0;i<3;i++) {
        oval(7+i*8,15,4,4,ink)
        oval(7+i*8,14,4,3,red)
      }
      r(5,10,21,5,red)
      r(9,6,5,2,white)
      r(7,8,2,2,white)
      for(let i=0;i<2;i++){
        const u=9+8*i
        r(u,11,4,4,ink)
        r(u+1,12,2,2,lemon)
        line(i?17:9,i?11:9,i?20:12,i?9:11,ink,2)
      }
      r(15,15,1,2,ink)
    } else if(id==='air'){
      oval(15,15,13,13,ink)
      oval(15,15,12,12,'#7bfbff')
      oval(15,15,11,11,'#096cc6')
      oval(15,14,10,9,'#22bdf1')
      r(12,7,7,17,'#235895')
      r(7,12,17,7,'#235895')
      r(13,8,5,15,white)
      r(8,13,15,5,white)
      r(8,6,4,2,white)
      r(6,8,2,3,white)
      r(19,23,3,1,'#6ae8ff')
      gleam(step<2?24:6,step<2?6:23,'#a9faff')
    } else if(id==='pearl'){
      for(let j=-2;j<=2;j++){
        const x=15+j*5,y=10+abs(j)*2
        oval(x,y,5,8,ink)
        oval(x,y,4,7,'#a1287e')
        oval(x,y-2,4,5,'#ff76ae')
        r(x-1,y-6,2,3,'#ffebbb')
      }
      oval(15,17,13,8,ink)
      oval(15,17,12,7,'#ff98af')
      oval(15,17,10,5,'#b42891')
      oval(15,14,8,8,ink)
      oval(15,14,7,7,'#3b9cdf')
      oval(15,13,6,6,'#57efeb')
      oval(14,11,4,3,'#d2fff9')
      r(12,9,4,3,white)
      for(let j=-2;j<=2;j++) {
        const x=15+j*4, y=24-abs(j)*2
        oval(x,y,4,3,ink)
        oval(x,y-1,3,2,'#fe5e96')
        r(x-2,y-3,4,2,'#ffb2bf')
      }
      gleam(step<2?23:7,step<2?7:14,lemon)
    } else {
      r(2,8,26,17,ink)
      r(4,6,22,20,ink)
      r(6,4,18,4,ink)
      r(3,9,24,14,'#bd4624')
      r(5,7,20,5,'#f59b22')
      r(7,5,16,5,'#ffd046')
      r(7,6,16,1,white)
      r(6,10,18,2,'#d86918')
      r(4,19,22,1,'#743339')
      for(const x of [4,22]){
        r(x,8,4,16,ink)
        r(x+1,8,2,16,'#ffca38')
      }
      r(2,13,26,4,ink)
      r(3,14,24,2,lemon)
      r(3,23,24,2,'#ffb725')
      r(11,12,8,9,ink)
      r(12,13,6,7,'#ffde55')
      r(14,15,2,4,ink)
      r(13,15,4,2,ink)
      gleam(6+step*5,5,white)
    }
  }
  globalThis.drawDiveSprite = function drawDiveSprite(g,id,x,y,size,t=0,facing=1) {
    const step = floor(t*(id==='sub'?14:6))%4
    const key=id+':'+step
    const w=id==='sub'?40:30
    if(!sprites.has(key)){
      sprites.set(key,picture(w,w,(_,p)=>id==='sub'?submarine(p,step):treasure(p,id,step)))
    }
    g.save()
    g.translate(round(x),round(y))
    g.imageSmoothingEnabled=false
    if(facing<0)g.scale(-1,1)
    g.drawImage(sprites.get(key),-size/2,-size/2,size,size)
    g.restore()
  }
})()
