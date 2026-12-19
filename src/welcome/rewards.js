const journeyRewards = (() => {
  const j = bookState
  const week = [
    ['coin', 120],
    ['fruit1', 3],
    ['hay', 8],
    ['gems', 10],
    ['fruit4', 3],
    ['wood', 6],
    ['gems', 60],
  ]
  const items = {
    coin: ['金币', 'Coins'],
    fruit1: ['草莓种子', 'Berry seeds'],
    fruit4: ['蜜桃种子', 'Peach seeds'],
    hay: ['饲料', 'Feed'],
    gems: ['钻石', 'Gems'],
    wood: ['木材', 'Wood'],
    fruit3: ['葡萄种子', 'Grape seeds'],
    brick: ['砖块', 'Bricks'],
  }
  const quests = [
    [
      'crop',
      'fruit0',
      '收获 1 株作物',
      'Harvest a crop',
      '出售或入库都算',
      'Sell it or store it',
      1,
      () => Math.max(P.harvests || 0, s.records.length),
      ['coin', 80],
    ],
    [
      'sow',
      'fruit1',
      '在空地播种 2 次',
      'Plant two seeds',
      '选块空地，种下喜欢的作物',
      'Choose an empty field',
      2,
      () => j.planted,
      ['fruit3', 2],
    ],
    [
      'land',
      'spade',
      '拥有 7 块田地',
      'Own seven fields',
      '选一片草地并开垦',
      'Clear a new field',
      7,
      () => s.land,
      ['hay', 6],
    ],
    [
      'barn',
      'egg',
      '收取 2 份牧场产品',
      'Collect two animal goods',
      '鸡蛋和牛奶都算',
      'Eggs and milk both count',
      2,
      () => barn.counts[0] + barn.counts[1],
      ['coin', 150],
    ],
    [
      'mill',
      'wheat',
      '小镇生产入库 1 次',
      'Store a town product',
      '从成熟的麦田开始',
      'Start with ripe wheat',
      1,
      () => T.collected || 0,
      ['brick', 3],
    ],
    [
      'rail',
      'engine',
      '完成 1 趟货运',
      'Complete a train trip',
      '发车并在返程后卸货',
      'Send and unload the train',
      1,
      () => T.trips || 0,
      ['gems', 15],
    ],
  ].map(([id, art, cn, en, hint, tip, target, progress, prize]) => ({
    id,
    art,
    cn,
    en,
    hint,
    tip,
    target,
    progress,
    prize,
  }))
  const count = () => quests.filter((q) => j.claims[q.id]).length
  const ready = (q) => q.progress() >= q.target && !j.claims[q.id]
  const available = () => quests.filter(ready).length + Number(count() === quests.length && !j.claims.grad)
  function today() {
    if (globalThis.farmCloud) {
      const date = new Date(globalThis.farmCloud.day() * 86400000)
      return date.getUTCFullYear() * 10000 + (date.getUTCMonth() + 1) * 100 + date.getUTCDate()
    }
    const d = new Date()
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
  }
  const eligible = () => j.day < today()
  function give([k, n], source) {
    if (k === 'coin') s.cash += n
    else if (k === 'hay') barn.feed += n
    else if (k.startsWith('fruit')) s.bag[+k.slice(5)] += n
    else if (k === 'gems') market.earn(n, source)
    else T[k] += n
  }
  function collect(id) {
    let prize
    if (id === 'daily') {
      if (!eligible()) return
      prize = week[j.total % 7]
      j.total++
      j.day = today()
      farmClub.gain(40)
    } else if (id === 'grad') {
      if (j.claims.grad || count() !== quests.length) return
      j.claims.grad = true
      prize = ['gems', 45]
    } else {
      let q = quests.find((x) => x.id === id)
      if (!q || !ready(q)) return
      j.claims[id] = true
      prize = q.prize
    }
    globalThis.farmCloud?.record('reward', id)
    j.revision++
    give(prize, id === 'daily' ? 'daily' : 'quest')
    return prize
  }

  return { week, items, quests, count, ready, available, today, eligible, collect }
})()
