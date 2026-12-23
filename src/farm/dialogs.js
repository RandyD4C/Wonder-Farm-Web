function fields() {
  modal(
    '田块管理 · ' + fieldsIn().length + '/16',
    '<p>选择田块查看，成熟作物可以一直留在岛上。</p>' +
      fieldsIn()
        .map((i, j) => {
          let p = s.plots[i]
          return (
            '<article class="row"><div class="flex">' +
            (p ? plotIcon(p.n, Math.max(0, p.kind), p.region, p.mutation ?? p.infusion) : '<canvas data-icon="spade"></canvas>') +
            (j + 1) +
            '　' +
            (p
              ? p.g === 1
                ? nameOf(p)
                : plantMutations.name(p.infusion, false) + speciesName(p.n, p.region) + ' ' + Math.floor(p.g * 100) + '%'
              : '空地') +
            '</div><button class="secondary" onclick="locate(' +
            i +
            ')">' +
            (p?.g === 1 ? '查看收获' : '选中') +
            '</button></article>'
          )
        })
        .join(''),
  )
}
$('fields').onclick = fields
function locate(i) {
  enterFields(isleOf(i), i)
  closeModal()
  ui()
  note('已选中第 ' + fieldNumber(i) + ' 块田。')
}
function mix() {
  modal(
    '' + speciesName(5) + ' · 杂交育种',
    '<div class="flex">' +
      plotIcon(5) +
      '收获两种不同作物后，用各自的花粉培育一颗杂交种子。</div>' +
      crops
        .map(
          (v, i) =>
            '<label><input type="checkbox" value="' +
            i +
            '" ' +
            (s.mat[i] ? '' : 'disabled') +
            '>' +
            plotIcon(i) +
            speciesName(i) +
            '花粉 × ' +
            s.mat[i] +
            '</label>',
        )
        .join('') +
      '<p id="hint"></p><button class="mainbtn" onclick="breed()">培育' +
      speciesName(5) +
      '</button>',
  )
}
$('mix').onclick = mix
function breed() {
  let ids = Array.from($('body').querySelectorAll('input:checked'), (e) => +e.value)
  if (ids.length !== 2) return ($('hint').textContent = '请选择两种花粉。')
  globalThis.farmCloud?.record('breed', ...ids)
  ids.forEach((i) => s.mat[i]--)
  s.bag[5]++
  closeModal()
  pickSeed(5)
  refresh()
  chime([659, 988, 1174])
  note(speciesName(5) + '种子已放进种子袋。')
}
$('book').onclick = () => openAtlas(s.isle)
$('climate').onclick = () =>
  modal(
    '群岛天气预报',
    '每 45 秒换一次天气。春雨可以让作物生长速度翻倍。' +
      Array.from({ length: 5 }, (_, i) => {
        let w = weather(gameTime() + 45000 * i)
        return (
          '<article class="row">' +
          (i ? i * 45 - (Math.floor((gameTime() - s.start) / 1000) % 45) + ' 秒后' : '现在') +
          '<b>' +
          sky[w] +
          '</b><span>' +
          ['自然生长', '生长翻倍', '雷电属性', '冰晶属性', '月光属性', '星空机会'][w] +
          ' · ' + plantMutations.name(w, false) +
          '</span></article>'
        )
      }).join(''),
  )
