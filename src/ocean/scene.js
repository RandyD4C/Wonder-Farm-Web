// All movement, hit testing, and the waterline use the original 480 × 380 scene coordinates.
function oceanShoal(ocean, zone) {
  const n = ocean.pools[zone].reduce((k,f)=>k+ocean.data.records[f.id].count,0)
  const spots = [[76,275],[104,202],[54,229],[116,278]]
  const [x,y] = spots[(n+zone)%spots.length]
  return { x:x+160*zone, y }
}
function nearShoal(ocean) {
  const p = oceanShoal(ocean,ocean.zone())
  return Math.hypot(p.x-ocean.data.x,p.y-ocean.data.y)<36
}
function oceanScene(g,t,night,ocean,boat,weather) {
  const { data, line } = ocean
  const { x,y } = data
  const { phase,elapsed } = line
  const dir = boat.dir
  const { sin,cos,round,PI } = Math
  const rect = (x,y,w,h,color) => {
    g.fillStyle = color
    g.fillRect(round(x),round(y),w,h)
  }
  function lineTo(x1,y1,x2,y2,sag) {
    const d = Math.ceil(Math.hypot(x2-x1,y2-y1)*1.3)
    for(let i=0;i<=d;i++){
      const f = i/d
      rect(x1+(x2-x1)*f,y1+(y2-y1)*f+sin(PI*f)*sag,1,1,'#fffbe4')
    }
  }
  function ripple(cx,cy,r,color,off) {
    for(let i=0;i<80;i++){
      const a = i*.07854
      if (cos(a*4+off)<-.44) continue
      rect(cx+cos(a)*r,cy+sin(a)*r*.39,2,1,color)
    }
  }
  function glint(x,y,s,color) {
    rect(x-s,y,s*2+1,1,color)
    rect(x,y-s,1,s*2+1,color)
  }
  g.save()
  g.imageSmoothingEnabled = false
  drawOceanLandscape(g,t,night)
  if (weather===1 || weather===2 || weather===3) {
    const snow = weather===3
    rect(0,0,480,380, snow ? '#d5ecff24' : '#1c2e5a2e')
    for (let i=0;i<74;i++) {
      const u = (i*129 + 480 - (t*14)%480 + 4*sin(t+i))%480
      const v = (i*61 + t*(snow?18:164))%380
      rect(u,v,snow?2:1,snow?2:5,'#e3ffff99')
    }
    if (!snow) for (let i=0;i<12;i++) {
      const wave = (i*.27+t*1.7)%1
      if (wave<.7) ripple(18+i*39,155+(i*61)%175,2+wave*6,'#dbffff5c',i)
    }
  }
  const fishing = ['casting','waiting','bite','reeling'].includes(phase)
  // Each feeding school relocates after a catch in its waters.
  for (let zone=0;zone<3;zone++) {
    const center = oceanShoal(ocean,zone)
    const pool = ocean.pools[zone]
    const dist = Math.hypot(center.x-x,center.y-y)
    for(let i=0;i<2;i++) {
      const v = (t*.53+i*.5)%1
      const u = 160*zone+80+sin(v*2*PI+zone)*48
      const h = 169+127*i+7*sin(t*1.65+zone)
      g.globalAlpha = fishing ? .17 : .36
      drawOceanFish(g,pool[(i+zone)%pool.length].id,u,h,22+i*4,t,cos(v*2*PI+zone))
    }
    if (dist<36 || printing) continue
    g.globalAlpha = fishing ? .35 : .96
    ripple(center.x,center.y,27+sin(t*3), '#b2fff7',t*2)
    ripple(center.x,center.y,32+sin(t*2.6)*1.6,'#fefacf',-t*1.6)
    for (let j=0;j<3;j++) {
      const a = t*.91+j*PI*2/3
      const fx = center.x+cos(a)*15, fy = center.y+sin(a)*6
      const toward = sin(a)<0 ? 1 : -1
      oval(g,fx,fy,6,2,'#103c63c9')
      rect(fx-6*toward,fy-2,2,5,'#144060')
      rect(fx+3*toward,fy-1,1,1,'#dbf791')
    }
    for (let j=0;j<3;j++) {
      const a = t*(1+j*.13)+zone+j*2
      glint(center.x+cos(a)*26,center.y-12+sin(a*2)*6,round(2+sin(a*4)),'#fff799')
    }
  }
  g.globalAlpha = 1
  if (boat.dest && !printing) {
    const p = boat.dest
    ripple(p.x,p.y,11+2*cos(t*5),'#ffefaf',0)
    for(let k=0;k<6;k++) rect(p.x-5+k,p.y-12+k+sin(t*5)*2,11-k*2,1,'#ffe970')
  }
  const pose = (phase==='caught' || phase==='lost') && elapsed>2.5 ? 'idle' : phase
  const tip = drawOceanBoat(g,x,y,t,dir,boat.dest?1:0,pose)
  if (fishing) {
    const cast = phase==='casting' ? Math.min(1,elapsed/.56) : 1
    const tug = phase==='reeling', bite = phase==='bite'
    const dist = tug ? 89 - 27*line.progress + 10*sin(t*5) : 84
    const endX = x + dir*dist
    const endY = y + (y>261 ? -13 : 21) + sin(t*3)*1.5 + (tug?sin(t*7)*6:0)
    const fx = tip.x + (endX-tip.x)*cast
    const fy = tip.y + (endY-tip.y)*cast - 37*sin(cast*PI)
    lineTo(tip.x,tip.y,fx,fy, tug ? (1-line.tension)*5 : 7)
    if (cast===1) {
      const wave = (elapsed*1.35)%1
      ripple(fx,fy,7+wave*(bite?18:9),'#d2ffff',t)
      if (phase==='waiting' || bite || tug) {
        const k = bite||tug ? 1 : Math.min(1,elapsed/line.wait)
        const sx = fx+(1-k)*dir*40+sin(t*5)*5, sy = fy+6+(1-k)*20
        oval(g,sx,sy,10,4,'#0a395f9e')
        rect(sx+dir*9,sy-4,3,8,'#0938619e')
      }
      if (bite || tug) {
        for(let i=0;i<8;i++) {
          const v = (elapsed*2+i/8)%1
          rect(fx+(i%2?1:-1)*v*15,fy-12*sin(v*PI),2,2,'#fff8d1')
        }
      }
    }
    const h = fy-(bite ? sin(t*15)*3 : 0)
    rect(fx-1,h-11,2,10,'#513449')
    oval(g,fx,h-3,4,5,'#492737')
    oval(g,fx,h-3,3,4,'#fffcca')
    rect(fx-3,h-6,7,4,'#fb4c41')
    if (bite) {
      const by = h-31+sin(t*10)*3
      oval(g,fx,by,12,13,'#562c39')
      oval(g,fx,by,10,11,'#ffea74')
      rect(fx-2,by-7,4,9,'#d83828')
      rect(fx-2,by+4,4,3,'#d83828')
    }
  } else if (phase==='caught' && elapsed<2.3) {
    const v = Math.min(1,elapsed/.62)
    const a = x+dir*(82-36*v), b = y-67*v-34*sin(v*PI)+3*sin(t*4)
    g.globalAlpha = Math.min(1,(2.3-elapsed)*3)
    drawOceanFish(g,data.latest.id,a,b,50,t,-dir)
    for(let i=0;i<7;i++) {
      const angle = i*.8976+t
      glint(a+29*cos(angle),b+24*sin(angle),round(2+sin(t*8+i)),'#fff6af')
    }
  }
  g.restore()
}
