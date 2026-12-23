// The designer uses the farm's live canvas. Its zoom never alters the player's farm camera.
function gardenView(garden, state) {
  const { tiles, layout } = garden
  const tall = ['mill','cherry','gazebo','lamp','statue','fountain','castle', ...tourDesigns.map(item=>item.id),
    ...festivalDesigns.map(item=>item.id)]
  const room = $('gardenRoom')
  let zoom = 1, cx = 232, cy = 175, scale = 1, ox = 0, oy = 0, lastIcons = -1000
  let grid = [], visible = null, sorted = [], active = null
  function reset() {
    zoom = 1
    cx = 232
    cy = 175
    lastIcons = -1000
  }
  function fit() {
    const cv = $('gardenCanvas')
    if (!cv) return
    const w = cv.clientWidth, h = cv.clientHeight
    if (!w || !h) return
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    if (cv.width !== Math.round(w*ratio) || cv.height !== Math.round(h*ratio)) {
      cv.width = Math.round(w*ratio)
      cv.height = Math.round(h*ratio)
    }
    scale = Math.min(w/450,h/322)*zoom
    const clamp = (v, center, size) => Math.max(center-size,Math.min(center+size,v))
    cx = clamp(cx,232,Math.max(0,228-w/scale/2))
    cy = clamp(cy,175,Math.max(0,175-h/scale/2))
    ox = w/2-cx*scale
    oy = h/2-cy*scale
  }
  function pan(x,y) {
    cx -= x/scale
    cy -= y/scale
    fit()
  }
  function reveal(pt) {
    const cv=$('gardenCanvas')
    const x=pt.x*scale+ox,y=pt.y*scale+oy
    if (x<20 || x>cv.clientWidth-20 || y<45 || y>cv.clientHeight-10) {
      cx=pt.x
      cy=pt.y-12
      fit()
    }
  }
  function enlarge(delta) {
    if (!delta) reset()
    else zoom = Math.min(2.5,Math.max(1,zoom+delta))
    fit()
    $('gardenZoom').textContent = Math.round(zoom*100)+'%'
  }
  function point(e) {
    const r = $('gardenCanvas').getBoundingClientRect()
    return {x:(e.clientX-r.left-ox)/scale, y:(e.clientY-r.top-oy)/scale}
  }
  const distance = (point, pos) => Math.abs(pos.x-point.x)+2*Math.abs(pos.y-point.y)
  function nearest(pos) {
    let best = null, dist = 25
    for (const i of grid) {
      const d = distance(tiles[i],pos)
      if (d < dist) { best = i; dist = d }
    }
    return best
  }
  function findItem(pos) {
    const rows = layout()
    const feet = rows.find(p=>distance(tiles[p.tile],pos)<=16)
    if (feet) return feet
    return rows.filter(p=>{
      const {x,y} = tiles[p.tile]
      const height = p.id==='castle' ? 46 : tall.includes(p.id) ? 36 : p.id==='path' ? 6 : 16
      const width = p.id==='castle' ? (pos.y<y-33?9:20) : p.id==='lamp'?7:14
      return pos.y<=y && pos.y>=y-height && Math.abs(pos.x-x)<width
    }).sort((a,b)=>tiles[b.tile].y-tiles[a.tile].y)[0]
  }
  function rebuild() {
    grid = tiles.map((_,i)=>i).filter(i=>!garden.blocked(i))
    lastIcons = -1000
    visible = null
  }
  // Draw at ground level in the same order as crops, including for postcard exports.
  function painter(t,night,editing) {
    const rows = editing && state.plan ? state.plan : layout()
    const from = editing ? state.from : null
    if (visible!==rows || active!==from) {
      visible = rows
      active = from
      sorted = rows.filter(p=>p.tile!==from).sort((a,b)=>tiles[a.tile].y-tiles[b.tile].y)
    }
    let i = 0
    return y=>{
      while (i<sorted.length && tiles[sorted[i].tile].y<=y) {
        const p = sorted[i++], at = tiles[p.tile]
        drawGardenItem(c,p.id,at.x,at.y,t,night,p.turn)
      }
    }
  }
  function rhombus(g,pt,line,fill,width=1) {
    const {x,y} = pt
    g.beginPath()
    g.moveTo(x-16,y)
    g.lineTo(x,y-8)
    g.lineTo(x+16,y)
    g.lineTo(x,y+8)
    g.closePath()
    g.fillStyle=fill
    g.fill()
    g.lineWidth=width
    g.strokeStyle=line
    g.stroke()
  }
  function paint(t,night,ms) {
    const cv = $('gardenCanvas')
    if (!cv || !cv.clientWidth) return
    fit()
    const sky=$('gardenSky')
    const sw=sky.clientWidth, sh=sky.clientHeight
    if (sky.width!==sw || sky.height!==sh) {
      sky.width=sw
      sky.height=sh
    }
    const bg=sky.getContext('2d')
    bg.imageSmoothingEnabled=false
    const cover=Math.max(sw/W.width,sh/W.height)
    bg.drawImage(W,(sw-W.width*cover)/2,0,W.width*cover,W.height*cover)
    const g = cv.getContext('2d'), ratio = cv.width/cv.clientWidth
    g.setTransform(1,0,0,1,0,0)
    g.clearRect(0,0,cv.width,cv.height)
    g.imageSmoothingEnabled = false
    g.setTransform(scale*ratio,0,0,scale*ratio,ox*ratio,oy*ratio)
    g.drawImage(C,0,0)
    const draft = state.draft
    if (draft) {
      const busy = new Set(layout().map(p=>p.tile))
      for (const i of grid) if (!busy.has(i)) rhombus(g,tiles[i],'#ffffdc91','#dbff9830',.8/scale)
      if (state.from!==null) rhombus(g,tiles[state.from],'#fff9d8','#3a4c5aa8',1.5)
      const pt = tiles[draft.tile]
      if (state.chain) {
        for (const tile of state.chain) {
          const target=tiles[tile]
          rhombus(g,target,'#fff9b3','#28d495ac',2)
          drawGardenItem(g,draft.id,target.x,target.y,t,night,draft.turn)
        }
      } else if (pt) {
        rhombus(g,pt,'#164b43','#42ed92e0',3)
        rhombus(g,pt,'#fffead','#e4ff7e44',1.5)
        drawGardenItem(g,draft.id,pt.x,pt.y,t,night,draft.turn)
        const y = pt.y - (tall.includes(draft.id)?55:30) + Math.sin(t*5)*2
        for (let i=0;i<6;i++) {
          rect(g,pt.x-6+i,y+i,13-2*i,2,'#633845')
          if (i>0) rect(g,pt.x-5+i,y+i,11-2*i,1,'#fff38c')
        }
      }
    }
    if (ms<state.sparkEnd) {
      const p = tiles[state.sparkTile], a=1-(state.sparkEnd-ms)/560
      for (let i=0;i<6;i++) shine(g,p.x+Math.cos(i*1.047)*a*24,p.y-10+Math.sin(i*1.047)*a*15-a*8,2,'#fff9a2')
    }
    if (ms-lastIcons>120) {
      lastIcons=ms
      for (const icon of room.querySelectorAll('[data-gart]')) {
        const ctx=icon.getContext('2d')
        ctx.clearRect(0,0,56,58)
        const id=icon.dataset.gart
        const y = id.endsWith('Light') ? 52 : ['path','roses','pond','fence','hedge','bench'].includes(id) ? 35 : 47
        drawGardenItem(ctx,id,28,y,t,false,0)
      }
    }
  }
  return { reset, fit, pan, reveal, enlarge, point, nearest, findItem, rebuild, painter, paint }
}
