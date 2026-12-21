const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

const source = readFileSync(join(__dirname, '../src/farm/garden.js'), 'utf8')
const createGarden = vm.runInNewContext(source + '\n;createGarden')
const copy = value => JSON.parse(JSON.stringify(value))
const path = tile => ({ id: 'path', tile, turn: 0 })
function play(input = { cash: 160, isle: 0 }) {
  const save = copy(input)
  const fields = [[], [], [], []]
  const plotPoint = i => {
    const a = i % 4, b = Math.floor((i % 16) / 4)
    return [240 + (a - b) * 40, 124 + (a + b) * 20]
  }
  const game = createGarden(save, r => fields[r], plotPoint)
  const at = (x, y) => game.tiles.findIndex(t => t.x === x && t.y === y)
  return { save, fields, game, at }
}

test('legacy saves get eight free designs and one purchase unlocks unlimited copies across islands', () => {
  const { game, save } = play({ cash: 160, isle: 0, pet: true })
  assert.equal(game.items.filter(item => game.unlocked(item.id)).length, 8)
  const mill = { id: 'mill', tile: 1, turn: 2 }
  assert.equal(game.edit(null, mill), false)
  for (const id of ['path', 'constructor', 'gazebo']) assert.equal(game.unlock(id), false)
  assert.equal(save.cash, 160)
  assert.equal(game.unlock('mill'), true)
  assert.equal(game.unlock('mill'), false)
  assert.equal(game.edit(null, mill), true)
  assert.equal(game.edit(null, { ...mill, tile: 2 }), true)
  save.isle = 3
  assert.equal(game.layout().length, 0)
  assert.equal(game.edit(null, mill), true)
  assert.equal(game.undo(), true)
  assert.equal(game.unlocked('mill'), true)
  assert.equal(save.cash, 0)
  const restored = play(save)
  assert.equal(restored.save.pet, true)
  assert.equal(restored.game.unlocked('mill'), true)
  assert.equal(restored.game.layout(0).length, 2)
  assert.equal(restored.game.canRedo(), false)
})

test('tour designs cannot be bought or smuggled in a layout and can be placed on every island once earned', () => {
  const bell = { id: 'chimes', tile: 1, turn: 0 }
  const { game, save } = play({
    cash: 99999, isle: 0, port: { contracts: [0, 0, 0, 0, 4] },
    garden: { unlocked: ['chimes'], layouts: [[bell]] },
  })
  assert.equal(game.layout().length, 0)
  assert.equal(game.unlock('chimes'), false)
  assert.equal(game.edit(null, bell), false)
  save.port.contracts[4]++
  save.port.collectorTrips = 1
  assert.ok(game.edit(null, bell))
  assert.ok(!game.edit(null, { ...bell, id: 'cart', tile: 2 }))
  save.isle = 3
  assert.ok(game.edit(null, bell))
  const restored = play(save)
  assert.deepEqual(copy(restored.game.layout(0)), [bell])
  assert.deepEqual(copy(restored.game.layout(3)), [bell])
  assert.equal(restored.save.cash, 99999)
  assert.deepEqual(copy(restored.save.garden.unlocked), [])
})

test('Star Castle unlocks at manor level 50 without purchases and survives reloading and moving', () => {
  const castle = { id: 'castle', tile: 1, turn: 0 }
  const { game, save } = play({
    cash: 10000, isle: 0, manor: { level: 49 },
    garden: { unlocked: ['castle', 'mill'], layouts: [[castle, path(0)]] },
  })
  assert.equal(game.unlocked('castle'), false)
  assert.equal(game.unlock('castle'), false)
  assert.equal(game.edit(null, castle), false)
  assert.equal(game.replace([castle]), false)
  assert.deepEqual(copy(game.layout()), [path(0)])
  assert.deepEqual(copy(save.garden.unlocked), ['mill'])
  assert.equal(save.cash, 10000)
  save.cash = 0
  save.manor.level++
  assert.equal(game.unlocked('castle'), true)
  assert.equal(game.edit(null, castle), true)
  assert.equal(game.edit(null, { ...castle, tile: 2 }), true)
  save.isle = 3
  assert.equal(game.edit(null, castle), true)
  assert.equal(game.edit(1, { ...castle, tile: 2, turn: 3 }), true)
  assert.equal(game.undo(), true)
  assert.deepEqual(copy(game.layout()), [castle])
  assert.equal(game.redo(), true)
  const restored = play(save)
  assert.deepEqual(copy(restored.game.layout()), [{ ...castle, tile: 2, turn: 3 }])
  assert.equal(restored.game.layout(0).length, 3)
  assert.equal(restored.save.cash, 0)
})

test('the outer paths remain available around a fully developed island', () => {
  const { game, fields, at } = play()
  fields[1] = Array.from({ length: 16 }, (_, i) => i + 16)
  const center = at(240, 184)
  assert.equal(game.blocked(center, 0), false)
  assert.equal(game.blocked(center, 1), true)
  for (let i = -11; i <= 9; i++) {
    const tile = at(240 + i * 16, 280 - Math.abs(i) * 8)
    assert.equal(game.blocked(tile, 1), false)
  }
  for (const bad of [-1, 0.5, '1', NaN, null, game.tiles.length]) {
    assert.equal(game.canPlace(bad), false)
    assert.equal(game.edit(null, path(bad)), false)
  }
  assert.equal(game.canUndo(), false)
})

