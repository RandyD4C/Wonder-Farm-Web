// Weight ranges are stored in hundredths of a kg. Sprite IDs also identify album entries.
function createFishery(save, random = Math.random, cloud, castBoost) {
  const species = [
    ['银鳀鱼','Anchovy',0,0,6,38,28],
    ['小丑鱼','Clownfish',0,0,10,45,35],
    ['柠檬蝶鱼','Lemon butterflyfish',0,1,18,81,56],
    ['圆滚河豚','Pufferfish',0,1,35,210,64],
    ['桃心海马','Pink seahorse',0,2,4,18,114],
    ['翡翠海龟','Jade turtle',0,3,240,1800,195],
    ['鎏金锦鲤','Golden koi',0,4,175,920,430],
    ['蓝倒吊','Blue tang',1,0,22,146,39],
    ['红鲷鱼','Red snapper',1,0,65,400,48],
    ['神仙鱼','Angelfish',1,1,20,96,67],
    ['奶油鱿鱼','Cream squid',1,1,80,305,76],
    ['鹦鹉鱼','Parrotfish',1,2,145,560,125],
    ['狮子鱼','Lionfish',1,3,65,255,226],
    ['彩虹飞鱼','Rainbow flier',1,4,135,680,470],
    ['蓝鳍金枪鱼','Bluefin tuna',2,0,480,5400,53],
    ['提灯鱼','Lanternfish',2,1,15,125,80],
    ['旗剑鱼','Swordfish',2,2,630,8950,143],
    ['月影鳐','Moon ray',2,2,360,4200,157],
    ['星斑鲸鲨','Whale shark',2,3,3850,26500,274],
    ['星海龙鱼','Astral dragonfish',2,4,1380,12600,580],
  ].map(([zh,en,zone,tier,min,max,price],id)=>({id,zh,en,zone,tier,min,max,price}))
  const pools = [0,1,2].map(n=>species.filter(f=>f.zone===n))
  const data = save.ocean ??= {
    x:94, y:213, latest:null, catches:0,
    records:species.map(()=>({ count:0, best:0, kept:0, value:0 })),
  }
  // A cast is temporary. Reloading restores the boat and credited catches, never a pending reward.
  const line = { phase:'idle', elapsed:0, tension:0, progress:0, target:.5, radius:.2, reason:'' }
  const zone = () => Math.min(2,Math.floor(data.x/160))
  const found = () => data.records.filter(q=>q.count).length
  const bag = () => data.records.reduce((b,q)=>({count:b.count+q.kept, value:b.value+q.value}), {count:0,value:0})
  const rareBoost = () => castBoost ?? (typeof manor === 'undefined' ? 0 : manor.rank('explore') * 3)
  function pick(spot) {
    const pool = pools[zone()]
    const rare = 1 + rareBoost()/100
    const weights = pool.map(f=>[36,21,10,4,1.5][f.tier] * (spot ? 1+f.tier*.45 : 1) * (f.tier>=2 ? rare : 1))
    let draw = random()*weights.reduce((a,b)=>a+b)
    return pool.find((f,i)=>(draw-=weights[i])<0) || pool[0]
  }
  function stage(phase) {
    line.phase = phase
    line.elapsed = 0
  }
  function cast(spot) {
    if (!['idle','caught','lost'].includes(line.phase)) return false
    if (cloud) {
      random = roundRandom(cloud.rolls.cast)
      line.inputs = []
      cloud.record('cast', data.x, data.y)
    }
    line.fish = pick(spot)
    line.wait = 1.25 + random()*1.75
    line.reason = ''
    line.progress = 0
    stage('casting')
    return true
  }
  function hook() {
    if (line.phase !== 'bite') return false
    if (cloud) line.inputs.push(0)
    stage('reeling')
    Object.assign(line,{ tension:.34, progress:0, target:.5, danger:0, radius:.225-line.fish.tier*.022 })
    return true
  }
  function lose(reason) {
    line.reason = reason
    stage('lost')
  }
  function land() {
    const f = line.fish, q = data.records[f.id]
    const size = random()
    const weight = f.min + Math.round((f.max-f.min)*size)
    const price = Math.round(f.price*(.85 + .5*size))
    data.latest = { id:f.id, weight, price, fresh:!q.count, record:weight>q.best, sold:false }
    q.best = Math.max(weight,q.best)
    q.count++
    q.kept++
    q.value += price
    data.catches++
    cloud?.record('catch', line.inputs)
    stage('caught')
  }
  function tick(dt,held) {
    if (cloud && dt > 0 && ['casting', 'waiting', 'bite', 'reeling'].includes(line.phase)) {
      line.inputs.push(held ? dt : -dt)
    }
    line.elapsed += dt
    const time = line.elapsed
    if (line.phase === 'casting' && time>=.56) stage('waiting')
    else if (line.phase === 'waiting' && time>=line.wait) stage('bite')
    else if (line.phase === 'bite' && time>=3) lose('late')
    else if (line.phase === 'reeling') {
      const rank = line.fish.tier
      line.target = .5 + (.085+rank*.020)*Math.sin(time*(1.45+rank*.37)) + .038*Math.sin(time*3.8)
      line.tension = Math.min(1,Math.max(0,line.tension + dt*(held ? .54 : -.365)))
      const good = Math.abs(line.tension-line.target)<=line.radius
      const extreme = line.tension<.035 || line.tension>.965
      line.danger = extreme ? line.danger+dt : 0
      line.progress = Math.max(0,line.progress + dt*(good ? 1/(2.05+rank*.38) : -.035))
      if (line.progress>=1) land()
      else if (line.danger>1.2) lose(line.tension<.5?'loose':'tight')
      else if (time>16) lose('slow')
    }
  }
  function sell(which) {
    const last = data.latest
    let coins = 0
    if (which==='last') {
      if (!last || last.sold || last.displayed) return 0
      const q = data.records[last.id]
      if (!q.kept || q.value<last.price) return 0
      coins = last.price
      q.kept--
      q.value -= coins
      last.sold = true
    } else {
      if (which!=='all' && (!Number.isInteger(which) || !species[which])) return 0
      data.records.forEach((q,i)=>{
        if (which!==i && which!=='all') return
        coins += q.value
        q.value = q.kept = 0
        if (last?.id===i && !last.displayed) last.sold = true
      })
    }
    if (coins) cloud?.record('fishSale', which)
    save.cash += coins
    return coins
  }
  return { data, species, pools, line, found, zone, bag, rareBoost, cast, hook, tick, sell, reset:()=>stage('idle') }
}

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
