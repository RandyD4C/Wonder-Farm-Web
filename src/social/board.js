// Rankings, profile and friend management share one native dialog.
;(() => {
  const panel = $('social')
  const players = farmPlayers
  const t = labelOf
  let tab = 'weight', scope = 'friends', page = '', subject = null, avatar = 0
  let sharing = '', message = '', busy = false, revision = 0
  let copyTimer
  let query = '', matches = []
  let visiting = null, region = 0, choices = []
  const safe = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
  const badge = (kind, i = 0) =>
    `<canvas width="64" height="64" data-badge="${kind}" data-index="${i}" aria-hidden="true"></canvas>`
  const face = (p) => {
    const frame = farmVisits.validFrame(p.frame) && p.frame ? ' fvFrame ' + p.frame : ''
    return `<span class="sfFace av${p.avatar}${frame}">${badge('avatar', p.avatar)}</span>`
  }
  const bookCount = (p) => players.points(p, 'album')
  const kg = (p) => p.best ? p.best.w.toFixed(2) + ' kg' : '—'
  const cropName = (p) => {
    const b = p.best
    if (!b) return t('尚未收获', 'No harvest yet')
    return t(kinds[b.k], qualityEN[b.k] + ' ') + fruitLabel(b.r, b.n)
  }
  const cropIcon = (p) => p.best ? plotIcon(p.best.n, p.best.k, p.best.r) : ''
  const btn = (action, label, cls = '', disabled = false) =>
    `<button type="button" class="sfBtn ${cls}" data-s="${action}" ${disabled?'disabled':''}>${label}</button>`
  const copyLabel = (label) =>
    `<span class="sfCopy" aria-live="polite"><span>${label}</span><span>✓ ${t('已复制。','Copied.')}</span></span>`
  const hint = (str) => `<p class="sfHint">${str}</p>`
  const rankIcon = (n) => n <= 3 ? badge('medal', n - 1) : `<b>${n}</b>`
  const tag = (str) => `<span class="sfTag">${str}</span>`
  const heist = () => tab === 'bakery' || tab === 'ranch'
  const jobName = (job) => job === 'bakery' ? t('面包房', 'Bakery') : t('牧场', 'Ranch')
  function cleared(p, job) {
    const n = players.points(p, job)
    return n ? t('第 ' + n + ' 关', 'Lv. ' + n) : '—'
  }
  const progress = (n, total) =>
    `<span class="sfProgress"><i style="width:${n / total * 100}%"></i></span>`
  function paint(root) {
    root.querySelectorAll('canvas[data-badge]').forEach((el) =>
      drawFarmBadge(el.getContext('2d'), el.dataset.badge, Number(el.dataset.index || 0)))
    icons(root)
  }
  function playerName(p) {
    const mine = players.me().id === p.id
    return `<strong dir="auto">${safe(p.name)}</strong>` +
      (mine ? tag(t('我', 'Me')) : p.time ? tag(t('名片', 'Card')) : '')
  }
  function hero() {
    const p = players.me()
    const stats = heist()
      ? ['bakery', 'ranch'].map(job =>
        `<div><small>${jobName(job)}</small><strong>${cleared(p, job)}</strong></div>`).join('')
      : `<div><small>${t('最重单株', 'Heaviest')}</small><strong>${kg(p)}</strong></div>
        <div><small>${t('图鉴解锁', 'Album')}</small><strong>${bookCount(p)}<em>/144</em></strong></div>`
    return `<div class="sfHero">
      <button data-s="edit" class="sfEdit" aria-label="${t('修改昵称和头像','Edit name and avatar')}">
        ${face(p)}<span><b dir="auto">${safe(p.name)}</b><small>${t('编辑资料', 'Edit profile')} ›</small></span>
      </button>
      ${stats}
    </div>`
  }
  function nav() {
    const incoming = players.online?.incoming.length || 0
    const sections = [
      ['weight', t('植物大小榜', 'Heaviest')],
      ['album', t('图鉴解锁榜', 'Album')],
      ['bakery', jobName('bakery')],
      ['ranch', jobName('ranch')],
      ['friends', t('好友列表', 'Friends') + (incoming ? ` <mark>${incoming}</mark>` : '')],
    ]
    return `<nav class="sfTabs">${sections.map(([id, text]) =>
      `<button data-s="tab ${id}" aria-pressed="${tab === id}">${text}</button>`).join('')}</nav>`
  }
  function islands(p) {
    return `<div class="sfIslands">${p.album.map((n, r) =>
      `<div class="sfZone${r}"><span>${isleName(r)}</span><b>${n}/36</b>${progress(n, 36)}</div>`).join('')}</div>`
  }
  function mine() {
    if (tab === 'album') {
      return islands(players.me()) + hint(t('每种作物的每个品质只计一次。', 'Each fruit and quality combination counts once.')) +
        btn('album', t('打开图鉴', 'Open album') + ' ›','green')
    }
    return hint(t('我收获过的 10 株最重作物', 'My ten heaviest harvests')) +
      (s.records.map((p, i) => {
        const name = p.n != null && bookState.language === 'en'
          ? (p.mutation != null ? plantMutations.name(p.mutation) + ' ' : '') +
            cropName({ best: { n: p.n, k: p.k, r: p.region || 0 } }) : p.name
        return `<div class="sfRow">
          <span class="sfPlace">${rankIcon(i+1)}</span>${p.n != null ? plotIcon(p.n, p.k, p.region || 0, p.mutation) : ''}
          <span class="sfText"><b>${safe(name)}</b><small>${isleName(p.region || 0)} · ${num(p.v)} ${t('金币', 'coins')}</small></span>
          <b class="sfAmount">${p.w.toFixed(2)} kg</b></div>`
      }).join('') || blank())
  }
  function blank() {
    if (heist()) return `<div class="sfBlank"><b>${t(
      '在小镇 → 大盗 → ' + jobName(tab) + ' 通关即可上榜。',
      'Clear a level in Town → Heist → ' + jobName(tab) + ' to join this board.')}</b></div>`
    return `<div class="sfBlank">${plotIcon(0, 1, 0)}<b>${t('收获第一株作物就能上榜', 'Harvest a crop to enter the board')}</b>
      ${btn('close', t('回田里', 'Back to farm') + ' ›', 'green')}</div>`
  }
  function row(p, rank) {
    const self = players.me().id === p.id
    const book = tab === 'album'
    const detail = heist() ? '' : book ? progress(bookCount(p), 144) : '<small>' + cropName(p) + '</small>'
    const score = heist() ? cleared(p, tab) : book ? `${bookCount(p)}<small> /144</small>` : kg(p)
    return `<button data-s="view ${p.id}" class="sfRow ${self ? 'self' : ''}"><span class="sfPlace">${rankIcon(rank)}</span>
      ${face(p)}<span class="sfText"><span>${playerName(p)}</span>${detail}</span>
      ${tab === 'weight' ? cropIcon(p) : ''}<b class="sfAmount">${score}</b><span class="sfArrow">›</span></button>`
  }
  function leaderboard() {
    const book = tab === 'album', world = scope === 'world'
    const scopes = [
      ['friends', t('好友榜', 'Friends')], ['world', t('全球榜', 'Global')],
    ]
    if (!heist()) scopes.push(['mine', book ? t('四岛进度', 'Islands') : t('个人纪录', 'My top 10')])
    const menu = `<div class="sfScopes">${scopes.map(([id, text]) =>
      `<button data-s="scope ${id}" aria-pressed="${scope === id}">${text}</button>`).join('')}</div>`
    if (scope === 'mine') return menu + mine()
    if (world && !players.member) return menu + hint(t('离线版可以交换名片，参加好友榜。', 'Use scorecards to compare results offline.'))
    if (world && !players.online) return menu + hint(t('正在等待服务器数据。','Waiting for server data.'))
    const { rows, place } = players.scores(tab, world)
    const label = heist() ? t('最高通关关卡', 'Highest level cleared')
      : book ? t('按解锁格数排名，重复收获不累计。','Ranked by unique album entries.')
      : t('每人只取收获过的最重单株。', 'One heaviest harvest per player.')
    return menu + `<div class="sfMeta"><span>${label}</span>
      <b>${t('我的排名', 'My rank')} ${place ? '#' + place : '—'}</b></div>` +
      (rows.length ? rows.map(({ p, rank }) => row(p, rank)).join('') : blank()) +
      (world ? hint(t('全球前 50 名，同成绩并列。','Top 50 worldwide. Ties share a rank.'))
        : `<div class="sfInvite">${badge('pals')}<span>${players.friends().length ?
           t('好友同分并列，名片成绩需重新导入才能更新。','Ties share a rank. Import a new card to update its score.')
           : t('邀请好友来比比成绩！', 'Invite friends to compare scores.')}</span>
           ${btn('tab friends', t('加好友','Add friends'), 'green')}</div>`)
  }
  function contact(p, state) {
    const canHelp = p.springs?.some(site => (site.done | site.pending) !== 3)
    const actions = state === 'incoming'
      ? btn('accept ' + p.id, t('接受','Accept'),'green') + btn('reject ' + p.id, t('拒绝','Decline'))
      : state === 'outgoing' ? btn('cancel ' + p.id, t('撤回','Cancel'))
      : p.springs ? btn('springs ' + p.id, canHelp ? t('协助修复', 'Help restore') : t('泉水', 'Springs'), canHelp ? 'green' : '')
      : '<span class="sfArrow">›</span>'
    return `<div class="sfRow sfContact"><button data-s="view ${p.id}">${face(p)}
      <span class="sfText"><span>${playerName(p)}</span><small>${kg(p)} · ${bookCount(p)}/144</small></span></button>${actions}</div>`
  }
  function friendList() {
    const data = players.online
    const members = players.friends()
    const code = data ? `<div class="sfCode"><span>${t('我的好友码','My code')}</span>
      <b>${data.me.id}</b>${btn('copyid', copyLabel(t('复制','Copy')))}</div>` : ''
    const group = (list, state, title) => list?.length
      ? `<h3 class="sfGroup">${title} · ${list.length}</h3>` + list.map((p) => contact(p, state)).join('') : ''
    const intro = !members.length && !data?.incoming.length && !data?.outgoing.length
      ? `<div class="sfBlank">${badge('pals')}<b>${t('还没有好友', 'No friends yet')}</b>
          ${hint(players.member ? t('搜索昵称或分享好友码。', 'Search by nickname or share your code.') :
            t('把成绩名片发给朋友，互相导入就能一起排名。', 'Exchange scorecards to compare scores.'))}</div>` : ''
    const garden = `<button data-s="garden" class="fvEntry">${plotIcon(5, 4, 0)}
      <span><b>${t('我的庄园与展示柜','My farm & trophy case')}</b>
      <small>${players.sharing() ? t('已开放好友参观','Visits enabled') : t('仅自己可见','Private')}</small></span>›</button>`
    const count = data?.islandInvites || 0
    const fifth = players.member ? `<button data-s="fifth" class="fvEntry fiEntry">
      ${plotIcon(2, 0, 0)}<span><b>${t('第五座岛', 'The Fifth Island')}</b>
      ${count ? `<small>${t('邀请', 'Invitations')} · ${count}</small>` : ''}</span>›</button>` : ''
    const crew = data?.springHelp ? btn('springInbox', t('好友援助', 'Pal help ready') + ' · ' + data.springHelp + ' ›', 'green') : ''
    return crew + fifth + garden + code + `<div class="sfPair">${btn('add',t('＋ 添加好友','+ Add friend'),'green') +
      btn('share', t('分享成绩名片','Share scorecard'))}</div>` +
      group(data?.incoming, 'incoming', t('好友申请','Requests')) +
      group(data?.outgoing, 'outgoing', t('等待对方同意','Sent')) +
      group(members, 'friends', t('我的好友','My friends')) + intro
  }
  function profileEditor() {
    const labels = t(['橘猫','白兔','小鸡','奶牛','小狗','小熊'],['Cat','Bunny','Chick','Cow','Pup','Bear'])
    return `<form id="sfEditForm">
      <label for="sfName">${t('昵称','Name')}</label>
      <input id="sfName" autocomplete="off" maxlength="24" value="${safe(players.profile().name)}">
      ${hint(t('最多 12 个字符。建议使用游戏昵称。', 'Up to 12 characters. Use a nickname.'))}
      <h3>${t('选择头像','Choose your avatar')}</h3><div class="sfAvatars">
      ${labels.map((label,i) =>
        `<button type="button" data-s="avatar ${i}" aria-label="${label}" aria-pressed="${avatar === i}">${face({avatar:i})}</button>`).join('')}</div>
      <button class="sfBtn green">${t('保存资料','Save profile')}</button></form>`
  }
  function addForm() {
    const label = players.member ? t('昵称、好友码或成绩名片', 'Nickname, friend code or scorecard')
      : t('成绩名片', 'Scorecard')
    return `<form id="sfAddForm">
      <label for="sfInput">${label}</label>
      <input id="sfInput" type="search" maxlength="660" spellcheck="false" required
        autocorrect="off" autocomplete="off" value="${safe(query)}">
      <button class="sfBtn green">${players.member ? t('搜索', 'Search') : t('下一步', 'Continue')}</button>
    </form>` + matches.map(p => `
      <button data-s="view ${p.id}" class="sfRow">
        ${face(p)}<span class="sfText"><span>${playerName(p)}</span><small>${p.id}</small></span>
        <span class="sfArrow">›</span>
      </button>`).join('')
  }
  function friendDetails(p, mode) {
    const data = players.online
    const is = (list) => list?.some((other) => other.id === p.id)
    let actions = ''
    if (mode === 'remove') {
      actions = hint(t('确定从好友列表移除这位玩家？','Remove this player from your friends?')) +
        btn('remove',t('确认移除','Remove'),'danger') + btn('back', t('取消','Cancel'))
    } else if (mode === 'import') {
      const exists = is(players.friends())
      actions = btn('import', exists ? t('更新名片','Update card') : t('添加名片好友','Add card friend'), 'green')
    } else if (p.id === players.me().id) {
      actions = btn('garden',t('我的庄园','My farm'),'green') + btn('edit',t('编辑资料','Edit profile')) + btn('share',t('分享成绩名片','Share scorecard'))
    } else if (is(players.friends())) {
      actions = (p.visit ? btn('visit', t('参观庄园','Visit farm'),'green') :
        hint(t('未开放参观','Private farm'))) + btn('confirm', t('移除好友','Remove friend'))
    } else if (is(data?.incoming)) {
      actions = btn('accept ' + p.id, t('接受申请','Accept'), 'green') + btn('reject ' + p.id, t('拒绝','Decline'))
    } else if (is(data?.outgoing)) {
      actions = btn('cancel ' + p.id, t('撤回申请','Cancel request'))
    } else if (!p.time) {
      actions = btn('request ' + p.id, t('发送好友申请','Send request'), 'green')
    }
    const desc = p.time ? t('名片生成于 ','Card dated ') + new Date(p.time).toLocaleString(t('zh-CN','en-GB'))
      : p.id === players.me().id && !data ? t('本机玩家','Local player') : t('好友码 ','Code ') + p.id
    return `<div class="sfPlayer">${face(p)}<div><h3 dir="auto">${safe(p.name)}</h3><small>${desc}</small></div></div>
      ${mode === 'import' && p.visit ? hint(t('内含庄园快照，添加后可参观。','Includes a farm to visit after adding.')) : ''}
      <div class="sfRow">${cropIcon(p)}<span class="sfText"><small>${t('最重单株','Heaviest crop')}</small><b>${cropName(p)}</b></span><b class="sfAmount">${kg(p)}</b></div>
      <div class="sfMeta"><b>${t('图鉴进度','Album progress')}</b><b>${bookCount(p)}/144</b></div>
      ${islands(p)}
      ${p.heist ? `<div class="sfMeta"><b>${jobName('bakery')} ${cleared(p, 'bakery')}</b>
        <b>${jobName('ranch')} ${cleared(p, 'ranch')}</b></div>` : ''}
      <div class="sfActions">${actions}</div>`
  }
  function subPage() {
    switch (page) {
      case 'arrange': return farmVisits.edit(choices)
      case 'visit':
      case 'garden': {
        const self = page === 'garden'
        const p = self ? players.me() : subject
        const summary = `<div class="fvHost">${face(p)}<b dir="auto">${safe(p.name)}</b>
          ${self ? btn('visits',players.sharing() ? t('关闭参观', 'Make private') : t('开放参观', 'Enable visits'), 'refresh' + (players.sharing() ? '' : ' green'))
            : tag(p.time ? t('名片好友','Card friend') : t('好友','Friend'))}</div>`
        const tip = !self ? t('仅供参观，无法改动好友的庄园。','You can look around without changing this farm.')
          : players.sharing() ? t('仅好友及收到新名片的人可参观。已发送的名片仍保留快照。','Only friends and new card recipients see your farm. Sent cards keep their snapshot.')
          : t('仅自己可见。开放后，好友和新名片接收者可看到田地、作物、装扮和展示柜。','Private. Enable visits to share plots, crops, style and trophies with friends and new card recipients.')
        return summary + hint(tip) + farmVisits.display(visiting, region, self)
      }
      case 'add': return addForm()
      case 'edit': return profileEditor()
      case 'view':
      case 'import':
      case 'remove': return friendDetails(subject, page)
      case 'share':
        return `<div class="sfPlayer">${face(players.me())}<div><h3 dir="auto">${safe(players.me().name)}</h3>
          <small>${kg(players.me())} · ${bookCount(players.me())}/144</small></div></div>
          ${hint(t('发送给朋友，让对方在「添加好友」粘贴。名片包含昵称、头像、名片编号、时间和当前成绩。',
            'Ask friends to paste this in Add friend. Cards include your name, portrait, ID, date and scores.'))}
          ${hint(players.sharing() ? t('这张名片含庄园与展示柜快照，发出后无法撤回。','This card includes your farm and trophy case. Sent cards cannot be revoked.')
            : t('当前未分享庄园，可在「我的庄园与展示柜」开放参观。','Enable visits in My farm & trophy case to include your farm.'))}
          <textarea id="sfShare" rows="3" readonly aria-label="${t('我的名片','My card')}">${sharing}</textarea>
          ${btn('copy',copyLabel(t('复制名片','Copy card')),'green')}`
    }
  }
  function title() {
    return ({
      visit: t('参观庄园','Visit farm'), garden: t('我的庄园','My farm'), arrange: t('布置展示柜','Arrange trophies'),
      add: t('添加好友','Add friend'), edit: t('编辑资料','Edit profile'), view: t('庄园名片','Profile'),
      share: t('分享成绩名片','Share scorecard'), import: t('确认名片','Review card'),
      remove: t('移除好友','Remove friend'),
    })[page] || t('庄园排行榜', 'Farm rankings')
  }
  function flash(text) {
    const notice = $('sfMessage')
    if (!notice) return
    notice.textContent = text
    notice.hidden = !text
  }
  function show(keep = false) {
    const top = keep ? $('sfScroll')?.scrollTop : 0
    const body = page ? subPage() : hero() + nav() + (tab === 'friends' ? friendList() : leaderboard())
    panel.innerHTML = `<div class="sfHead">
      ${page ? btn('back','‹','back') : badge('cup')}<h2 id="socialTitle">${title()}</h2>
      ${players.member && !page ? btn('refresh',players.offline ? t('重试','Retry') : t('刷新','Refresh'),'refresh') : ''}
      <button class="sfX" aria-label="${t('关闭','Close')}" data-s="close">×</button></div>
      <p id="sfMessage" role="status" hidden></p>
      <div id="sfScroll">${body}</div>`
    if (page) panel.querySelector('[data-s=back]').setAttribute('aria-label',t('返回','Back'))
    paint(panel)
    if (page === 'garden' || page === 'visit') {
      const p = page === 'garden' ? players.me() : subject
      farmVisits.draw(visiting, region, p.album[region] === 36)
    }
    flash(message || (players.offline && players.member ? t('暂时无法同步，显示本机或上次成绩。','Offline. Showing local or last known scores.') : ''))
    $('sfScroll').scrollTop = top || 0
  }
  function errorText(error) {
    return ({
      storage: t('无法保存资料，请允许浏览器使用本地存储。','Enable browser storage to save your profile.'),
      changed: t('其他页面已更改联网身份，请刷新游戏。','Your session changed. Reload the game.'),
      name: t('请输入 1 到 12 个有效字符。','Use 1 to 12 valid characters.'),
      exists: t('已经是好友或已有待处理的申请。','Already friends or a request is pending.'),
      self: t('不能添加自己。','You can’t add yourself.'),
      card: t('名片格式无效，请复制完整内容。','Invalid scorecard. Copy the entire card.'),
      outdated: t('已经有这张或更新的名片了。','You already have this or a more recent card.'),
      not_found: t('找不到该好友码或申请，请检查后重试。','Code or request not found. Check and retry.'),
      invalid: t('资料或好友码格式无效。','Check the profile or friend code.'),
      limit: t('好友列表已满或操作过于频繁。','Friend limit reached or too many requests.'),
    })[error.message] || t('无法连接排行榜服务。可先交换成绩名片。','Server unavailable. You can still exchange scorecards.')
  }
  async function clipboard(text) {
    const label = panel.querySelector('.sfCopy')
    const manual = t('已选中，请手动复制。','Selected. Please copy manually.')
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      if (!label.isConnected) return
      label.classList.remove('copied')
      if ($('sfShare')) $('sfShare').select()
      else {
        const selection = window.getSelection()
        selection.selectAllChildren(panel.querySelector('.sfCode b'))
      }
      return flash(manual)
    }
    if (!label.isConnected) return
    if ($('sfMessage').textContent === manual) flash('')
    clearTimeout(copyTimer)
    label.classList.add('copied')
    copyTimer = setTimeout(() => label.classList.remove('copied'), 2550)
  }
  function openTab(next) {
    page = ''
    tab = next
    subject = null
    if (next === 'friends' || (heist() && scope === 'mine')) scope = 'friends'
  }
  function change(action, arg) {
    if (action === 'tab') openTab(arg)
    if (action === 'scope') scope = arg
    if (action === 'back') {
      if (page === 'visit') page = 'view'
      else if (page === 'arrange') page = 'garden'
      else if (page === 'view' && matches.length) page = 'add'
      else page = ''
    }
    if (action === 'garden' || action === 'visit') {
      visiting = action === 'garden' ? players.myFarm() : subject?.visit
      if (!farmVisits.valid(visiting)) throw Error('invalid')
      region = action === 'garden' ? s.isle : 0
      page = action
    }
    if (action === 'visitIsland') region = Number(arg)
    if (action === 'arrange') {
      choices = visiting[1].map(([id]) => id)
      page = 'arrange'
    }
    if (action === 'edit') {
      avatar = players.me().avatar
      page = 'edit'
    }
    if (action === 'share') {
      sharing = players.card()
      page = 'share'
    }
    if (action === 'view') {
      subject = [players.me(), ...players.friends(), ...(players.online?.[tab] || []),
        ...(players.online?.incoming || []), ...(players.online?.outgoing || []), ...matches].find((p) => p.id === arg)
      if (subject) page = 'view'
    }
    if (action === 'add') {
      page = 'add'
      query = ''
      matches = []
    }
    if (!page) matches = []
    if (action === 'confirm') page = 'remove'
  }
  async function task(action, arg) {
    if (action === 'visits' || action === 'saveShelf') {
      const share = action === 'visits' ? !players.sharing() : players.sharing()
      const ids = action === 'saveShelf' ? choices : visiting[1].map(([id]) => id)
      players.setVisits(share, ids)
      visiting = players.myFarm()
      page = 'garden'
      if (players.member) {
        try { await players.request('read') }
        catch {
          return share ? t('已在本地保存，联网后同步。','Saved locally. Will sync when connected.')
            : t('服务器尚未收到关闭请求，请恢复联网后刷新。','Server may still allow visits. Refresh once connected.')
        }
      }
      return action === 'saveShelf' ? t('展示柜已更新。','Display updated.') :
        share ? t('已开放好友参观。','Visits enabled.') : t('已关闭好友参观。','Visits disabled.')
    }
    if (action === 'save') {
      players.personalize($('sfName').value.trim(), avatar)
      page = ''
      if (players.member) await players.request('read')
      return t('资料已保存。','Profile saved.')
    }
    if (action === 'check') {
      query = $('sfInput').value.trim()
      const code = query.replace(/\s/g, '')
      if (!players.member || (code.startsWith('WF1.') && code.length > 24)) {
        subject = players.decode(code)
        page = 'import'
        return
      }

      matches = await players.request('search', query)
      if (!matches.length) return t('找不到该玩家，请检查昵称或好友码。', 'No player found. Check the nickname or code.')
      return
    }
    if (action === 'import') {
      players.importCard(subject)
      openTab('friends')
      return t('已保存好友名片。','Scorecard saved.')
    }
    if (action === 'remove') {
      if (subject.time) players.removeCard(subject.id)
      else {
        await players.request('remove', subject.id)
        if (subject.cardId) players.removeCard(subject.cardId)
      }
      page = ''
      return t('已移除好友。','Friend removed.')
    }
    if (action === 'refresh') {
      await players.request('read')
      return t('成绩已更新。','Scores refreshed.')
    }
    if (['request','accept','reject','cancel'].includes(action)) {
      await players.request(action === 'reject' || action === 'cancel' ? 'remove' : action, arg)
      page = ''
      matches = []
      return ({
        request: t('申请已发送。','Request sent.'), accept: t('已成为好友！','You’re friends!'),
        reject: t('已拒绝申请。','Request declined.'), cancel: t('已撤回申请。','Request cancelled.'),
      })[action]
    }
    change(action, arg)
  }
  async function handle(action, arg) {
    if (action === 'close') return panel.close()
    if (action === 'springInbox' || action === 'springs') {
      panel.close()
      if (action === 'springInbox') return springCrew.inbox()
      const pal = players.online?.friends.find(p => p.id === arg)
      if (pal?.springs) springCrew.visit(pal)
      return
    }
    if (action === 'fifth') {
      panel.close()
      return fifthIsland.open()
    }
    if (busy) return
    if (action === 'pickTrophy') {
      const id = Number(arg)
      if (choices.includes(id)) choices = choices.filter((code) => code !== id)
      else if (choices.length === 3) return flash(t('展示柜已满，请先撤下一件。','Remove a trophy to make room.'))
      else choices.push(id)
      flash('')
      $('fvTotal').textContent = choices.length + '/3'
      panel.querySelector(`[data-s="pickTrophy ${id}"]`).setAttribute('aria-pressed', choices.includes(id))
      return
    }
    if (action === 'album') {
      panel.close()
      return openAtlas(s.isle)
    }
    if (action === 'avatar') {
      avatar = Number(arg)
      for (const el of panel.querySelectorAll('.sfAvatars button'))
        el.setAttribute('aria-pressed', el.dataset.s === 'avatar ' + arg)
      return
    }
    if (action === 'copy') return clipboard(sharing)
    if (action === 'copyid') return clipboard(players.online.me.id)
    const ticket = ++revision
    const oldPage = page
    panel.setAttribute('aria-busy', 'true')
    busy = true
    try {
      message = await task(action, arg) || ''
      if (panel.open && ticket === revision) show()
    } catch (e) {
      message = errorText(e)
      if (ticket !== revision) return
      if (page !== oldPage) show()
      else flash(message)
    } finally {
      busy = false
      panel.removeAttribute('aria-busy')
    }
  }
  async function update() {
    if (!players.member || busy || staleBook || document.hidden) return
    const ticket = revision
    const before = players.online, wasOffline = players.offline
    try { await players.request('read') } catch {}
    if (ticket !== revision || !panel.open || page || busy) return
    if (players.offline !== wasOffline || JSON.stringify(before) !== JSON.stringify(players.online)) {
      message = ''
      show(true)
    }
  }
  function launch(next) {
    revision++
    openTab(next)
    scope = players.member && next !== 'friends' ? 'world' : 'friends'
    matches = []
    message = ''
    show()
    panel.showModal()
    if (players.member) update()
  }
  panel.addEventListener('close', () => {
    revision++
    panel.replaceChildren()
    sharing = ''
    subject = null
    visiting = null
  })
  panel.addEventListener('click', (event) => {
    const control = event.target.closest('button[data-s]')
    if (control) handle(...control.dataset.s.split(' '))
  })
  panel.addEventListener('submit', (event) => {
    event.preventDefault()
    handle(event.target.id === 'sfEditForm' ? 'save' : 'check')
  })
  $('rank').onclick = () => launch('weight')
  $('friends').onclick = () => launch('friends')
  paint($('farmTray'))
  // Check for requests and payouts without fetching four boards in the background.
  if (players.member) {
    setInterval(() => {
      if (panel.open && !page) update()
    }, 10000)
    setInterval(() => {
      if (!panel.open && !document.hidden && !staleBook && !farmCheckout.waiting()) players.request('status').catch(() => {})
    }, 30000)
  }
})()
