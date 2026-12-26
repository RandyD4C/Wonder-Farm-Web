// The owner's next save replays each accepted layout as a normal
// connection. A Pal never writes to another farmer's save.
const springCrew = (() => {
  const t = labelOf
  function check(r, connect) {
    const button = $('checkCrew')
    async function sync() {
      button.disabled = true
      try {
        const help = await farmPlayers.request('springCrew')
        if (!button.isConnected) return
        const credits = []
        for (const side of [0, 1]) {
          const id = 2*r + side, job = help[id]
          if (!job) continue
          const b = $('body').querySelector(`[data-channel="${id}"]`)
          if (!b || b.disabled) {
            credits.push(job.name)
            continue
          }
          b.textContent = t('开闸 · ', 'Open ') + springBoard.channel(side) + ' · ' + job.name + ' ✓'
          b.classList.add('matched')
          b.onclick = () => connect(id, job.board)
        }
        if (credits.length) $('crewCredits').textContent = t('协助 · ', 'With ') + [...new Set(credits)].join(' · ')
      } catch {
        if (button.isConnected) button.textContent = t('重试同步好友进度', 'Retry Pal sync')
      } finally {
        button.disabled = false
      }
    }
    button.onclick = sync
    sync()
  }
  async function inbox() {
    try {
      const help = await farmPlayers.request('springCrew')
      for (const id of Object.keys(help)) {
        const r = Math.floor(id / 2)
        if (springs.funded(r) && !(P.springs[r].done & (1 << (id%2)))) return springBoard.site(r)
      }
      springBoard.list()
    } catch {
      note(t('请联网查看好友援助。', 'Reconnect to check Pal help.'))
    }
  }

  function visit(pal, message = '') {
    const { channel, name, art } = springBoard
    modal(pal.name + ' · ' + t('海岛复苏', 'Island restoration'), `<div class="showBoard springSites" data-intl-ignore>
      ${message ? `<p role="status">${message}</p>` : ''}
      ${pal.springs.map(({ region, done, pending, mine }) => {
        const step = done === 3 ? 2 : done ? 1 : 0
        return `<div class="showReward">
          ${art(region, step)}<span><b>${name(region)}</b>
          <small>${step === 2 ? t('已复苏 ✓', 'Restored ✓') : isleName(region)}</small></span></div>
          ${[0,1].map(side => {
            const bit = 1 << side
            const status = done & bit ? '✓' : pending & bit ? t('等待开闸', 'Sent') : t('免费协助 ›', 'Help free ›')
            return `<button class="plateLink" data-help="${2*region+side}" ${(pending | done) & bit ? 'disabled' : ''}>
              ${channel(side)} · ${mine & bit ? t('我 · ', 'You · ') : ''}${status}</button>`
          }).join('')}`
      }).join('')}
      <button id="backToFriends" class="springBack">‹ ${t('好友', 'Pals')}</button>
    </div>`)
    springBoard.paint()
    $('backToFriends').onclick = () => { closeModal(); $('friends').click() }
    for (const b of $('body').querySelectorAll('[data-help]')) {
      const id = +b.dataset.help, r = Math.floor(id / 2)
      const start = pal.springs.find(site => site.region === r).channels[id%2]
      b.onclick = () => channelBoard(id, start, pal.name + ' · ' + channel(id%2), () => visit(pal),
        board => send(pal, id, board), true)
    }
  }

  async function send(pal, id, board) {
    const submit = $('openChannel')
    if (submit.disabled) return
    submit.disabled = true
    const panel = $('channelBoard')
    panel.inert = true
    try {
      await farmPlayers.request('helpSpring', { owner: pal.id, id, board })
      const site = pal.springs.find(item => item.region === Math.floor(id / 2))
      const bit = 1 << (id % 2)
      site.pending |= bit
      site.mine |= bit
      if (submit.isConnected && $('modal').open) {
        chime([392,523,659])
        visit(pal, t('已送达！好友可随时开闸。', 'Sent! Your Pal can open the channel anytime.'))
      }
    } catch (error) {
      if (!submit.isConnected) return
      const stale = ['exists', 'forbidden'].includes(error.message)
      $('channelError').hidden = false
      $('channelError').textContent = stale ?
        t('这条水渠已关闭。请返回好友列表刷新。', 'This channel is closed. Return to Pals for an update.') :
        t('未送达，请重试。', 'Couldn’t send. Try again.')
      panel.inert = false
      submit.disabled = stale
    }
  }
  return { check, inbox, visit }
})()
