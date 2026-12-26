const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

// Load the game's real save, growth, harvest and warehouse paths in one browser-like scope.
const source = [
  'core/initial', 'core/state', 'islands/progression', 'farm/mutations', 'core/adventures', 'core/manor', 'farm/growth',
  'farm/fields', 'farm/controls', 'farm/actions', 'port/orders', 'port/flavors', 'port/shows', 'port/demand', 'farm/setup',
].map(file => readFileSync(join(__dirname, '../src', file + '.js'), 'utf8')).join('\n')
const script = new vm.Script(source + '\n;({s, plant, ripe, sale, advance, sowField, harvestField, totalCount, m: plantMutations})')
function farm(embedded = null, roll = 0.5) {
  const save = { textContent: JSON.stringify({ key: 'farm', embedded }) }
  return script.runInNewContext({
    document: {
      getElementById: id => id === 'save-data' ? save : { getContext() {} },
      querySelectorAll: () => [],
    },
    localStorage: { getItem: () => null },
    matchMedia: () => ({ addEventListener() {} }),
    ResizeObserver: class {},
    farmClub: { planted() {}, harvest() {} },
    barn: { feed: 0 }, burst() {}, performance,
    Math: Object.assign(Object.create(Math), { random: () => roll }),
  })
}

test('the starter Sunflare counts only when harvested and leaves the free infusion available', () => {
  const { s, m, harvestField, totalCount } = farm()
  const melon = s.plots[5]
  assert.equal(melon.mutation, 0)
  assert.equal(melon.value, 820)
  assert.equal(m.total(), 0)
  assert.equal(m.comboCount(), 0)
  const cash = s.cash
  const stored = harvestField(5, true)
  assert.equal(stored.mutation.fresh, true)
  assert.equal(stored.mutation.comboFresh, true)
  assert.deepEqual({ ...m.combo(0, 0, 1, 0) }, { w: 3.28, v: 820 })
  assert.equal(s.cash, cash)
  assert.equal(s.port.store[0].mutation, 0)
  assert.equal(s.port.store[0].name, '日焰巨型西瓜')
  assert.equal(s.port.store[0].v, melon.value)
  assert.equal(s.records[0].mutation, 0)
  assert.equal(s.mat[0], 1)
  assert.equal(s.plots[5], null)
  assert.equal(totalCount(), 1)
  assert.equal(m.count(0, 0, 0), 1)
  assert.equal(m.free(), true)
})

test('legacy saves keep their ripe goods, wallet and quality album without awarding mutations', () => {
  const old = farm().s
  delete old.mutations
  delete old.plots[5].mutation
  old.plots[5].value = 984
  old.book['0-1'] = 3
  const { s, m, harvestField, totalCount } = farm(old, 0)
  assert.equal(s.plots[5].mutation, undefined)
  assert.equal(harvestField(5, false).mutation, null)
  assert.equal(m.comboCount(), 0)
  assert.equal(s.cash, old.cash + 984)
  assert.equal(s.port.store.length, 0)
  assert.equal(s.book['0-1'], 4)
  assert.equal(totalCount(), 1)
  assert.equal(m.total(), 0)
  assert.equal(m.free(), true)
})

test('natural mutation rolls use 8% dry or 16% watered and pick the ripening climate', () => {
  for (const [wet, threshold] of [[false, 0.08], [true, 0.16]]) {
    for (const roll of [threshold - 0.0001, threshold]) {
      const { plant, ripe } = farm(null, roll)
      for (let climate = 0; climate < 6; climate++) {
        const p = plant(2)
        p.wet = wet
        ripe(p, climate)
        assert.equal(p.mutation, roll < threshold ? climate : undefined)
      }
    }
  }
})

test('offline growth uses weather at maturity, not at login, and cannot reroll a ripe crop', () => {
  const { s, plant, advance } = farm(null, 0.01)
  s.plots.fill(null)
  const peach = s.plots[5] = plant(4)
  // A 75-second peach gets 45 seconds of sun and 15 seconds of double growth in rain.
  advance(s.start + 190000)
  assert.equal(peach.g, 1)
  assert.equal(peach.mutation, 1)
  const restored = farm(s, 0.99)
  restored.advance(s.start + 86400000)
  assert.deepEqual(structuredClone(restored.s.plots[5]), structuredClone(peach))
})

test('an infused crop still gets weather traits and respects another island’s quality locks', () => {
  const { s, plant, advance, m } = farm(null, 0)
  s.plots.fill(null)
  s.isle = 1
  const orange = s.plots[21] = plant(0)
  s.isle = 0
  s.last = s.start + 90000 // Storm.
  assert.equal(m.infuse(orange, 5, 2, 0), true)
  advance(s.last + 20000)
  assert.equal(orange.kind, 3) // Cosmic cannot roll before its recipe is unlocked.
  assert.deepEqual([...orange.mods], [2])
  assert.equal(orange.mutation, 5)
  assert.equal(orange.value, 1541) // Rainbow, storm and Starfall together yield 3,656.25 before scaling.
})

