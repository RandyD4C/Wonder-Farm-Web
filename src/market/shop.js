const market = (() => {
  // Pixel art shared by the shop cards, the live preview and the island.
  function storefront(g, t) {
    const box = (x, y, w, h, v) => rect(g, x, y, w, h, v),
      ink = '#492c38',
      wood = '#914a34',
      cream = '#fff9d5',
      aqua = '#4be1fa'
    g.clearRect(0, 0, 56, 42)
    box(8, 15, 40, 24, ink)
    box(10, 16, 36, 21, wood)
    box(12, 19, 32, 17, '#f9b451')
    box(14, 19, 28, 15, ink)
    box(15, 19, 26, 14, '#376479')
    box(16, 24, 24, 8, '#5597a1')
    box(6, 32, 44, 6, ink)
    box(8, 33, 40, 3, '#ffa840')
    box(8, 33, 40, 1, '#fffaad')
    for (let i = 0; i < 3; i++) {
      let x = 14 + i * 11,
        y = 30 - (i === 1 ? 3 : 1)
      oval(g, x + 3, y, 4, 3, ink)
      oval(g, x + 3, y, 3, 2, ['#f75342', aqua, '#ffd93c'][i])
      box(x + 1, y - 2, 2, 2, cream)
    }
    box(11, 3, 34, 3, ink)
    box(12, 4, 32, 2, '#ffa358')
    for (let y = 0; y < 10; y++) {
      let x = 10 - Math.floor(y * 0.66),
        w = 56 - x * 2
      box(x - 2, 6 + y, w + 4, 1, ink)
      for (let i = 0; i < 7; i++)
        box(
          x + Math.floor((w * i) / 7),
          6 + y,
          Math.ceil(w / 7),
          1,
          i % 2 ? (y > 6 ? '#ffe8ab' : cream) : y > 6 ? '#dc4143' : '#fa5f4b',
        )
    }
    for (let i = 0; i < 7; i++) {
      let x = 4 + i * 7
      box(x - 1, 16, 8, 5, ink)
      box(x, 21, 6, 1, ink)
      box(x, 16, 6, 3, i % 2 ? '#f8bf66' : '#ad3543')
      box(x + 1, 19, 4, 1, i % 2 ? '#ebad5e' : '#ba3642')
      box(x, 15, 6, 1, i % 2 ? cream : '#ff9882')
    }
    for (let i = 0; i < 2; i++)
      shine(g, 4 + 47 * i, 7 + 17 * i, Math.max(0, round(sin(t * 4 + i * 3) * 2 + 1)), cream)
  }
  function blossom(g, x, y, z = 1) {
    g.save()
    g.translate(round(x), round(y))
    g.scale(z, z)
    for (let i = 0; i < 5; i++) {
      let u = round(7 * sin(i * PI * 0.4)),
        v = round(-7 * cos(i * PI * 0.4))
      oval(g, u, v, 6, 6, '#9e3751')
      oval(g, u, v - 1, 5, 5, '#ff9fbd')
      oval(g, u, v - 2, 4, 3, '#ffdaee')
      rect(g, u - 2, v - 5, 3, 2, '#fff5e7')
    }
    oval(g, 0, 0, 5, 5, '#f35686')
    oval(g, 0, -1, 3, 3, '#ffa545')
    oval(g, -1, -2, 2, 2, '#fff49c')
    for (let i = 0; i < 5; i++) rect(g, 5 * sin(i * PI * 0.4), -5 * cos(i * PI * 0.4), 2, 2, '#ffe07c')
    g.restore()
  }
  function lantern(g, x, y, z, t) {
    g.save()
    g.translate(round(x), round(y))
    g.scale(z, z)
    const p = (x, y, w, h, col) => rect(g, x, y, w, h, col),
      line = '#702839'
    p(-1, 9, 2, 10, line)
    p(-2 + sin(t * 4), 15, 4, 6, '#ec503e')
    p(-2 + sin(t * 4), 15, 4, 2, '#ffcc45')
    for (let y of [-14, 10]) {
      p(-6, y, 12, 5, line)
      p(-4, y + 1, 8, 3, '#d4782e')
      p(-4, y + 1, 6, 1, '#ffec72')
    }
    oval(g, 0, 0, 13, 11, line)
    oval(g, 0, 0, 12, 10, '#d73842')
    oval(g, 0, -1, 10, 9, '#ff7034')
    oval(g, 0, -2, 7, 8, '#ffd449')
    oval(g, 0, -3, 4, 7, '#fff19c')
    p(-4, -5, 7, 6, '#fff6b8')
    for (let k of [-1, 1]) for (let y = -9; y < 10; y++) p(k * round(6.5 - y * y * 0.043), y, 1, 1, '#ed5827')
    p(-9, -7, 3, 2, '#fff7af')
    p(-10, -4, 2, 3, '#ffebb5')
    p(-5, 9, 10, 1, '#ff9b2f')
    g.restore()
  }
  function moth(g, x, y, z, t) {
    g.save()
    g.translate(round(x), round(y))
    let flap = 0.33 + 0.67 * Math.abs(cos(t * 4.8))
    g.scale(z, z)
    for (let side of [1, -1]) {
      g.save()
      g.scale(side * flap, 1)
      let dot = (x, y, w, h, col) => rect(g, x, y, w, h, col)
      for (let i = -14; i <= 11; i++) {
        let end = i > 1 ? 14 - abs(i - 6) * 1.2 : 18 - (i + 8) ** 2 * 0.11
        let start = i < -4 ? (-i - 4) * 0.93 : i > 6 ? (i - 6) * 1.4 : 0
        dot(start, i, end - start, 1, '#39336a')
        if (i > -13 && i < 10 && i !== 1 && end - start > 5)
          dot(start + 1, i, end - start - 3, 1, i < 0 ? '#2986e6' : '#9661f0')
      }
      dot(12, -10, 3, 3, '#ffe9f9')
      dot(7, -6, 6, 4, '#42eeff')
      dot(4, -4, 4, 3, '#9ffafd')
      dot(6, 4, 4, 3, '#ffbafa')
      dot(4, 6, 3, 2, '#fff0dc')
      dot(2, -6, 1, 3, '#292847')
      dot(3, -8, 2, 2, '#292847')
      g.restore()
    }
    oval(g, 0, 0, 2, 7, '#422e58')
    rect(g, -1, -3, 2, 6, '#ffcd51')
    g.restore()
  }
  function comet(g, x, y, z) {
    g.save()
    g.translate(round(x), round(y))
    g.scale(z, z)
    for (let j = 0; j < 25; j++) {
      let v = round(-j * 0.85)
      rect(g, j, v, 2, 5, '#6465e3')
      rect(g, j, v - 2, 2, 3, '#65ebff')
      rect(g, j, v - 4, 2, 2, '#fff5ab')
    }
    for (let [a, b] of [
      [0, '#553772'],
      [2, '#f2952d'],
      [4, '#ffdd3f'],
    ]) {
      for (let i = -11 + a; i <= 9 - a; i++) {
        let w =
          i <= -4 ? (i + 12 - a) * 0.52 : i < 3 ? 12 - (i + 4) * 0.94 - a : 5 + (i - 3) * 0.43 - a * 0.45
        rect(g, -w, i, 2 * round(w) + 1, 1, b)
        if (i >= 6 - a * 0.3) {
          let r = i - 6 + a * 0.3
          rect(g, -r, i, round(r) * 2 + 1, 1, '#553772')
        }
      }
    }
    rect(g, -3, -4, 5, 6, '#fff596')
    rect(g, -1, -6, 2, 10, '#fffed6')
    rect(g, -5, -2, 9, 2, '#fffef7')
    g.restore()
  }
  function itemPicture(g, id, t) {
    // 72 × 56, pixel aligned.
    const lift = round(2 * sin(t * 2.8))
    if (goods[id].slot === 'pet') {
      oval(g, 36, 50, 15 - lift, 3, '#60416130')
      g.save()
      g.translate(12, 5 + lift)
      cloudPet(g, t, id)
      g.restore()
    } else if (id === 'sakura') {
      for (let i = 0; i < 41; i++) {
        let x = 11 + i,
          y = 42 - i * 0.56 + 3 * sin(i * 0.14)
        rect(g, x, y, 4, 4, '#81344b')
        rect(g, x, y, 3, 2, '#c46161')
      }
      blossom(g, 50, 16 + lift, 0.79)
      blossom(g, 19, 37 + lift, 0.62)
      blossom(g, 34, 27 + lift, 1.28)
      for (let i = 0; i < 3; i++) {
        let x = 14 + i * 20 + sin(t + i) * 4,
          y = mod(t * 12 + i * 23, 45) + 5
        rect(g, x, y, 5, 3, '#f85a91')
        rect(g, x + 2, y - 1, 3, 2, '#fff0f4')
      }
    } else if (id === 'glow') {
      lantern(g, 53, 16 - lift, 0.59, t)
      lantern(g, 15, 33 - lift, 0.45, t)
      lantern(g, 32, 24 + lift, 1.25, t)
    } else if (id === 'blue') {
      moth(g, 51, 15 + lift, 0.58, t * 0.67 + 3)
      moth(g, 29, 33 + lift, 1.25, t * 0.65)
    } else if (id === 'star') {
      comet(g, 28 - 2 * lift, 35 + lift, 1.26)
      shine(g, 51, 36, 4, '#ffef88')
      shine(g, 16, 14, 3, '#fbeaff')
    }
    for (let j = 0; j < 3; j++)
      shine(g, 9 + j * 26, 11 + (j % 2) * 30, Math.max(0, round(1.4 * sin(4 * t + j) + 1)), '#fffde6')
  }
  function scenery(t, id) {
    // A tint behind the island leaves real weather and game clocks untouched.
    let tone = {
      star: ['#242363cf', '#735cd35c'],
      glow: ['#4d2c76ae', '#ff834958'],
      sakura: ['#ffaabe68', '#ffb29624'],
      blue: ['#288ec368', '#00ffff13'],
    }[id]
    if (!tone) return
    bg.save()
    let grad = bg.createLinearGradient(0, 0, 0, W.height)
    grad.addColorStop(0, tone[0])
    grad.addColorStop(0.65, tone[1])
    grad.addColorStop(1, '#fff0d000')
    bg.fillStyle = grad
    bg.fillRect(0, 0, W.width, W.height)
    bg.restore()
    if (id === 'sakura') {
      for (let i = 0; i < 72; i++) {
        let a = mod(t * (0.065 + (i % 4) * 0.009) + i * 0.382, 1),
          x = mod(387 * i + 28 * sin(t + i) + a * 65, 500) - 10,
          y = a * 402 - 12
        if (i % 17 === 0) {
          blossom(c, x, y, 0.4)
          continue
        }
        let h = round(1 + abs(cos(t * 3 + i)) * 2)
        rect(c, x, y, 4, h, '#ef5c93')
        rect(c, x + 1, y - 1, 4, h, '#ffb8d8')
        rect(c, x + 2, y - 2, 2, 1, '#fff5f7')
      }
    } else if (id === 'glow') {
      for (let i = 0; i < 14; i++) {
        let q = mod(t * (0.033 + (i % 4) * 0.004) + i * 0.243, 1),
          x = mod(i * 217, 436) + 20 + 14 * cos(t * 0.6 + i),
          y = 390 - q * 418
        if (x > 110 && x < 364 && y > 108 && y < 307) continue
        c.save()
        c.globalAlpha = Math.min(1, q * 7, (1 - q) * 9)
        if (x > 110 && x < 364) c.globalAlpha *= Math.min(1, abs(y - (y > 307 ? 307 : 108)) / 35)
        let k = 0.4 + 0.1 * (i % 5)
        oval(c, x, y, round(k * 21), round(k * 20), '#fff4a93b')
        lantern(c, x, y, k, t + i)
        c.restore()
      }
    } else if (id === 'star') {
      for (let i = 0; i < 47; i++) {
        let x = 17 + mod(i * 653, 442),
          y = 8 + mod(i * 59, 110)
        shine(c, x, y, round(1.55 + sin(t * 3 + i) * 1.5), i % 2 ? '#fffab8' : '#c4ffff')
      }
      for (let j = 0; j < 4; j++) {
        let u = mod(t * 0.31 + j * 0.257, 1),
          x = 547 - 145 * j - u * 280,
          y = -40 + u * 231
        c.save()
        c.globalAlpha = Math.min(1, u * 7, (1 - u) * 6)
        comet(c, x, y, j % 2 ? 0.38 : 0.72)
        c.restore()
      }
    } else if (id === 'blue') {
      for (let i = 0; i < 13; i++) {
        let x = 240 + sin(t * 0.48 + i * 0.93) * 192,
          y = 176 + cos(t * 0.65 + i * 0.55) * 108 + sin(t * 2 + i) * 13
        for (let j = 1; j < 4; j++) shine(c, x - j * 6 * cos(t * 0.48 + i * 0.93), y + j * 2, 1, '#bbffff')
        moth(c, x, y, 0.23 + (i % 3) * 0.097, t + i * 0.3)
      }
    }
  }
  function companion(t, id) {
    const x = round(311 + 48 * sin(t * 0.62)),
      y = round(59 + cos(t * 1.9) * 6 + sin(t * 0.43) * 7)
    c.save()
    c.translate(x, y)
    for (let i = 0; i < 4; i++)
      shine(
        c,
        round(25 * cos(t * 0.83 + i * 1.7)),
        round(17 * sin(t * 0.87 + i * 1.7)),
        1 + round(sin(3 * t + i)),
        '#fffbbf',
      )
    oval(c, 0, 19, 23, 5, '#637ba766')
    oval(c, 0, 17, 22, 5, '#d0f8ff')
    for (let [a, b, r] of [
      [-16, 14, 7],
      [-7, 13, 10],
      [6, 13, 11],
      [16, 15, 7],
    ])
      oval(c, a, b, r, 5, '#fffbee')
    c.translate(-24, -26)
    cloudPet(c, t, id)
    c.restore()
  }

  const goods = outfits
  const packs = gemPacks
  const sections = { shop: '精选装扮', owned: '我的装扮', topup: '模拟充值', ledger: '收支明细' }
  const online = Boolean(globalThis.farmCloud)
  const checkout = globalThis.farmCloud?.checkout
  const sandbox = checkout && checkout.sandbox !== false
  const showPack = pack => !online || farmCheckout.methodsFor(pack.id).length > 0
  if (!packs.some(showPack)) delete sections.topup
  function topupTitle() {
    if (!online) return sections.topup
    return sandbox ? labelOf('测试充值', 'Test top-up') : labelOf('充值', 'Top up')
  }
  const wallet = (s.market ??= { gems: 0, owned: [], wear: { pet: '', fx: '' }, records: [] })
  const mall = $('mall'),
    trade = $('trade'),
    door = $('marketDoor')
  let tab = 'shop',
    preview = '',
    returnItem = '',
    pending = -1,
    lastIcons = -1e5,
    lastDoor = -1e5
  const has = (id) => wallet.owned.includes(id)
  const using = (id) => wallet.wear[goods[id].slot] === id
  const label = (id) => (goods[id].slot === 'pet' ? '云朵伙伴' : '场景特效')
  const gem = '<canvas class="mallGem" width="94" height="62" aria-hidden="true"></canvas>'
  const product = (id) => `<canvas data-good="${id}" width="72" height="56" aria-hidden="true"></canvas>`
  const diamonds = (tier) => `<canvas data-pack="${tier}" width="94" height="62" aria-hidden="true"></canvas>`
  const cross = (action, label) => `<button class="mallX" aria-label="${label}" data-m="${action}">×</button>`
  function updateDoor() {
    const gems = globalThis.farmCloud?.wallet.gems ?? wallet.gems
    const value = gems >= 100000 ? Math.floor(gems / 1000) / 10 + '万' : num(gems)
    $('doorAmount').textContent = value
    door.title = '云朵商城 · ' + num(gems) + ' 钻石'
    if (online && mall.open) {
      const balance = mall.querySelector('.mallWallet')
      balance?.setAttribute('aria-label', balanceLabel(gems))
    }
  }
  function draw(t) {
    const eventPet = preview && goods[preview].slot === 'pet' ? '' : farmClub.worn('pet')
    const pet = preview && goods[preview].slot === 'pet' ? preview : wallet.wear.pet
    const fx = preview && goods[preview].slot === 'fx' ? preview : wallet.wear.fx
    const bells = farmClub.worn('decor')
    if (!pet && !fx && !eventPet && !bells) return
    c.save()
    c.imageSmoothingEnabled = false
    if (inTown) {
      c.scale(2, 2)
      c.translate(0, townMidY() - 190)
    }
    if (fx) scenery(t, fx)
    if (bells && !inTown && !grazing) {
      for (let j = 0; j < 2; j++) {
        for (let k = 0; k <= 86; k++) {
          const x = j ? 475 - k : 5 + k
          const y = 145 + k * 0.65 + sin(k * PI / 86) * 12
          rect(c, x, y, 2, 2, '#604376')
          if (k % 21 === 0) {
            lantern(c, x, y + 10, .34, t + j + k)
            shine(c, x + 6, y + 8, round(1.4 + sin(t * 3 + k)), '#fff6ae')
          }
        }
      }
    }
    if (eventPet) {
      const x = 319 + 42 * sin(t * .62), y = 54 + 6 * cos(t * 1.9)
      oval(c, x, 81, 18, 4, '#4d3d682f')
      for (let j = 0; j < 4; j++)
        shine(c, x + 27 * cos(t + j * 1.57), y + 21 * sin(t + j * 1.57), 1 + round(sin(t * 3 + j)), '#fff6ad')
      drawClubSprite(c, eventPet, x, y, t, 1)
    } else if (pet) companion(t, pet)
    c.restore()
  }
  function art(el, t) {
    for (let cv of el.querySelectorAll('canvas:not(#liveLook):not([data-club-art])')) {
      const g = cv.getContext('2d')
      g.imageSmoothingEnabled = false
      g.clearRect(0, 0, cv.width, cv.height)
      if (cv.dataset.good) itemPicture(g, cv.dataset.good, t)
      else if (cv.dataset.hero) marketArt(g, t, cv.dataset.hero)
      else if (cv.dataset.stall) storefront(g, t)
      else diamondArt(g, t, Number(cv.dataset.pack || 0))
    }
  }
  function paint(t, ms) {
    if (ms - lastDoor >= 180) {
      lastDoor = ms
      storefront($('stallIcon').getContext('2d'), t)
      const g = $('doorGem').getContext('2d')
      g.clearRect(0, 0, 94, 62)
      diamondArt(g, t, 0)
    }
    if (!mall.open) return
    if (ms - lastIcons > (reduce ? 145 : 75)) {
      lastIcons = ms
      art(trade.open ? trade : mall, t)
    }
    if (preview && trade.open) {
      let cv = $('liveLook')
      if (cv) {
        let g = cv.getContext('2d')
        g.imageSmoothingEnabled = false
        g.drawImage(W, 0, 0, cv.width, cv.height)
        const width = round(Math.min(cv.width, (cv.height * 24) / 19))
        drawScenePreview(g, round((cv.width - width) / 2), 0, width, cv.height)
      }
    }
  }
  function log(delta, type, i) {
    recordGems(wallet, delta, type, i)
    updateDoor()
    save()
  }
  function hero() {
    const first = !has('chick'),
      recharge = tab === 'topup',
      collection = tab === 'owned'
    let caption = first ? '首充送金冠小鸡' : '金冠小鸡已领取'
    let sub = first ? '首次模拟充值，任意档都送。' : '伙伴和特效可同时使用。'
    let button = first ? '去模拟充值' : '查看伙伴',
      act = first ? 'page:topup' : 'item:chick'
    let icon = 'chick'
    if (collection) {
      caption = '已收藏 ' + wallet.owned.length + ' / ' + Object.keys(goods).length + ' 款'
      sub = '每类可选一款，随时更换。'
      button = '逛逛商城'
      act = 'page:shop'
      icon = wallet.wear.pet || 'cat'
    }
    if (recharge) {
      caption = topupTitle()
      sub = first ? '首充任意档位，赠金冠小鸡。' : labelOf('钻石仅限游戏内使用。', 'Gems are for this game only.')
    }
    const warning = sandbox ? labelOf('不会真实扣款', 'No real charges') : '仅供体验 · 不会真实扣款'
    const notice = !online || sandbox ? `<b class="noPay">${warning}</b>` : ''
    return `<div class="mallHero ${tab}"><div class="heroCopy"><h3>${caption}</h3>
  <p>${sub}</p>${recharge ? notice : `<button class="mallButton gold" data-m="${act}">${button} <i>›</i></button>`}</div>
  <div class="heroPet">${product(icon)}</div>
  <canvas class="heroArt" width="194" height="84" data-hero="${tab}" aria-hidden="true"></canvas></div>`
  }
  function card(id) {
    const { name, cost, color } = goods[id]
    let state = using(id) ? '使用中' : has(id) ? '已拥有' : ''
    return `<button class="mallCard ${state ? 'collected' : ''}" data-m="item:${id}" aria-label="查看${name}，${state || cost + ' 钻石'}">
 <span class="mallFrame ${color}">${product(id)}</span>
 <span class="cardInfo"><small>${label(id)}</small><strong>${name}</strong>
 <span class="price ${using(id) ? 'worn' : ''}">${state || gem + num(cost)}</span></span></button>`
  }
  function packCard({ price, base, gift, name }, i) {
    const cost = online ? 'RM ' + price.toFixed(2) : '模拟 RM ' + price
    const description = online
      ? labelOf(`${cost}，获得 ${base + gift} 钻石`, `${cost} for ${base + gift} gems`)
      : `模拟充值 RM ${price}，获得 ${base + gift} 钻石`

    return `<button class="packCard pack${i}" data-m="pack:${i}" aria-label="${description}">
 <strong>${name}</strong>${diamonds(i + 1)}
 <span class="packSum">${num(base + gift)} <small>钻石</small></span>
 <small>${gift ? base + ' ＋ 赠 ' + gift : '基础档'}</small>
 <span class="mallButton mint">${cost}</span></button>`
  }
  function emptyList(history) {
    if (online && history) return '<div class="emptyShop">暂无收支记录</div>'
    return `<div class="emptyShop">${history ? diamonds(1) : product('panda')}<div><b>${history ? '暂无收支记录' : '还没有收藏的装扮'}</b>
 <p>${history ? '模拟充值和购买会记录在这里。' : '选一款喜欢的装扮，先上岛试一试。'}</p></div>
 <button class="mallButton mint" data-m="page:${history ? 'topup' : 'shop'}">${history ? '模拟充值' : '去挑选'}</button></div>`
  }
  function ledger() {
    const rows = wallet.records
      .map(record => {
        const { at, type, i, delta, balance, currency } = record
        if (type === 'sandbox' || type === 'purchase') return farmCheckout.ledger(record, diamonds(1))
        if (type.startsWith('club-')) return clubPanel.ledger(at, type, delta, balance)
        const incoming = type === 'topup' || type === 'first'
        const earned = type === 'daily' || type === 'quest' || type === 'pasture'
        let name = earned
          ? type === 'daily'
            ? '七日签到'
            : type === 'pasture' ? labelOf('牧场伙伴回礼', 'Ranch pal gift') : '新手任务'
          : incoming
            ? '模拟充值 ' + (currency === 'RM' ? 'RM ' : '¥') + packs[i].price + (type === 'first' ? ' · 赠金冠小鸡' : '')
            : '购买 · ' + goods[i].name
        let stamp = new Date(at).toLocaleString('zh-CN', {
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
        return `<div class="ledgerRow">${earned ? diamonds(1) : incoming ? diamonds(i + 1) : product(i)}
   <div><strong>${name}</strong><small>${stamp}</small></div>
   <div class="${incoming || earned ? 'income' : 'outgo'}"><b>${delta > 0 ? '+' : ''}${num(delta)} 钻石</b><small>余额 ${num(balance)}</small></div></div>`
      })
      .join('')
    return `<div class="ledgerTitle">
      <span data-intl-ignore>${labelOf('当前余额', 'Balance')} <b>${walletBalance('gems')} ${labelOf('钻石', 'gems')}</b></span>
      <small>仅记录最近 80 笔</small></div>${rows || emptyList(true)}`
  }
  function contents() {
    if (tab === 'ledger') return ledger()
    if (tab === 'topup') {
      if (checkout?.onHold) {
        const message = labelOf('订单审核中，已暂停新购买。', 'New purchases are paused while a payment is under review.')
        return `<p class="cbCopy" data-intl-ignore>${message}</p>` + clubPanel.promos()
      }
      const cards = packs.map((pack, i) => showPack(pack) ? packCard(pack, i) : '').join('')
      return hero() + clubPanel.promos() + `<div class="packGrid">${cards}</div>`
    }
    const items = tab === 'shop' ? Object.keys(goods).filter((id) => goods[id].cost) : wallet.owned
    return (
      (tab === 'shop' ? clubPanel.promos() : hero() + clubPanel.wardrobeLink()) +
      (items.length ? `<div class="mallGrid">${items.map(card).join('')}</div>` : emptyList(false))
    )
  }
  function balanceLabel(gems) {
    const balance = labelOf('余额 ' + num(gems) + ' 钻石', 'Balance ' + num(gems) + ' gems')
    return sections.topup ? balance + ' · ' + topupTitle() : balance
  }

  function walletButton() {
    const target = sections.topup ? 'topup' : 'ledger'
    const amount = online ? cloudFarm.wallet.gems : wallet.gems
    return `<button class="mallWallet" data-m="page:${target}" aria-label="${balanceLabel(amount)}">
      ${gem}<b>${walletBalance('gems')}</b>${sections.topup ? '<i>+</i>' : ''}</button>`
  }

  function footer() {
    if (tab === 'topup' || tab === 'ledger') return online ? '' : '本地模拟 · 不连接支付平台'
    return tab === 'owned' ? '点击装扮即可使用或卸下' : '点击商品预览 · 三个场景通用'
  }

  function page(dest, keep = false) {
    const pos = keep ? $('mallScroll')?.scrollTop || 0 : 0
    tab = !sections.topup && dest === 'topup' ? 'shop' : dest
    if (!keep) returnItem = ''
    const tabs = Object.entries(sections)
      .map(([id, title]) => `<button data-m="page:${id}" aria-pressed="${id === tab}">${id === 'topup' ? topupTitle() : title}</button>`)
      .join('')
    mall.innerHTML = `<div class="mallHead"><canvas data-stall="1" width="56" height="42" aria-hidden="true"></canvas><h2 id="mallName">云朵商城</h2>
  ${walletButton()}
  ${cross('close', '关闭商城')}</div>
  <nav class="mallTabs" aria-label="商城分类">${tabs}</nav>
  <div id="mallScroll">${online ? purchaseCareUI.link() : ''}${contents()}</div>
  <div class="mallFoot">${returnItem ? `<button data-m="item:${returnItem}">‹ 返回${goods[returnItem].name}</button>` : ''}${footer()}</div>`
    art(mall, sceneClock(performance.now()))
    clubPanel.paint(performance.now(), true)
    if (!mall.open) mall.showModal()
    $('mallScroll').scrollTop = pos
    if (!trade.open) mall.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
  }
  function openTrade(title, body, focus = 'back') {
    trade.innerHTML = `<div class="tradeHead"><h2 id="tradeName">${title}</h2>${cross('back', '关闭详情')}</div>${body}`
    art(trade, sceneClock(performance.now()))
    if (!trade.open) trade.showModal()
    trade.scrollTop = 0
    trade.querySelector('[data-m="' + focus + '"]')?.focus({ preventScroll: true })
  }
  function back() {
    preview = ''
    pending = -1
    if (trade.open) trade.close()
    trade.replaceChildren()
  }
  function exitShop() {
    back()
    mall.close()
  }
  function detail(id) {
    preview = id
    pending = -1
    const item = goods[id],
      enough = wallet.gems >= item.cost,
      mine = has(id),
      worn = using(id),
      current = wallet.wear[item.slot]
    let info = mine
      ? worn
        ? '已使用，可免费卸下。'
        : current
          ? '使用后会替换' + goods[current].name + '。'
          : '已拥有，可在三个场景中使用。'
      : '余额 ' +
        num(wallet.gems) +
        ' 钻石' +
        (enough
          ? '　·　购买后剩 ' + num(wallet.gems - item.cost)
          : '　·　还差 ' + num(item.cost - wallet.gems) + ' 钻石')
    let cta = mine ? (worn ? '卸下装扮' : '使用装扮') : '购买并使用'
    if (!mine && !enough) {
      cta = online ? (sections.topup ? topupTitle() : labelOf('钻石不足', 'Not enough gems')) : '去模拟充值'
    }
    const action = mine ? 'wear' : enough ? 'buy' : 'fund'
    openTrade(
      '装扮预览',
      `<div class="tradePreview"><canvas width="600" height="354" id="liveLook"></canvas>
 <span>${inTown ? '云海小镇' : grazing ? '云朵牧场' : '种植园'} · 实景预览</span></div>
 <div class="tradeProduct"><span class="mallFrame ${item.color}">${product(id)}</span><div><h3>${item.name} <small>${label(id)}</small></h3><p>${item.desc}</p></div></div>
 <div class="tradeMath">${mine ? '' : `<b>${gem}${item.cost}</b>`}${info}</div>
 <div class="tradeActions"><button class="mallButton" data-m="back">返回</button><button class="mallButton mint" data-m="${action}" ${!sections.topup && action === 'fund' ? 'disabled' : ''}>${cta}</button></div>`,
    )
  }
  async function purchase(buy) {
    if (staleBook || olderJournal()) return note(labelOf('存档已更新，请刷新。', 'Reload to sync your save.'))
    const id = preview
    if (!id || !trade.open) return
    let item = goods[id]
    if (buy) {
      if (has(id) || !item.cost || wallet.gems < item.cost) return
      globalThis.farmCloud?.record('outfit', id)
      wallet.owned.push(id)
    } else if (!has(id)) return
    const equip = buy || !using(id)
    wallet.wear[item.slot] = equip ? id : ''
    if (equip && item.slot === 'pet') delete farmClub.state.wear.pet
    bookState.revision++
    if (buy) log(-item.cost, 'buy', id)
    else save()

    if (buy && online) {
      if (!canStore) return
      try {
        await cloudFarm.flush()
      } catch {
        back()
        page(tab, true)
        return
      }

      if (!trade.open || preview !== id) return
    }

    returnItem = ''
    preview = ''
    page(tab === 'topup' ? 'owned' : tab, true)
    chime([659, 784, 988, 1318])
    openTrade(
      buy ? '购买成功' : equip ? '装扮已更新' : '已卸下装扮',
      `<div class="prize">
 <div class="halo">${product(id)}</div><h3>${item.name}</h3>
 <p>${buy ? '已使用 · 剩余 ' + num(wallet.gems) + ' 钻石' : equip ? '已在种植园、牧场和小镇使用。' : '随时可以在「我的装扮」中重新使用。'}</p></div>
 <div class="tradeActions"><button class="mallButton" data-m="back">继续逛逛</button><button class="mallButton mint" data-m="exit">返回游戏</button></div>`,
    )
  }
  function askPack(i) {
    if (checkout) return farmCheckout.open(packs[i].id)
    if (online) return
    const { base, gift, price, name } = packs[i]
    pending = i
    preview = ''
    const total = base + gift
    openTrade(
      '确认模拟充值',
      `<div class="packAsk">
 ${diamonds(i + 1)}<h3>${name} · RM ${price}</h3>
 <p>获得 <b>${total} 钻石</b>${gift ? '（含赠送 ' + gift + '）' : ''}</p>
 <p>余额　${num(wallet.gems)} → ${num(wallet.gems + total)} 钻石</p>
 ${has('chick') ? '' : `<div class="packBonus">${product('chick')}首次模拟充值赠送金冠小鸡</div>`}
 <strong>仅在本地模拟，不会发起支付或扣款。</strong></div>
 <div class="tradeActions"><button class="mallButton" data-m="back">取消</button><button class="mallButton mint" data-m="confirm">确认模拟充值</button></div>`,
    )
  }
  function completePack() {
    if (online) return
    if (staleBook || olderJournal()) return note(labelOf('存档已更新，请刷新。', 'Reload to sync your save.'))
    if (!trade.open || pending < 0) return
    const i = pending,
      { base, gift } = packs[i],
      first = !has('chick'),
      total = base + gift
    pending = -1
    if (first) wallet.owned.push('chick')
    bookState.revision++
    log(total, first ? 'first' : 'topup', i)
    page('topup', true)
    chime([523, 659, 784, 1047, 1319, 1568])
    const next = returnItem || 'chick'
    openTrade(
      '模拟充值成功',
      `<div class="prize">
 <div class="halo">${diamonds(i + 1)}</div><h3>+${total} 钻石</h3>
 <p>余额 ${num(wallet.gems)} 钻石 · 没有实际扣款</p>
 ${first ? `<div class="packBonus">${product('chick')}首充礼「金冠小鸡」已放入我的装扮</div>` : ''}</div>
 <div class="tradeActions"><button class="mallButton" data-m="back">完成</button>
 <button class="mallButton mint" data-m="${returnItem || first ? 'item:' + next : 'shop'}">${returnItem ? '返回' + goods[next].name : first ? '看看金冠小鸡' : '去逛商城'}</button></div>`,
    )
  }
  function handle(event) {
    let b = event.target.closest('button[data-m]')
    if (!b || b.disabled || !event.currentTarget.contains(b)) return
    const [action, value] = b.dataset.m.split(':')
    switch (action) {
      case 'care':
        purchaseCareUI.open()
        break
      case 'club':
        exitShop()
        clubPanel.open(value, tab)
        break
      case 'page':
        page(value)
        break
      case 'item':
        detail(value)
        break
      case 'pack':
        askPack(+value)
        break
      case 'fund':
        returnItem = preview
        back()
        page('topup', true)
        break
      case 'confirm':
        completePack()
        break
      case 'buy':
        purchase(true)
        break
      case 'wear':
        purchase(false)
        break
      case 'shop':
        back()
        page('shop')
        break
      case 'back':
        back()
        break
      case 'exit':
      case 'close':
        exitShop()
        break
    }
  }
  door.onclick = () => page('shop')
  mall.addEventListener('click', handle)
  trade.addEventListener('click', handle)
  trade.addEventListener('cancel', (ev) => {
    ev.preventDefault()
    back()
  })
  mall.addEventListener('cancel', (ev) => {
    ev.preventDefault()
    exitShop()
  })
  function landing() {
    if (location.hash !== '#shop' && location.hash !== '#topup') return
    if (trade.open) back()
    if ($('modal').open) closeModal()
    page(location.hash === '#shop' ? 'shop' : 'topup')
    try {
      history.replaceState(null, '', '#farm')
    } catch {}
  }
  window.addEventListener('hashchange', landing)

  updateDoor()
  return { landing, draw, paint, page, updateDoor, earn: (amount, type) => log(amount, type, 0), drawGem: diamondArt }
})()
