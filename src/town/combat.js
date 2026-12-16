const townCombat = (() => {
  const heroes = {
    villager: {
      name: ['村民', 'Villager'],
      hp: 78,
      price: 0,
      basic: ['冲撞', 'Bump'],
      attack: 15,
      skill: ['萤火印记', 'Firefly Mark'],
      cooldown: 2,
      targeted: true,
      description: ['造成 18 伤害，后续 3 次命中各 +6', '18 damage, then +6 on the next 3 hits'],
    },
    farmer: {
      name: ['农夫', 'Farmer'],
      hp: 88,
      price: 0,
      basic: ['南瓜滚滚', 'Pumpkin Roll'],
      attack: 20,
      skill: ['丰收雨', 'Harvest Rain'],
      cooldown: 2,
      targeted: false,
      description: ['对所有敌人造成 15 伤害', '15 damage to all foes'],
    },
    cow: {
      name: ['奶牛', 'Cow'],
      hp: 105,
      price: 0,
      basic: ['顶撞', 'Headbutt'],
      attack: 13,
      skill: ['鲜奶时光', 'Milk Break'],
      cooldown: 2,
      targeted: false,
      description: ['全队恢复 24 生命', 'Heal all standing allies for 24 HP'],
    },
    chicken: {
      name: ['小鸡', 'Chicken'],
      hp: 69,
      price: 0,
      basic: ['啄击', 'Peck'],
      attack: 17,
      skill: ['连环啄', 'Double Peck'],
      cooldown: 1,
      targeted: true,
      description: ['连续命中 2 次，每次 16 伤害', 'Two hits of 16 damage each'],
    },
    beekeeper: {
      name: ['养蜂人', 'Beekeeper'],
      hp: 92,
      price: 1200,
      basic: ['蜂群', 'Swarm'],
      attack: 19,
      skill: ['蜂蜜接力', 'Honey Relay'],
      cooldown: 1,
      targeted: true,
      description: ['造成 26 伤害，为生命最低的队友恢复 32', '26 damage, heal weakest ally for 32 HP'],
    },
    astronomer: {
      name: ['天文学家', 'Astronomer'],
      hp: 80,
      price: 1800,
      basic: ['星光', 'Starlight'],
      attack: 23,
      skill: ['流星雨', 'Star Shower'],
      cooldown: 2,
      targeted: false,
      description: ['对所有敌人造成 28 伤害', '28 damage to all foes'],
    },
  }
  const foes = {
    scout: { name: ['侦察兵', 'Scout'], hp: 66, attack: 18 },
    slime: { name: ['星泥怪', 'Slime'], hp: 84, attack: 8 },
    medic: { name: ['医护员', 'Medic'], hp: 64, attack: 14 },
    captain: { name: ['舰长', 'Captain'], hp: 135, attack: 26 },
  }
  const living = (unit) => unit.hp > 0
  const units = { ...heroes, ...foes }
  function create(ids) {
    if (
      !ids.length ||
      ids.length > 4 ||
      new Set(ids).size !== ids.length ||
      !ids.every((id) => Object.hasOwn(heroes, id))
    ) {
      throw new RangeError('Select 1–4 different defenders')
    }
    const start = (id) => ({ id, hp: units[id].hp, cooldown: 0, mark: 0 })
    return { team: ids.map(start), enemies: Object.keys(foes).map(start), round: 1, turn: 0 }
  }
  function outcome({ team, enemies }) {
    if (!enemies.some(living)) return 'win'
    if (!team.some(living)) return 'loss'
    return null
  }
  function active(battle) {
    if (outcome(battle)) return null
    return battle.team[battle.turn] ?? battle.enemies[battle.turn - battle.team.length]
  }
  function advance(battle) {
    if (outcome(battle)) return
    do {
      battle.turn++
      if (battle.turn === battle.team.length + battle.enemies.length) {
        battle.turn = 0
        battle.round++
      }
    } while (!living(active(battle)))
  }
  function heal(unit, amount) {
    const gain = Math.min(amount, units[unit.id].hp - unit.hp)
    unit.hp += gain
    return gain
  }
  function hit(unit, amount) {
    if (unit.mark) {
      amount += 6
      unit.mark--
    }
    const damage = Math.min(amount, unit.hp)
    unit.hp -= damage
    return damage
  }
  function strike(move, target, power) {
    const damage = hit(target, power)
    const name = units[target.id].name
    return [`${move[0]} · ${name[0]} −${damage}`, `${move[1]} · ${name[1]} −${damage}`]
  }
  function sweep(move, targets, power) {
    const damage = targets.reduce((sum, unit) => sum + hit(unit, power), 0)
    return [`${move[0]} · 总伤害 ${damage}`, `${move[1]} · ${damage} total damage`]
  }
  function weakestInjured(group, exclude) {
    let ally
    for (const unit of group) {
      if (unit === exclude || !living(unit) || unit.hp === units[unit.id].hp) continue
      if (!ally || unit.hp < ally.hp) ally = unit
    }
    return ally
  }
  function skill(id, target, { team, enemies }) {
    const name = heroes[id].skill
    switch (id) {
      case 'villager': {
        const message = strike(name, target, 18)
        if (living(target)) target.mark = 3
        return message
      }
      case 'farmer':
        return sweep(name, enemies.filter(living), 15)
      case 'cow': {
        const gain = team.filter(living).reduce((sum, unit) => sum + heal(unit, 24), 0)
        return [`${name[0]} · 全队 +${gain}`, `${name[1]} · +${gain} team HP`]
      }
      case 'chicken': {
        const damage = hit(target, 16) + (living(target) ? hit(target, 16) : 0)
        return [`${name[0]} · 总伤害 ${damage}`, `${name[1]} · ${damage} damage`]
      }
      case 'beekeeper': {
        const ally = weakestInjured(team)
        if (!ally) return strike(name, target, 26)
        const damage = hit(target, 26)
        const gain = heal(ally, 32)
        return [
          `${name[0]} · −${damage} / ${heroes[ally.id].name[0]} +${gain}`,
          `${name[1]} · −${damage} / ${heroes[ally.id].name[1]} +${gain}`,
        ]
      }
      case 'astronomer':
        return sweep(name, enemies.filter(living), 28)
    }
  }
  function invade(actor, { team, enemies, round }) {
    const id = actor.id
    const defenders = team.filter(living)
    const { name, attack } = foes[id]
    if (id === 'slime') return sweep(['星泥浪', 'Slime Wave'], defenders, attack)
    if (id === 'captain' && round % 3 === 0) return sweep(['星震', 'Starquake'], defenders, 15)
    if (id === 'medic' && !actor.cooldown) {
      // A lone medic must attack so it cannot trade heals with the cow forever.
      const ally = weakestInjured(enemies, actor)
      if (ally) {
        const gain = heal(ally, 22)
        actor.cooldown = 1
        return [`急救 · ${foes[ally.id].name[0]} +${gain}`, `First Aid · ${foes[ally.id].name[1]} +${gain}`]
      }
    }
    if (actor.cooldown) actor.cooldown--
    const target = defenders[Math.floor(Math.random() * defenders.length)]
    return strike(name, target, attack)
  }
  function act(battle, move, targetIndex) {
    const actor = active(battle)
    if (!actor) return null
    const hero = heroes[actor.id]
    let message
    if (hero) {
      if (move !== 'basic' && move !== 'skill') return null
      const target = battle.enemies[targetIndex]
      if ((move === 'basic' || hero.targeted) && (!target || !living(target))) return null
      if (move === 'skill') {
        if (actor.cooldown) return null
        message = skill(actor.id, target, battle)
        actor.cooldown = hero.cooldown
      } else {
        if (actor.cooldown) actor.cooldown--
        message = strike(hero.basic, target, hero.attack)
      }
    } else {
      if (move !== undefined) return null
      message = invade(actor, battle)
    }
    advance(battle)
    return { message }
  }
  return { heroes, foes, create, active, outcome, act }
})()
