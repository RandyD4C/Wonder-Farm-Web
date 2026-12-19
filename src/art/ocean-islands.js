// Three landmarks share the same pixel grid as the sailing chart. Cache all static
// shoreline detail and only repaint glints, spray, drifting clouds and birds.
const [drawOceanIslands, drawIslandFind] = (() => {
  const { round, floor, sin, cos, PI, sqrt, max, abs } = Math
  const ink = '#352544', white = '#fffef0', gold = '#ffc441', foam = '#caffe9'
  const artifact = []
  let chart
  function pixels(g) {
    function r(x,y,w,h,c) {
      g.fillStyle = c
      g.fillRect(round(x),round(y),round(w),round(h))
    }
    function dot(x,y,c) { r(x,y,1,1,c) }
    function oval(x,y,w,h,c) {
      for (let i=-h;i<=h;i++) {
        const v=round(w*sqrt(1-(i/(h+.25))**2))
        r(x-v,y+i,2*v+1,1,c)
      }
    }
    function line(x,y,a,b,c,s=1) {
      const n=max(1,round(max(abs(x-a),abs(y-b))))
      for(let i=0;i<=n;i++) r(x+(a-x)*i/n,y+(b-y)*i/n,s,s,c)
    }
    // Small convex facets without antialiasing.
    function facet(c,...v) {
      const extent=[]
      for (let i=0;i<v.length;i+=2) {
        const x=v[i], y=v[i+1], a=v[(i+2)%v.length], b=v[(i+3)%v.length]
        const n=max(1,round(max(abs(a-x),abs(b-y))))
        for(let j=0;j<=n;j++) {
          const u=round(x+(a-x)*j/n), k=round(y+(b-y)*j/n)
          const edge=extent[k]??=[u,u]
          if(u<edge[0]) edge[0]=u
          if(u>edge[1]) edge[1]=u
        }
      }
      extent.forEach(([a,b],y)=>r(a,y,b-a+1,1,c))
    }
    function spark(x,y,h,c=white) {
      r(x-h,y,1+2*h,1,c)
      r(x,y-h,1,1+2*h,c)
    }
    return {r,dot,oval,line,facet,spark}
  }
  function surface(w,h) {
    const cv=document.createElement('canvas')
    cv.width=w
    cv.height=h
    return cv
  }
  function jewel(id) {
    const cv=surface(36,36)
    const {r,oval,line,facet,spark}=pixels(cv.getContext('2d'))
    if(id===0) {
      // A fan of overlapping shell flutes and a mother-of-pearl lip.
      for (const [offset,c] of [[1,ink],[0,'#fc5f8a']]) {
        for(let i=-3;i<=3;i++) {
          const x=17.5+4.1*i,y=7+i*i*.78
          line(x-2,y,15,24,c,4)
          oval(round(x),round(y),3+offset,4+offset,c)
        }
      }
      for (let i=-3;i<=3;i++) {
        const x=round(17.5+4.1*i),y=round(7+i*i*.78)
        oval(x,y,3,3,'#ffb6bd')
        line(x-1,y,16+i,19,'#ffc2cc',2)
        line(x-1,y-2,x+1,y-2,white)
        line(x+2,y+1,19+i,20,'#c73574')
      }
      oval(18,24,15,7,ink)
      oval(18,23,14,6,'#fc697e')
      oval(18,23,13,5,'#ffcf9c')
      oval(18,22,12,4,'#a52c6b')
      oval(18,19,8,8,'#b1326a')
      oval(18,19,7,7,'#b990ef')
      oval(18,18,7,6,'#ffe6e0')
      oval(18,17,6,5,'#fffcdf')
      oval(16,17,4,3,'#bffafa')
      spark(15,16,3);r(14,15,3,2,white)
      for(let j=-2;j<=2;j++) {
        const x=18+j*5,y=29-abs(j)*2
        oval(x,y,4,3,ink)
      }
      for(let j=-2;j<=2;j++) {
        const x=18+j*5,y=29-abs(j)*2
        oval(x,y,4,2,'#ff7395')
        r(x-3,y-1,6,1,'#ffb2a0')
        r(x-2,y-2,5,1,white)
      }
    } else if(id===1) {
      for (let i=0;i<12;i++) {
        const a=i*PI/6
        const n=i%3===0?17:15
        const ray=(l,w,c)=>facet(c,round(18+cos(a)*l),round(18+sin(a)*l),
          round(18+cos(a)*9-sin(a)*w),round(18+sin(a)*9+cos(a)*w),
          round(18+cos(a)*9+sin(a)*w),round(18+sin(a)*9-cos(a)*w))
        ray(n,4,ink);ray(n-2,2,'#ffb737')
      }
      for(const [radius,c] of [[12,ink],[11,'#fff889'],[10,'#ee8936'],[9,'#8d3720'],[8,gold]]) oval(18,18,radius,radius,c)
      oval(18,16,7,5,'#ffed72')
      for(const d of [-1,1]) {
        r(16+4*d,16,5,4,'#ce621e')
        r(16+4*d,16,5,2,ink)
        r(17+4*d,18,3,2,ink)
        r(18+4*d,17,2,1,'#58ffcd')
        r(17+5*d,21,3,1,'#eb682c')
      }
      r(16,22,5,2,'#ab3e2c')
      r(17,21,3,1,'#fff69a')
      oval(18,12,4,4,ink)
      oval(18,12,3,3,'#128780')
      r(16,10,4,3,'#47f39d');r(17,10,2,1,white)
      spark(10,10,2)
    } else {
      const rim=['#672caa','#9766f7','#ffb3fc','#6bc7ff','#7043d8','#f0f4ff']
      for(let k=0;k<2;k++) {
        for(let i=0;i<6;i++) {
          const a=PI*i/3
          const v=(d,h)=>[round(18+sin(a)*h+cos(a)*d),round(18-cos(a)*h+sin(a)*d)]
          const l=(i%3?15:17)-k*2, w=7-k
          facet(k?rim[i]:ink,...v(0,l),...v(-w,5),...v(0,0),...v(w,5))
          if(k) facet('#ffe0ff',...v(0,l),...v(-w,5),...v(0,1))
        }
      }
      facet('#63318d',18,8,26,18,18,28,10,18)
      facet('#e578ff',18,10,24,18,18,26,12,18)
      facet('#a590ff',18,10,12,18,18,26)
      facet(white,18,12,21,18,18,24,15,18)
      r(11,18,15,1,white)
    }
    return cv
  }
  function find(g,id,x,y,size,t=0) {
    if (![0,1,2].includes(id)) return
    const cv=artifact[id]??=jewel(id)
    g.save()
    g.imageSmoothingEnabled=false
    g.translate(round(x-size/2),round(y-size/2))
    g.drawImage(cv,0,0,size,size)
    const strength=sin(t*4+id)
    if(strength>0) pixels(g).spark(size*.81,size*.16,round(size*.1*strength),white)
    if(strength<0) pixels(g).spark(size*.1,size*.38,round(size*.085*-strength),'#fff783')
    g.restore()
  }
  function build() {
    const map=surface(360,210), g=map.getContext('2d')
    const {r,dot,oval,line,facet,spark}=pixels(g)
    let seed=57
    const random=n=>floor((((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*n)
    // Asymmetric aquamarine shallows in a deeper cobalt channel.
    const water=['#164e9b','#155ca8','#166bb8','#137dc7','#118cd0','#13a0d8','#1cb4dc','#28c9d8','#48e1d0','#80eeca']
    const anchors=[[70,81],[184,142],[292,71]]
    for(let y=0;y<210;y++) for(let x=0;x<360;x++) {
      let depth=3+sin(x*.022+y*.055)+.6*cos(y*.11)+.6*sin(.061*x+y*.072)
      for(const [a,b] of anchors) {
        const d=sqrt(((x-a)/1.62)**2+((y-b)*1.55)**2)
        depth=max(depth,14-d*.16)
      }
      const ripple=.38*sin(x*.15+y*.23)+.22*cos(x*.065+y*1.6)+.6*sin(x*.05-y*.33)
      dot(x,y,water[Math.min(9,max(0,floor(depth+ripple)))])
    }
    for(let i=0;i<720;i++) r(random(360),random(210),1+random(8),1,i%3?'#c6fffa2b':'#1346b12f')
    function rock(x,y,s,snow=false) {
      oval(x,y,s+2,2,'#4b8b9e');oval(x,y,s+1,1,'#bbfff3')
      facet(ink,x-s,y,x-s+1,y-s+1,x+1,y-s-2,x+s-1,y-s+1,x+s,y)
      facet(snow?'#6453a5':'#896575',x-s+1,y-1,x-s+2,y-s+1,x+1,y-s-1,x+s-1,y-1)
      facet(snow?'#d1edff':'#ffd492',x-s+2,y-s+1,x+1,y-s-1,x+s-2,y-s+1,x-1,y-s+2)
    }
    function beach(x,y,w,h,snow=false) {
      const colors=snow?['#dafbff','#4f4b87','#716fae','#adaeed','#deecff','#ffffff']:
        ['#eaffef','#875445','#d88950','#ffd575','#ffe59c','#fff0af']
      for(let i=0;i<185;i++) {
        const a=i*PI/92.5,d=sin(i*.24)
        const u=x+cos(a)*(w+10+2*d),v=y+3+sin(a)*(h+7+1.5*d)
        oval(round(u),round(v),3,1,'#4ed2ed66')
        if(i%8<3) dot(u,v,foam)
      }
      for(let i=0;i<6;i++) {
        const dy=[3,2,2,1,0,-1][i], hh=h+[5,1,0,0,-1,-2][i]
        for(let j=-hh;j<=hh;j++) {
          const k=round((w+[8,2,1,0,-1,-3][i])*sqrt(1-(j/(hh+.15))**2))
          const dx=round(sin(j*.39+x)*2+cos(j*.7))
          r(x-k+dx,y+j+dy,2*k+1,1,colors[i])
        }
      }
      for (let i=0;i<64;i++) {
        const a=random(100)*.063,d=.42+random(47)*.01
        r(x+cos(a)*(w-1)*d,y+sin(a)*(h-1)*d,1+random(2),1,i%3?colors[3]:white)
      }
    }
    function tree(x,y,w) {
      oval(x,y,w,w,'#225144')
      oval(x,y-1,w-1,w-1,'#259151')
      oval(x-1,y-2,w-2,w-2,'#6ac83d')
      r(x-2,y-w+1,3,1,'#daef66')
    }
    function palm(x,y,d) {
      const a=x+5*d,b=y-21
      oval(x,y,7,2,'#c28d44')
      line(x-2,y-4,a-3,b,ink,5)
      line(x-1,y-4,a-2,b,'#bc6b36',3)
      for(let i=0;i<5;i++) r(x-1+d*i,y-i*4-3,3,1,'#ffce65')
      for(const [dx,dy] of [[-9,-6],[8,-8],[-13,1],[11,1],[-7,8],[5,7]]) {
        for(let i=0;i<11;i++) {
          const u=i/10,v=sin(u*PI)
          const px=a+dx*u,py=b+dy*u-4*v
          const h=1+round(v*3)
          r(px-1,py-1,3,h+2,'#15574c')
          r(px-1,py-1,2,h,'#5bc332')
          r(px-1,py-1,2,1,'#d4ef4b')
        }
      }
      oval(a,b+3,2,2,ink);dot(a,b+2,gold)
    }
    function house(x,y) {
      oval(x,y,14,3,'#b58544')
      r(x-10,y-13,21,14,ink);r(x-9,y-12,19,11,'#ffe7a2')
      r(x-3,y-8,6,8,'#914232')
      r(x+4,y-9,5,5,ink);r(x+5,y-8,3,3,'#93ecee')
      r(x-8,y-9,3,9,'#db8c40')
      facet(ink,x-13,y-11,x-3,y-24,x+6,y-24,x+14,y-11)
      facet('#c93e30',x-11,y-12,x-3,y-23,x+5,y-23,x+12,y-12)
      facet('#fe7833',x-11,y-12,x-3,y-23,x+4,y-23,x+5,y-12)
      for(let i=0;i<4;i++) r(x-11+i*2,y-12-i*3,15-i*2,1,'#ffcc53')
      r(x-3,y-23,9,2,'#ffe772')
      r(x+4,y-25,1,3,'#cd7528')
      r(x+3,y-25,3,1,'#ffdf6c')
      dot(x+4,y-26,white)
      r(x-12,y-13,1,3,ink); r(x+13,y-13,1,3,ink)
      r(x+2,y-5,1,2,gold)
      r(x-4,y-1,9,1,'#ed9637')
    }
    function coral(x,y) {
      oval(x,y,7,2,'#207f956d')
      for(const [dx,h] of [[-5,3],[-2,5],[1,8],[4,5],[6,4]]) {
        line(x,y-1,x+dx,y-h+1,'#67266892',2)
        r(x+dx,y-h-1,2,3,'#e2518da8')
        r(x+dx,y-h-1,2,1,'#ffa7abca')
        dot(x+dx,y-h-1,'#ffd8b3d9')
      }
      for(const j of [-5,-2,2,4]) {
        oval(x+j,y,2,1,'#3f94b6')
        dot(x+j,y-1,'#5dcbc5')
      }
    }
    for(const [x,y] of [[8,80],[118,64],[157,166],[346,68],[269,84],[331,151],[28,199]]) coral(x,y)
    for(const [x,y,s] of [[9,89,4],[128,72,3],[121,75,5],[167,34,4],[174,32,3],[230,160,4],[238,157,3],[347,79,4],[351,74,3],[293,172,5],[302,175,3],[52,147,3]]) rock(x,y,s,x>235)
    // Shell beach
    beach(70,81,46,16)
    for(let i=0;i<8;i++) tree(38+i*9,72+random(5),5+random(5))
    palm(98,77,1);palm(47,69,-1)
    house(60,78)
    palm(35,85,1)
    oval(82,88,17,4,'#c78947')
    find(g,0,82,72,37,.2)
    spark(48,89,2,'#f16b37');spark(60,93,1,'#ff8944')
    r(95,89,4,1,'#ffa04e');r(95,88,3,1,white)
    rock(107,88,4)
    // Golden shrine and spring
    beach(184,142,46,16)
    for(let i=0;i<9;i++) tree(151+i*8,135+random(5),7+random(5))
    for(const x of [146,216]) {
      rock(x,144,7)
      tree(x,136,7)
      tree(x+4,135,5)
    }
    palm(212,136,1)
    for(let j=0;j<5;j++) {
      const w=30-j*4, y=148-j*7
      r(184-w,y-8,2*w+1,9,ink)
      r(185-w,y-7,2*w-1,7,'#7d6d54')
      r(185-w,y-6,2*w-1,5,'#bc9e56')
      for(let i=-w+2;i<w;i+=6) r(184+i,y-5,1,4,'#98703d')
      r(183-w,y-8,2*w+3,3,'#345238')
      r(183-w,y-8,2*w+3,2,'#88ba36')
      r(184-w,y-8,w,1,'#e6eb65')
      for(let i=0;i<4;i++) r(184+random(2*w)-w,y-7,1,1+random(4),'#65a233')
    }
    r(174,110,21,16,ink);r(175,111,19,14,'#d89d39')
    r(178,114,13,11,'#4c352f')
    r(171,108,27,4,ink);r(172,109,25,2,gold)
    for(const x of [175,190]) { r(x,112,3,13,'#fff394');r(x+2,112,1,13,'#e78032') }
    find(g,1,184,108,25,.25)
    for(let i=0;i<12;i++) {
      const w=4+round(i*.5)
      r(184-w,125+i*2,2*w+1,2,'#775444')
      r(184-w,125+i*2,2*w+1,1,'#f6dd90')
    }
    for(let j=0;j<7;j++) tree(195+random(13),142+random(6),3+random(3))
    for(let j=0;j<4;j++) tree(153+random(6),142+random(4),4)
    for(const [x,y] of [[152,143],[201,143],[211,141],[207,149],[158,130]]) {
      r(x-1,y,3,2,'#fa733d')
      dot(x,y,'#ffef67')
    }
    for(let j=0;j<5;j++) {
      r(159+j*4,123,1,1+random(6),'#67af36')
      r(192+j*3,127,1,1+random(5),'#67af36')
    }
    oval(165,151,11,4,'#1fcbd1')
    oval(165,151,8,2,white)
    r(160,127,10,25,'#2699cc')
    r(162,127,7,24,'#4ee6e6')
    r(163,127,2,24,'#bffff4')
    r(168,127,1,23,'#94f6fc')
    r(160,127,10,2,white)
    // Snow and amethyst
    beach(292,71,43,16,true)
    for(const [x,y,w] of [[262,73,8],[321,70,11],[305,70,13],[278,70,10],[297,74,9],[327,80,6],[267,81,5]]) rock(x,y,w,true)
    function crystal(x,y,d,h,w) {
      const a=x+d,b=y-h
      for(let j=0;j<2;j++) {
        const m=w-j
        facet(j?'#703fc2':ink, x-m,y-j, a-m,b+w+2, a,b+2*j,a+m,b+w+2,x+m,y-j)
      }
      facet('#b775ff',x-w+1,y-1,a-w+1,b+w+2,a,b+w+5,x,y-1)
      facet('#ece1ff',a-w+1,b+w+2,a,b+2,a,b+w+5)
      facet('#fa8fff',a+w-1,b+w+2,a,b+2,a,b+w+5)
      line(a-w+2,b+w+4,x-w+2,y-3,'#ffcfff')
      line(a+1,b+w+6,x+1,y-3,'#985afd')
      line(a+w-2,b+w+3,x+w-2,y-3,'#5841a2')
    }
    oval(293,73,29,6,'#535199')
    crystal(305,68,8,33,6)
    crystal(281,72,-11,27,6)
    crystal(291,74,3,49,10)
    crystal(303,76,4,19,6)
    crystal(278,76,-4,14,4)
    rock(284,77,5,true);rock(312,77,5,true)
    find(g,2,292,68,25,0)
    // Tiny departure dock
    beach(-7,183,25,12)
    tree(3,178,9);tree(7,176,6)
    house(3,182)
    r(8,175,26,9,ink)
    for(let x=9;x<32;x+=4) {
      r(x,176,4,6,'#a04a2d')
      r(x,176,3,5,'#f5ae59')
      r(x,176,3,1,'#ffe48e')
    }
    for(let x=12;x<=32;x+=10) {
      for(const y of [175,183]) {
        r(x-1,y-3,3,6,ink)
        r(x,y-2,1,4,'#d3733d')
        r(x-1,y-3,3,1,'#ffe390')
      }
    }
    for(const [x,y] of [[65,13],[134,137],[239,88],[310,200],[99,182],[202,46],[331,130]]) spark(x,y,1,'#aeffff')
    return map
  }
  function draw(g,t=0) {
    chart??=build()
    g.save()
    g.imageSmoothingEnabled=false
    g.beginPath()
    g.rect(0,0,360,210)
    g.clip()
    g.drawImage(chart,0,0)
    const {r,dot,line,oval,spark}=pixels(g)
    for (const [cx,cy,w] of [[70,81,46],[184,142,46],[292,71,43]]) {
      for(let i=0;i<14;i++) {
        const a=i*.45+t*.16
        const dx=cos(a)*(w+10),dy=sin(a)*23
        const h=sin(5*a+t*1.1)
        r(cx+dx,cy+3+dy+h,3+round(h*2),1,'#f5ffffcf')
        dot(cx+dx+5,cy+5+dy+h,foam)
      }
    }
    for(let i=0;i<108;i++) {
      const x=round(i*73%360+sin(i+t)*4), y=i*103%210
      if ((abs(x-70)<56&&y>23&&y<102)||(abs(x-184)<54&&y>88&&y<162)||
          (abs(x-292)<52&&y>19&&y<94)||(x<37&&y>146)) continue
      const a=sin(t*2+i*4)
      if(a>0) r(x,y,round(4*a),1,'#9cffe8aa')
      if(a>.88&&i%3===0) spark(x,y,1+round((a-.88)*7),white)
    }
    for(let j=0;j<6;j++) {
      const y=129+(j*11+floor(t*17))%20
      r(160+(j*5)%9,y,1,2,white)
      oval(159+j*2,150+round(sin(t*5+j)),1+j%2,1,foam)
    }
    for(const [x,y,i] of [[93,59,0],[175,101,1],[293,35,2],[308,47,4],[50,61,3]]) {
      const b=sin(t*3+i*4)
      if(b>0) spark(x,y,round(2*b),white)
    }
    for(let j=0;j<4;j++) {
      const x=round(153+cos(t*.22)*25+j*16),y=round(54-abs(1-j)*6+sin(t*.53+j*.4)*7)
      const h=round(sin(t*6+j)*2)-1
      for(const d of [-1,1]) {
        line(x,y+1,x+d*4,y+h+1,'#1a6596')
        line(x,y,x+d*4,y+h,white)
        dot(x+d*5,y+h+1,white)
      }
    }
    for(const [a,b,v] of [[6,4,1],[122,4,-1],[339,2,1],[342,204,-1],[20,209,1]]) {
      const x=round(a+18*sin(t*.086)*v)
      for(const [s,c] of [[7,'#2266ac40'],[1,'#d7fffee3'],[-1,'#f8ffff']]) {
        oval(x,b+s,23,5,c)
        oval(x-4,b-3+s,9,9,c)
        oval(x+7,b-1+s,8,6,c)
      }
    }
    g.restore()
  }
  return [draw,find]
})()
