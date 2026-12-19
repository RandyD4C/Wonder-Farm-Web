const { randomInt } = require('node:crypto')
const { check } = require('./check.cjs')

function ocean(state, rules, now) {
  const { farm, rolls } = state
  const basket = rules.createFishery(farm)
  const expedition = rules.createExpedition(farm)

  function next(name) {
    const random = rules.roundRandom(rolls[name])
    rolls[name] = randomInt(2 ** 32)
    return random
  }

  return {
    cast(x, y) {
      check(Number.isFinite(x) && x >= 0 && x < 480 && Number.isFinite(y) && y >= 0 && y < 380)
      state.cast = { x, y, seed: rolls.cast, at: now, boost: basket.rareBoost() }
      rolls.cast = randomInt(2 ** 32)
    },
    catch(inputs) {
      check(state.cast && Array.isArray(inputs) && inputs.length <= 8192)
      const { seed, at, x, y } = state.cast
      const fishery = rules.createFishery(farm, rules.roundRandom(seed), null, state.cast.boost ?? 0)
      fishery.data.x = x
      fishery.data.y = y
      fishery.cast(rules.nearShoal(fishery))
      let seconds = 0
      for (const input of inputs) {
        check(Number.isFinite(input) && Math.abs(input) <= 0.075)
        check(!['caught', 'lost'].includes(fishery.line.phase))
        if (input === 0) check(fishery.hook())
        else {
          seconds += Math.abs(input)
          fishery.tick(Math.abs(input), input > 0)
        }
      }
      check(fishery.line.phase === 'caught' && seconds * 1000 <= now - at + 1000)
      delete state.cast
    },
    fishSale: which => check(basket.sell(which) > 0),
    exhibit: id => check(expedition.exhibit(id)),
    retrieve: id => check(expedition.retrieve(id)),
    visit(id, again) {
      check(typeof again === 'boolean')
      check(rules.createExpedition(farm, next('dig')).visit(id, again))
    },
    dig: tile => check(expedition.dig(tile)),
    upgrade: () => check(expedition.upgrade()),
    launch() {
      check(rules.createExpedition(farm, next('dive')).launch())
      state.diveTime = now
    },
    dive(frames) {
      check(Array.isArray(frames) && frames.length > 0 && frames.length <= 8192)
      for (const frame of frames) {
        check(Array.isArray(frame) && frame.length === 2)
        const [lane, dt] = frame
        check(Number.isFinite(dt) && dt > 0 && dt <= 0.1 && expedition.steer(lane))
        state.diveTime += dt * 1000
        check(state.diveTime <= now + 1000)
        expedition.advance(dt)
      }
    },
    surface: () => check(expedition.surface()),
  }
}

module.exports = { ocean }
