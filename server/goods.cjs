const { check, index, spend } = require('./check.cjs')

function goods(state, rules, time) {
  const s = state.farm
  const { P, T, useGoods, farmClub, tName, tEmpty } = rules
  const buildings = ['home', 'wheat', 'mill', 'bakery', 'dairy', 'park']

  return {
    sell(id) {
      const item = P.store.find(q => q.id === id)
      check(item)
      useGoods([item])
      s.cash += item.v
    },
    sellBatch(ids, shown) {
      check(rules.storage.sell(ids, shown))
    },
    contract(route, turn, ids, renew) {
      check(rules.contracts.deliver(route, turn, ids, renew))
    },
    project(region, stage, price) {
      check(rules.islandProjects.build(region, stage, price))
    },
    fundSpring(region, fee) {
      check(rules.springs.fundSpring(region, fee))
    },
    restoreChannel(id, board) {
      check(rules.springs.restoreChannel(id, board))
    },
    refill(price) {
      check(rules.islandProjects.restock(price))
    },
    pickOrder(host) {
      check(rules.islandShows.pickOrder(host))
    },
    cancelPicking() {
      check(rules.islandShows.cancelPicking())
    },
    sponsor(turn, price, skills, theme) {
      check(rules.islandShows.sponsor(turn, price, skills, theme))
    },
    courier(turn, id) {
      check(rules.islandShows.courier(turn, id))
    },
    serve(ticket, ids, style, route, challenge, plate) {
      check(rules.islandShows.serve(ticket, ids, style, route, challenge, plate))
    },
    flyKite(region, id) {
      check(rules.islandShows.flyKite(region, id))
    },
    order(i) {
      index(i, 5)
      const deal = rules.acceptOrder(i)
      check(deal.ready)
      useGoods(deal.items)
      P.stamps += deal.marks
      P.jobs[i]++
      farmClub.gain(25)
      s.cash += deal.total
    },
    charm(i) {
      index(i, 3)
      const price = rules.charms[i][1]
      check(!P.owned[i] && P.stamps >= price)
      rules.advance(state.last)
      P.stamps -= price
      P.owned[i] = true
    },
    redeem(i) {
      index(i, 2)
      const price = i ? 4 : 2
      check(P.stamps >= price && (!i || s.charge < 5))
      P.stamps -= price
      if (i) s.charge = 5
      else s.bag[5]++
    },
    quickCook(i, route, ids, price) {
      index(i, rules.recipes.length)
      check(rules.instantBatch(i, route, ids, price))
    },
    brew(i, route) {
      index(i, rules.recipes.length)
      check(rules.startBatch(i, route, state.last))
      time.begin('pot')
    },
    heat() {
      check(P.pot && !P.pot.tried && !rules.works())
      P.pot.tried = true
      const hand = rules.clockHand()
      if (hand >= 0.39 && hand <= 0.61) {
        P.pot.end = state.last
        P.pot.v = Math.round(P.pot.v * 1.2)
        P.pot.name = '特酿' + P.pot.name
      }
    },
    bottle() {
      check(rules.works())
      time.ready('pot', P.pot.end)
      const { id, name, n, v } = P.pot
      P.store.push({ id, name, n, v })
      P.pot = null
    },
    work(i) {
      index(i, 144)
      const plan = rules.tPlan(i)
      check(plan)
      const b = T.grid[i]
      if (b.run) {
        time.ready('work' + i, b.run.end)
        P.store.push({ id: P.serial++, name: tName(plan.out), n: plan.out, v: b.run.v })
        delete b.run
        T.xp++
        T.collected++
        farmClub.gain(10)
        return
      }
      check(plan.input === null || plan.mat)
      if (plan.mat) useGoods([plan.mat])
      time.begin('work' + i)
      b.run = { start: state.last, end: state.last + 1000 * plan.dur, v: plan.value }
    },
    townOrder(i) {
      index(i, 3)
      const { item, bonus } = rules.tRequest(i)
      check(item)
      useGoods([item])
      T.jobs[i]++
      farmClub.gain(25)
      T.xp += 2
      s.cash += item.v + bonus
    },
    depart(ids) {
      check(!T.train && Array.isArray(ids) && ids.length > 0 && ids.length <= 3)
      const items = P.store.filter(q => ids.includes(q.id))
      const n = items.length
      check(n === ids.length && new Set(ids).size === n)
      const cash = items.reduce((sum, q) => sum + q.v + rules.manor.freight(), 0)
      useGoods(items)
      time.begin('train')
      T.train = { start: state.last, end: state.last + 25000, cash, wood: n * 2, brick: n, count: n }
    },
    unload() {
      check(T.train)
      time.ready('train', T.train.end)
      s.cash += T.train.cash
      T.wood += T.train.wood
      T.brick += T.train.brick
      T.trips++
      farmClub.gain(40)
      T.train = null
      T.xp += 3
    },
    build(i, k, from) {
      index(i, 144)
      check(buildings.includes(k) && tEmpty(i))
      if (from !== -1) {
        index(from, 144)
        check(T.grid[from]?.k === k)
        time.move('work' + from, 'work' + i)
        T.grid[i] = T.grid[from]
        T.grid[from] = null
        return
      }
      if (T.stock[k] > 0) T.stock[k]--
      else {
        const [, price, wood, brick] = rules.townKinds[k]
        check(T.wood >= wood && T.brick >= brick)
        spend(s, price)
        T.wood -= wood
        T.brick -= brick
      }
      T.grid[i] = { k }
      T.built++
    },
    pack(i) {
      index(i, 144)
      const b = T.grid[i]
      check(b && buildings.includes(b.k) && !b.run)
      T.stock[b.k] = (T.stock[b.k] || 0) + 1
      T.grid[i] = null
    },
    road(i) {
      index(i, 144)
      check(!rules.isRail(i) && !rules.isWater(i) && (tEmpty(i) || T.grid[i]?.k === 'road'))
      T.grid[i] = T.grid[i]?.k === 'road' ? null : { k: 'road' }
    },
  }
}

module.exports = { goods }
