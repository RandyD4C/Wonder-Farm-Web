const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const script = new vm.Script(['core/adventures', 'ranch/fair'].map(name =>
  readFileSync(join(__dirname, '../src/' + name + '.js'), 'utf8')).join('\n') + '\n;pastureFair')

function ranch(save = { feed: 0 }) {
  const barn = JSON.parse(JSON.stringify(save))
  const income = []
  const fair = script.runInNewContext({
    barn, s: { cash: 0, barn, bag: Array(6).fill(0) }, T: { wood: 0, brick: 0 }, farmClub: { gain() {} },
    journeyRewards: { today: () => 20261220 },
    market: { earn(count, source) { income.push([count, source]) } },
  })
  return { barn, fair, income }
}

// Read actual pairs so the tests work with any shuffle.
function pairs(cards) {
  return [...new Set(cards)].map((id) => [cards.indexOf(id), cards.lastIndexOf(id)])
}

function perfect(fair, course) {
  assert.equal(fair.start(course, 0), true)
  const { cards, left } = fair.state.round
  const count = [3, 6, 8][course]
  assert.equal(left, [5, 9, 12][course])
  assert.equal(cards.length, count * 2)
  assert.equal(new Set(cards).size, count)
  for (const [a, b] of pairs(cards)) {
    assert.equal(fair.flip(a), 'first')
    assert.equal(fair.flip(b), 'match')
  }
  assert.equal(fair.state.round, null)
  assert.equal(fair.state.result.won, true)
  assert.ok(fair.state.stars[course] > 0)
}

test('courses unlock in order and completing a board pays out only once', () => {
  const { fair, barn } = ranch()
  assert.equal(fair.start(1, 0), false)
  perfect(fair, 0)
  assert.ok(fair.state.clovers >= 4)
  assert.equal(fair.state.snacks, 2)
  const restored = ranch(barn).fair
  assert.equal(restored.flip(0), false)
  assert.equal(restored.state.clovers, fair.state.clovers)
  assert.equal(restored.state.snacks, 2)
  assert.equal(restored.start(2, 0), false)
  perfect(restored, 1)
  perfect(restored, 2)
})

test('a saved board keeps its first card and one-use hen peek across reloads', () => {
  const { fair, barn } = ranch()
  fair.start(0, 0)
  const [[a, b]] = pairs(fair.state.round.cards)
  assert.equal(fair.peek(), true)
  assert.equal(fair.flip(a), 'first')
  const restored = ranch(barn).fair
  assert.equal(restored.flip(a), false)
  assert.equal(restored.state.round.left, 5)
  assert.equal(restored.flip(b), 'match')
  assert.equal(restored.peek(), false)
  assert.equal(restored.flip(a), false)
  assert.equal(restored.state.round.left, 4)
})

test('cow grants two extra turns, but missing all pairs still leaves the next course locked', () => {
  const { fair } = ranch()
  fair.start(0, 1)
  assert.equal(fair.peek(), false)
  assert.equal(fair.state.round.left, 7)
  const [[a], [b]] = pairs(fair.state.round.cards)
  for (let i = 0; i < 7; i++) {
    assert.equal(fair.flip(a), 'first')
    assert.equal(fair.flip(b), 'miss')
  }
  assert.equal(fair.state.round, null)
  assert.equal(fair.state.result.won, false)
  assert.equal(fair.state.stars[0], 0)
  assert.equal(fair.state.snacks, 1)
  assert.equal(fair.start(1, 0), false)
})

test('adoption spends clovers once and the active companion earns gifts across saves', () => {
  const { fair, barn } = ranch()
  assert.equal(fair.adopt(0), false)
  assert.equal(fair.follow(0), false)
  perfect(fair, 0)
  const balance = fair.state.clovers
  assert.equal(fair.adopt(0), true)
  assert.equal(fair.adopt(0), false)
  assert.equal(fair.state.clovers, balance - 4)
  assert.equal(fair.state.active, 0)
  fair.collect(3)
  assert.equal(barn.feed, 0)
  const restored = ranch(barn)
  restored.fair.collect(1)
  assert.ok(restored.barn.feed > 0)
  assert.equal(restored.fair.state.pals[0], 4)
})

