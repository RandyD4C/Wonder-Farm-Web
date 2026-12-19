const { randomBytes } = require('node:crypto')
const { check, index, spend } = require('./check.cjs')

// One set of independent draws per planted crop. Reloading, watering or
// moving between devices never re-rolls its weight, quality or traits.
function draws() {
  const bytes = randomBytes(9 * 4)
  return Array.from({ length: 9 }, (_, i) => bytes.readUInt32LE(i * 4) / 4294967296)
}

function fields(state, rules, time) {
  const s = state.farm
  const { T, farmClub, plantMutations } = rules
  function plot(i) {
    check(rules.owned(i))
    s.isle = rules.isleOf(i)
    return s.plots[i]
  }

  return {
    grow() {
      rules.advance(state.last)
    },
    harvest(i, store) {
      check(plot(i)?.g === 1 && typeof store === 'boolean')
      rules.collectCrop(i, store)
      delete state.rolls[i]
      delete state.rolls.starts[i]
    },
    seed(n) {
      index(n, 5)
      const fee = rules.cost(n)
      spend(s, fee)
      if (fee < rules.crops[n][1]) s.bought++
      s.bag[n]++
    },
    sow(i, n, aim) {
      index(n, 6)
      rules.advance(state.last)
      check(!plot(i) && s.bag[n] > 0)
      const crop = rules.plant(n)
      if (aim != null) {
        index(aim, 6)
        const recipe = rules.recipeFor(s.isle, n, aim)
        check(recipe.ok)
        s.mat[n] -= recipe.pollen
        T.wood -= recipe.timber
        T.brick -= recipe.bricks
        crop.aim = aim
      }
      s.bag[n]--
      s.plots[i] = crop
      state.rolls[i] = draws()
      state.rolls.starts[i] = time.approvedTime()
      s.journal.planted++
      farmClub.planted(i)
    },
    water(i) {
      rules.advance(state.last)
      const crop = plot(i)
      check(crop && crop.g < 1 && !crop.wet)
      crop.wet = true
    },
    infuse(i, id) {
      index(id, 6)
      rules.advance(state.last)
      const climate = rules.weather(state.last)
      check(plantMutations.infuse(plot(i), id, climate, plantMutations.cost(id, climate)))
    },
    wish(i) {
      rules.advance(state.last)
      const crop = plot(i)
      check(crop && crop.g < 1 && s.charge === 5)
      const r = state.rolls[i][4]
      rules.ripe(crop, rules.weather(state.last), r < 0.03 ? 5 : r < 0.15 ? 4 : r < 0.57 ? 3 : 2)
      s.charge = 0
    },
    adopt() {
      check(!s.pet)
      spend(s, rules.adoptionFee)
      s.pet = true
    },
    expand(i) {
      index(i, 64)
      s.isle = rules.isleOf(i)
      check(s.zones[s.isle] && !rules.owned(i))
      spend(s, rules.costLand())
      rules.annex(i)
    },
    discover(r) {
      index(r, 4)
      check(rules.readyZone(r))
      s.zones[r] = true
      rules.annex(rules.nextLand(r))
      rules.annex(rules.nextLand(r))
    },
    breed(a, b) {
      index(a, 6)
      index(b, 6)
      check(a !== b && s.mat[a] > 0 && s.mat[b] > 0)
      s.mat[a]--
      s.mat[b]--
      s.bag[5]++
    },
    rescue() {
      check(rules.canRescue())
      s.bag[0]++
    },
    garden(id) {
      const studio = rules.createGarden(s, () => [])
      check(studio.unlock(id))
    },
  }
}

module.exports = { fields, draws }
