// All money stays in integer sen until rendering. Receipt ids identify individual
// charges, including successive renewals that share one subscription order.
const revenueReport = (() => {
  const day = 86400000, offset = day / 3
  const midnight = time => Math.floor((time + offset) / day) * day - offset
  const stamp = ms => new Date(ms + offset).toISOString().slice(0, 16).replace('T', ' ')
  const products = {
    gems60: '60 钻石', gems200: '200 钻石', gems360: '360 钻石', gems880: '880 钻石',
    member: '庄园月卡', pass: '丰收季通行证', gift: '首充礼包',
  }
  const prices = { gems60: 600, gems200: 1800, gems360: 3000, gems880: 6800, member: 1290, pass: 1990, gift: 390 }
  const sum = (list, key = 'sen') => list.reduce((n, row) => n + row[key], 0)
  const distinct = list => new Set(list.map(row => row.player).filter(Boolean)).size
  const descending = (a, b) => b.at - a.at
  const category = key => key?.startsWith('gems') ? 'gems' : key
  function group(rows, field) {
    const groups = new Map()
    for (const row of rows) {
      const key = row[field]
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(row)
    }
    return Array.from(groups, ([key, list]) => ({
      [field]: key, count: list.length, sen: sum(list), players: distinct(list),
      at: list[0].at, items: list,
    })).sort((a, b) => b.sen - a.sen)
  }
  function totals(rows, start, size, buckets) {
    const series = Array.from({ length: buckets }, (_, i) => ({ at: start + i * size, sen: 0, count: 0, people: new Set() }))
    for (const row of rows) {
      const bucket = series[Math.floor((row.at - start) / size)]
      bucket.sen += row.sen
      bucket.count++
      if (row.player) bucket.people.add(row.player)
    }
    for (const item of series) item.players = item.people.size
    return { sen: sum(rows), count: rows.length, players: distinct(rows), series }
  }
  function calculate(data, period) {
    const yesterday = period === 'yesterday'
    const days = yesterday ? 1 : Number(period)
    const today = midnight(data.now)
    const end = today + (yesterday ? 0 : day)
    const start = end - days * day
    const within = r => r.at >= start && r.at < end && r.at <= data.now
    const receipts = data.receipts.filter(within).sort(descending)
    const earlier = data.receipts.filter(r => r.at >= start - days * day && r.at < start)
    const buckets = days === 1 ? 24 : days
    const size = days * day / buckets
    const current = totals(receipts, start, size, buckets)
    const previous = totals(earlier, start - days * day, size, buckets)
    const reviews = data.reviews.filter(within).sort(descending)
    const flags = new Map(data.reviews.map(row => [row.id, row]))
    const charges = receipts.map(row => ({
      ...row, status: flags.has(row.id) ? 'flagged' : 'paid', reason: flags.get(row.id)?.reason,
    }))
    const orders = charges.concat(data.orders.filter(within)).sort(descending)
    const subscriptions = data.subscriptions.map(row => ({
      ...row, product: 'member', status: row.paidUntil > data.now ? 'valid' : row.paidUntil ? 'expired' : 'waiting',
    })).sort((a, b) => b.paidUntil - a.paidUntil)
    const active = subscriptions.filter(row => row.status === 'valid')
    const fees = receipts.length && receipts.every(r => Number.isSafeInteger(r.fee)) ? sum(receipts, 'fee') : null
    return {
      now: data.now, start, end, current, previous, fees, net: fees === null ? null : current.sen - fees,
      orders, receipts: charges, reviews, subscriptions, active,
      products: group(charges, 'product'), players: group(charges, 'player'),
    }
  }
  // Protect untrusted text in downloaded spreadsheets, including formula prefixes.
  function csv(rows) {
    function cell(value) {
      const plain = String(value ?? '')
      const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(plain) ? "'" + plain : plain
      return '"' + safe.replaceAll('"', '""') + '"'
    }
    return '\ufeff' + rows.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n'
  }
  return { day, midnight, stamp, products, prices, category, sum, calculate, csv }
})()
