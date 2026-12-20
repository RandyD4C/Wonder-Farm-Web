// Generated on the device. This fixture never requests an account, a payment or a farm.
function demoRevenue(now = Date.now()) {
  const { day, midnight, prices } = revenueReport
  let seed = 8715
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const pick = list => list[Math.floor(random() * list.length)]
  const code = () => Math.floor(random() * 0xffffffff).toString(16).padStart(8, '0')
  const users = Array.from({ length: 360 }, () => 'WF-' + (code() + code()).slice(0, 10).toUpperCase())
  const receipts = [], orders = [], subscriptions = [], reviews = []
  const people = new Map()
  const today = midnight(now)
  const counts = [101, 69, 86, 52, 67, 44, 35, 55, 51, 36, 57, 33, 49, 41]
  const offers = ['gems60', 'gems200', 'gems200', 'gems360', 'gems880', 'pass', 'pass', 'member', 'member', 'member', 'member']
  for (let ago = 59; ago >= 0; ago--) {
    const count = counts[ago] ?? Math.round(25 + random() * 40)
    const start = today - day * ago
    const length = ago ? day : now - start
    for (let i = 0; i < count; i++) {
      const at = start + Math.floor(length * (i + random()) / count)
      const user = pick(users)
      let product = pick(offers)
      const last = people.get(user)
      if (product === 'member' && last?.paidUntil > at) product = pick(offers.slice(0, 7))
      const provider = product === 'member' && last ? last.provider : random() < 0.68 ? 'paypal' : 'stripe'
      const sen = prices[product]
      const order = product === 'member' && last ? last.id : code() + code() + code() + code()
      const row = {
        id: provider + '_' + code() + code(), order, player: user, at, product, provider, sen,
        fee: provider === 'paypal' ? Math.round(sen * 0.039) + 200 : Math.round(sen * 0.03) + 100,
      }
      if (product === 'member') {
        row.paidUntil = at + 30 * day
        people.set(user, { id: order, player: user, sen, provider, paidUntil: row.paidUntil,
          renewal: random() < 0.88 ? 'active' : 'stopped' })
      }
      receipts.push(row)
    }
    for (let i = 0; i < 4; i++) {
      const product = pick(offers)
      orders.push({ id: code() + code() + code() + code(), player: pick(users), at: start + Math.floor(length * (i + 1) / 4.02),
        provider: pick(['paypal', 'stripe']), product, sen: prices[product],
        status: i === 3 && ago === 0 ? 'pending' : pick(['cancelled', 'declined']) })
    }
    if ([0, 2, 5, 9, 10, 15, 23, 39, 41].includes(ago)) {
      const row = receipts.at(-8)
      reviews.push({ ...row, at: Math.min(now, row.at + 600000),
        reason: ago % 2 ? 'unavailable_product' : row.provider === 'stripe' ? 'charge.dispute.created' : 'PAYMENT.CAPTURE.REFUNDED' })
    }
  }
  for (const club of people.values()) {
    if (club.paidUntil < now && club.renewal === 'active') club.renewal = 'past_due'
    subscriptions.push(club)
  }
  return { mode: 'demo', now, since: today - 59 * day, receipts, orders, subscriptions, reviews }
}
