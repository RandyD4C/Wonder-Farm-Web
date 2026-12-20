const { test } = require('node:test')
const assert = require('node:assert/strict')
const { baseline } = require('../server/authority.cjs')
const { game } = require('../server/game.cjs')

function garden() {
  const now = Date.UTC(2026, 11, 20)
  const state = baseline(null, null, now)
  const { farm, rolls } = state
  const rules = game(state)
  farm.plots.fill(null)
  function sow(i, n, wet = false) {
    farm.isle = Math.floor(i / 16)
    rolls[i] = Array(9).fill(0.28)
    return farm.plots[i] = { ...rules.plant(n), wet }
  }
  return { farm, sow, grow: seconds => rules.advance(now + seconds * 1000) }
}

test('Windbell rewards watering quick crops without speeding up a field of peaches', () => {
  const { sow, grow } = garden()
  const wet = sow(5, 0, true), dry = sow(6, 0), peach = sow(9, 4, true)
  grow(10)
  assert.equal(wet.g, 1)
  assert.equal(dry.g, 0.5)
  assert.ok(Math.abs(peach.g - 0.22) < 1e-8)
})

test('Citrus neighbours must share a side with a different crop, and the boost ends at harvest', () => {
  const { farm, sow, grow } = garden()
  const rowEnd = sow(19, 0), nextRow = sow(20, 1), pair = sow(21, 0), same = sow(22, 0)
  grow(10)
  assert.equal(rowEnd.g, 0.5)
  assert.equal(same.g, 0.5)
  assert.equal(pair.g, 0.75)
  assert.equal(nextRow.g, 0.5)
  farm.plots[20] = null
  grow(12)
  assert.ok(Math.abs(pair.g - 0.85) < 1e-8)
})

test('only a watered Frost crop converts the same 28% draw into a mutation', () => {
  const { sow, grow } = garden()
  const dry = sow(37, 0), wet = sow(38, 0, true), other = sow(5, 0, true)
  grow(22)
  assert.equal(wet.mutation, 0)
  assert.equal(dry.mutation, undefined)
  assert.equal(other.mutation, undefined)
})

test('Starlight doubles only the night portion of growth even when the farmer visits another island', () => {
  const { sow, grow } = garden()
  grow(80)
  const moon = sow(53, 4), home = sow(5, 4)
  grow(100) // Ten seconds in daytime rain, ten at night.
  assert.ok(Math.abs(moon.g - 40 / 75) < 1e-8)
  assert.ok(Math.abs(home.g - 30 / 75) < 1e-8)
})
