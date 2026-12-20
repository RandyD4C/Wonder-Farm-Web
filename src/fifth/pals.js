const fifthPals = (() => {
  const { name, icon, face, nickname, button, tile, grid, line, hint } = fifthUI
  const t = labelOf

  function lobby(data) {
    const invites = data.invites.map(p => line(face(p), nickname(p),
      button('decline ' + p.id, t('婉拒', 'Decline')) +
      button('accept ' + p.id, t('加入', 'Join'), 'fiMain'),
      t('邀请你上岛', 'Invited you to join')))
    return `<section class="fiLobby">
      <canvas id="fiPreview" width="640" height="416" aria-hidden="true"></canvas>
      <div>
        ${invites.join('')}
        ${invites.length ? hint(t('只能加入一座岛。加入或创建后，其他邀请将失效。',
          'Joining or creating one island closes your other invitations.')) : ''}
        ${button('create', t('创建私人岛屿', 'Create private island'), 'fiMain fiWide')}
        ${hint(t('与最多三位好友共建村庄，仓库独立于自己的农场。',
          'Share a village and a separate chest with up to three pals.'))}
        <div class="fiActions">${button('pals', t('添加好友', 'Add friend'))}
          ${button('refresh', t('刷新邀请', 'Refresh invites'))}</div>
      </div>
    </section>`
  }

  function crew(data, online) {
    const { island, me, friends, invited } = data
    const { owner, members, game } = island
    const people = members.map(p => {
      const gifts = game.gifts.filter(g => g.from === p.id && g.to === me)
      const label = p.id === me ? t('我的角色', 'My character') :
        gifts.length ? t('拆礼物', 'Open gift') : t('查看', 'View')
      const status = online.includes(p.id) ? t('在线', 'Here now') : name(game.away[p.id])
      return line(face(p), nickname(p), button('open player ' + p.id, label, gifts.length ? 'fiMain' : ''),
        (owner === p.id ? t('岛主 · ', 'Owner · ') : '') + status)
    })

    let invitations = ''
    if (owner === me && members.length < 4) {
      const options = friends.filter(p => !members.some(member => member.id === p.id))
      invitations = `<h3>${t('邀请好友', 'Invite pals')}</h3>` + options.map(p => {
        const send = invited.includes(p.id) ? button('revoke ' + p.id, t('撤回邀请', 'Revoke invite')) :
          button('invite ' + p.id, t('邀请', 'Invite'), 'fiMain')
        return line(face(p), nickname(p), send)
      }).join('') + button('pals', t('＋ 添加好友', '+ Add friend'), 'fiWide')
    }

    return people.join('') + invitations + `<div class="fiActions fiGap">
      ${button('refresh', t('刷新', 'Refresh'))}
      ${button('open leave', t('退出共建', 'End membership'), 'fiLink')}
    </div>`
  }

  function player(data, code, online) {
    const { island, me } = data
    const { members, game, owner } = island
    const pal = members.find(p => p.id === code)
    if (!pal) return hint(t('这位朋友已离开岛屿。', 'This pal has left the island.'))
    if (me === code) {
      const faces = t(['挥手', '爱心', '大笑', '欢呼', '惊讶', '困了'],
        ['Wave', 'Love', 'Laugh', 'Cheer', 'Wow', 'Sleepy'])
      return `<div class="fiEmotes">${faces.map((label, i) =>
        button('emote ' + i, icon('emote' + i) + label)).join('')}</div>
        <h3>${t('离岛时做什么？', 'While I’m away')}</h3>
        <div class="fiActions">${fifthCatalog.activities.map(id =>
          button('away ' + id, icon(id) + name(id), game.away[me] === id ? 'fiOn' : '')).join('')}</div>`
    }

    const gift = game.gifts.find(g => g.from === pal.id && g.to === me)
    const sent = game.gifts.some(g => g.from === me && g.to === pal.id)
    const actions = sent ? t('已送出礼物', 'Gift sent') :
      button('open gift ' + code, t('送礼物', 'Send gift'), 'fiMain')
    const receive = gift ? line(icon(gift.item), name(gift.item),
      button('openGift ' + code + ' ' + gift.at, t('拆礼物', 'Open gift'), 'fiMain')) : ''
    const kick = owner === me ? button('open kick ' + code, t('移出岛屿', 'Remove from island'), 'fiLink') : ''
    const join = online.includes(code) ? '' : button('join ' + code, icon(game.away[code]) + t('一起坐坐', 'Sit together'))

    return line(face(pal), nickname(pal), actions) + receive +
      `<div class="fiActions fiGap">${join}${button('open photo', t('一起合影', 'Take a photo'))}${kick}</div>`
  }

  function view(page, id, data, online) {
    if (!data) return button('refresh', t('重试', 'Retry'))
    if (!data.island) return lobby(data)
    const { me, island } = data
    const { members, game, owner } = island

    if (page === 'members') return crew(data, online)
    if (page === 'player') return player(data, id, online)
    if (page === 'gift') {
      return hint(t('从共享仓库包装一件礼物。拆开后物品放回仓库，另得一份木材。',
        'Wrap a shared item. Opening it returns the item plus one timber.')) +
        grid(fifthCatalog.gifts.map(item =>
          tile('gift ' + id + ' ' + item, item, name(item), '×' + game.chest[item], false, !game.chest[item])))
    }

    const kick = page === 'kick'
    const pal = members.find(p => p.id === id)
    let question = t('退出共建后，需要岛主重新邀请才能加入。', 'End your membership? You’ll need a new invitation to return.')
    if (kick) question = t('将这位好友移出岛屿？', 'Remove this pal from the island?')
    else if (members.length === 1) {
      question = t('你是岛上最后一位成员。离开将永久删除岛屿和家庭相册。',
        'You’re the last member. Leaving permanently deletes this island and its family album.')
    } else if (owner === me) {
      question = nickname(members[1]) + t(' 将成为新岛主，待处理的邀请将被撤回。你需要新邀请才能再次加入。',
        ' will become owner. Pending invitations will close. You’ll need a new invitation to return.')
    }

    return (kick && pal ? line(face(pal), nickname(pal), '') : '') +
      hint(question) + `<div class="fiActions">
        ${button('back', t('取消', 'Cancel'))}
        ${kick ? button('kick ' + id, t('移出', 'Remove'), 'fiDanger', !pal) :
          button('leave ' + (members.length === 1 ? 'last' : 'group'),
            members.length === 1 ? t('删除岛屿', 'Delete island') : t('退出共建', 'End membership'), 'fiDanger')}
      </div>`
  }

  return { view }
})()
