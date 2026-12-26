// A funded island starts at zero. The two bits record the inlet and the
// cascade independently, so either can be completed first or by a Pal.
const springs = (() => {
  const sites = [
    { zh: '睡莲泉', en: 'Lily Spring', crowns: 1, fee: 48000 },
    { zh: '橘园水车', en: 'Citrus Wheel', crowns: 1, fee: 88000 },
    { zh: '雪松温泉', en: 'Cedar Baths', crowns: 2, fee: 140000 },
    { zh: '星落神殿', en: 'Starfall Shrine', crowns: 3, fee: 220000 },
  ]
  const crowns = () => starShows.themes.filter(theme => starShows.ribbons(theme).size === 3).length
  const open = r => Number.isInteger(r) && !!sites[r] && crowns() >= sites[r].crowns
  const funded = r => P.springs?.[r] != null
  function stage(r) {
    const mask = P.springs?.[r]?.done
    return mask === 3 ? 2 : mask ? 1 : 0
  }
  function fundSpring(r, fee) {
    if (!open(r) || funded(r) || fee !== sites[r].fee || s.cash < fee) return false
    s.cash -= fee
    P.springs ??= {}
    const random = roundRandom(s.start + r)
    const channels = [0, 1].map(side => springChannels.create(2*r + side, random))
    P.springs[r] = { done: 0, channels }
    return true
  }
  function restoreChannel(id, board) {
    if (!springChannels.valid(id)) return false
    const r = Math.floor(id / 2), bit = 1 << (id % 2)
    const site = P.springs?.[r]
    if (!site || (site.done & bit) || !springChannels.solved(id, site.channels[id % 2], board)) return false
    site.done |= bit
    return true
  }
  return { sites, crowns, open, funded, stage, fundSpring, restoreChannel }
})()
