// Only a completed game can call grant. The server replays that game first.
const adventureLoot = (() => {
  const limit = 3, firstXP = 60, repeatXP = 12
  const supplies = {
    bakery: ['南瓜种子', 'Pumpkin seed', 2],
    ranch: ['饲料', 'Feed'],
    fair: ['饲料', 'Feed'],
    guard: ['木材', 'Timber'],
    ocean: ['葡萄种子', 'Grape seed', 3],
    sling: ['蜜桃种子', 'Peach seed', 4],
  }

  function grant(farm, activity, first) {
    const today = journeyRewards.today()
    const log = farm.adventures ??= { clears: 0, repeats: 0, day: today, paid: 0 }
    // Guard and Sling have no numbered stages. The others keep their own records.
    if (activity === 'guard' || activity === 'sling') {
      first = !log[activity]
      log[activity] = true
    }
    if (today > log.day) {
      log.day = today
      log.paid = 0
    }
    if (first) {
      log.clears++
      farm.bag[5]++
      return { first: true }
    }
    if (log.paid >= limit) return null
    log.paid++
    log.repeats++
    const seed = supplies[activity][2]
    if (seed != null) farm.bag[seed]++
    else if (activity === 'guard') farm.town.wood += 2
    else farm.barn.feed += 2
    return { activity, paid: log.paid }
  }

  function repeatStatus() {
    const log = s.adventures
    const paid = log && log.day >= journeyRewards.today() ? log.paid : 0
    return labelOf('今日全冒险共享重复奖励', 'Rematch bonuses shared across adventures today') + ' · ' + paid + '/' + limit
  }

  function describe(reward) {
    const t = labelOf
    if (reward === undefined) return ''
    if (!reward) return t('今日全冒险重复奖励已领完', 'Daily rematch limit reached across all adventures')
    if (reward.first) return t('首次通关', 'First clear') + ' · +' + firstXP + t(' 庄园经验 · 杂交种子 +1', ' farm XP · Hybrid seed +1')
    const [zh, en, seed] = supplies[reward.activity]
    return '+' + repeatXP + t(' 庄园经验 · ', ' farm XP · ') + t(zh, en) + (seed == null ? ' +2' : ' +1') +
      t(' · 今日共享 ', ' · Shared today ') + reward.paid + '/' + limit
  }
  return { limit, firstXP, repeatXP, grant, describe, repeatStatus }
})()
