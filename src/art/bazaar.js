// A 408 × 106 panorama and its 48 × 48 toolbar stall. Static scenery and
// the two counters live on separate layers so the merchants can move between them.
const { drawBazaar, drawBazaarIcon } = (() => {
  const { round, sin, cos, abs, sqrt, max } = Math
  const ink='#49263b', bark='#7f3e34', oak='#b96034', wood='#de863b', sand='#ffbc5e'
  const gold='#ffbd1e', light='#ffed87', cream='#fff2c0', white='#fffef4'
  const rose='#ff5260', red='#d3344a', wine='#932745', blush='#ffa88b'
  const pine='#185547', leaf='#369846', lime='#9ada45', mint='#d3f584'
  const blue='#26588b', sea='#0e968d', foam='#6ff2c2', ice='#c7eeff'
  function layer(w,h) {
    const cv=document.createElement('canvas')
    cv.width=w
    cv.height=h
    return cv
  }
  function brush(g) {
    function b(x,y,w,h,col) {
      g.fillStyle=col
      g.fillRect(round(x),round(y),w,h)
    }
    function dot(x,y,col) { b(x,y,1,1,col) }
    function oval(x,y,w,h,col) {
      for(let j=-h;j<=h;j++) {
        const k=round(w*sqrt(1-j*j/(h+.24)**2))
        b(x-k,y+j,2*k+1,1,col)
      }
    }
    function line(x,y,u,v,col,r=1) {
      const d=max(1,abs(x-u),abs(y-v))
      for(let j=0;j<=d;j++) b(x+(u-x)*j/d,y+(v-y)*j/d,r,r,col)
    }
    function fruit(x,y,c,hi) {
      oval(x,y,4,4,ink)
      oval(x,y,3,3,c)
      b(x-2,y-2,4,3,hi)
      b(x-2,y-2,2,1,white)
      b(x,y-5,1,3,bark)
      b(x+1,y-5,3,2,leaf)
      b(x+2,y-6,2,1,lime)
    }
    function glint(x,y,t) {
      const n=round(1+sin(t)*2)
      if(n<1) return
      b(x-n,y,2*n+1,1,light)
      b(x,y-n-1,1,2*n+3,light)
      b(x-1,y,3,1,white)
      b(x,y-1,1,3,white)
    }
    function crate(x,y,w) {
      b(x,y,w,14,ink)
      b(x+1,y+1,w-2,12,oak)
      for(const off of [1,7]) {
        b(x+1,y+off,w-2,4,wood)
        b(x+1,y+off,w-2,1,sand)
        b(x+5+off,y+off+2,6,1,oak)
        b(x+1,y+off+4,w-2,1,bark)
      }
      for(const z of [x+2,x+w-6]) {
        b(z,y+1,4,12,bark)
        b(z,y+1,3,11,sand)
        b(z,y+1,1,11,cream)
        dot(z+1,y+3,ink)
        dot(z+1,y+10,ink)
      }
    }
    return { b,dot,oval,line,fruit,glint,crate }
  }

  function village(g) {
    const {b,dot,oval,line}=brush(g)
    for(let i=0;i<10;i++) b(0,i*4,408,4,'rgb('+(85+i*14)+','+(176+i*7)+',247)')
    for(let i=4;i>0;i--) oval(214,23,i*4,i*4,[white,cream,'#fff59e','#fffcd975','#fff9ba36'][i])
    for(let i=0;i<12;i++) {
      const x=109+17*i
      oval(x,48,21,13+(i*7)%16,'#78c9bf')
      oval(x+6,45,20,7+(i*11)%14,'#62b395')
    }
    function house(x,y,w,base,roof) {
      b(x-w,y,w*2+1,w,'#834644')
      b(x-w+1,y+2,w*2-1,w-3,cream)
      b(x+w-4,y+1,4,w-2,sand)
      b(x+w-6,y-w+2,4,9,bark)
      b(x+w-5,y-w+3,2,7,sand)
      b(x+w-7,y-w+1,6,2,base)
      for(let j=0;j<w;j++) {
        const a=round(j*.84)
        b(x-a-4,y-w+j+2,a*2+9,1,bark)
        b(x-a-3,y-w+j+1,a*2+7,1,base)
        b(x-a-3,y-w+j+1,a*2+5,1,j%3===2?base:roof)
        b(x-a-3,y-w+j+1,2,1,blush)
      }
      b(x-w-2,y+2,w*2+5,1,bark)
      for(const dx of [-w+3,3]) {
        b(x+dx,y+4,4,6,bark)
        b(x+dx+1,y+5,2,3,ice)
      }
      b(x-2,y+w-6,4,6,bark)
      b(x-1,y+w-5,2,5,wood)
    }
    house(230,39,13,'#527bbd','#83c6ef')
    house(198,38,10,'#be4951','#ff7f51')
    house(184,43,14,'#cc553b','#ffaa40')
    house(248,46,15,'#c64452','#ff8761')
    b(0,50,408,56,'#aad448')
    b(0,55,408,51,'#83b740')
    for(let y=50;y<106;y++) {
      const size=round(4+.88*(y-50))
      const x=210+round(9*cos(y*.15))
      b(x-size-3,y,size*2+6,1,'#da9646')
      b(x-size,y,size*2,1,'#f1bd60')
      for(let j=-size;j<size-6;j+=9) {
        const d=(j+size)/9
        if((y+2*d)%4===0) b(x+j,y,6,1,'#ffe28a')
        if((y+2*d)%4===1) b(x+j+2,y,5,1,'#e9a857')
      }
    }
    function tree(x,y,r) {
      const h=round(r*.8)
      b(x-3,y+1,6,r+6,bark)
      b(x-1,y+2,2,r+4,wood)
      for(let j=0;j<6;j++) {
        const u=x+round(r*.62*cos(j*1.28)), v=y+round(h*.64*sin(j*1.28))
        oval(u,v,r,h,pine)
        oval(u,v-2,r-1,h-2,j<3?'#287453':'#3d9d41')
        oval(u-1,v-3,r-2,h-3,j<3?'#4da943':'#9dd846')
        for(let k=0;k<7;k++) b(u-r+4+(k*11)%(r+2),v-h+2+(j+k*5)%(h-3),2,1,k%3?lime:mint)
      }
    }
    for(const x of [137,152,171,183,232,259,270]) tree(x,49,6)
    for(const x of [145,167,253,273]) tree(x,x%2?36:32,12)
    for(const dir of [-1,1]) {
      const x=dir<0?162:248
      for(let i=0;i<2;i++) {
        line(x-dir*26,59+5*i,x+dir*21,67+5*i,bark,3)
        line(x-dir*26,59+5*i,x+dir*21,67+5*i,sand,2)
      }
      for(let i=-1;i<=1;i++) {
        const u=x+i*dir*15, v=56+i*3
        b(u,v,5,16,ink)
        b(u+1,v+1,3,13,wood)
        b(u+1,v+1,3,4,cream)
      }
    }
    for(let i=0;i<180;i++) {
      const x=105+i*37%200, y=65+i*23%41
      if(abs(x-210-9*cos(y*.15))<11+.94*(y-50)) continue
      b(x,y,3,1,i%2?leaf:'#cced6e')
      if(i%5===0) {
        b(x+1,y-3,1,3,leaf)
        b(x,y-3,3,2,i%3?white:rose)
        dot(x+1,y-3,gold)
      }
    }
  }

  // Stripes spread toward the lower edge of each sloping awning.
  function pavilion(g,x,green) {
    const {b,dot,oval,line}=brush(g)
    const [dark,base,mid,top]=green?[pine,'#16877f','#1cc5a2',foam]:[wine,red,rose,blush]
    oval(x,92,81,11,'#7743387d')
    b(x-57,24,115,67,ink)
    b(x-55,27,111,49,'#6d3538')
    for(let i=-48;i<56;i+=8) {
      b(x+i-5,31,7,42,'#8f493a')
      b(x+i-5,31,2,42,'#a5523a')
      b(x+i-2,44+abs(i)%11,2,8,'#763939')
    }
    for(const d of [-1,1]) {
      const u=x+d*53
      b(u-4,27,9,65,ink)
      b(u-3,27,7,63,oak)
      b(u-2,30,3,59,sand)
      b(u-2,36,1,48,light)
      b(u-4,38,9,5,ink)
      b(u-3,39,7,2,gold)
      const l=x+d*45
      b(l,31,1,10,ink)
      b(l-3,40,7,14,ink)
      oval(l,46,5,6,ink)
      oval(l,46,4,5,wood)
      oval(l,45,3,4,gold)
      b(l-2,43,2,5,cream)
      b(l,54,1,3,rose)
      b(l-1,57,3,2,red)
      line(x+d*25,34,x+d*34,38,oak,2)
    }
    b(x-52,6,105,4,ink)
    b(x-51,7,103,2,sand)
    for(let j=0;j<=17;j++) {
      const w=49+round(j*.93), y=j+9
      b(x-w-2,y,w*2+5,1,ink)
      for(let i=0;i<11;i++) {
        const a=round(w*(2*i/11-1)), z=round(w*(2*(i+1)/11-1))
        const color=i%2 ? (j<2?white:j<12?cream:'#ffd595') : (j<3?top:j<12?mid:base)
        b(x+a,y,z-a,1,color)
        dot(x+a,y,i%2?blush:dark)
        if(j===5 || j===6) b(x+a+1,y,z-a-2,1,i%2?white:top)
      }
    }
    for(let i=0;i<11;i++) {
      const u=x+(i-5)*12
      oval(u,29,7,6,ink)
      b(u-6,24,13,6,ink)
      oval(u,28,6,5,i%2?wood:dark)
      b(u-6,25,12,4,i%2?cream:base)
      oval(u-1,28,5,3,i%2?cream:mid)
      b(u-5,26,10,1,i%2?white:top)
    }
    // A little brass medallion with a leaf motif.
    oval(x,15,14,14,ink)
    oval(x,15,13,13,oak)
    oval(x,14,12,12,gold)
    oval(x-1,13,11,10,light)
    oval(x,15,10,10,bark)
    oval(x,15,9,9,dark)
    oval(x,14,8,8,base)
    b(x-1,15,2,6,cream)
    for(const d of [-1,1]) {
      const u=x+4*d, y=d===1?12:14
      oval(u,y,3,3,pine)
      oval(u,y-1,2,2,d===1?lime:leaf)
      line(x,y+3,u+d,y-2,mint)
      b(u+d,y-3,2,2,light)
    }
  }

  function counter(g,x,green) {
    const {b,dot,oval,line,fruit,crate}=brush(g)
    b(x-59,66,119,31,ink)
    b(x-57,72,115,22,bark)
    for(let i=-55;i<55;i+=10) {
      b(x+i,74,9,19,oak)
      b(x+i,75,1,17,wood)
      b(x+i+5,78,2,9,bark)
      dot(x+i+2,89,ink)
    }
    b(x-61,66,123,7,ink)
    b(x-60,67,121,4,wood)
    b(x-60,67,121,2,cream)
    for(let j=0;j<14;j++) {
      const r=19-max(0,j-8)
      b(x-r-1,74+j,r*2+3,2,ink)
      b(x-r,74+j,r*2+1,1,green?sea:red)
      for(const d of [-1,1]) b(x+d*(r-2),74+j,1,1,light)
    }
    // Paw-print cloth on the front.
    oval(x,83,4,2,cream)
    for(let i=-1;i<=1;i++) oval(x+i*4,78+abs(i),1,1,cream)
    function bottle(x,y) {
      b(x-3,y,7,17,ink)
      b(x-5,y+6,11,13,ink)
      b(x-2,y+2,5,6,ice)
      b(x-4,y+7,9,11,'#75b6db')
      b(x-3,y+6,6,11,white)
      b(x-3,y+1,7,2,rose)
      b(x-4,y+10,9,5,blue)
      b(x-4,y+10,6,4,'#45a9e5')
      b(x-2,y+11,2,2,white)
    }
    function melon(x,y) {
      oval(x,y,10,9,ink)
      oval(x,y,9,8,pine)
      for(let j=-7;j<=7;j++) {
        const w=round(sqrt(64-j*j)*.76)
        for(const d of [-1,0,1]) b(x+d*w-1,y+j,3,1,j<-3?lime:leaf)
      }
      b(x-6,y-5,4,2,mint)
      b(x-1,y-11,2,4,pine)
      b(x,y-11,3,1,pine)
    }
    if (green) {
      for(let i=0;i<4;i++) bottle(x-56+i*10,53-(i%2)*3)
      for(let i=0;i<5;i++) {
        const u=x+19+i*8, y=65-i%2*3
        oval(u,y,5,7,ink)
        oval(u,y,4,6,sand)
        oval(u,y-1,3,5,cream)
        b(u-2,y-4,2,4,white)
      }
      crate(x+14,67,45)
      for(let k=0;k<3;k++) {
        const u=x-72+9*k,y=77-k%2*3
        oval(u,y,7,12,ink)
        oval(u,y,6,11,oak)
        oval(u,y-2,5,9,sand)
        for(let i=0;i<3;i++) line(u-3,y+i*5-5,u+1,y+i*5-8,cream,2)
      }
      crate(x-79,82,33)
      bottle(x+36,80)
      bottle(x+47,77)
      bottle(x+58,82)
    } else {
      for(let i=0;i<8;i++) fruit(x-52+(i%4)*8+(i<4?3:0),i<4?59:65,red,rose)
      crate(x-58,67,39)
      melon(x+47,60)
      melon(x+32,65)
      crate(x+22,68,37)
      for(let i=0;i<5;i++) {
        const u=x+46+i*7
        fruit(u,82-(i%2)*7,wood,gold)
        fruit(u,84,red,rose)
      }
      crate(x+39,85,43)
      melon(x-60,88)
      melon(x-45,91)
    }
    for(let i=0;i<3;i++) {
      const u=x+(green?1:-1)*(14+i*9), v=95+i%2*3
      oval(u,v,7,3,pine)
      oval(u-2,v-2,4,2,leaf)
      b(u+2,v-4,4,2,lime)
      b(u-4,v-7,6,5,i%2?gold:rose)
      b(u-5,v-6,8,3,i%2?light:blush)
      b(u-2,v-6,2,2,white)
    }
  }

  function merchant(g,x,rabbit,t) {
    const {b,oval,line}=brush(g)
    const y=52+round(1.2*sin(3*t)), color=rabbit?white:'#ffa136', shade=rabbit?ice:oak
    oval(x,67,16,9,ink)
    oval(x,67,14,8,rabbit?sea:red)
    for(const d of [-1,1]) {
      const u=x+10*d
      if (rabbit) {
        oval(u,y-12,4,11,ink)
        oval(u,y-12,3,10,white)
        oval(u,y-12,1,8,blush)
      } else {
        for(let j=0;j<13;j++) {
          const z=u+d*(5-round(j/4))
          b(z-j/2-1,y-20+j,j+3,1,ink)
          if(j>1) b(z-j/2,y-20+j,j+1,1,color)
          if(j>3) b(z-j/2+2,y-20+j,j-3,1,blush)
        }
      }
    }
    oval(x,y,19,13,ink)
    oval(x,y,18,12,shade)
    oval(x,y-1,17,11,color)
    oval(x,y+6,12,5,white)
    if(rabbit) {
      oval(x,y-12,8,6,ink)
      oval(x,y-12,7,5,gold)
      b(x-6,y-15,9,2,light)
      b(x-7,y-13,15,3,red)
      oval(x,y-9,13,3,ink)
      oval(x,y-10,12,2,sand)
      b(x-10,y-11,18,2,light)
      b(x-11,y-14,5,5,rose)
      b(x-10,y-13,3,3,cream)
    } else {
      for(let i=-1;i<=1;i++) b(x+i*5-1,y-11,3,5-abs(i),bark)
    }
    for(const d of [-1,1]) {
      const u=x+d*7
      if (cos(t*1.97+1.9)>.996) b(u-2,y,5,1,ink)
      else {
        b(u-2,y-3,5,5,ink)
        b(u-1,y-4,3,7,ink)
        b(u-1,y-3,2,2,white)
      }
      oval(x+d*12,y+3,3,1,rabbit?'#ff9cb3':'#ef6843')
      if(!rabbit) {
        b(x+d*18-3,y+1,7,1,ink)
        line(x+d*15,y+4,x+d*20,y+6,ink)
      }
      b(x+2*d-1,y+5,3,1,ink)
      b(x+4*d,y+4,1,1,ink)
      const wave=d===(rabbit?1:-1)
      const height=wave?round(11+5*sin(t*4)):0
      const px=x+(wave?23:12)*d, py=65-height
      if(wave) {
        line(x+13*d-2,64,px-2,py-2,ink,6)
        line(x+13*d-1,64,px-1,py-1,color,4)
      }
      oval(px,py,5,5,ink)
      oval(px,py,4,4,color)
      oval(px,py+1,4,3,white)
      if(wave) oval(px,py,2,2,blush)
    }
    b(x-2,y,5,2,ink)
    b(x-1,y,3,1,blush)
    b(x-1,y+2,3,2,ink)
  }
  function cart(g,t) {
    const {b,oval,line,fruit,crate}=brush(g)
    const x=199+round(10*sin(t*.95)), y=85+round(sin(t*6))
    oval(x+8,94,38,4,'#83453259')
    line(x+10,y,x+27,y-4,ink,3)
    for(let i=0;i<4;i++) fruit(x+i*7-11,y-12-(i%2)*3,i%2?red:wood,i%2?rose:gold)
    crate(x-18,y-10,36)
    for(const u of [x-11,x+10]) {
      oval(u,90,6,6,ink)
      oval(u,90,5,5,oak)
      oval(u,90,3,3,bark)
      for(let k=0;k<4;k++) b(u+cos(t*2+k*1.57)*3,90+sin(t*2+k*1.57)*3,2,2,sand)
      b(u-1,89,3,3,light)
    }
    for(const d of [-1,1]) b(x+28+d*3,y+6+sin(t*6)*d,4,2,bark)
    oval(x+30,y-1,8,7,ink)
    oval(x+30,y-2,7,6,gold)
    oval(x+29,y-2,5,4,light)
    b(x+33,y-4,2,3,ink)
    b(x+36,y-2,4,3,oak)
    b(x+36,y-2,3,1,sand)
    b(x+25,y-9,8,2,bark)
    b(x+27,y-12,5,3,red)
    b(x+30,y-13,3,2,rose)
    oval(x+26,y,3,2,cream)
  }

  function festival(g,t) {
    const {b,line,oval,glint}=brush(g)
    g.save()
    g.beginPath()
    g.rect(138,0,132,23)
    g.clip()
    for(let i=0;i<3;i++) {
      const x=118+(t*5+61*i)%170, y=6+i%3*6
      oval(x,y,15,2,'#d1f6ff')
      oval(x+2,y-2,7,3,white)
      b(x-9,y-3,7,4,white)
    }
    g.restore()
    const h=i=>round(2+6*sin(i*Math.PI/12)+sin(t*3+i*.6))
    line(120,7,132,h(0),bark)
    line(276,h(12),288,7,bark)
    for(let i=0;i<12;i++) {
      const x=132+i*12
      line(x,h(i),x+12,h(i+1),bark)
      const cl=[rose,gold,foam,'#ad85ed'][i%4]
      for(let j=0;j<9;j++) {
        const w=round((8-j)/2), u=x+round(j*.2*sin(3*t+i))
        b(u-w,h(i)+j+1,2*w+1,1,cl)
        b(u-w,h(i)+j+1,1,1,white)
      }
    }
    for(let i=0;i<6;i++) {
      const x=[21,107,152,258,317,396][i]
      const y=[44,67,52,31,72,40][i]
      glint(x,y,t*3+i*2.3)
    }
  }
  function badge(g) {
    const {b,oval,fruit,crate}=brush(g)
    oval(24,44,21,2,'#542c3555')
    b(6,10,36,34,ink)
    b(7,11,34,30,wood)
    b(10,15,28,24,bark)
    b(11,15,26,17,ink)
    b(8,4,32,1,ink)
    for(let j=0;j<12;j++) {
      const x=8-round(j/2)
      b(x,5+j,48-2*x,1,ink)
      for(let k=0;k<7;k++) {
        const w=(46-2*x)/7, u=round(x+1+k*w)
        b(u,5+j,round(x+1+(k+1)*w)-u,1,k%2?(j>6?sand:cream):j<2?blush:j<7?rose:red)
      }
    }
    for(let i=0;i<7;i++) {
      oval(6+i*6,16,4,4,ink)
      oval(6+i*6,15,3,3,i%2?white:rose)
    }
    fruit(13,28,red,rose)
    fruit(22,27,leaf,lime)
    fruit(31,29,wood,gold)
    fruit(37,27,red,rose)
    crate(4,30,40)
    oval(24,37,8,8,ink)
    oval(24,37,7,7,gold)
    oval(24,37,5,5,oak)
    oval(24,37,4,4,sand)
    b(23,34,2,7,light)
    b(21,31,5,1,cream)
  }
  let back, front, logo
  function drawBazaar(g,t=0) {
    if(!back) {
      back=layer(408,106)
      front=layer(408,106)
      const bg=back.getContext('2d')
      village(bg)
      for(const x of [69,339]) {
        pavilion(bg,x,x>200)
        counter(front.getContext('2d'),x,x>200)
      }
    }
    g.drawImage(back,0,0)
    merchant(g,69,false,t)
    merchant(g,339,true,t+1.3)
    g.drawImage(front,0,0)
    cart(g,t)
    festival(g,t)
  }
  function drawBazaarIcon(g,t=0) {
    if(!logo) {
      logo=layer(48,48)
      badge(logo.getContext('2d'))
    }
    g.clearRect(0,0,48,48)
    g.drawImage(logo,0,0)
    brush(g).glint(37,8,t*4+1)
  }
  return { drawBazaar, drawBazaarIcon }
})()
