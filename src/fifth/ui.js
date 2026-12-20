const fifthUI = (() => {
  const names = {
    island: ['第五座岛', 'The Fifth Island'],
    members: ['岛友', 'Island pals'],
    chest: ['共享仓库', 'Shared chest'],
    fields: ['农田', 'Fields'],
    plots: ['共享农田', 'Shared fields'],
    build: ['建造', 'Build'],
    lots: ['村庄地块', 'Village lots'],
    decor: ['布置', 'Decor'],
    together: ['一起玩', 'Together'],
    adventures: ['冒险', 'Adventures'],
    ferry: ['渡船', 'Ferry'],
    village: ['村庄', 'Village'],
    album: ['家庭相册', 'Family album'],
    photo: ['合影', 'Group photo'],
    activity: ['我的角色', 'My character'],
    gift: ['礼物', 'Gift'],
    pumpkin: ['南瓜', 'Pumpkin'],
    berry: ['草莓', 'Berry'],
    wheat: ['小麦', 'Wheat'],
    milk: ['牛奶', 'Milk'],
    melon: ['西瓜', 'Melon'],
    timber: ['木材', 'Timber'],
    snowPear: ['雪梨', 'Snow Pear'],
    iceLotus: ['冰晶莲', 'Ice Lotus'],
    lanternFruit: ['灯笼果', 'Lantern Fruit'],
    moonPeach: ['紫月桃', 'Moon Peach'],
    galaxyLily: ['银河花', 'Galaxy Lily'],
    starfruit: ['星蜜果', 'Starfruit'],
    pumpkinBakery: ['南瓜面包房', 'Pumpkin Bakery'],
    berryBakery: ['草莓面包房', 'Berry Bakery'],
    pumpkinCreamery: ['南瓜冰淇淋屋', 'Pumpkin Creamery'],
    berryCreamery: ['草莓冰淇淋屋', 'Berry Creamery'],
    spa: ['雪花温泉', 'Snowflake Spa'],
    cafe: ['月光咖啡馆', 'Moonlight Café'],
    observatory: ['星光天文台', 'Stargazing Observatory'],
    path: ['小径', 'Path'],
    fence: ['木栅栏', 'Fence'],
    flowers: ['花丛', 'Flowers'],
    frostbloom: ['霜莓花', 'Frostbloom'],
    cowHedge: ['奶牛绿篱', 'Cow hedge'],
    fishKite: ['鲤鱼旗', 'Fish kite'],
    cherry: ['樱花树', 'Cherry tree'],
    lamp: ['路灯', 'Lamp'],
    bench: ['长椅', 'Bench'],
    erase: ['收起', 'Store'],
    fish: ['钓鱼', 'Fishing'],
    guitar: ['弹吉他', 'Guitar'],
    bake: ['烘焙', 'Baking'],
    sleep: ['睡觉', 'Napping'],
    chestnut: ['栗子', 'Chestnut'],
    luna: ['露娜', 'Luna'],
    pip: ['皮皮', 'Pip'],
    spring: ['春日野餐', 'Blossom Picnic'],
    summer: ['夏日烟花', 'Summer Fireworks'],
    autumn: ['丰收盛宴', 'Harvest Feast'],
    winter: ['冬日礼物', 'Winter Wishes'],
    festival: ['季节庆典', 'Festival'],
    kitchen: ['厨房派对', 'Kitchen Party'],
    fishing: ['传说钓场', 'Legendary Fishing'],
    herd: ['牛仔大作战', 'Cowboy Chaos'],
    sky: ['空中快递', 'Sky Delivery'],
    ocean: ['远洋探险', 'Ocean Expedition'],
    heist: ['庄园大盗', 'The Great Farm Heist'],
    ufo: ['飞碟入侵', 'UFO Invasion'],
    bakery: ['面包房大盗', 'Bakery Heist'],
    ranch: ['牧场大盗', 'Ranch Heist'],
  }
  const t = labelOf
  const name = key => t(...names[key])
  const safe = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
  const icon = key => `<canvas data-fi-icon="${key}" width="64" height="64" aria-hidden="true"></canvas>`
  const face = p => icon('avatar' + p.avatar)
  const nickname = p => `<bdi>${safe(p?.name || t('前岛友', 'Former pal'))}</bdi>`
  const button = (action, text, style = '', disabled = false) =>
    `<button type="button" data-fi="${action}" class="fiBtn ${style}"${disabled ? ' disabled' : ''}>${text}</button>`
  const tile = (action, sprite, label, sub = '', selected = false, disabled = false) =>
    button(action, icon(sprite) + `<b>${label}</b>` + (sub ? `<small>${sub}</small>` : ''),
      'fiTile' + (selected ? ' fiOn' : ''), disabled)
  const grid = items => `<div class="fiGrid">${items.join('')}</div>`
  const line = (art, label, action, sub = '') =>
    `<div class="fiLine">${art}<span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span>${action}</div>`
  const hint = text => `<p class="fiHint">${text}</p>`
  const timeLeft = ms => Math.max(0, Math.ceil(ms / 1000)) + t('秒', 's')
  const date = at => new Date(at).toLocaleDateString(t('zh-CN', 'en'), { dateStyle: 'medium' })

  function paint(root) {
    for (const canvas of root.querySelectorAll('[data-fi-icon]')) {
      const id = canvas.dataset.fiIcon
      const g = canvas.getContext('2d')
      if (id.startsWith('avatar')) drawFarmBadge(g, 'avatar', Number(id.slice(6)))
      else if (id === 'pals' || id === 'cup') drawFarmBadge(g, id)
      else if (['spade', 'book', 'medal', 'water', 'pollen', 'bell', 'chest', 'logo', 'cloud'].includes(id)) {
        g.scale(2, 2)
        ghIcon(g, id)
      } else if (id === 'timber') {
        const { box, ball } = portPaint(g)
        for (const [x, y] of [[24, 14], [36, 28], [13, 33]]) {
          box(x, y, 17, 18, '#5d3033')
          box(x, y + 2, 18, 13, '#a9542c')
          box(x, y + 4, 18, 3, '#e09139')
          ball(x, y + 8, 9, 9, '#5d3033')
          ball(x, y + 8, 7, 7, '#ffc070')
          ball(x, y + 8, 4, 4, '#a9542c')
          ball(x, y + 8, 2, 2, '#ffe894')
        }
      } else fifthScene.icon(g, id)
    }
  }

  return { name, safe, icon, face, nickname, button, tile, grid, line, hint, timeLeft, date, paint }
})()
