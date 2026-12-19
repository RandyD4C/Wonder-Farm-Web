const { check, index, spend } = require('./check.cjs')
const { randomInt } = require('node:crypto')

function ranch(state, rules, time) {
  const { barn, pastureFair: fair, stateOf, seconds, animalType } = rules
  const s = state.farm
  function fed(i) {
    index(i, 6)
    const animal = barn.pens[i]
    check(stateOf(animal) === 'fed' && !animal.pet && !animal.treat)
    return animal
  }

  return {
    feed(i) {
      index(i, 6)
      check(rules.barnFeed(i))
      time.begin('pen' + i)
    },
    feedBag() {
      spend(s, 60)
      barn.feed += 5
    },
    resident(i) {
      index(i, 6)
      check(!barn.pens[i])
      spend(s, rules.ranchPrice[i])
      barn.pens[i] = rules.newResident()
    },
    treat(i) {
      const animal = fed(i)
      check(fair.state.snacks > 0)
      fair.state.snacks--
      animal.treat = true
    },
    pet(i) {
      const animal = fed(i)
      animal.pet = true
      animal.bond = Math.min(animal.bond + 1, 20)
      animal.end -= seconds[animalType(i)] * 250
    },
    take(i, sell) {
      index(i, 6)
      check(typeof sell === 'boolean')
      check(barn.pens[i]?.end)
      time.ready('pen' + i, barn.pens[i].end)
      const result = rules.barnTake(i, sell)
      check(result)
      fair.collect(result.count)
    },
    fair(course, guide) {
      check(fair.start(course, guide))
      state.rolls.fair = randomInt(2 ** 32)
    },
    flip: i => check(fair.flip(i)),
    peek: () => check(fair.peek()),
    pal: id => check(fair.adopt(id)),
    follow: id => check(fair.follow(id)),
  }
}

module.exports = { ranch }
