const { ApiError } = require('../profile.cjs')
const { game } = require('../game.cjs')

function quote(state, product) {
  const rules = game(state)
  const club = rules.farmClub
  if (typeof product === 'string' && Object.hasOwn(club.offers, product)) {
    if (!club.eligible(product)) throw new ApiError('unavailable_product', 409)
    const [, name, price] = club.offers[product]
    const offer = { sen: Number(price.replace('.', '')), gems: product === 'gift' ? 100 : 0, name }
    if (product === 'pass') {
      offer.season = club.state.season.number
      offer.expires = (club.state.season.start + 30) * 86400000 + state.offset * 60000
    }
    return offer
  }

  const pack = rules.gemPacks.find(item => item.id === product)
  if (!pack) throw new ApiError('invalid_product')
  const gems = pack.base + pack.gift
  return { sen: pack.price * 100, gems, name: gems + ' gems' }
}

function grant({ state, progress }, order, live, paidUntil) {
  state.last = Math.max(state.last, Date.now())
  const rules = game(state)
  const wallet = state.farm.market
  wallet.wear = { ...progress.market?.wear }
  const club = rules.farmClub
  if (Object.hasOwn(club.offers, order.product)) {
    club.state.wear = { ...progress.club?.wear }
    if (order.recurring) {
      if (paidUntil <= state.last) return null
      club.subscribe(paidUntil, !order.paidUntil)
    } else {
      if (!club.eligible(order.product) || (order.season && club.state.season.number !== order.season)) {
        return null
      }
      club.grant(order.product)
    }
    progress.club = club.state
  }

  const first = !wallet.owned.includes('chick')
  if (first) wallet.owned.push('chick')

  rules.recordGems(wallet, order.gems, live ? 'purchase' : 'sandbox', order.product)
  Object.assign(wallet.records[0], { provider: order.provider, sen: order.sen })
  progress.market = wallet
  progress.journal.revision++
  return first
}

module.exports = { quote, grant }