test('infusion ID zero survives saves, a different climate and a wish without changing the quality target', () => {
  const { s, m, plant, sowField } = farm()
  const p = plant(3)
  assert.equal(m.infuse(p, 0, 4, 0), true)
  assert.equal(s.mat[3], 0)
  sowField(10, 2, p)
  const restored = farm(s, 0.99)
  const crop = restored.s.plots[10]
  assert.equal(restored.m.free(), false)
  assert.equal(crop.infusion, 0)
  restored.ripe(crop, 5, 4)
  assert.equal(crop.kind, 2)
  assert.equal(crop.mutation, 0)
  assert.equal(crop.infusion, undefined)
  const sale = restored.harvestField(10, false)
  assert.equal(sale.mutation.fresh, true)
  assert.equal(sale.mutation.comboFresh, true)
  assert.deepEqual({ ...restored.m.combo(0, 3, 2, 0) }, { w: crop.w, v: crop.value })
  assert.equal(restored.s.cash, s.cash + crop.value)
  assert.equal(restored.s.book['3-2'], 1)
  assert.equal(restored.m.count(0, 3, 0), 1)
})

test('only the first valid infusion is free and pollen cannot be spent twice or at a stale price', () => {
  const { plant, m, s } = farm()
  const p = plant(1)
  for (const id of [-1, 6, null, undefined, '0', 2.5, NaN]) assert.equal(m.infuse(p, id, 1, 0), false)
  assert.equal(m.infuse(null, 1, 1, 0), false)
  assert.equal(m.infuse(s.plots[5], 1, 1, 0), false)
  assert.equal(m.free(), true)
  assert.equal(m.infuse(p, 0, 1, 0), true)
  assert.equal(m.free(), false)
  for (const [id, cost] of [2, 2, 3, 3, 4, 5].entries()) {
    assert.equal(m.cost(id, id), cost - 1)
    assert.equal(m.cost(id, (id + 1) % 6), cost)
  }
  const next = plant(1)
  s.mat[1] = 4
  assert.equal(m.infuse(next, 5, 4, 5), false) // Not enough pollen.
  assert.equal(m.infuse(next, 5, 4, 4), false) // Meteors ended.
  assert.equal(m.infuse(next, 5, 5, 0), false)
  assert.equal(m.infuse(p, 5, 5, 4), false)
  assert.equal(p.infusion, 0)
  assert.equal(s.mat[1], 4)
  assert.equal(m.infuse(next, 5, 5, 4), true)
  assert.equal(next.infusion, 5)
  assert.equal(s.mat[1], 0)
})

test('mutation price stacks with quality, mass and weather before the final rounding', () => {
  const { sale } = farm()
  const p = { n: 0, kind: 0, w: 0.77, mods: [3] }
  assert.equal(sale(p), 116)
  assert.equal(sale({ ...p, mutation: 0 }), 144)
  // A 770-point Crystal crop crosses the full-price threshold with Dewdrop.
  for (const [mutation, coins] of [963, 1025, 1072, 1115, 1155, 1244].entries()) {
    assert.equal(sale({ ...p, kind: 2, mods: [3, 4], mutation }), coins)
  }
})

test('each island and species earns one hybrid seed for six unique mutations, even after reload', () => {
  const { m, s, totalCount } = farm()
  for (let region = 0; region < 4; region++) {
    for (let n = 0; n < 6; n++) {
      const before = s.bag[5]
      for (let mutation = 0; mutation < 6; mutation++) {
        const entry = m.record({ region, n, mutation })
        assert.equal(entry.fresh, true)
        assert.equal(entry.complete, mutation === 5)
        assert.equal(s.bag[5], before + Number(mutation === 5))
      }
    }
    assert.equal(m.collected(region), 36)
  }
  assert.equal(m.total(), 144)
  assert.equal(totalCount(), 0)
  const restored = farm(s)
  const duplicate = restored.m.record({ region: 2, n: 4, mutation: 0 })
  assert.equal(duplicate.fresh, false)
  assert.equal(duplicate.complete, false)
  assert.equal(restored.m.count(2, 4, 0), 2)
  assert.equal(restored.m.count(0, 4, 0), 1)
  assert.equal(restored.m.total(), 144)
  assert.equal(restored.s.bag[5], 24)
  assert.equal(restored.m.comboCount(), 0)
})

