const gemPacks = [
  { id: 'gems60', price: 6, base: 60, gift: 0, name: '一捧钻石' },
  { id: 'gems200', price: 18, base: 180, gift: 20, name: '旅行小袋' },
  { id: 'gems360', price: 30, base: 300, gift: 60, name: '满载木箱' },
  { id: 'gems880', price: 68, base: 680, gift: 200, name: '星冠宝藏' },
]

const outfits = {
  cat: {
    name: '星披风猫',
    slot: 'pet',
    cost: 120,
    color: 'lilac',
    desc: '披着星星斗篷，坐在小云上朝你挥爪。',
  },
  sakura: {
    name: '落樱缤纷',
    slot: 'fx',
    cost: 30,
    color: 'pink',
    desc: '粉色樱花随风飘落，给天空染一抹春色。',
  },
  panda: {
    name: '竹叶熊猫',
    slot: 'pet',
    cost: 60,
    color: 'green',
    desc: '抱着新鲜竹叶，坐着云朵陪你逛庄园。',
  },
  glow: {
    name: '祈愿天灯',
    slot: 'fx',
    cost: 90,
    color: 'orange',
    desc: '天边泛起晚霞，金红色的小灯缓缓升空。',
  },
  blue: {
    name: '蓝蝶花舞',
    slot: 'fx',
    cost: 50,
    color: 'aqua',
    desc: '一群闪着蓝光的蝴蝶在岛上翩翩起舞。',
  },
  star: {
    name: '星河流光',
    slot: 'fx',
    cost: 150,
    color: 'purple',
    desc: '大片星光点亮天空，流星拖着细细的光尾划过。',
  },
  chick: {
    name: '金冠小鸡',
    slot: 'pet',
    cost: 0,
    color: 'honey',
    desc: '戴着小皇冠，扑扇着翅膀跟你一起巡游。',
  },
}

function recordGems(wallet, delta, type, i) {
  wallet.gems += delta
  const record = { at: gameTime(), type, i, delta, balance: wallet.gems }
  if (type === 'topup' || type === 'first') record.currency = 'RM'
  wallet.records.unshift(record)
  wallet.records.length = Math.min(80, wallet.records.length)
}