test('move, turn and remove preserve item type and occupancy, including on tile zero', () => {
  const { game } = play()
  assert.equal(game.edit(null, path(0)), true)
  assert.equal(game.edit(null, path(1)), true)
  assert.equal(game.canPlace(0), false)
  assert.equal(game.canPlace(0, 0), true)
  assert.equal(game.edit(0, path(1)), false)
  assert.equal(game.edit(0, { ...path(2), id: 'lamp' }), false)
  assert.equal(game.edit(2, null), false)
  for (const turn of [undefined, -1, 4, 2.5, '0']) {
    assert.equal(game.edit(0, { ...path(0), turn }), false)
  }
  assert.equal(game.edit(0, { ...path(0), turn: 1 }), true)
  assert.equal(game.edit(0, { ...path(2), turn: 1 }), true)
  assert.equal(game.edit(2, null), true)
  assert.deepEqual(copy(game.layout()), [path(1)])
  assert.equal(game.undo(), true)
  assert.equal(game.layout().find(row => row.tile === 2).turn, 1)
  assert.equal(game.redo(), true)
  assert.deepEqual(copy(game.layout()), [path(1)])
})

test('applying a preset is all-or-nothing, undoable and independent of the source array', () => {
  const { game, fields, at } = play()
  fields[0].push(5)
  const crop = at(240, 168)
  const preset = [path(0), path(1), { id: 'fountain', tile: 2, turn: 3 }]
  assert.equal(game.replace(preset), true)
  assert.equal(game.replace(preset.slice().reverse()), false)
  preset[0].turn = 2
  assert.equal(game.layout()[0].turn, 0)
  for (const invalid of [null, {}, [null], [path(0), path(0)], [path(1), path(crop)],
    [path(1), { ...path(3), id: 'mill' }]]) {
    assert.equal(game.replace(invalid), false)
    assert.equal(game.layout().length, 3)
  }
  assert.equal(game.undo(), true)
  assert.equal(game.layout().length, 0)
  assert.equal(game.undo(), false)
  assert.equal(game.redo(), true)
  assert.equal(game.clear(), true)
  assert.equal(game.clear(), false)
  assert.equal(game.undo(), true)
  assert.equal(game.layout().length, 3)
  assert.equal(game.edit(null, path(3)), true)
  assert.equal(game.canRedo(), false)
})

test('new fields reclaim only matching decorations and invalidate stale undo and redo states', () => {
  const { save, game, fields, at } = play()
  const a = path(at(240, 168)), b = path(at(256, 160)), edge = path(at(240, 280))
  assert.equal(game.replace([a, b, edge]), true)
  save.isle = 2
  assert.equal(game.canUndo(), false)
  assert.equal(game.replace([a, edge]), true)
  assert.equal(game.edit(null, b), true)
  assert.equal(game.undo(), true)
  assert.equal(game.canRedo(), true)
  save.isle = 0
  fields[2].push(37)
  assert.equal(game.annex(37), 1)
  assert.deepEqual(copy(game.layout(2)), [edge])
  assert.deepEqual(copy(game.layout()), [a, b, edge])
  assert.equal(game.undo(), true)
  save.isle = 2
  assert.equal(game.undo(), false)
  assert.equal(game.redo(), false)
  assert.equal(game.canPlace(a.tile), false)
  assert.equal(game.canPlace(b.tile), false)
  assert.equal(game.annex(37), 0)
})

test('bad saved entries are discarded individually and cannot grant new designs', () => {
  const { save, game } = play({
    cash: 99, isle: 0,
    garden: {
      unlocked: ['bad', 'path', 4, 'mill', 'mill'],
      layouts: [[path(0), null, { ...path(0), id: 'lamp' }, path(1234), { ...path(1), id: 'gazebo' },
        { ...path(2), id: 'mill', extra: 123 }], 'broken', [path(4)], [], [path(5)]],
    },
  })
  assert.deepEqual(copy(save.garden.unlocked), ['mill'])
  assert.deepEqual(copy(game.layout()), [path(0), { ...path(2), id: 'mill' }])
  assert.equal(game.layout(1).length, 0)
  assert.deepEqual(copy(game.layout(2)), [path(4)])
  assert.equal(save.garden.layouts.length, 4)
  assert.equal(save.cash, 99)
})

test('history stays bounded and resets between editing sessions', () => {
  const { game } = play()
  for (let i = 0; i < 70; i++) assert.equal(game.edit(null, path(i)), true)
  let count = 0
  while (game.undo()) count++
  assert.equal(count, 40)
  assert.equal(game.redo(), true)
  assert.equal(game.resetHistory(), true)
  assert.equal(game.resetHistory(), false)
  assert.equal(game.canRedo(), false)
  assert.equal(game.canUndo(), false)
  assert.equal(game.layout().length, 31)
})
