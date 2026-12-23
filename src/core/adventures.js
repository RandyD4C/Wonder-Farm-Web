// Only a completed game can call grant. The server replays that game first.
const adventureLoot = (() => {
  const limit = 3, passLimit = 3, firstXP = 60, repeatXP = 12
  const supplies = {
    bakery: ['南瓜种子', 'Pumpkin seed', 2],
    ranch: ['饲料', 'Feed'],
    fair: ['饲料', 'Feed'],
    guard: ['木材', 'Timber'],
    ocean: ['葡萄种子', 'Grape seed', 3],
    sling: ['蜜桃种子', 'Peach seed', 4],
  }

  // Rematch XP and delivery passes have independent daily limits. Spending a
  // pass leaves its earned slot occupied until the farm's next day.
  function passes() {
    const log = s.adventures
    if (log?.day !== journeyRewards.today()) return { earned: 0, left: 0 }
    const earned = log.passWins?.length ?? 0
    return { earned, left: earned - (log.spent ?? 0) }
  }
  function levelClaimed(place, level) {
    return s.adventures?.day === journeyRewards.today() && s.adventures.passWins?.includes(place + level)
  }
  function usePass() {
    if (!passes().left) return false
    s.adventures.spent = (s.adventures.spent ?? 0) + 1
    return true
  }
  function grant(farm, activity, first, level) {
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
      delete log.passWins
      delete log.spent
    }
    const reward = {}
    const heist = activity === 'bakery' || activity === 'ranch'
    if (farm.land === 64 && today === log.day && (heist || activity === 'sling' || activity === 'guard')) {
      const wins = log.passWins ??= []
      if (wins.length >= passLimit) reward.passFull = true
      else if (heist && wins.includes(activity + level)) reward.repeatLevel = true
      else reward.pass = wins.push(heist ? activity + level : activity)
    }
    if (first) {
      log.clears++
      farm.bag[5]++
      return { ...reward, first: true }
    }
    if (log.paid >= limit) return reward.pass ? reward : null
    log.paid++
    log.repeats++
    const seed = supplies[activity][2]
    if (seed != null) farm.bag[seed]++
    else if (activity === 'guard') farm.town.wood += 2
    else farm.barn.feed += 2
    return { ...reward, activity, paid: log.paid }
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
    const pass = reward.pass ? t('交付券 +1', '+1 delivery pass') + ' (' + reward.pass + '/' + passLimit + ')' :
      reward.passFull ? t('今日交付券已领满', 'Daily pass limit reached') :
      reward.repeatLevel ? t('本关今日交付券已领', 'Level pass already earned today') : ''
    if (!reward.first && !reward.activity) return pass
    const extra = pass ? ' · ' + pass : ''
    if (reward.first) return t('首次通关', 'First clear') + ' · +' + firstXP + t(' 庄园经验 · 杂交种子 +1', ' farm XP · Hybrid seed +1') + extra
    const [zh, en, seed] = supplies[reward.activity]
    return '+' + repeatXP + t(' 庄园经验 · ', ' farm XP · ') + t(zh, en) + (seed == null ? ' +2' : ' +1') +
      t(' · 今日重复奖励 ', ' · Rematches ') + reward.paid + '/' + limit + extra
  }
  return { limit, firstXP, repeatXP, grant, describe, repeatStatus, passes, passLimit, usePass, levelClaimed }
})()