test('all 864 harvested combinations survive the top ten cutoff and earn no extra seeds', () => {
  const { s, m, plant, sale, harvestField, totalCount } = farm()
  for (let r = 0; r < 4; r++) {
    s.isle = r
    const i = 16 * r + 5
    for (let n = 0; n < 6; n++) {
      for (let kind = 0; kind < 6; kind++) {
        for (let mutation = 0; mutation < 6; mutation++) {
          const p = s.plots[i] = { ...plant(n), kind, mutation, g: 1, w: kind === 1 ? 4 : 1 }
          p.value = sale(p)
          const result = harvestField(i, mutation % 2 === 0).mutation
          assert.equal(result.comboFresh, true)
          assert.equal(result.fresh, kind === 0)
          assert.equal(result.complete, kind === 0 && mutation === 5)
          assert.equal(m.combo(r, n, kind, mutation).v, p.value)
        }
      }
      assert.equal(m.comboCount(r, n), 36)
    }
    assert.equal(m.comboCount(r), 216)
    assert.equal(m.comboCount(), (r + 1) * 216)
  }
  assert.equal(s.records.length, 10)
  assert.equal(s.bag[5], 24)
  assert.equal(m.total(), 144)
  assert.equal(totalCount(), 144)
  const restored = farm(s)
  assert.equal(restored.m.comboCount(), 864)
  assert.deepEqual({ ...restored.m.combo(0, 0, 0, 0) }, { w: 1, v: 125 })
  assert.deepEqual({ ...restored.m.combo(3, 5, 5, 5) }, { w: 1, v: 7606 })
})

test('repeated combinations keep the best weight and value independently', () => {
  const { m, s } = farm()
  assert.equal(m.comboFactor(1, 1), 2.8)
  assert.equal(m.comboFactor(5, 5), 500)
  const fruit = { region: 0, n: 0, kind: 0, mutation: 0, w: 1, value: 125 }
  assert.equal(m.record(fruit).comboFresh, true)
  assert.equal(m.record({ ...fruit, w: 1.2, value: 150 }).comboFresh, false)
  assert.equal(m.record({ ...fruit, w: 0.9, value: 225 }).comboFresh, false)
  assert.equal(m.record(fruit).comboFresh, false)
  assert.equal(m.count(0, 0, 0), 4)
  assert.equal(m.comboCount(), 1)
  assert.equal(m.combo(0, 0, 1, 0), null)
  assert.equal(m.combo(1, 0, 0, 0), null)
  assert.deepEqual({ ...farm(s).m.combo(0, 0, 0, 0) }, { w: 1.2, v: 225 })
})

test('migration uses only explicit personal harvests, merges duplicates and runs once', () => {
  const old = farm().s
  old.book['0-1'] = 3
  old.mutations = { entries: { '0-0': 2, '0-1': 1 }, trialUsed: true }
  const basic = { k: 0, n: 0, w: 1.2, v: 150, mutation: 0 }
  old.records = [basic, { n: 0, k: 1, w: 5, v: 1500 }]
  old.trophies = {
    '0-0': { ...basic, region: 0, w: 1, v: 250 },
    '2:1-3': { region: 2, n: 1, k: 3, mutation: 2, w: 1, v: 12000 },
  }
  old.port.store = [{ id: 1, region: 0, n: 0, k: 1, mutation: 1, mass: 4, v: 1680 }]
  const { s, m } = farm(old)
  assert.equal(m.comboCount(), 2)
  assert.deepEqual({ ...m.combo(0, 0, 0, 0) }, { w: 1.2, v: 250 })
  assert.deepEqual({ ...m.combo(2, 1, 3, 2) }, { w: 1, v: 12000 })
  assert.equal(m.combo(0, 0, 1, 0), null)
  assert.equal(m.combo(0, 0, 1, 1), null)
  assert.equal(m.free(), false)
  assert.deepEqual({ ...s.mutations.entries }, old.mutations.entries)
  assert.deepEqual({ ...s.book }, { ...old.book })
  assert.equal(s.bag[5], 0)
  s.records = [{ ...basic, mutation: 3 }]
  const restored = farm(s)
  assert.equal(restored.m.comboCount(), 2)
  assert.equal(restored.m.combo(0, 0, 0, 3), null)
})

test('malformed coordinates or missing harvest stats cannot light up another cell', () => {
  const { m } = farm()
  const crop = { region: 0, n: 0, kind: 0, mutation: 0, w: 1, value: 125 }
  for (const [field, invalid] of [
    ['region', 4], ['region', -1], ['n', '0'], ['n', 6], ['kind', -1], ['kind', 6],
    ['kind', undefined], ['mutation', 6], ['mutation', null], ['mutation', 0.5],
    ['value', -1], ['value', NaN], ['w', 0], ['w', Infinity],
  ]) {
    const p = { ...crop, [field]: invalid }
    assert.ok(!m.record(p)?.comboFresh)
    assert.equal(m.combo(p.region, p.n, p.kind, p.mutation), null)
  }
  assert.equal(m.comboCount(), 0)
  m.record(crop)
  assert.equal(m.comboCount('0'), 0)
  assert.equal(m.comboCount(0, 6), 0)
  assert.equal(m.comboCount(undefined, 0), 0)
  assert.equal(m.comboCount(), 1)
})
