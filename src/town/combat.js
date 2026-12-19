function guardDraw() {
  if (!globalThis.farmCloud) return Math.random()
  T.guardSeed = nextSeed(T.guardSeed ?? globalThis.farmCloud.rolls.guard)
  return T.guardSeed / 4294967296
}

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
    cat: {
      name: ['橘猫', 'Ginger Cat'],
      hp: 72,
      price: 0,
      basic: ['爪击', 'Scratch'],
      attack: 18,
      skill: ['飞扑', 'Pounce'],
      cooldown: 1,
      targeted: true,
      description: ['造成 25 伤害，目标半血及以下时造成 46', '25 damage, or 46 if the foe has ≤50% HP'],
    },
    baker: {
      name: ['面包师', 'Baker'],
      hp: 82,
      price: 0,
      basic: ['面包投掷', 'Bread Toss'],
      attack: 14,
      skill: ['新鲜出炉', 'Fresh Batch'],
      cooldown: 2,
      targeted: false,
      description: ['全队恢复 14 生命，队友冷却缩短 1 回合', 'Heal team for 14 HP and cut cooldowns by 1'],
    },
    sheep: {
      name: ['绵羊', 'Sheep'],
      hp: 94,
      price: 0,
      basic: ['毛绒球', 'Wool Puff'],
      attack: 14,
      skill: ['静电羊毛', 'Static Fleece'],
      cooldown: 2,
      targeted: false,
      description: ['全体敌人受到 8 伤害并获得印记，下次受击 +6', '8 to all foes. Mark each for +6 on the next hit'],
    },
    archer: {
      name: ['弓箭手', 'Archer'],
      hp: 74,
      price: 0,
      basic: ['射击', 'Bow Shot'],
      attack: 19,
      skill: ['双箭齐发', 'Twin Arrows'],
      cooldown: 1,
      targeted: true,
      description: ['目标和另一名生命最低的敌人各受 24 伤害', '24 to target and weakest other foe'],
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
    engineer: {
      name: ['工程师', 'Engineer'],
      hp: 95,
      price: 2400,
      basic: ['飞轮', 'Gear Toss'],
      attack: 22,
      skill: ['连锁闪电', 'Chain Bolt'],
      cooldown: 2,
      targeted: true,
      description: ['对目标造成 38 伤害，其余敌人各受 18 伤害', '38 to target, 18 to all other foes'],
    },
    knight: {
      name: ['疾风骑士', 'Wind Knight'],
      hp: 124,
      price: 3000,
      basic: ['斩击', 'Slash'],
      attack: 25,
      skill: ['疾风斩', 'Gale Cleave'],
      cooldown: 1,
      targeted: true,
      description: ['造成 48 伤害，目标有印记时额外 +18', '48 damage, plus 18 if marked'],
    },
    alchemist: {
      name: ['炼金术士', 'Alchemist'],
      hp: 98,
      price: 3600,
      basic: ['酸液瓶', 'Acid Flask'],
      attack: 21,
      skill: ['复苏灵药', 'Elixir'],
      cooldown: 3,
      targeted: false,
      description: ['全队恢复 32 生命，并以 32 生命复活一名队友', 'Heal team for 32 HP and revive one at 32 HP'],
    },
    dragon: {
      name: ['云龙', 'Cloud Dragon'],
      hp: 112,
      price: 4500,
      basic: ['火花', 'Ember'],
      attack: 26,
      skill: ['烈焰吐息', 'Flame Breath'],
      cooldown: 2,
      targeted: false,
      description: ['全体敌人受到 32 伤害，每击败一名敌人再 +8', '32 to all foes, +8 per defeated foe'],
    },
  }
  const foes = {
    scout: {
      name: ['侦察兵', 'Scout'], hp: 66, attack: 18,
      skill: ['激光射击', 'Laser Shot'],
      description: ['每回合随机攻击一名队员，造成 18 伤害。', 'Hits one random defender for 18 damage each turn.'],
    },
    slime: {
      name: ['星泥怪', 'Slime'], hp: 84, attack: 8,
      skill: ['星泥浪', 'Slime Wave'],
      description: ['每名队员受到 8 伤害。', 'Deals 8 damage to each defender.'],
    },
    medic: {
      name: ['医护员', 'Medic'], hp: 64, attack: 14,
      skill: ['急救', 'First Aid'],
      description: ['为生命最低的受伤同伴恢复 22 生命，冷却一回合。', 'Heals the weakest injured ally for 22 HP. One turn to recharge.'],
    },
    leech: {
      name: ['血翼蝠', 'Leech'], hp: 62, attack: 16,
      skill: ['吸血', 'Life Drain'],
      description: ['随机攻击一名队员，将一半伤害转为自身生命。', 'Hits one random defender and heals for half the damage dealt.'],
    },
    frost: {
      name: ['霜羽枭', 'Frost Owl'], hp: 65, attack: 14,
      skill: ['冰封', 'Freeze'],
      description: ['奇数回合攻击时，冻结一名队员的可用技能一回合。', 'On odd rounds, locks one ready skill for a turn.'],
    },
    prism: {
      name: ['棱镜怪', 'Prism'], hp: 68, attack: 11,
      skill: ['分光射线', 'Split Ray'],
      description: ['随机击中两名队员，各造成 11 伤害。', 'Hits two random defenders for 11 damage each.'],
    },
    spore: {
      name: ['孢子菇', 'Spore'], hp: 70, attack: 13,
      skill: ['孢子印记', 'Spore Mark'],
      description: ['击中后给目标施加印记，下次受击伤害 +6。', 'Marks the defender it hits. The next hit deals 6 extra damage.'],
    },
    drill: {
      name: ['钻地鼹', 'Driller'], hp: 79, attack: 10,
      skill: ['双重钻击', 'Twin Drill'],
      description: ['连击生命最高的队员两次，每次 10 伤害。', 'Hits the defender with the most HP twice for 10 damage per hit.'],
    },
    wisp: {
      name: ['灯火狐', 'Wisp'], hp: 60, attack: 12,
      skill: ['燎原火', 'Rising Flame'],
      description: ['随机攻击一名队员，初始伤害 12，每回合 +5，最高 27。', 'Hits one random defender for 12 damage, rising by 5 each round to 27.'],
    },
    captain: {
      name: ['舰长', 'Captain'], hp: 135, attack: 26, leader: true,
      skill: ['星震', 'Starquake'],
      description: ['每三回合对全队各造成 15 伤害，其余回合单攻 26。', 'Hits one for 26. Every third round, hits everyone for 15 each.'],
    },
    regent: {
      name: ['月后', 'Regent'], hp: 122, attack: 24, leader: true,
      skill: ['月蚀净化', 'Eclipse'],
      description: ['偶数回合全队各受 10 伤害，并清除外星人身上的印记。', 'On even rounds, hits all for 10 each and clears marks on all aliens.'],
    },
    titan: {
      name: ['泰坦', 'Titan'], hp: 146, attack: 28, leader: true,
      skill: ['导弹齐射', 'Barrage'],
      description: ['奇数回合攻击生命最高的两名队员，各造成 16 伤害。偶数回合重炮单攻 28。', 'Hits the two healthiest defenders for 16 each. On even rounds, hits one for 28.'],
    },
  }
  const living = (unit) => unit.hp > 0
  const units = { ...heroes, ...foes }
  const pick = (list) => list[Math.floor(guardDraw() * list.length)]
  const draw = (pool) => pool.splice(Math.floor(guardDraw() * pool.length), 1)[0]
  function rollLineup(previous = []) {
    const crew = Object.keys(foes).filter((id) => !foes[id].leader)
    const leaders = Object.keys(foes).filter((id) => foes[id].leader)
    const lineup = [draw(crew), draw(crew), draw(crew), pick(leaders)]
    // A shuffled copy of the same four would feel like a repeat.
    if (lineup.every((id) => previous.includes(id))) lineup[2] = draw(crew)
    return lineup
  }
  function create(ids, lineup = rollLineup()) {
    if (
      !ids.length ||
      ids.length > 4 ||
      new Set(ids).size !== ids.length ||
      !ids.every((id) => Object.hasOwn(heroes, id))
    ) {
      throw new RangeError('Select 1–4 different defenders')
    }
    const start = (id) => ({ id, hp: units[id].hp, cooldown: 0, mark: 0 })
    return { team: ids.map(start), enemies: lineup.map(start), round: 1, turn: 0 }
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
  function doubleHit(move, target, power) {
    const damage = hit(target, power) + (living(target) ? hit(target, power) : 0)
    return [`${move[0]} · 总伤害 ${damage}`, `${move[1]} · ${damage} damage`]
  }
  function sweep(move, targets, power, primary, bonus = 0) {
    const damage = targets.reduce((sum, unit) => sum + hit(unit, power + (unit === primary ? bonus : 0)), 0)
    return [`${move[0]} · 总伤害 ${damage}`, `${move[1]} · ${damage} total damage`]
  }
  function weakest(group, exclude) {
    let ally
    for (const unit of group) {
      if (unit === exclude || !living(unit)) continue
      if (!ally || unit.hp < ally.hp) ally = unit
    }
    return ally
  }
  const injured = (unit) => unit.hp < units[unit.id].hp
  function healTeam(name, allies, amount) {
    const gain = allies.reduce((sum, unit) => sum + heal(unit, amount), 0)
    return [`${name[0]} · 全队 +${gain}`, `${name[1]} · +${gain} team HP`]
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
      case 'cow':
        return healTeam(name, team.filter(living), 24)
      case 'chicken':
        return doubleHit(name, target, 16)
      case 'cat':
        return strike(name, target, target.hp * 2 <= foes[target.id].hp ? 46 : 25)
      case 'baker': {
        const allies = team.filter(living)
        for (const ally of allies) if (ally.cooldown) ally.cooldown--
        return healTeam(name, allies, 14)
      }
      case 'sheep': {
        const message = sweep(name, enemies.filter(living), 8)
        // Keep any remaining charges from a stronger Firefly Mark.
        for (const foe of enemies) if (living(foe) && !foe.mark) foe.mark = 1
        return message
      }
      case 'archer': {
        const other = weakest(enemies, target)
        return other ? sweep(name, [target, other], 24) : strike(name, target, 24)
      }
      case 'beekeeper': {
        const ally = weakest(team.filter(injured))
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
      case 'engineer':
        return sweep(name, enemies.filter(living), 18, target, 20)
      case 'knight':
        return strike(name, target, target.mark ? 66 : 48)
      case 'alchemist': {
        const allies = team.filter(living)
        const fallen = team.find((unit) => !living(unit))
        if (fallen) allies.push(fallen)
        return healTeam(name, allies, 32)
      }
      case 'dragon': {
        const targets = enemies.filter(living)
        return sweep(name, targets, 32 + 8 * (enemies.length - targets.length))
      }
    }
  }
  function invade(actor, { team, enemies, round }) {
    const id = actor.id
    const defenders = team.filter(living)
    const { name, attack, skill: moveName } = foes[id]
    switch (id) {
      case 'leech': {
        const damage = hit(pick(defenders), attack)
        const gain = heal(actor, Math.floor(damage / 2))
        return {
          move: 'drain',
          message: [`${moveName[0]} · −${damage} / 自身 +${gain}`, `${moveName[1]} · −${damage} / +${gain} HP`],
        }
      }
      case 'frost': {
        // Leave a full turn between freezes so the last defender can still use skills.
        const ready = round % 2 ? defenders.filter((unit) => !unit.cooldown) : []
        const target = pick(ready.length ? ready : defenders)
        const move = ready.length ? ['冰封一回合', 'Freeze 1 turn'] : ['冰锥', 'Ice Shard']
        const message = strike(move, target, attack)
        if (ready.length && living(target)) target.cooldown = 1
        return { move: 'freeze', message }
      }
      case 'prism': {
        const targets = defenders.length > 2 ? [draw(defenders), draw(defenders)] : defenders
        return { move: 'split', message: sweep(moveName, targets, attack) }
      }
      case 'spore': {
        const target = pick(defenders)
        const message = strike(moveName, target, attack)
        if (living(target)) target.mark = 1
        return { move: 'pollen', message }
      }
      case 'drill': {
        const target = defenders.reduce((a, b) => (a.hp >= b.hp ? a : b))
        return { move: 'bore', message: doubleHit(moveName, target, attack) }
      }
      case 'wisp': {
        const power = attack + Math.min(15, (round - 1) * 5)
        return { move: 'flare', message: strike(moveName, pick(defenders), power) }
      }
      case 'regent': {
        if (round % 2) return { move: 'crescent', message: strike(['弦月斩', 'Crescent'], pick(defenders), attack) }
        for (const ally of enemies) ally.mark = 0
        return { move: 'eclipse', message: sweep([moveName[0], moveName[1] + ' · marks cleared'], defenders, 10) }
      }
      case 'titan': {
        if (round % 2) {
          const targets = defenders.sort((a, b) => b.hp - a.hp).slice(0, 2)
          return { move: 'barrage', message: sweep(moveName, targets, 16) }
        }
        return { move: 'cannon', message: strike(['重炮', 'Heavy Cannon'], pick(defenders), attack) }
      }
      case 'slime':
        return { move: 'attack', message: sweep(moveName, defenders, attack) }
      case 'captain':
        if (round % 3 === 0) return { move: 'quake', message: sweep(moveName, defenders, 15) }
        break
      case 'medic': {
        // A lone medic must attack so it cannot trade heals with the cow forever.
        const ally = weakest(enemies.filter(injured), actor)
        if (!ally || actor.cooldown) break
        const gain = heal(ally, 22)
        actor.cooldown = 1
        return {
          move: 'heal',
          message: [`${moveName[0]} · ${foes[ally.id].name[0]} +${gain}`, `${moveName[1]} · ${foes[ally.id].name[1]} +${gain}`],
        }
      }
    }
    if (actor.cooldown) actor.cooldown--
    return { move: 'attack', message: strike(name, pick(defenders), attack) }
  }
  function act(battle, move, targetIndex) {
    const actor = active(battle)
    if (!actor) return null
    const hero = heroes[actor.id]
    let result
    if (hero) {
      if (move !== 'basic' && move !== 'skill') return null
      const target = battle.enemies[targetIndex]
      if ((move === 'basic' || hero.targeted) && (!target || !living(target))) return null
      if (move === 'skill') {
        if (actor.cooldown) return null
        result = { move, message: skill(actor.id, target, battle) }
        actor.cooldown = hero.cooldown
      } else {
        if (actor.cooldown) actor.cooldown--
        result = { move, message: strike(hero.basic, target, hero.attack) }
      }
    } else {
      if (move !== undefined) return null
      result = invade(actor, battle)
    }
    advance(battle)
    return result
  }
  return { heroes, foes, rollLineup, create, active, outcome, act }
})()
