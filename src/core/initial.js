const gameTime = () => globalThis.farmCloud?.now() ?? Date.now()

// An online round starts with a server-issued seed. The server replays the
// same inputs with its own copy and rotates the seed when the round starts.
function nextSeed(seed) {
  return (Math.imul(seed, 1664525) + 1013904223) >>> 0
}

function roundRandom(seed) {
  return () => {
    seed = nextSeed(seed)
    return seed / 4294967296
  }
}

const crops = [
  ['西瓜', 25, 20, 100],
  ['草莓', 35, 30, 150],
  ['南瓜', 60, 45, 260],
  ['葡萄', 100, 60, 450],
  ['蜜桃', 140, 75, 620],
  ['星蜜果', 0, 52, 880],
]
const kinds = ['普通', '巨型', '水晶', '彩虹', '黄金', '星空'],
  mult = [1, 2, 5, 15, 50, 200],
  sky = ['晴朗', '春雨', '雷暴', '飘雪', '满月', '流星雨'],
  mods = ['', '', '雷电', '冰晶', '月光', '星尘'],
  order = [5, 6, 9, 10, 1, 4, 7, 11, 14, 13, 8, 2, 0, 3, 12, 15]

// Shared by ripening, kitchen quotes and the bazaar's historical price checks.
function cropValue(n, multiplier, mass, traits, mutation = 1) {
  return crops[n][3] * multiplier * mass * (1 + traits * 0.5) * mutation
}
function harvestCoins(value) {
  // Ordinary crops pay in full. Above 1,000, every 8× in value doubles the payout.
  return Math.round(value <= 1000 ? value : 1000 * Math.cbrt(value / 1000))
}
const maxCookingBonus = 500
function jarCoins(total) {
  return total + Math.min(maxCookingBonus, Math.round(total / 2))
}
if (typeof module !== 'undefined') module.exports = { mult, cropValue, harvestCoins, jarCoins, maxCookingBonus }

function newFarm(now) {
  return {
    cash: 160,
    land: 4,
    pet: false,
    bag: [3, 2, 1, 0, 0, 0],
    plots: Array(16).fill(null),
    book: {},
    records: [],
    last: now,
    mat: Array(6).fill(0),
    start: now,
    stock: 0,
    bought: 0,
    charge: 2,
  }
}
