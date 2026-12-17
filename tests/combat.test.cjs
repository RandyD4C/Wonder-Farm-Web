const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const script = new vm.Script(readFileSync(join(__dirname, '../src/town/combat.js'), 'utf8') + '\n;townCombat')
const combat = script.runInNewContext()
const originalFoes = ['scout', 'slime', 'medic', 'captain']

test('different rolls select different crews and leaders without duplicating enemies', () => {
  const seen = new Set()
  const leaders = ['captain', 'titan', 'regent']
  for (let n = 0; n < 12; n++) {
    const roll = (n + 0.5) / 12
    const math = Object.assign(Object.create(Math), { random: () => roll })
    const game = script.runInNewContext({ Math: math })
    const { enemies } = game.create(['farmer'])
    const ids = enemies.map((enemy) => enemy.id)
    assert.equal(ids.length, 4)
    assert.equal(new Set(ids).size, 4)
    assert.equal(ids.filter((id) => leaders.includes(id)).length, 1)
    for (const id of ids) seen.add(id)
  }
  assert.equal(seen.size, 12)
})

test('a mark survives a save and boosts three hits, including both pecks', () => {
  const battle = combat.create(['villager', 'chicken', 'farmer', 'cow'], originalFoes)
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
  const battle = combat.create(['chicken'], ['captain'])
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
    const battle = combat.create(['farmer'], originalFoes)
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

test('Static Fleece primes Gale Cleave without erasing an existing multi-hit mark', () => {
  const battle = combat.create(['villager', 'sheep', 'knight'], originalFoes)
  const [scout, , , captain] = battle.enemies
  combat.act(battle, 'skill', 0)
  combat.act(battle, 'skill')
  assert.equal(scout.mark, 2)
  const before = captain.hp
  combat.act(battle, 'skill', 3)
  assert.equal(before - captain.hp, 48 + 18 + 6)
  assert.equal(captain.mark, 0)
})

test('Twin Arrows hits the weakest other survivor and sets up Pounce at half HP', () => {
  const battle = combat.create(['archer', 'cat', 'baker'], originalFoes)
  const [scout, slime, medic] = battle.enemies
  scout.hp = 0
  slime.hp = 66
  medic.hp = 63
  combat.act(battle, 'skill', 1)
  assert.equal(slime.hp, 42)
  assert.equal(medic.hp, 39)
  combat.act(battle, 'skill', 1)
  assert.equal(slime.hp, 0)
  battle.team[0].hp -= 9
  combat.act(battle, 'skill')
  assert.equal(battle.team[0].hp, combat.heroes.archer.hp)
  assert.equal(battle.team[0].cooldown, 0)
  assert.equal(battle.team[1].cooldown, 0)
  assert.ok(battle.team[2].cooldown > 0)
})

test('Elixir revives only the first fallen ally and they can act in their original slot', () => {
  const battle = combat.create(['alchemist', 'cat', 'cow', 'sheep'])
  const [, cat, cow, sheep] = battle.team
  cat.hp = cow.hp = 0
  sheep.hp = 40
  combat.act(battle, 'skill')
  assert.equal(cat.hp, 32)
  assert.equal(cow.hp, 0)
  assert.equal(sheep.hp, 72)
  assert.equal(combat.active(battle), cat)
})

test('Flame Breath counts previous knockouts but deals equal damage across the same cast', () => {
  const battle = combat.create(['engineer', 'dragon'], originalFoes)
  const [scout, slime, medic, captain] = battle.enemies
  medic.hp = 35
  scout.hp = 50
  combat.act(battle, 'skill', 2)
  assert.equal(medic.hp, 0)
  assert.equal(scout.hp, 32)
  const hp = captain.hp
  combat.act(battle, 'skill')
  assert.equal(scout.hp, 0)
  assert.equal(slime.hp, 26)
  assert.equal(hp - captain.hp, 40)
})

function alienTurn(foes, team = ['cow'], round = 1) {
  const battle = combat.create(team, foes)
  battle.round = round
  battle.turn = team.length
  return battle
}

test('pollen marks amplify the next hit and Leech heals from actual damage, including overkill', () => {
  const b = alienTurn(['spore', 'leech'])
  const cow = b.team[0]
  const bat = b.enemies[1]
  cow.hp = 32
  bat.hp = 10
  combat.act(b)
  assert.equal(cow.mark, 1)
  combat.act(b)
  assert.equal(cow.hp, 0)
  assert.equal(bat.hp, 19)
})

test('Frost Owl can delay a ready skill, but a basic attack frees it for the next turn', () => {
  const b = alienTurn(['frost'])
  combat.act(b)
  assert.equal(combat.act(b, 'skill'), null)
  combat.act(b, 'basic', 0)
  combat.act(b)
  assert.ok(combat.act(b, 'skill'))
})

test('Prism splits across distinct survivors and Driller strikes the healthiest survivor twice', () => {
  const b = alienTurn(['prism', 'drill'], ['cow', 'cat', 'farmer'])
  const [cow, cat, farmer] = b.team
  cat.hp = 0
  combat.act(b)
  assert.deepEqual([cow.hp, cat.hp, farmer.hp], [94, 0, 77])
  cow.mark = 2
  combat.act(b)
  assert.equal(cow.mark, 0)
  assert.equal(cow.hp, 62)
  assert.equal(farmer.hp, 77)
})

test('Wisp grows stronger over successive rounds but its fire has a ceiling', () => {
  const damage = (round) => {
    const b = alienTurn(['wisp'], ['cow'], round)
    const before = b.team[0].hp
    combat.act(b)
    return before - b.team[0].hp
  }
  assert.ok(damage(2) > damage(1))
  assert.equal(damage(10), damage(100))
})

test('the Regent alternates a single strike with an eclipse that clears marks on its crew', () => {
  const b = alienTurn(['regent', 'scout'], ['cow', 'farmer'])
  for (const foe of b.enemies) foe.mark = 2
  combat.act(b)
  const hp = b.team.map((unit) => unit.hp)
  assert.equal(b.team.filter((unit) => unit.hp < combat.heroes[unit.id].hp).length, 1)
  b.turn = b.team.length
  b.round++
  combat.act(b)
  assert.ok(b.team.every((unit, i) => unit.hp < hp[i]))
  assert.ok(b.enemies.every((foe) => !foe.mark))
})

test('Titan fires on the two healthiest defenders then switches to a single cannon shot', () => {
  const b = alienTurn(['titan'], ['cat', 'cow', 'knight'])
  const [cat, cow, knight] = b.team
  combat.act(b)
  assert.deepEqual([cat.hp, cow.hp, knight.hp], [72, 89, 108])
  for (const unit of b.team) combat.act(b, 'basic', 0)
  const hp = b.team.map((unit) => unit.hp)
  combat.act(b)
  assert.equal(b.team.filter((unit, i) => unit.hp === hp[i] - 28).length, 1)
})
