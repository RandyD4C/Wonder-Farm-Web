// The fairground is 300 × 78. Keep the central lawn open for the live animal sprites.
const pastureFairBackdrops = []
function buildPastureFair(course) {
  const cv = document.createElement('canvas')
  cv.width = 300
  cv.height = 78
  const g = cv.getContext('2d')
  const night = course === 2
  const zone = (spring, autumn, moon) => [spring, autumn, moon][course]
  const sky = zone(
    ['#48bcf6','#64d3fd','#90e5ff','#bcf7fa','#fffdda'],
    ['#cf628a','#f98683','#ffac74','#ffd78e','#ffefad'],
    ['#27255d','#403487','#6546ad','#9963c9','#fa9dc9'],
  )
  const grass = zone(
    ['#22615b','#3f9251','#77bb42','#a4d951','#cfeb69','#eef590'],
    ['#974c49','#bf6940','#e7923e','#f5b844','#fed963','#ffed8f'],
    ['#242353','#35448a','#36639e','#4294b1','#67babd','#9dedd4'],
  )
  const leaves = zone(
    ['#195452','#297954','#4da840','#95d340','#d8ef68'],
    ['#713249','#b94238','#ea592b','#ff9335','#ffd451'],
    ['#211e54','#382676','#5444a8','#8260cf','#c995f8'],
  )
  const dark = night ? '#22193f' : '#582f3c'
  const trim = night ? '#ebc8df' : '#ffefc1'
  const wood = night ? '#995176' : '#bc6944'
  const light = night ? '#d78c95' : '#ffbe64'
  const box = (x,y,w,h,col) => rect(g,x,y,w,h,col)
  const dot = (x,y,col) => box(x,y,1,1,col)
  const blob = (x,y,w,h,col) => oval(g,x,y,w,h,col)
  let seed = 7831
  const pick = n => Math.floor(((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296) * n)
  const stripe = (x,y,u,v,col) => {
    const n = Math.max(Math.abs(u-x),Math.abs(v-y))
    for(let i=0;i<=n;i++) dot(x+(u-x)*i/n,y+(v-y)*i/n,col)
  }

  for (let i=0;i<5;i++) box(0,i*8,300,8,sky[i])
  const glow = night ? '#cad5ff' : '#fffbb3'
  for (const r of [20,16,13]) blob(150,14,r,r,glow+'40')
  blob(150,14,10,10,glow)
  if (night) {
    blob(150,13,9,9,'#ffffd9')
    blob(145,11,2,2,'#e7e9e7')
    blob(147,16,1,1,'#e3e3e2')
    blob(154,19,2,1,'#ecebe5')
    for(let i=0;i<73;i++) dot(pick(300),pick(28),'#ffe2f89e')
  } else blob(150,13,9,9,'#ffffe4')
  function cloud(x,y,w) {
    const hi = zone('#ffffed','#ffebaf','#ad89d5')
    const lo = zone('#dafaff','#ffca95','#7a61b9')
    for (const [dx,dy,r] of [[0,0,8],[7,-2,6],[15,0,5],[-9,1,5]]) {
      blob(x+dx*w,y+dy,r*w,4,lo)
      blob(x+dx*w-1,y+dy-1,r*w,3,hi)
    }
    box(x-15*w,y+2,39*w,2,lo)
    box(x+22*w,y+5,7,1,hi)
  }
  cloud(20,16,2)
  cloud(74,20,1)
  cloud(115,23,1)
  cloud(200,18,2)
  cloud(291,20,2)
  const ridge = zone(['#89d4d5','#56b8a6','#3a9382'],['#fa9a70','#d16763','#a14b53'],['#8960c4','#5e4aab','#3c3e86'])
  for (let x=0;x<300;x++) {
    const y = round(28+sin(x*.07)*4+sin(x*.16)*2)
    const h = round(36+sin(x*.068+.6)*4+sin(x*.2))
    box(x,y,1,46-y,ridge[0])
    box(x,h,1,46-h,ridge[1])
    if(x%3===0) blob(x,42+2*sin(x*.12),4,1+pick(4),ridge[2])
  }
  // Contour stripes along the rolling pasture.
  box(0,43,300,35,grass[2])
  for(let x=0;x<300;x++){
    const y = round(43+sin(x*.053)*2)
    box(x,y,1,3,grass[4])
    box(x,y+3,1,3,grass[3])
    box(x,51+sin(x*.072)*2,1,9,grass[1])
    box(x,54+sin(x*.077)*2,1,25,grass[3])
  }
  blob(150,65,106,11,grass[4])
  blob(151,69,94,7,grass[3])
  for(let i=0;i<460;i++){
    const x=pick(300),y=45+pick(33)
    box(x,y,1+pick(4),1,grass[2+pick(4)])
  }
  // Whitewashed dairy barn with gambrel roof, loft and double stable doors.
  function barn() {
    const plank = night ? '#a24271' : '#d83e3a'
    const sun = night ? '#d0587a' : '#ff7351'
    const shade = night ? '#623469' : '#942939'
    blob(42,55,29,4,grass[1])
    box(16,35,46,20,dark)
    box(17,37,44,16,shade)
    for (let i=18;i<37;i+=3) box(i,38,1,15,plank)
    box(31,32,30,21,plank)
    for (let i=32;i<60;i+=3) box(i,35,1,18,sun)
    for (let i=0;i<19;i++) {
      const w = i<6 ? i+2 : 8+Math.floor((i-6)*.7)
      box(45-w-17,18+i,w*2+19,1,dark)
      box(45-w-16,18+i,15,1,night?'#594770':'#6e4861')
      if (i%3===2) box(45-w-16,18+i,15,1,night?'#84609c':'#ad6171')
      box(47-w,18+i,2*w-3,1,i<2?shade:plank)
      for (let u=33;u<=57;u+=4) if (Math.abs(45-u)<w-2) dot(u,18+i,sun)
      box(45-w,18+i,2,1,trim)
      box(44+w,18+i,2,1,trim)
    }
    box(26,17,22,2,dark)
    box(26,18,22,1,light)
    box(29,37,33,2,trim)
    for(const x of [17,30,59]) box(x,38,2,15,trim)
    function windowAt(x,y) {
      box(x-1,y-1,9,9,trim)
      box(x,y,7,7,dark)
      for (let i=0;i<2;i++) for(let j=0;j<2;j++)
        box(x+1+3*i,y+1+3*j,2,2,night?'#ffdb56':'#84dde8')
    }
    windowAt(42,27)
    windowAt(21,41)
    box(36,39,19,15,dark)
    for(const x of [37,46]) {
      box(x,40,8,13,trim)
      box(x+1,41,6,11,shade)
      stripe(x,41,x+7,51,trim)
      stripe(x+7,41,x,51,trim)
    }
    box(35,53,21,2,light)
    box(35,55,21,1,wood)
    box(34,12,2,6,dark)
    box(35,11,8,4,plank)
    box(35,11,6,1,sun)
    box(43,12,2,2,plank)
  }
  function tower() {
    blob(260,53,17,4,grass[1])
    for(let i=0;i<26;i++) {
      const w=6+Math.floor(i/6)
      box(260-w,28+i,2*w+1,1,dark)
      box(261-w,28+i,2*w-1,1,wood)
      box(261-w,28+i,w+3,1,light)
      box(261-w,28+i,w,1,trim)
    }
    for (let i=0;i<10;i++) {
      box(259-i,17+i,2*i+3,2,dark)
      box(260-i,18+i,2*i+1,1,night?'#945094':'#c84939')
      box(260-i,18+i,i,1,night?'#e18dd7':'#ff925a')
    }
    box(250,27,21,2,dark)
    box(253,29,15,1,wood)
    box(257,33,5,6,dark)
    box(258,34,3,4,night?'#ffde70':'#92eaf1')
    box(259,34,1,4,wood)
    blob(260,46,3,3,dark)
    box(257,46,7,8,dark)
    box(258,46,5,7,wood)
    dot(261,49,trim)
    for (let y of [32,39,41,47,50]) box(252+pick(4),y,2,1,light)
  }
  function orchard(x,y) {
    blob(x,y,16,4,grass[1])
    box(x-3,y-28,7,28,dark)
    box(x-2,y-18,3,17,wood)
    stripe(x-1,y-13,x-9,y-21,dark)
    stripe(x+2,y-10,x+10,y-18,dark)
    for (const [u,v,r] of [[-6,-24,10],[6,-25,10],[0,-31,10],[-9,-29,7],[8,-28,6],[-1,-21,7]]) {
      blob(x+u,y+v,r,r-1,leaves[0])
      blob(x+u,y+v-1,r-1,r-2,leaves[1])
      blob(x+u-1,y+v-3,r-2,r-4,leaves[2])
      blob(x+u-2,y+v-5,r-4,2,leaves[3])
      for(let i=0;i<7;i++) box(x+u-6+pick(9),y+v-7+pick(5),2,1,leaves[3+pick(2)])
    }
    for (const [u,v] of [[8,-26],[-3,-35],[-11,-23],[1,-20]]) {
      blob(x+u,y+v,2,2,dark)
      box(x+u-1,y+v-1,3,3,zone('#ff5262','#ffd954','#ff85e7'))
      dot(x+u-1,y+v-1,trim)
    }
  }
  barn()
  tower()
  orchard(4,55)
  orchard(288,54)
  for(const end of [0,1]){
    const mirror = x=>end?299-x:x
    for(let x=0;x<84;x++) {
      const y=61-Math.floor(x/12)
      for(const z of [y-7,y-3]) {
        box(mirror(x),z,1,3,dark)
        dot(mirror(x),z,trim)
        dot(mirror(x),z+1,light)
      }
    }
    for(let x=4;x<=84;x+=16) {
      const y=61-Math.floor(x/12)
      box(mirror(x)-2,y-10,5,12,dark)
      box(mirror(x)-1,y-9,3,10,wood)
      box(mirror(x)-1,y-9,1,9,light)
      box(mirror(x)-2,y-10,5,2,trim)
      dot(mirror(x),y-6,dark)
    }
    // Garlands hang from the cropped edges, leaving the moon unobscured.
    for (let i=0;i<122;i++) {
      const y=round(12*sin(i*PI/122)-3)
      dot(mirror(i),y,dark)
      const k=i%12
      if(k<8) {
        const len=round(Math.min(k+1,8-k)*1.5)
        box(mirror(i),y+1,1,len,['#ff5364','#ffd347','#3bd7b5','#fa80d4'][(Math.floor(i/12)+end)%4])
        dot(mirror(i),y+1,trim)
        dot(mirror(i),y+len,dark)
      } else if(k===10) dot(mirror(i),y+1,'#ffffa5')
    }
    for(let i=0;i<70;i++){
      const x=mirror(pick(77)),y=59+pick(22)
      box(x,y,2,4,grass[1])
      dot(x-1,y,grass[0])
      dot(x+2,y+2,grass[0])
      if(i%3===0){
        const petal=['#fffde3','#ff69ab','#fff26e','#edb1ff'][pick(4)]
        shine(g,x,y-1,1,petal)
        dot(x,y-1,'#ff9933')
      }
    }
  }
  return cv
}

function drawPastureFair(g,t,course=0) {
  g.save()
  g.imageSmoothingEnabled=false
  g.drawImage(pastureFairBackdrops[course] ??= buildPastureFair(course),0,0)
  const night=course===2
  const dark=night?'#331d52':'#794043'
  const dot=(x,y,col)=>rect(g,x,y,1,1,col)
  // Build the four sails directly on the pixel grid to keep sharp edges at every angle.
  const angle=.6+t*.73, u=cos(angle), v=sin(angle)
  for(let x=-20;x<=20;x++) {
    for(let y=-20;y<=20;y++) {
      const r=x*u+y*v, d=y*u-x*v
      if (r<2 || r>20.5 || d<-.6 || d>(r<6 ? .6 : r<11 ? 2.6 : 4.6)) continue
      const color=d<.6 || d>3.5 || r>19.5 || r<6.75 ? dark : d<1.5?'#d78056':'#fff0c4'
      dot(260+x,25+y,color)
      dot(260-x,25-y,color)
      dot(260-y,25+x,color)
      dot(260+y,25-x,color)
    }
  }
  oval(g,260,25,3,3,dark)
  oval(g,260,25,2,2,'#ffbf63')
  dot(259,24,'#fffad7')
  if(night) {
    for(let i=0;i<17;i++){
      const a=t*2+i*13
      if(sin(a)>.3) shine(g,(i*67+9)%300,3+(i*11)%20,sin(a)>.88?1:0,'#fffbc8')
      const x=(i%2?236:2)+(i*37)%60+sin(a*.3)*5,y=50+cos(i*2+t*.8)*13+i%7
      oval(g,x,y,3,3,'#ffec6625')
      dot(x,y,'#ffffa6')
    }
  } else {
    for(let i=0;i<3;i++) {
      const x=(t*6+i*9)%322-10, y=20+i*2+sin(t+i)
      const flap=round(sin(t*5+i))
      dot(x,y,dark)
      for(const d of [-1,1]) dot(x+d,y+flap,dark)
    }
    for(let i=0;i<12;i++){
      const x=(i%2?227:4)+(i*29)%62+sin(i+t)*5, y=(t*5+13*i)%78
      rect(g,x,y,2,1,course?'#ff8743':'#fff6ba')
    }
  }
  g.restore()
}
