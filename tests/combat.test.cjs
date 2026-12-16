const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const combat = vm.runInNewContext(
  readFileSync(join(__dirname, '../src/town/combat.js'), 'utf8') + '\n;townCombat',
)

test('a mark survives a save and boosts three hits, including both pecks', () => {
  const battle = combat.create(['villager', 'chicken', 'farmer', 'cow'])
  const captain = battle.enemies.findIndex((unit) => unit.id === 'captain')
  combat.act(battle, 'skill', captain)
  const resumed = JSON.parse(JSON.stringify(battle))
  battle.enemies[captain].mark = 0
  for (const [move, bonus] of [
    ['skill', 12],
    ['basic', 18],
    ['basic', 18],
  ]) {
    combat.act(battle, move, captain)
    combat.act(resumed, move, captain)
    assert.equal(battle.enemies[captain].hp - resumed.enemies[captain].hp, bonus)
  }
})

test('team healing skips fallen defenders and cannot overheal survivors', () => {
  const battle = combat.create(['cow', 'farmer', 'chicken'])
  const [cow, farmer, chicken] = battle.team
  cow.hp = 10
  farmer.hp = 0
  chicken.hp -= 5
  combat.act(battle, 'skill')
  assert.equal(cow.hp, 34)
  assert.equal(farmer.hp, 0)
  assert.equal(chicken.hp, combat.heroes.chicken.hp)
  assert.equal(combat.active(battle), chicken)
})

test('a cooling skill costs no turn when rejected and becomes usable after a basic attack', () => {
  const battle = combat.create(['chicken'])
  battle.enemies = battle.enemies.filter((unit) => unit.id === 'captain')
  combat.act(battle, 'skill', 0)
  combat.act(battle)
  const hp = battle.enemies[0].hp
  assert.equal(combat.act(battle, 'skill', 0), null)
  assert.equal(battle.enemies[0].hp, hp)
  assert.equal(combat.active(battle), battle.team[0])
  combat.act(battle, 'basic', 0)
  combat.act(battle)
  assert.ok(combat.act(battle, 'skill', 0))
})

test('the last knockout ends combat immediately on either side', () => {
  for (const result of ['win', 'loss']) {
    const battle = combat.create(['farmer'])
    battle.team[0].hp = 1
    if (result === 'win') for (const enemy of battle.enemies) enemy.hp = 1
    combat.act(battle, 'skill')
    if (result === 'loss') combat.act(battle)
    assert.equal(combat.outcome(battle), result)
    assert.equal(combat.active(battle), null)
    assert.equal(combat.act(battle), null)
    assert.equal(combat.act(battle, 'basic', 0), null)
  }
})
