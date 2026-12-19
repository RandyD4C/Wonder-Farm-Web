// Interactive canvases use the same logical coordinates on the phone and desktop.
const oceanExhibits = (() => {
  const ports = [[70,74],[184,135],[292,64]]
  const paths = [
    [[32,176],[46,151],[111,138],[131,85],[113,66]],
    [[32,176],[71,167],[108,180],[139,157]],
    [[32,176],[94,150],[130,78],[191,48],[245,80]],
  ]
  function preview(canvas,tab,t) {
    const g = canvas.getContext('2d')
    g.save()
    g.imageSmoothingEnabled = false
    if (tab==='aquarium') {
      g.scale(1/3,1/3)
      drawOceanTank(g,t,0)
      drawOceanFish(g,1,144,99,141,t)
      drawOceanFish(g,7,257,70,90,t,-1)
    } else if (tab==='archipelago') {
      g.scale(.59,.59)
      g.translate(-89,-65)
      drawOceanIslands(g,t)
    } else {
      g.scale(1/3,1/3)
      drawDiveDepths(g,t,96)
      drawDiveSprite(g,'sub',158,95,142,t)
      drawDiveSprite(g,'pearl',266,111,58,t)
    }
    g.restore()
  }
  function aquarium(g,t,log,feed) {
    drawOceanTank(g,t,log.theme)
    const fish = log.tank.length ? log.tank.map(f=>f.id) : [1,7,4]
    const age = feed ? t-feed.time : 10
    const pull = age<4 ? Math.min(1,age/.85,(4-age)/1.6) : 0
    if (pull>0 && age<2.5) {
      for (let j=0;j<9;j++) {
        const x = Math.round(feed.x+11*Math.cos(4*j+t)), y = Math.round(feed.y+age*(9+j)-18)
        g.fillStyle = '#86452c'
        g.fillRect(x-1,y,4,4)
        g.fillStyle = '#ffcf59'
        g.fillRect(x,y,3,2)
      }
    }
    for (let j=0;j<3;j++) if (log.relics[j]) drawIslandFind(g,j,125+j*54,174,26,t)
    fish.forEach((id,i)=>{
      const phase = t*(.32+.047*(id%4)) + i*2.39 + id*.46
      let x = 180+Math.sin(phase)*(115+(id%3)*11)
      let y = 51 + (i%3)*42 + 10*Math.sin(phase*2.36)
      let dir = Math.cos(phase)
      if (pull>0) {
        const side = i%2 ? 1 : -1
        const dx = feed.x+side*(25+Math.floor(i/2)*25)-x
        x = Math.max(29,Math.min(331,x+dx*pull))
        y += (feed.y + (i%3-1)*29 + 9*Math.sin(t*3+i) - y)*pull
        if (pull>.35) dir = Math.sign(feed.x-x)
      }
      drawOceanFish(g,id,x,y,(fish.length>4 ? 43 : 55) + (id>=16?7:0),t,dir)
    })
  }
  function map(g,t,selected,progress) {
    drawOceanIslands(g,t)
    const path = paths[selected], count = path.length-1
    const along = u => {
      const k = Math.min(count-1,Math.floor(u*count)), f = u*count-k
      const [x,y] = path[k], [a,b] = path[k+1]
      return [x+(a-x)*f,y+(b-y)*f]
    }
    g.save()
    for (let i=1;i<=count*6;i++) {
      const f=i/(count*6), [x,y]=along(f)
      g.fillStyle = f<=progress ? '#fff29b' : '#ffffdfc4'
      g.fillRect(Math.round(x),Math.round(y),2,2)
    }
    const [x,y] = along(progress)
    g.translate(Math.round(x),Math.round(y))
    g.scale(.53,.53)
    drawOceanBoat(g,0,0,t,1,progress>0?1:0,'idle')
    g.restore()
  }
  function dive(g,t,game,flash) {
    const d = game.log.dive
    const depth = d?.depth ?? 80
    drawDiveDepths(g,t,depth)
    const y = 77
    if (!d) {
      drawDiveSprite(g,'sub',155,112+Math.sin(t*1.9)*5,101,t)
      drawDiveSprite(g,'pearl',259,128,46,t)
      drawDiveSprite(g,'chest',100,214,52,t)
      drawDiveSprite(g,'jelly',292,205,48,t)
      drawDiveSprite(g,'air',62,61,32,t)
      return
    }
    g.save()
    for (let j=0;j<5;j++) {
      const cx = game.laneX(j)
      const target = d.lane===j
      if (target) {
        g.fillStyle = '#76fff911'
        g.fillRect(cx-26,0,52,260)
      }
      g.fillStyle = target ? '#e1ffaf' : '#c6f9ff65'
      g.fillRect(cx-9,251,18,3)
      for (let i=0;i<9;i++) g.fillRect(cx,Math.round((i*33+33-depth*5%33)%297),1,3)
    }
    for (const item of d.items) {
      const iy = y+(item.depth-depth)*5
      if (item.taken || iy>282 || iy< -19) continue
      drawDiveSprite(g,item.kind,game.laneX(item.lane),iy,item.kind==='air'?29:35,t)
    }
    if (d.depth>200) {
      const fy = Math.round(y+(240-d.depth)*5)
      for (let i=0;i<25;i++) {
        g.fillStyle = i%2 ? '#ffda61' : '#ffffcd'
        g.fillRect(30+i*12,fy,10,3)
      }
    }
    drawDiveSprite(g,'sub',d.x,y+Math.sin(t*3)*2,54,t,d.dir)
    if (flash && t-flash.start<.8) {
      g.globalAlpha = Math.min(1,(.8-t+flash.start)*3)
      g.font = '900 13px system-ui'
      g.textAlign = 'center'
      g.lineWidth = 3
      g.strokeStyle = '#102943'
      g.fillStyle = flash.hit ? '#ff977f' : '#fffab9'
      const fy = y-22-(t-flash.start)*23
      g.strokeText(flash.text,flash.x,fy)
      g.fillText(flash.text,flash.x,fy)
    }
    g.restore()
  }
  return { ports, preview, aquarium, map, dive }
})()
