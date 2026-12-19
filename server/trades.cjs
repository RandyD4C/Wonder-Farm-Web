const { isDeepStrictEqual } = require('node:util')
const { check, spend } = require('./check.cjs')

// The exchange receipt is read by the store in the same transaction as the
// wallet write. Never use a buyer-supplied credit, refund or replacement item.
function settle(farm, rules, receipt) {
  const hold = farm.pendingTrade
  const { P } = rules
  check(hold && receipt && receipt.rid === hold.target.rid && typeof receipt.ok === 'boolean')
  const { op, price } = hold.target
  if (!receipt.ok) {
    if (op === 'buy') farm.cash += price
    if (op === 'post') P.store.push(hold.item)
  } else if (op === 'claim') {
    check(Number.isSafeInteger(receipt.coins) && receipt.coins > 0)
    farm.cash += receipt.coins
  } else if (op === 'buy' || op === 'cancel') {
    P.store.push({ ...receipt.good, id: P.serial++, name: rules.exchangeName(receipt.good) })
  }
  delete farm.pendingTrade
}

function reserve(farm, rules, hold) {
  if (farm.pendingTrade) {
    check(isDeepStrictEqual(farm.pendingTrade, hold))
    return
  }
  if (!hold) return

  const { op, good, price } = hold.target
  check(['buy', 'claim', 'cancel', 'post'].includes(op))
  if (op === 'post' || op === 'buy') {
    check(Number.isSafeInteger(price) && price > 0 && price <= 99999999)
  }
  if (op === 'post') {
    const item = rules.P.store.find(q => q.id === hold.item?.id)
    check(item && isDeepStrictEqual(item, hold.item))
    check(isDeepStrictEqual(rules.exchangeGood(item), good))
    rules.useGoods([item])
  } else {
    check(Number.isSafeInteger(hold.target.id) && hold.target.id > 0)
    if (op === 'buy') spend(farm, price)
  }
  farm.pendingTrade = structuredClone(hold)
}

module.exports = { settle, reserve }
