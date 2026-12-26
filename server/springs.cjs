const { springChannels } = require('./game.cjs')
const { ApiError } = require('./profile.cjs')

// Only mutual Pals see funded sites, their progress and their own credit.
// The owner alone can retrieve the actual solutions for normal farm replay.
function sharedSprings(player, viewer) {
  const crew = player.get('springCrew') ?? {}
  return Object.entries(player.get('springs') ?? {}).map(([r, { done, channels }]) => {
    const region = Number(r)
    let pending = 0, mine = 0
    for (let side = 0; side < 2; side++) {
      const help = crew[region * 2 + side]
      if (!help) continue
      const bit = 1 << side
      if (!(done & bit)) pending |= bit
      if (help.by === viewer) mine |= bit
    }
    return { region, done, channels, pending, mine }
  })
}

function pendingHelp(player) {
  let count = 0
  for (const { pending } of sharedSprings(player)) count += pending === 3 ? 2 : pending ? 1 : 0
  return count
}

async function helpSpring(db, players, sender, target) {
  const { owner, id, board } = target ?? {}
  if (typeof owner !== 'string' || !/^[A-HJ-NP-Z2-9]{8}$/.test(owner) || owner === sender ||
      !springChannels.valid(id)) throw new ApiError()
  const region = Math.floor(id / 2), bit = 1 << (id % 2)
  return db.runTransaction(async tx => {
    const [pal, host] = await tx.getAll(players.doc(sender), players.doc(owner))
    if (pal.get('contacts')?.[owner] !== 'friends' || host.get('contacts')?.[sender] !== 'friends') {
      throw new ApiError('forbidden', 403)
    }
    const site = host.get('springs')?.[region]
    const crew = host.get('springCrew') ?? {}
    if (crew[id]?.by === sender) return { sent: true }
    if (!site || (site.done & bit) || crew[id]) throw new ApiError('exists', 409)
    if (!springChannels.solved(id, site.channels[id % 2], board)) throw new ApiError()
    const { name } = JSON.parse(pal.get('profile'))
    crew[id] = { by: sender, name, board }
    tx.update(host.ref, { springCrew: crew })
    return { sent: true }
  })
}

module.exports = { sharedSprings, pendingHelp, helpSpring }