test('resting pals keep their progress and bulk collections credit every gift threshold', () => {
  const { fair, barn, income } = ranch()
  fair.state.clovers = 100
  fair.adopt(0)
  fair.collect(3)
  fair.adopt(7)
  fair.collect(9)
  assert.deepEqual(income, [[2, 'pasture']])
  assert.equal(barn.feed, 0)
  assert.equal(fair.follow(-1), true)
  fair.collect(4)
  assert.equal(fair.state.pals[7], 9)
  assert.equal(fair.follow(0), true)
  fair.collect(2)
  assert.equal(barn.feed, 2)
  assert.equal(fair.state.pals[0], 5)
})

test('a treat and a pet are exclusive, and only the treated cycle produces two distinct items', () => {
  const animal = { bond: 0, start: 0, end: 0, pet: false }
  const { barn, fair } = ranch({ pens:[animal], feed:3, counts:[0,0] })
  const P = { serial: 1, store: [] }
  let products = 0
  const care = readFileSync(join(__dirname, '../src/ranch/care.js'), 'utf8')
  const { barnFeed, tend, barnTake } = vm.runInNewContext(care + '\n;({ barnFeed, tend, barnTake })', {
    barn, P, seconds:[18], goods:['egg'], petNames:['Rice'], pastureFair:fair,
    farmClub:{ produced() { products++ } }, pastureUI:{ current:() => true },
    stateOf: a => !a.end ? 'hungry' : a.end <= Date.now() ? 'ready' : 'fed',
    bookState:{ revision:0 }, animalType:() => 0, yieldPrice:() => 65, labelOf: zh => zh,
    performance, petFx:[], refresh() {}, chime() {}, note() {}, ranchManual() {},
  })
  const hen = barn.pens[0]
  barnFeed(0)
  assert.equal(fair.state.snacks, 1)
  tend(0, 'fed', true)
  tend(0, 'fed')
  assert.equal(hen.pet, false)
  assert.equal(fair.state.snacks, 0)
  hen.end = 1
  assert.equal(barnTake(0).count, 2)
  assert.equal(barnTake(0), undefined)
  assert.deepEqual(P.store.map(item => item.id), [1,2])
  fair.state.snacks = 1
  barnFeed(0)
  tend(0, 'fed')
  tend(0, 'fed', true)
  assert.equal(hen.end - hen.start, 13500)
  assert.equal(fair.state.snacks, 1)
  hen.end = 1
  assert.equal(barnTake(0).count, 1)
  assert.equal(products, 3)
  assert.equal(barn.counts[0], 3)
})

test('ranch skill carries separate egg, milk and feed credits across reloads, treats and respecs', () => {
  const source = ['pens','care'].map(name => readFileSync(join(__dirname, '../src/ranch', name+'.js'),'utf8')).join('\n')
  let rank = 20
  const P = { jobs:[], serial:1, store:[] }
  function load(s) {
    return vm.runInNewContext(source + '\n;({ barnFeed, barnTake, barnYield })', {
      s, P, location:{ hash:'' }, performance, gameTime: Date.now, farmClub:{ produced() {} },
      manor:{ rank(id) { assert.equal(id,'ranch'); return rank } },
    })
  }
  const s = {cash:0}, first = load(s)
  for (let i=0; i<3; i++) {
    assert.equal(first.barnFeed(0),true)
    assert.equal(first.barnFeed(0),false)
    s.barn.pens[0].end = 1
    assert.equal(first.barnTake(0).count,1)
  }
  assert.equal(s.barn.feed,5)
  const save = JSON.parse(JSON.stringify(s)), next = load(save), { barn } = save
  assert.equal(barn.feedCredit,60)
  assert.deepEqual(barn.yieldCredit,[60,0])
  barn.feed = 1
  assert.equal(next.barnFeed(3),false)
  assert.equal(barn.feedCredit,60)
  barn.feed = 2
  assert.equal(next.barnFeed(3),true)
  assert.equal(barn.feed,1)
  assert.equal(barn.feedCredit,0)
  barn.pens[3].end = 1
  assert.equal(next.barnTake(3,true).count,1)
  assert.equal(save.cash,150)
  assert.deepEqual(barn.yieldCredit,[60,20])
  next.barnFeed(0)
  barn.pens[0].treat = true
  barn.pens[0].end = 1
  rank = 0
  assert.equal(next.barnYield(0).count,2)
  rank = 20
  assert.equal(next.barnYield(0).count,3)
  assert.equal(next.barnTake(0).bonus,1)
  assert.equal(next.barnTake(0),undefined)
  assert.deepEqual(barn.counts,[6,1])
  assert.deepEqual(barn.yieldCredit,[0,20])
  assert.deepEqual(P.store.map(item=>item.id),[1,2,3,4,5,6])
})