$('help').onclick = () =>
  modal(
    '风铃岛手册',
    '<article data-intl-ignore><b>' + labelOf('连划', 'Sweep') + '</b><br>' +
      labelOf(
        '划过田块，松手后操作打勾的田块。出售时会跳过带锁的作物，退出连划后可以单独出售。播种使用选中的库存种子，原种补种会按每块田上次收获的品种播种。种子袋会显示本岛缺少的数量。',
        'Drag across plots and release to act on the checkmarks. Sell skips locked crops. Leave Sweep to sell one individually. Plant uses the selected seed from your bag. Replant uses each plot’s last harvest. The bag shows how many seeds the island still needs.',
      ) + '</article>' +
    '<article data-intl-ignore><b>' + isleName(s.isle) + ' · ' + labelOf('岛屿合约', 'Island contracts') + '</b><br>' +
      islandTrait(s.isle) + labelOf(
        '。打开群岛地图或云港订单，按产地交付鲜果。交付后更换合约。集齐 64 块田，完成环岛远航可永久提升各岛加成。',
        '. Open Contracts on the island map or in Sky Port. Store fruit from the named island. Each delivery reveals a new order. At 64 plots, Grand Tours permanently improve island bonuses.',
      ) + '</article>' +
    (s.land === 64 ? '<article data-intl-ignore><b>' + labelOf('环岛远航', 'Grand Tour') + '</b><br>' +
      labelOf('完成四次远航后，可在合约中花金币分期建造岛屿工程。解锁月牙飞船后，每座岛轮流举办节庆。完成三单即可在各岛摆放该岛的节庆灯。',
        'After four tours, spend coins on island projects in Contracts. Once you earn Moonship, each island takes a turn hosting a festival. Complete three shipments to place its lantern anywhere.') +
      '</article>' : '') +
    '<article data-intl-ignore><b>' + labelOf('批量出售', 'Bulk sell') + '</b><br>' +
      labelOf('在云港仓库批量出售时默认只选普通货品。本次出售可预留食谱或合约原料，确认前可逐件修改。',
        'Storage selects ordinary goods first. Reserve ingredients for recipes and contracts, then review the items and total. Reservations apply to this sale only.') + '</article>' +
    '<article data-intl-ignore><b>' + labelOf('庄园等级', 'Farm level') + '</b><br>' +
      labelOf('点击左上角的等级徽章，查看经验来源、领取等级奖励或分配技能点。每升一级获得 1 点，四岛共享，换季保留。',
        'Tap the level badge at the top left to see XP sources, collect rewards and spend skill points. Each level grants one point. Progress spans all islands and seasons.') + '</article>' +
    '<article data-intl-ignore><b>' + labelOf('冒险奖励', 'Adventure rewards') + '</b><br>' +
      labelOf(`首次通关可获 ${adventureLoot.firstXP} 庄园经验和一粒杂交种子。每天前 ${adventureLoot.limit} 次重复通关各得 ${adventureLoot.repeatXP} 经验和补给，所有冒险共享。练习和观看回放不计。`,
        `First clears give ${adventureLoot.firstXP} farm XP and a hybrid seed. The first ${adventureLoot.limit} rematch wins each day across all adventures give ${adventureLoot.repeatXP} XP and supplies each. Practice and watching replays do not count.`) +
      (s.land === 64 ? labelOf(` 远航和节庆订单只差最后一件加工品时，可用交付券替代。每天最多 ${adventureLoot.passLimit} 张，午夜失效。`,
        ` For tours and festivals, a delivery pass can cover the last missing crafted item. Earn up to ${adventureLoot.passLimit} daily. They expire at midnight.`) : '') + '</article>' +
    '<article><b>' + labelOf('终极变异图鉴', 'Ultimate album') + '</b><br>' +
      labelOf(
        '点「图鉴」里的「终极图鉴」，选岛屿和作物，就能查看品质与变异的 36 种组合。收获时出售或入库都能点亮格子，买来的果实不计入。每格分别记录最重和最高价值。',
        'In Album → Ultimate, choose an island and fruit to see its 36 quality and mutation combinations. Selling or storing a harvest counts. Purchases do not. Each entry keeps your best weight and value separately.',
      ) + '</article>' +
    '<article><b>变异温室</b><br>' +
      labelOf(
        '自然变异基础概率为 8%，浇水后为 16%，研究技能可提高概率。变异种类取决于成熟时的天气。点「变异」可用同类花粉锁定一种变异，首次免花粉。变异与品质、天气属性可以叠加。收获同种作物的六种变异，获得一粒杂交种子。',
        'The base mutation chance is 8%, or 16% if watered. Research increases it. The weather at ripening sets the type. In the Lab, use matching pollen to guarantee a mutation. The first treatment is free. Mutations stack with quality and weather traits. Collect all six on one fruit for a hybrid seed.',
      ) + '</article>' +
    '<article><b>云海群岛</b><br>点击岛名查看四座岛的开岛条件。每岛 16 块田，各岛同时生长，浇水与许愿只作用于当前岛。各岛同一格的种子和花粉通用，果实可代替原岛同类原料。点图鉴格子查看定向培育配方。</article><article><b>经营你的岛</b><br>开垦后会自动选中新田。选好种子，点「播种」优先使用库存。没有库存时，点「买种并播种」只买一粒并立即种下。想先囤种，点种子袋下方的「买入 1 粒」。两种买法共用半价次数。</article><article><b>照顾田地</b><br>选中田块可浇水或收获。成熟后不会枯萎。点击「田块」可以选中被挡住的作物。</article><article><b>云港商行</b><br>选择成熟作物，点击「收进仓库」保留货物，仍能获得花粉、图鉴与风铃能量。点击白兔热气球打开商行。交付或加工会优先消耗同类中价值最低的货物。用邮票解锁装饰和永久加成。熬酱时可挑战精准关火，离线也能自然出锅。</article><article><b>天气与品质</b><br>每 45 秒换天气，每 90 秒切换昼夜与商店特价。以下概率适用于风铃岛自然生长。新岛的黄金和星空要在图鉴中首次培育，解锁前随机到该品质会转为彩虹。定向培育时许愿只催熟，不改品质。特殊天气中每株生长中的作物每阶段有 32% 机会附加属性，每种加价 50%。流星雨中成熟还会额外判定 6% 星空品质。</article><article>售价由基础售价、重量、品质、天气属性和变异决定。巨型的重量是普通的 4 倍。<br>' +
      labelOf('估值不超过 1,000 时等额出售。超过后，估值每翻 8 倍，售价翻 2 倍。', 'Crops pay their full value up to 1,000 coins. Above that, an eightfold increase in raw value doubles the payout.') +
      '<br>' + kinds.map((k, i) => k + '　' + [65, 20, 10, 4, 0.9, 0.1][i] + '%　×' + mult[i]).join('<br>') +
      '</article><article><b>风铃许愿</b><br>每次收获获得 1 份牧场饲料，风铃充能一格，最多五格。许愿能让选中的幼苗立刻成熟，获得水晶 43%、彩虹 42%、黄金 12% 或星空 3% 品质。</article><article>离开后仍按实际时间生长。点击存档管理可导出副本。</article><button class="secondary" onclick="rescue()">领取救济种子</button>',
  )
function rescue() {
  if (canRescue()) {
    globalThis.farmCloud?.record('rescue')
    s.bag[0]++
    seed = 0
    if (!owned(selected)) selected = free()
    refresh()
    note(
      labelOf(
        '已领取' + speciesName(0) + '种子，点「播种」即可种下。',
        'Free seed received. Tap Plant to grow it.',
      ),
    )
  } else note('没有作物、种子且金币不足 25 时可领取。')
  closeModal()
}
