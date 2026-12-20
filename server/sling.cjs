const { check } = require('./check.cjs')

// A route can be retried. Rebuild its baskets, fruit and power choices from
// the seed, then count the deliveries from the nine launches at the fixed dt.
function replaySling(state, { slingGame: game, adventureLoot }, now, seed, powers, flights) {
  check(Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32)
  check(Array.isArray(powers) && powers.length === 2 && Array.isArray(flights) && flights.length === 9)
  const run = game.seeded(seed)
  let frames = 0
  for (const shot of flights) {
    if (run.phase === 'choose') game.choose(run, powers[run.course])
    check(run.phase === 'aim' && Array.isArray(shot) && shot.length >= 2 && shot.length <= 4)
    const [vx, vy, ...drops] = shot
    check(Number.isFinite(vx) && vx >= 64 && vx <= 142 && Number.isFinite(vy) && vy >= -188 && vy <= -12)
    game.launch(run, vx, vy)
    const f = run.flight
    while (!f.done) {
      check(f.frame < 1200)
      while (drops[0] === f.frame) {
        check(game.drop(f))
        drops.shift()
      }
      game.step(f)
    }
    check(!drops.length)
    frames += f.frame
    game.bank(run)
  }
  check(run.phase === 'result' && run.delivered >= 3)
  check(now - (state.lastSling ?? state.farm.start) + 1000 >= frames * game.dt * 1000)
  check(adventureLoot.grant(state.farm, 'sling'))
  state.lastSling = now
}

module.exports = { replaySling }
