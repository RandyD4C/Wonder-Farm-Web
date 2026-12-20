const fifthAlbum = (() => {
  const { button, name, date, safe, nickname, icon, hint, line } = fifthUI
  const { buildings, residents, festivals, dishes, shoals, seasonAt } = fifthCatalog
  const t = labelOf

  function find(game, key) {
    if (key === 'record') return game.record
    return game.album.find(entry => entry.event === key) ||
      game.photos.find(photo => key === photo.at + '-' + photo.by)
  }

  function caption(entry) {
    const { event, crop, recipe, fish, weight } = entry
    if (!event) return name('photo')
    if (event === 'record') return `${name(crop)} · ${(weight / 100).toFixed(2)} kg · ${entry.name}`
    if (event === 'harvest') return t('第一次收获', 'First harvest') + ' · ' + name(crop)
    if (event === 'gift') return t('第一份礼物', 'First gift') + ' · ' + name(entry.item)
    if (event === 'caught') return t('五只小鸡全被抓啦！', 'All five chickens caught!')
    if (event === 'kitchen') return t('第一次聚餐', 'First supper') + ' · ' + t(...dishes[recipe])
    if (fish != null) return t(...shoals[fish].name) + ' · ' + weight.toFixed(2) + ' kg'
    if (residents[event]) return name(event) + t('搬进村庄了', ' moved in')
    return name(event)
  }

  function sticker(entry) {
    if (entry.fish != null) return 'fishing'
    if (['bakery', 'ranch', 'caught'].includes(entry.event)) return 'heist'
    if (festivals[entry.event]) return 'festival'
    return entry.crop || entry.item || entry.event
  }

  function list({ game }) {
    const memories = game.album.slice().reverse()
    if (game.record) memories.unshift(game.record)
    const cards = game.photos.map(photo => {
      const key = photo.at + '-' + photo.by
      const image = `<canvas width="320" height="208" data-snap="${key}" aria-hidden="true"></canvas>`
      return button('open memory ' + key, image + date(photo.at), 'fiSnapshot')
    })
    const take = button('open photo', icon('photo') + t('拍合影', 'Take photo'), 'fiMain')
    return `<div class="fiPartyTitle">
      <b>${t('合影', 'Group photos')} · ${cards.length}/12</b>${take}
      </div><div class="fiSnaps">${cards.join('')}</div>
      <h3>${t('岛屿回忆', 'Island memories')}</h3>` +
      memories.map(entry => line(icon(sticker(entry)), safe(caption(entry)),
        button('open memory ' + entry.event, t('查看', 'View')), date(entry.at))).join('') +
      (memories.length ? '' : hint(t('收获第一株作物，留下第一张纪念照。',
        'Harvest a crop for your first island memory.')))
  }

  function view(page, id, api) {
    const { game, me, members } = api
    if (page === 'album') return list(api)
    const fresh = page === 'photo'
    const entry = find(game, id)
    if (!fresh && !entry) return hint(t('这张照片已被移除。', 'This photo was removed.'))

    const people = fresh ? members : entry.people
    const group = people.map(nickname).join(' · ')
    const title = fresh ? name('photo') : caption(entry)
    const print = `<canvas id="fiPrint" width="640" height="474" aria-label="${safe(title)}"></canvas>
      <div class="fiGroup">${group}</div>`
    if (fresh) {
      const full = game.photos.length >= 12
      const message = full ? hint(t('相册已满，请先移除一张合影。', 'Remove a group photo to make room.')) : ''
      return print + message + button('snap', t('保存到家庭相册', 'Save to family album'), 'fiMain fiWide', full)
    }

    if (page === 'discard') {
      return print + hint(t('从所有岛友的相册中永久移除这张合影？',
        'Permanently remove this group photo for everyone?')) +
        `<div class="fiActions">${button('keep ' + id, t('取消', 'Cancel'))}
        ${button('removePhoto ' + id, t('移除', 'Remove'), 'fiDanger')}</div>`
    }
    const canRemove = entry.by && (entry.by === me || members[0].id === me)
    return `${print}<div class="fiActions">
      ${button('download', t('下载图片', 'Download PNG'), 'fiMain')}
      ${canRemove ? button('discard ' + id, t('移除', 'Remove'), 'fiLink') : ''}</div>`
  }

  function draw(g, entry, api) {
    const now = entry?.at || gameTime()
    const season = seasonAt(now).season
    const members = entry ? entry.people.map((p, id) => ({ ...p, id })) : api.members
    const game = entry ? {
      plots: entry.plots,
      lots: entry.lots.map(key => {
        if (!key) return null
        return buildings[key] ? { building: key, crop: buildings[key][0] } : { crop: key }
      }),
      decor: entry.decor,
      villagers: entry.villagers,
    } : api.game
    const night = entry ? entry.night : game.starsUntil > now || Math.floor((now - game.started) / 90000) % 2 === 1
    fifthScene.draw(g, {
      game, members, now, season, night, weather: 0, presence: [], photo: true, celebrating: true,
      tidekeeper: entry ? entry.tidekeeper : !!game.adventures.ocean?.best,
    }, 1)
  }

  function paint(root, page, id, api) {
    if (page === 'album') {
      for (const canvas of root.querySelectorAll('[data-snap]')) {
        const g = canvas.getContext('2d')
        g.scale(0.5, 0.5)
        draw(g, find(api.game, canvas.dataset.snap), api)
      }
      return
    }
    const canvas = root.querySelector('#fiPrint')
    if (!canvas) return
    const g = canvas.getContext('2d')
    const entry = find(api.game, id)
    const title = entry ? caption(entry) : name('photo')
    const when = date(entry?.at || gameTime())
    const festival = entry && festivals[entry.event]
    g.fillStyle = '#ffefc5'
    g.fillRect(0, 0, 640, 474)
    if (festival) {
      const scene = document.createElement('canvas')
      scene.width = 480
      scene.height = 170
      const state = { season: entry.event, count: 3, finished: true, members: entry.people }
      fifthFestivalArt.draw(scene.getContext('2d'), state, 2)
      g.imageSmoothingEnabled = false
      g.drawImage(scene, 0, 0, 640, 227)
      g.fillStyle = '#ffdf97'
      g.fillRect(0, 227, 640, 4)
      // drawFarmBadge clears its canvas. Keep the postcard intact between guests.
      const face = document.createElement('canvas')
      face.width = face.height = 32
      for (const [i, person] of entry.people.entries()) {
        const x = (i + 0.5) * 640 / entry.people.length
        drawFarmBadge(face.getContext('2d'), 'avatar', person.avatar)
        g.drawImage(face, x - 48, 252, 96, 96)
        g.textAlign = 'center'
        g.fillStyle = '#553133'
        g.font = 'bold 19px sans-serif'
        g.fillText(person.name, x, 384, 142)
      }
    } else draw(g, entry, api)

    g.fillStyle = '#542e32'
    g.textAlign = 'left'
    g.font = 'bold 23px sans-serif'
    g.fillText(title, 17, 452, 415)
    g.fillStyle = '#865338'
    g.textAlign = 'right'
    g.font = 'bold 18px sans-serif'
    g.fillText(when, 623, 452, 169)
  }

  function download() {
    $('fiPrint').toBlob(blob => {
      if (!blob) return
      const link = document.createElement('a')
      link.download = 'Wonder-Farm-' + Date.now() + '.png'
      link.href = URL.createObjectURL(blob)
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    })
  }

  async function handle(api, action, key) {
    if (action === 'download') return download()
    if (action === 'discard') return api.replace('discard', key)
    if (action === 'keep') return api.replace('memory', key)
    if (action === 'snap' && await api.send({ type: 'photo' })) {
      const photo = api.game.photos.find(entry => entry.by === api.me)
      if (photo) api.replace('memory', photo.at + '-' + photo.by)
      chime([784, 1047])
    }
    if (action === 'removePhoto') {
      const photo = find(api.game, key)
      if (photo && await api.send({ type: 'removePhoto', at: photo.at, by: photo.by })) api.back()
    }
  }

  return { view, paint, handle }
})()
