// Fish are painted on a 40-pixel grid. Fin poses and the occasional blink share cached sprites.
const drawOceanFish = (() => {
  const cache = new Map()
  const ink = '#282044', violet = '#513172', white = '#fffef3', cream = '#fff5bf', blush = '#ff8881'
  const palette = (s) => s.split(' ').map(c => '#' + c)
  const silver = palette('344871 3675a6 5caadb a8e5fc e7ffff')
  const fire = palette('aa3847 dc4929 ff7726 ffad32 ffe675')
  const lemon = palette('b15229 f9901e ffbd22 ffe63e fffca9')
  const pink = palette('a8295f e73979 ff6d89 ff9eb0 ffdcd1')
  const sea = palette('184d72 137fa0 1fc8bc 51f2cb b6ffdc')
  const leaf = palette('255f4c 2e9152 70c847 a5e959 e1ff8b')
  const blue = palette('2b3074 2644b9 3374ee 58b6ff 9bffff')
  const red = palette('922855 c92d40 f75042 ff8761 ffc785')
  const lilac = palette('593183 7034bd 9b59ff d98dfc ffd4ff')
  const night = palette('272043 343067 454792 6475c4 89b5e7')
  const pearl = palette('805580 cd8cae eac7c1 fff0db ffffff')
  const gold = lemon[3]

  function frame(id,pose,blink) {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 40
    const g = cv.getContext('2d')
    let pixels = []
    function dot(x,y,c) {
      if (x>=0 && x<40 && y>=0 && y<40) pixels[y*40+x]=c
    }
    function box(x,y,w,h,c) {
      for (let j=0;j<h;j++) for (let i=0;i<w;i++) dot(x+i,y+j,c)
    }
    function line(x,y,u,v,c) {
      const n = Math.max(1,Math.abs(u-x),Math.abs(v-y))
      for (let i=0;i<=n;i++) dot(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),c)
    }
    function oval(x,y,w,h,c) {
      for (let j=-h;j<=h;j++) {
        const span = Math.round(w*Math.sqrt(1-(j/(h+.26))**2))
        for (let i=-span;i<=span;i++) {
          const d = j/h+.25*(i/w)**2
          dot(x+i,y+j,Array.isArray(c) ? c[d>.88?0:d>.5?1:d>-.2?2:d>-.74?3:4] : c)
        }
      }
    }
    function poly(c,...points) {
      for (let y=0;y<40;y++) {
        const cuts = []
        for (let i=0;i<points.length;i+=2) {
          const x1=points[i], y1=points[i+1], j=(i+2)%points.length
          const x2=points[j], y2=points[j+1]
          if ((y1>y)!==(y2>y)) cuts.push(x1+(y-y1)*(x2-x1)/(y2-y1))
        }
        cuts.sort((a,b)=>a-b)
        for (let i=0;i<cuts.length;i+=2) line(Math.round(cuts[i]),y,Math.round(cuts[i+1]),y,c)
      }
      for (let i=0;i<points.length;i+=2) {
        const j=(i+2)%points.length
        line(points[i],points[i+1],points[j],points[j+1],c)
      }
    }
    // Composite each silhouette with a continuous single-pixel border.
    function layer() {
      g.fillStyle=ink
      pixels.forEach((c,i)=>{
        const x=i%40, y=Math.floor(i/40)
        g.fillRect(x-1,y,3,1)
        g.fillRect(x,y-1,1,3)
      })
      pixels.forEach((c,i)=>{
        g.fillStyle=c
        g.fillRect(i%40,Math.floor(i/40),1,1)
      })
      pixels=[]
    }
    function eye(x,y,small=false) {
      if (blink) {
        line(x-2,y,x+2,y,ink)
        line(x-1,y-1,x+1,y-1,ink)
        return
      }
      const h = small?2:3
      oval(x,y,3,h,white)
      oval(x+1,y,2,h,ink)
      box(x,y-1,2,2,white)
      dot(x+2,y+1,'#91daff')
    }
    function face(x,y,small=false) {
      box(x-4,y+3,3,1,blush)
      eye(x,y,small)
      line(x+3,y+3,x+4,y+3,ink)
      dot(x+5,y+2,ink)
    }
    function shine(x,y,big=false) {
      const n=big?2:1
      line(x-n,y,x+n,y,gold)
      line(x,y-n,x,y+n,cream)
      dot(x,y,white)
    }
    const swing = [0,1,0,-1][pose], turn = pose%2
    function tail(p,x=12,y=20,h=7,k=2) {
      const a = k+turn*2
      poly(p[1],x,y-1,a,y-h+swing,a+2,y+swing,a,y+h+swing,x,y+1)
      poly(p[3],a,y-h+swing,a+2,y-2+swing,x,y)
      line(a+1,y-h+2+swing,x-2,y-2,p[4])
      line(a+2,y+h-2+swing,x-2,y,p[2])
      line(a+3,y+swing,x-3,y,p[0])
    }
    function fin(p,x,y,w=7) {
      poly(p[0],x,y,x-3,y-1,x-w,y+2+swing,x-4,y+4+swing,x,y+2)
      poly(p[2],x-1,y,x-3,y,x-w+1,y+2+swing,x-3,y+3+swing)
      line(x-4,y+1+swing,x-2,y,p[4])
    }
    function flash(x,y) {
      box(x,y,4,1,white)
      box(x-2,y+1,2,1,white)
    }
    function stripes(x,y,h,c,dx=0) {
      for (let j=-h;j<=h;j++) {
        const a=x+Math.round((j/h)**2*2+j*dx)
        box(a-1,y+j,5,1,ink)
        box(a,y+j,3,1,c)
      }
    }

    if (id===0 || id===14 || id===16) {
      // Anchovy, tuna and swordfish have deeply forked tails and a silver flank.
      const p = id===0?silver:id===14?night:blue
      const w=id===16?11:13, x=id===16?18:22, h=id===0?6:id===14?8:6
      const f=id===0?p:lemon
      tail(p,x-w+3,20,id===0?6:9)
      poly(p[1],x-5,20-h,x-1,14-h,x+3,21-h)
      line(x-4,20-h,x-1,14-h,p[4])
      if (id===16) {
        poly(blue[1],10,16,13,6+swing,18,10,23,17)
        for (let i=0;i<4;i++) line(12+i*2,15,13+i*2,8+i+swing,blue[3])
        poly(blue[4],26,18,38,15,28,21)
      }
      if (id===14) for (let i=0;i<3;i++) {
        poly(gold,8+i*3,16-i,8+i*3,14-i,11+i*3,15-i)
        poly(gold,8+i*3,24+i,8+i*3,26+i,11+i*3,25+i)
      }
      layer()
      oval(x,20,w,h,p)
      oval(x+2,22,w-2,h-3,silver[3])
      oval(x+2,22,w-3,h-4,white)
      line(x-w+2,20,x+1,19,f[3])
      for (let j=0;j<4;j++) line(x-7+j*3,18,x-6+j*3,16,p[0])
      flash(x-3,21-h)
      fin(f,x+2,21)
      face(x+7,19,true)
    } else if (id===1 || id===2 || id===7 || id===8 || id===11) {
      const p = ({1:fire,2:lemon,7:blue,8:red,11:sea})[id]
      const q = id===7?lemon:id===11?pink:p
      const h = id===2?12:id===1?9:10
      tail(q,13,20,id===2?5:7)
      oval(19,21-h,8,4,q)
      oval(18,19+h,6,3,q)
      if (id===8) for (let j=0;j<5;j++)
        poly(red[2],10+j*4,12,14+j*4,6-j%2,15+j*4,12)
      layer()
      oval(22,20,13,h,p)
      if (id===1) {
        stripes(11,20,4,white)
        stripes(17,20,8,white)
        stripes(24,20,8,white)
      } else if (id===2) {
        stripes(23,20,11,white)
        stripes(28,20,9,ink,-.12)
        oval(15,14,3,3,cream)
        oval(15,14,2,2,ink)
        poly(lemon[2],32,19,37,21,33,23)
      } else if (id===7) {
        poly(ink,9,20,15,13,24,12,29,15,20,16,16,19,23,22,14,23)
        oval(18,17,3,2,blue[3])
      } else if (id===8) {
        for (let j=0;j<5;j++) {
          line(13+3*j,15,15+3*j,18,red[1])
          box(14+3*j,15,2,1,red[4])
        }
        line(17,26,26,26,fire[4])
      } else {
        for(let j=0;j<3;j++) for(let i=0;i<4;i++) {
          const x=13+i*3+j%2, y=15+j*4
          box(x,y,2,1,j===0?gold:j===1?pink[3]:blue[3])
          dot(x+2,y-1,white)
        }
        oval(34,22,2,2,lemon)
        line(27,24,32,24,pink[2])
      }
      flash(20,22-h)
      fin(q,22,20)
      face(29,19)
    } else if (id===3) {
      tail(lemon,13,20,4)
      for (let j=0;j<15;j++) {
        const a=j*Math.PI*2/15, ox=Math.cos(a),oy=Math.sin(a)
        line(21+Math.round(ox*11),20+Math.round(oy*11),21+Math.round(ox*16),20+Math.round(oy*15),cream)
      }
      layer()
      oval(21,20,13,12,lemon)
      oval(23,24,10,7,pearl)
      for (const [x,y] of [[15,13],[22,11],[11,18],[19,16],[28,13]]) oval(x,y,1,1,fire[0])
      flash(18,10)
      fin(fire,18,20)
      eye(27,18)
      oval(33,22,2,2,fire)
      dot(34,22,ink)
      box(24,22,3,1,blush)
    } else if (id===4) {
      poly(lilac[3],13,15,5+swing,17,8+swing,21,5+swing,25,13,26)
      poly(lemon[2],12,9,13,3,16,6,19,2,22,6,25,4,24,11)
      layer()
      oval(16,22,6,8,pink)
      oval(19,22,4,6,cream)
      oval(17,16,4,7,pink)
      oval(21,12,9,7,pink)
      oval(30,15,4,2,pink)
      oval(34,15,1,2,pink)
      for (let i=0;i<26;i++) {
        const a=3.6-i*.24, r=7-i*.21
        const x=21+Math.round(r*Math.cos(a))+swing, y=29+Math.round(r*Math.sin(a))
        const width = i<8 ? 2 : 1
        oval(x,y,width,width,pink[2])
        dot(x,y-1,pink[3])
      }
      flash(17,7)
      for(let j=0;j<3;j++) line(17,21+j*2,21,21+j*2,fire[4])
      fin(pink,17,19)
      face(24,11)
    } else if (id===5) {
      oval(9,25,4,4,leaf)
      oval(27,25,4,6,leaf)
      layer()
      oval(17,19,12,9,leaf)
      oval(17,18,10,7,leaf[0])
      for(const [x,y] of [[12,15],[20,15],[9,20],[16,20],[23,20]])
        oval(x,y,3,2,x===16?leaf[3]:leaf[2])
      oval(17,25,11,3,lemon)
      flash(14,13)
      layer()
      oval(30,18,7,6,leaf)
      face(31,17,true)
      oval(10-turn,27+swing,4,3,leaf)
      oval(21,28+swing,4,5,leaf)
      line(21,26,19,29,leaf[4])
    } else if (id===6 || id===13 || id===19) {
      // Three rarities with trailing streamers, ornate fins and a constellation of scales.
      const koi=id===6, star=id===19
      const p=koi?lemon:star?lilac:sea
      const q=koi?fire:star?blue:pink
      for (const d of [-1,1]) {
        const y=20+d*13+swing
        poly(q[2],15,21,10,20+d*6,2,y,3+turn,20+d*2,7,20,14,19)
        line(4,y-d*3,11,20+d*2,p[4])
        line(4,20+d*5,10,20,p[3])
      }
      poly(q[2],15,12,13,6+swing,19,8,23,5,28,13)
      if(star) {
        poly(gold,25,12,23,4,28,8,31,3,31,12)
        line(27,8,24,5,white)
      }
      layer()
      oval(23,20,12,9,p)
      oval(26,24,8,4,star?blue[4]:cream)
      if(koi) {
        oval(28,14,4,2,fire[2])
        line(33,22,37,25,lemon[2])
        line(37,25,36,27,lemon[2])
      }
      for (let i=0;i<4;i++) {
        const x=15+i*3
        box(x,17-i%2,2,1,white)
        dot(x,18-i%2,p[1])
        box(x+1,19+i%2,2,1,koi?fire[3]:gold)
      }
      flash(20,13)
      face(30,19)
      layer()
      const colors = star?[blue[4],blue[3],lilac[3],pink[3]]:koi?[cream,lemon[3],fire[3],fire[2]]:[pink[2],gold,leaf[3],blue[3]]
      for(let i=0;i<4;i++) {
        const y=(koi?20:10)+i*3+swing
        poly(colors[i],23,22,10+i,y,12+i,y+3,20,24)
        dot(12+i,y+1,white)
      }
      if (star) {
        line(33,22,35,25,blue[4])
        line(35,25,34,28,blue[3])
        line(34,28,31,28,blue[3])
        poly(blue[3],21,26,13+swing,32,20,30,23,27)
        line(21,27,15+swing,31,blue[4])
      }
      layer()
      if (star) {
        shine(24,17)
        shine(13,24-turn)
      }
      shine(6,6+turn,true)
      shine(29,33-turn,true)
      shine(12,33+swing)
      if (star) shine(35,9+turn)
    } else if (id===9) {
      tail(silver,16,20,6)
      poly(silver[2],10,17,13+swing,2,25,11,22,29,14-swing,37,12,22)
      line(14+swing,4,22,11,gold)
      line(20,27,15-swing,35,silver[4])
      layer()
      oval(22,20,11,11,pearl)
      for (const x of [15,22,28]) stripes(x,20,x===22?10:7,ink,.2)
      oval(24,12,4,2,lemon)
      line(24,27,21,35,lemon[3])
      line(27,26,25,33,lemon[3])
      flash(19,11)
      face(28,19)
      fin(silver,22,21)
    } else if (id===10) {
      const p = lilac
      poly(p[2],20,5,7+swing,14,9,17,20,15,31,17,33-swing,14)
      for(let i=0;i<5;i++) {
        const x=12+i*4
        const y=32+i%2*3+(i%2?swing:-swing)
        const z=x+i-2+swing
        poly(p[3],x-2,24,x+1,24,z+2,y-1,z,y,z-1,y-2)
        dot(z,y-1,white)
      }
      layer()
      oval(20,18,10,10,p)
      poly(p[3],11,15,14,8,20,3,26,8,29,15)
      flash(17,8)
      for(const x of [15,20,25]) dot(x,13,white)
      eye(16,20)
      eye(24,20)
      box(11,23,3,1,blush)
      box(27,23,3,1,blush)
      box(19,24,3,1,ink)
      dot(18,23,ink)
      dot(22,23,ink)
    } else if (id===12) {
      tail(red,15,20,9)
      for(let i=0;i<6;i++) {
        const x=12+i*4, dx=x-5+i%2,dy=3+swing+i%3
        poly(red[1],x-1,15,dx,dy,x+2,15)
        line(dx+2,dy+4,x-1,13,cream)
      }
      layer()
      oval(23,20,12,9,red)
      for(const x of [15,19,23,27]) {
        line(x-3,13,x+3,27,pearl[3])
        line(x-2,13,x+4,26,pearl[3])
      }
      eye(30,19)
      line(32,23,34,22,ink)
      layer()
      for(let i=0;i<6;i++) {
        const x=7+i*3,y=26+swing+[0,4,7,9,9,6][i]
        poly(red[2],21,20,x,y,x+2,y-2)
        line(20,21,x,y,cream)
        box(x,y,2,2,red[0])
      }
    } else if (id===15) {
      tail(lilac,13,23,6)
      oval(17,16,6,5,blue)
      line(19,16,20,8,blue[3])
      line(20,8,25,4,blue[3])
      line(25,4,31,4,blue[4])
      line(31,4,34,9+swing,blue[3])
      layer()
      oval(21,23,12,10,night)
      oval(34,10+swing,3,3,lemon)
      box(33,9+swing,2,2,white)
      for (let i=0;i<4;i++) box(12+i*3,21-i%2,2,1,sea[4])
      flash(18,15)
      fin(lilac,21,24)
      eye(26,21)
      oval(30,28,5,2,ink)
      for (let i=0;i<3;i++) line(27+i*3,26,27+i*3,27,white)
      line(28,29,31,29,pink[3])
    } else if (id===17) {
      line(13,19,3,16+swing,blue[1])
      line(3,16+swing,2,12+swing,blue[1])
      for(const d of [-1,1]) {
        const y=20+d*(16-turn)
        poly(blue[1],12,20,13,20+d*6,22+swing,y,25,20+d*7,32,20)
        line(16,20+d*6,22+swing,y-d*2,blue[3])
      }
      layer()
      oval(22,20,12,7,blue)
      oval(24,23,10,4,silver)
      for(let i=0;i<4;i++) dot(15+i*3,18-i%2,blue[4])
      face(27,19,true)
      line(32,16,36,15+swing,silver[3])
      line(32,24,36,25+swing,silver[3])
    } else if (id===18) {
      tail(night,12,20,10)
      poly(silver[1],14,16,14,5,24,13)
      line(15,6,22,12,silver[3])
      layer()
      oval(22,20,15,9,silver)
      oval(22,18,14,7,night)
      for(let j=0;j<3;j++) for (let i=0;i<6;i++) {
        const x=13+i*3+j%2, y=14+j*3
        box(x,y,(j+i)%2+1,1,silver[4])
      }
      oval(25,25,11,3,silver[4])
      fin(silver,23,22,8)
      eye(31,19,true)
      line(30,24,35,23,ink)
      line(31,25,34,25,ink)
    }
    layer()
    return cv
  }

  return function drawOceanFish(g,id,x,y,size,t=0,facing=1) {
    if (!Number.isInteger(id) || id<0 || id>19) return
    const phase = t + id*.17
    const pose = Math.floor(phase*6)&3
    const blink = t>0 && phase%4.3<.12
    const key = id*8 + pose + (blink?4:0)
    if (!cache.has(key)) cache.set(key,frame(id,pose,blink))
    g.save()
    g.imageSmoothingEnabled = false
    g.translate(x,y)
    if (facing<0) g.scale(-1,1)
    g.drawImage(cache.get(key),-size/2,-size/2,size,size)
    g.restore()
  }
})()
