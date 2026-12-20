// During a pending return even the startup saves from wake() and journey.init()
// could race the payment webhook. Defer them until the player resumes play.
const confirmingPayment = cloudFarm?.checkout?.result?.status === 'pending'
if (cloudFarm && !confirmingPayment) cloudFarm.onStatus = showCloudStatus
setInterval(tTick, 300)
soundUI()
farmSweep.place()
ranchSwitch(grazing, false, inTown, location.hash === '#ocean')
wake()
farmClub.tick()
journey.init()
if (cloudFarm?.state === 'conflict') showCloudStatus('conflict')
else if (cloudFarm && !confirmingPayment) farmPlayers.request('status').catch(() => {})
farmAssistant.tick()
if (confirmingPayment) cloudFarm.onStatus = showCloudStatus
queueMicrotask(market.landing)
queueMicrotask(clubPanel.landing)
queueMicrotask(oceanGame.landAtHub)
queueMicrotask(gardenStudio.land)
queueMicrotask(playerBazaar.land)
queueMicrotask(fifthIsland.land)
queueMicrotask(greenhouse.land)
queueMicrotask(ultimateAlbum.land)
queueMicrotask(manorPanel.land)
queueMicrotask(farmCheckout.landing)
if (transferred) note('庄园已接回，点击「小镇」开启第一趟运输。', 3700)
setInterval(() => {
  // A receipt advances the same cloud version as a save. Let checkout
  // reload it before background growth stages a save against the old farm.
  if (cloudFarm?.paused || farmCheckout.waiting()) return
  let ready = s.plots.map((p) => p?.g === 1),
    old = s.stock
  advance(gameTime())
  stock()
  if (old !== s.stock) buttons()
  let newly = ix.filter((i) => !ready[i] && s.plots[i]?.g === 1)
  if (!newly.length && s.plots.some((p, i) => !ready[i] && p?.g === 1)) save()
  if (newly.length) {
    const changed = newly.filter(i => plantMutations.valid(s.plots[i].mutation))
    if (changed.length) {
      chime([659, 988, 1319])
      const p = s.plots[changed[0]]
      if (!inTown && !grazing && !sailing && !journey.home() && !document.querySelector('dialog[open]'))
        note(labelOf('变异成功 · ', 'Mutated · ') + nameOf(p) + ' ×' + plantMutations.factor(p.mutation))
    } else ding(784)
    for (let i of newly) burst(i, 'bloom')
    save()
  }
  ui()
  greenhouse.tick()
  clubPanel.tick()
  farmAssistant.tick()
}, 450)
function saveBeforeLeaving() {
  if (staleBook) return
  // Game actions already stage their changes. Closing a clean tab must not
  // create a new version or conflict with a device that has moved on.
  if (cloudFarm) cloudFarm.flush().catch(() => {})
  else save()
}
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return saveBeforeLeaving()
  if (farmCheckout.waiting()) return
  if (cloudFarm) await farmPlayers.request('status').catch(() => {})
  if (!staleBook) wake()
})
window.addEventListener('pagehide', () => {
  if (!document.hidden) saveBeforeLeaving()
})
let last = -1000
let liveHandle = 0
function frame(ms) {
  liveHandle = requestAnimationFrame(frame)
  if (journey.home() && ms - last < (reduce ? 52 : 30)) return
  last = ms
  if (fifthIsland.frame(ms)) return
  journey.frame(sceneClock(ms), ms)
  manorPanel.paint(ms)
  paintIsles(ms)
  clubPanel.paint(ms)
  pastureUI.paint(ms)
  if (townGuard.frame(ms)) return
  if (heistUI.frame(ms)) return
  if (slingUI.frame(ms)) return
  if (journey.home()) return
  render(ms)
  animatedCards(sceneClock(ms), ms)
  market.paint(sceneClock(ms), ms)
  portTick()
}
function startMotion() {
  cancelAnimationFrame(liveHandle)
  last = -1000
  liveHandle = requestAnimationFrame((ms) => {
    frame(ms)
    document.body.classList.add('gameReady')
  })
}
window.addEventListener('pageshow', startMotion)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) startMotion()
})
startMotion()
