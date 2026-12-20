// Only fish in the basket can be sold. The tank holds their value until they return.
function createExpedition(save, random = Math.random, cloud) {
  const ocean = save.ocean
  const log = ocean.expedition ??= {
    tank: [], theme: 0, pearls: 0, relics: [false, false, false], island: 0,
    digs: [null, null, null], airLevel: 0, best: 0, dive: null, report: null,
  }
  const sizes = [4, 5, 6], turns = [4, 4, 5], prices = [8, 16, 24]
  const has = id => log.tank.some(f => f.id === id)
  const total = () => log.relics.filter(Boolean).length
  const unlocked = theme => theme === 0 || (theme === 1 && total() >= 2) || (theme === 2 && log.best >= 240)
  function exhibit(id) {
    if (!Number.isInteger(id) || !ocean.records[id]?.kept || has(id) || log.tank.length >= 6) return false
    const slot = ocean.records[id], last = ocean.latest
    const newest = last?.id === id && !last.sold && !last.displayed
    // Legacy saves aggregate older catches. Reserve one proportional share without losing coins.
    const value = newest ? last.price : Math.floor(slot.value / slot.kept)
    if (newest) last.displayed = true
    cloud?.record('exhibit', id)
    log.tank.push({ id, value })
    slot.value -= value
    slot.kept--
    return true
  }
  function retrieve(id) {
    const index = log.tank.findIndex(f => f.id === id)
    if (index < 0) return false
    cloud?.record('retrieve', id)
    const [fish] = log.tank.splice(index,1)
    ocean.records[id].value += fish.value
    ocean.records[id].kept++
    if (ocean.latest?.id === id) delete ocean.latest.displayed
    return true
  }
  function decorate(theme) {
    if (!unlocked(theme)) return false
    log.theme = theme
    return true
  }
  // Each island retains its own unfinished dig. Clues give horizontal + vertical distance.
  function visit(id, again = false) {
    if (!Number.isInteger(id) || !sizes[id]) return false
    cloud?.record('visit', id, again)
    if (cloud) random = roundRandom(cloud.rolls.dig)
    log.island = id
    if (!log.digs[id] || (again && log.digs[id].result)) {
      log.digs[id] = { goal:Math.floor(random() * sizes[id] ** 2), clues:[], result:null }
    }
    return true
  }
  const distance = (a,b,n) => Math.abs(a%n-b%n) + Math.abs(Math.floor(a/n)-Math.floor(b/n))
  function possible(tile) {
    const id = log.island, game = log.digs[id]
    return !!game && Number.isInteger(tile) && tile >= 0 && tile < sizes[id] ** 2 &&
      !game.result && game.clues.every(c => distance(c.tile,tile,sizes[id]) === c.distance)
  }
  function dig(tile) {
    if (!possible(tile)) return false
    const id = log.island, game = log.digs[id]
    const steps = distance(tile, game.goal, sizes[id])
    cloud?.record('dig', tile)
    game.clues.push({tile, distance:steps})
    if (steps === 0) {
      const first = !log.relics[id]
      const coins = first ? [120,200,300][id] : 0
      const pearls = first ? 0 : id+1
      log.relics[id] = true
      save.cash += coins
      log.pearls += pearls
      game.result = { won:true, first, coins, pearls, farmReward: adventureLoot.grant(save, 'ocean', first) }
    } else if (game.clues.length >= turns[id]) {
      game.result = { won:false }
    }
    return true
  }
  const airBonus = () => typeof manor === 'undefined' ? 0 : Math.floor(manor.rank('explore')/4)
  const clearBonus = () => typeof manor !== 'undefined' && manor.level() >= 30 ? 6 : 4
  const capacity = () => 18 + log.airLevel*3 + (log.relics[0] ? 2 : 0) + airBonus()
  function upgrade() {
    const cost = prices[log.airLevel]
    if (log.dive || !cost || log.pearls < cost) return false
    cloud?.record('upgrade')
    log.pearls -= cost
    log.airLevel++
    return true
  }
  const laneX = index => 60 + index*60
  function launch() {
    if (log.dive) return false
    // Items in the same row always have distinct lanes. The distance to the next row
    // allows a player to cross the entire channel even between consecutive pickups.
    cloud?.record('launch')
    if (cloud) random = roundRandom(cloud.rolls.dive)
    const items = []
    for (let row=1; row<=19; row++) {
      const lane = Math.floor(random()*5)
      const kind = [4,9,14,18].includes(row) ? 'air' : [6,12,19].includes(row) ? 'chest' : 'pearl'
      const depth = 12*row
      items.push({depth, lane, kind})
      if (row >= 2) {
        const hazard = (lane + 1 + Math.floor(random()*4))%5
        items.push({depth, lane:hazard, kind:'jelly'})
        if (row>10 && row%2===0) {
          const extra = (hazard+1)%5
          items.push({depth, lane:extra===lane ? (extra+1)%5 : extra, kind:'jelly'})
        }
      }
    }
    log.report = null
    log.dive = {
      x:180, lane:2, dir:1, air:capacity(), depth:0, items,
      pearls:0, chests:0, guards:log.relics.slice(), maxAir:capacity(),
    }
    return true
  }
  function steer(lane) {
    if (!log.dive || !Number.isInteger(lane) || lane<0 || lane>4) return false
    log.dive.lane = lane
    return true
  }
  function surface(automatic = false) {
    const d = log.dive
    if (!d) return false
    if (!automatic) cloud?.record('surface')
    const cleared = d.depth>=240, empty = !cleared && d.air<=0
    const pearls = empty ? Math.floor(d.pearls/2) : d.pearls+(cleared ? clearBonus() : 0)
    const coins = empty ? 0 : 45*d.chests
    const first = cleared && log.best<240
    const depth = Math.floor(d.depth), depthXP = Math.max(0, depth - log.best)
    log.best = Math.max(log.best,depth)
    log.pearls += pearls
    save.cash += coins
    log.report = { cleared, empty, pearls, coins, first, depth, depthXP, chests:d.chests }
    if (cleared) log.report.farmReward = adventureLoot.grant(save, 'ocean', first)
    log.dive = null
    return true
  }
  function advance(dt) {
    const d = log.dive
    if (!d || !Number.isFinite(dt) || dt<=0) return
    dt = Math.min(.1,dt)
    cloud?.diveFrame(d.lane, dt)
    const delta = laneX(d.lane)-d.x
    if (delta) d.dir = Math.sign(delta)
    d.x += d.dir*Math.min(Math.abs(delta),dt*280)
    d.depth = Math.min(240,d.depth+dt*10)
    d.air = Math.max(0,d.air-dt)
    let event
    for (const item of d.items) {
      if (item.taken || Math.abs(item.depth-d.depth)>2.5 || Math.abs(laneX(item.lane)-d.x)>24) continue
      item.taken = true
      event = item.kind
      if (event==='pearl') d.pearls += d.guards[2] ? 2 : 1
      if (event==='air') d.air = Math.min(d.maxAir,d.air+6)
      if (event==='chest') d.chests++
      if (event==='jelly') d.air = Math.max(0,d.air-(d.guards[1]?3:5))
    }
    if (d.air<=0 || d.depth>=240) {
      surface(true)
      return 'surface'
    }
    return event
  }
  return { log, sizes, turns, prices, total, has, unlocked, exhibit, retrieve, decorate,
    visit, possible, dig, capacity, airBonus, clearBonus, upgrade, laneX, launch, steer, advance, surface }
}
