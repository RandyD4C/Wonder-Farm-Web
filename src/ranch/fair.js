// A round is saved after each flip. Only the brief face-up animation lives in the UI.
const pastureFair = (() => {
  const state = barn.fair ??= {
    clovers: 0, snacks: 1, stars: [0, 0, 0], pals: Array(8).fill(-1), active: -1,
    round: null, result: null,
  }
  const courses = [
    { pairs: 3, turns: 5, clovers: 4, snacks: 1 },
    { pairs: 6, turns: 9, clovers: 9, snacks: 2 },
    { pairs: 8, turns: 12, clovers: 14, snacks: 3 },
  ]
  const pals = [
    { cost: 4, gift: 'feed', amount: 2 },
    { cost: 9, gift: 'coin', amount: 50 },
    { cost: 14, gift: 'wood', amount: 1 },
    { cost: 20, gift: 'brick', amount: 1 },
    { cost: 28, gift: 'clover', amount: 1 },
    { cost: 38, gift: 'snack', amount: 1 },
    { cost: 50, gift: 'xp', amount: 25 },
    { cost: 68, gift: 'gem', amount: 1 },
  ]
  function shuffle(list, random) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      const item = list[i]
      list[i] = list[j]
      list[j] = item
    }
    return list
  }
  const unlocked = (course) => Number.isInteger(course) && !!courses[course] &&
    (course === 0 || state.stars[course - 1] > 0)
  function start(course, guide) {
    if (state.round || !unlocked(course) || ![0, 1].includes(guide)) return false
    const { pairs, turns } = courses[course]
    const cloud = globalThis.farmCloud
    const random = cloud ? roundRandom(cloud.rolls.fair) : Math.random
    cloud?.record('fair', course, guide)
    const faces = shuffle(pals.map((_, i) => i), random).slice(0, pairs)
    state.round = {
      course, guide, cards: shuffle([...faces, ...faces], random), matched: [], first: -1,
      left: turns + guide * 2, peek: guide === 0, mistakes: 0,
    }
    state.result = null
    return true
  }
  function peek() {
    if (!state.round?.peek) return false
    globalThis.farmCloud?.record('peek')
    state.round.peek = false
    return true
  }
  function finish(r, won) {
    const spec = courses[r.course]
    const stars = won ? (r.mistakes === 0 ? 3 : r.mistakes <= 2 ? 2 : 1) : 0
    const unlockedNext = won && !state.stars[r.course] && r.course < courses.length - 1
    const clovers = won ? spec.clovers + stars - 1 : Math.floor(r.matched.length / 2)
    const snacks = won ? spec.snacks : 0
    state.clovers += clovers
    state.snacks += snacks
    state.result = { won, stars, clovers, snacks, unlockedNext, course:r.course, pairs:r.matched.length }
    if (won) state.result.farmReward = adventureLoot.grant(s, 'fair', !state.stars[r.course])
    state.stars[r.course] = Math.max(stars, state.stars[r.course])
    state.round = null
  }
  function flip(index) {
    const r = state.round
    if (!r || !Number.isInteger(index) || index < 0 || index >= r.cards.length ||
        index === r.first || r.matched.includes(r.cards[index])) return false
    globalThis.farmCloud?.record('flip', index)
    if (r.first < 0) {
      r.first = index
      return 'first'
    }
    const match = r.cards[index] === r.cards[r.first]
    r.first = -1
    r.left--
    if (match) r.matched.push(r.cards[index])
    else r.mistakes++
    const won = r.matched.length === courses[r.course].pairs
    if (won || r.left === 0) finish(r, won)
    return match ? 'match' : 'miss'
  }
  const owned = (id) => Number.isInteger(id) && state.pals[id] >= 0
  function follow(id) {
    if (id !== -1 && !owned(id)) return false
    globalThis.farmCloud?.record('follow', id)
    state.active = id
    return true
  }
  function adopt(id) {
    if (!Number.isInteger(id) || !pals[id] || owned(id) || state.clovers < pals[id].cost) return false
    globalThis.farmCloud?.record('pal', id)
    state.clovers -= pals[id].cost
    state.pals[id] = 0
    state.active = id
    return true
  }
  // A pal remembers its own progress when resting. Count products, including the second treat yield.
  function collect(units) {
    const id = state.active
    if (!owned(id)) return
    const before = state.pals[id]
    state.pals[id] += units
    const gifts = Math.floor(state.pals[id] / 4) - Math.floor(before / 4)
    if (!gifts) return
    const { gift, amount } = pals[id]
    const count = amount * gifts
    if (gift === 'feed') barn.feed += count
    if (gift === 'coin') s.cash += count
    if (gift === 'wood' || gift === 'brick') T[gift] += count
    if (gift === 'clover') state.clovers += count
    if (gift === 'snack') state.snacks += count
    if (gift === 'xp') farmClub.gain(count)
    if (gift === 'gem') market.earn(count, 'pasture')
    return { gift, count }
  }
  return { state, courses, pals, unlocked, start, peek, flip, owned, adopt, follow, collect }
})()
