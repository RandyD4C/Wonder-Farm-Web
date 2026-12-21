window.wonderReports = (() => {
  const $ = id => document.getElementById(id)
  const { products, stamp, category, csv, calculate } = revenueReport
  const demo = (['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname) || location.protocol === 'file:') &&
    new URLSearchParams(location.search).get('demo') === '1'
  const modes = { demo: '演示数据', sandbox: '沙箱数据', live: '正式账本' }
  const periods = { '7': '近 7 天', '30': '近 30 天', '1': '今天', yesterday: '昨天' }
  const destinations = {
    overview: ['营收总览', 'grid'], orders: ['充值订单', 'receipt'], products: ['商品销售', 'box'],
    subscriptions: ['月卡订阅', 'crown'], players: ['付费玩家', 'users'], reviews: ['退款与争议', 'shield'],
    billing: ['充值设置', 'sliders'],
  }
  const states = { paid: '已收款', flagged: '有复核记录', pending: '确认中', open: '待支付', cancelled: '已取消',
    declined: '已拒绝', review: '待复核', ineligible: '不符合条件', season_ending: '赛季结束',
    valid: '生效中', expired: '已到期', waiting: '待生效', active: '自动续费', stopped: '已停续费', past_due: '续费逾期' }
  const colors = { gems: '#269970', member: '#f4b74c', pass: '#8e84dc', gift: '#e88b83' }
  const groups = { gems: '钻石礼包', member: '庄园月卡', pass: '丰收季通行证', gift: '首充礼包' }
  const paths = {
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    receipt:'M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21ZM9 8h6M9 12h5',
    box:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
    crown:'M3 6l5 4 4-7 4 7 5-4-2 11H5ZM6 21h12',
    users:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM16 3.5a4 4 0 0 1 0 7.5m1 3.5a5 5 0 0 1 5 5V21',
    shield:'M12 2 3.5 5v6c0 6 5.5 9 8.5 11 3-2 8.5-5 8.5-11V5ZM12 8v4m0 4v.1',
    wallet:'M20 9V6H5a2 2 0 1 1 0-4h12v4M3 4v14a2 2 0 0 0 2 2h15v-4m1-6h-5a3 3 0 0 0 0 6h5zM17 13h.1',
    calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 11h18',
    refresh:'M20 10a8.3 8.3 0 1 0-2 8M20 4v6h-6',
    download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    down:'m6 9 6 6 6-6', right:'m9 6 6 6-6 6', left:'m15 6-6 6 6 6',
    arrow:'M4 12h16m-6-6 6 6-6 6', up:'M5 17 18 4M7 4h11v11', drop:'M5 6 18 19M7 19h11V8',
    info:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0ZM12 11v5m0-9v.1',
    search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5 5',
    exit:'M9 4H4v16h5m1-8h11m-5-5 5 5-5 5',
    close:'m6 6 12 12M6 18 18 6', menu:'M3 6h18M3 12h18M3 18h18',
    copy:'M9 8h11v13H9zM5 16H3V3h11v2',
    sliders:'M3 7h4m5 0h9M3 17h9m5 0h4M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M12 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  }
  function icon(name, size = 18) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
  }
  function paint(root) {
    root.querySelectorAll('[data-art]').forEach(canvas => farmArt.paint(canvas, canvas.dataset.art))
  }
  function art(kind) {
    return `<canvas aria-hidden="true" data-art="${kind}"></canvas>`
  }
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch])
  const amount = sen => (sen / 100).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const money = sen => sen == null ? '未提供' : 'RM ' + amount(sen)
  const channel = value => ({ paypal: 'PayPal', stripe: 'Stripe' })[value] || '未知'
  const product = key => products[key] || '未知商品'
  const state = key => states[key] || '未知'
  const short = id => id ? id.slice(0, 4) + '…' + id.slice(-6) : '—'
  function reason(value) {
    if (/refund/i.test(value)) return '退款通知'
    if (/dispute/i.test(value)) return '付款争议'
    if (/revers/i.test(value)) return '款项撤销'
    if (value === 'unavailable_product') return '权益未发放'
    return '交易复核'
  }
  let data, report, reload, signout, page = 'overview', period = '7', query = '', status = '', provider = ''
  let position = 0, compare = true, metric = 'sen', shown = [], timer
  const limit = 12
  const $app = $('app')
  const dialog = $('detail')
  let billingRequest, billingView
  function clear() {
    billingView = billingRequest = null
    data = report = reload = signout = null
    shown = []
    query = status = provider = ''
    page = 'overview'
    position = 0
    dialog.close()
    dialog.replaceChildren()
    $app.replaceChildren()
    $app.hidden = true
    $('gate').hidden = false
    $('toast').textContent = ''
  }
  function open(snapshot, refresh, exit, settings) {
    data = snapshot
    reload = refresh
    signout = exit
    billingRequest = settings
    $('gate').hidden = true
    $app.hidden = false
    render()
  }
  function notify(message) {
    clearTimeout(timer)
    $('toast').textContent = message
    timer = setTimeout(() => { $('toast').textContent = '' }, 2400)
  }
  function select(id, name, options, selected, prefix = '') {
    const entries = id === 'period' ? ['1','yesterday','7','30'].map(key => [key, periods[key]]) : Object.entries(options)
    const list = entries.map(([value, label]) =>
      `<option value="${esc(value)}" ${value === selected ? 'selected' : ''}>${esc(label)}</option>`).join('')
    return `<label class="select">${prefix}<select id="${id}" aria-label="${name}">${list}</select>${icon('down', 15)}</label>`
  }
  function render() {
    const billing = page === 'billing'
    billingView = null
    report = calculate(data, period)
    document.title = destinations[page][0] + ' · Wonder Farm'
    const navigation = Object.entries(destinations).map(([key, [label, glyph]]) =>
      `<button data-page="${key}" ${page === key ? 'aria-current="page"' : ''}>${icon(glyph,20)}${label}
        ${key === 'reviews' && report.reviews.length ? `<span class="badge">${report.reviews.length}</span>` : ''}</button>`).join('')
    const time = stamp(data.now)
    $app.innerHTML = `
      <div id="scrim" data-act="menu"></div>
      <aside id="side">
        <div class="brand">${art('logo')}<div>Wonder Farm<small>营收管理后台</small></div></div>
        <nav aria-label="后台页面">${navigation}</nav>
        <div class="asideTools">
          <button data-act="help">${icon('info',20)}数据说明</button>
          <a href="/">${icon('exit',20)}返回游戏</a>
        </div>
        <div class="scenery">${art('farm')}</div>
        <div class="identity">${art('avatar')}<div>${demo ? '演示管理员' : '营收管理员'}<small id="accessLabel">${demo ? '本地演示' : '只读权限'}</small></div>
          ${demo ? '' : `<button data-act="logout" title="退出登录" aria-label="退出登录">${icon('exit')}</button>`}
        </div>
      </aside>
      <main>
        <header>
          <div class="heading"><button class="mobile" data-act="menu" aria-label="展开菜单">${icon('menu',22)}</button>
            <h1>${destinations[page][0]}</h1><span class="env ${data.mode}">${modes[data.mode]}</span>
            ${billing ? '' : `<div class="updated">更新于 ${time} &nbsp;·&nbsp; 吉隆坡时间
              <button data-act="refresh" title="刷新数据" aria-label="刷新数据">${icon('refresh',15)}</button>
            </div>`}
          </div>
          ${billing ? '' : `<div class="tools">${page === 'subscriptions' ? '' : select('period', '统计日期', periods, period, icon('calendar',17))}
            <button class="primary" data-act="export">${icon('download',17)}导出报表</button></div>`}
        </header>
        ${billing ? '<div id="billing"></div>' : page === 'overview' ? overview() : listing()}
        <footer>${billing ? '吉隆坡时间' : page === 'subscriptions' ? '月卡为当前快照' : stamp(report.start).slice(0, 10) + ' 至 ' + stamp(report.end - 1).slice(0, 10)} · MYR
          ${demo ? ' · 仅供演示，未连接真实账户' : ''}</footer>
      </main>`
    $app.classList.remove('expanded')
    $app.dataset.page = page
    paint($app)
    if (billing) {
      billingView = billingPanel.mount($('billing'), billingRequest, {
        demo, mode: data.mode, dialog, show, esc, money, channel, product, art, paint, icon, notify,
      })
      return
    }
    if (page === 'overview') drawChart()
    renderTable()
  }
  function navigate(destination, search = '', filter = '') {
    if (billingView && !billingView.canLeave()) return
    if (dialog.open) dialog.close()
    page = destination
    query = search
    status = filter
    provider = ''
    position = 0
    render()
    window.scrollTo(0, 0)
  }

  function change(value, last) {
    if (!last) return '<span class="muted">上期暂无数据</span>'
    const rate = (value - last) / last * 100
    return `<span class="rate ${rate < 0 ? 'negative' : ''}">${rate ? icon(rate < 0 ? 'drop' : 'up', 13) : ''}${Math.abs(rate).toFixed(1)}%</span> 较上期`
  }
  function curve(points) {
    return points.reduce((d, [x,y], i) => {
      if (i === 0) return `M${x} ${y}`
      const [a,b] = points[i - 1], bend = (x - a) * 0.43
      return d + ` C${a + bend} ${b} ${x - bend} ${y} ${x} ${y}`
    }, '')
  }
  function spark(key) {
    const nums = report.current.series.map(r => r[key])
    const max = Math.max(1, ...nums)
    const d = curve(nums.map((n,i) => [i * 78 / (nums.length - 1) + 1, 34 - n / max * 30]))
    return `<svg class="spark" viewBox="0 0 80 38" aria-hidden="true">
      <defs><linearGradient id="fade${key}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".20"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
      <path d="${d} L79 38 H1 Z" fill="url(#fade${key})"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
  }
  function kpi(label, glyph, key, dest, value, foot, mark = '') {
    return `<button class="kpi panel ${key}" data-page="${dest}">
      <span class="kTitle"><i>${icon(glyph,19)}</i>${label}</span>
      <strong>${value}</strong><span class="kFoot">${foot}</span>${mark}</button>`
  }
  function overview() {
    const { current:c, previous:p, active } = report
    const renewals = active.filter(row => row.renewal === 'active').length
    return `<section class="cards">
      ${kpi('充值流水','wallet','sen','orders', `<small>RM</small> ${amount(c.sen)}`, change(c.sen, p.sen), spark('sen'))}
      ${kpi('成功交易','receipt','count','orders', c.count.toLocaleString(), change(c.count, p.count), spark('count'))}
      ${kpi('付费玩家','users','players','players', c.players.toLocaleString(), change(c.players, p.players), spark('players'))}
      ${kpi('有效月卡','crown','active','subscriptions', active.length.toLocaleString(), `当前自动续费 <b>${renewals}</b> 份`, art('member'))}
    </section>
    <section class="charts">
      <div class="panel trend">
        <div class="panelTitle">
          <h2>营收趋势</h2>
          <div class="modes">${Object.entries({sen:'流水',count:'交易',players:'玩家'}).map(([key, text]) =>
            `<button data-metric="${key}" aria-pressed="${metric === key}">${text}</button>`).join('')}</div>
        </div>
        <div class="legend">
          <span><i></i>${periods[period]}${metric === 'sen' ? ' (RM)' : ''}</span>
          <button data-act="compare" aria-pressed="${compare}" title="显示或隐藏上期数据"><i></i>上期</button>
        </div>
        <div id="chart"></div>
        <div class="moneyStrip">
          <div>支付手续费<strong>${money(report.fees)}</strong></div>
          <div>扣费后收入<button data-act="help" aria-label="查看收入口径">${icon('info',14)}</button><strong>${money(report.net)}</strong></div>
          <div>笔均金额<strong>${c.count ? money(Math.round(c.sen / c.count)) : '—'}</strong></div>
        </div>
      </div>
      ${donut()}
    </section>
    <section class="panel ledger">
      <div class="panelTitle"><h2>最近交易</h2><button data-page="orders" class="textBtn">查看全部 ${icon('arrow',16)}</button></div>
      <div id="rows"></div>
    </section>`
  }

  function donut() {
    const { current, products: sales } = report
    const segments = Object.entries(groups).map(([key,label]) => {
      const sum = sales.filter(item => category(item.product) === key).reduce((t,row) => t + row.sen, 0)
      return { key, label, sum, percent: current.sen ? sum / current.sen * 100 : 0 }
    }).filter(group => group.sum).sort((a,b) => b.sum - a.sum)
    let used = 0
    const slices = segments.map(({key,percent}) => {
      const gap = segments.length > 1 ? Math.min(0.8, percent / 3) : 0
      const arc = `<circle cx="60" cy="60" r="49" transform="rotate(-90 60 60)" pathLength="100" stroke="${colors[key]}" stroke-dasharray="${percent - gap} ${100 - percent + gap}" stroke-dashoffset="${-used}"/>`
      used += percent
      return arc
    }).join('')
    const items = segments.map(({key,label,sum,percent}) =>
      `<li><i style="background:${colors[key]}"></i><span>${label}</span><b>${money(sum)}</b><strong>${percent.toFixed(1)}%</strong></li>`).join('')
    return `<div class="panel breakdown">
      <div class="panelTitle"><h2>商品收入占比</h2><button class="textBtn" data-page="products" aria-label="查看商品销售">${icon('arrow',19)}</button></div>
      <div class="donut">
        <svg viewBox="0 0 120 120" fill="none" stroke-width="16" aria-hidden="true">
          ${slices || '<circle cx="60" cy="60" r="49" stroke="#eff3ef"/>'}
        </svg>
        <div>总流水 (RM)<strong>${amount(current.sen)}</strong></div>
      </div>
      <ul>${items || '<li class="muted">本期暂无入账记录</li>'}</ul>
    </div>`
  }
  function drawChart() {
    const root = $('chart')
    if (!root) return
    const { current, previous } = report
    const w = Math.max(220, root.clientWidth), h = root.clientHeight
    const values = current.series.map(r => r[metric])
    const prior = previous.series.map(r => r[metric])
    const divisor = metric === 'sen' ? 100 : 1
    const max = Math.max(4, ...values, ...compare ? prior : []) / divisor
    const unit = 10 ** Math.floor(Math.log10(Math.max(1, max / 4)))
    const step = Math.max(1, Math.ceil(max / 4 / unit)) * unit
    const fmt = v => v.toLocaleString('en-US')
    const left = 12 + 7 * fmt(step * 4).length, base = h - 29, right = w - 20
    const x = i => left + (right - left) / (values.length - 1) * i
    const y = n => base - n / divisor / (step * 4) * (base - 14)
    const line = nums => curve(nums.map((n,i) => [x(i),y(n)]))
    const axes = Array.from({ length:5 }, (_,i) => {
      const v = i * step, top = y(v * divisor)
      return `<text x="${left - 11}" text-anchor="end" y="${top + 4}">${fmt(v)}</text>
        <path stroke="#e3eae7" stroke-dasharray="3 4" d="M${left} ${top} H${right}"/>`
    }).join('')
    const labels = current.series.map((r,i) => {
      const interval = Math.ceil((values.length - 1) / (w < 420 ? 3 : 6))
      if (i !== values.length - 1 && (i % interval || values.length - i < Math.ceil(interval / 2) + 1)) return ''
      const label = values.length === 24 ? stamp(r.at).slice(11) : stamp(r.at).slice(5,10).replace('-', '/')
      return `<text x="${x(i)}" y="${h - 5}" text-anchor="middle">${label}</text>`
    }).join('')
    const dots = values.length > 7 ? '' : values.map((v,i) =>
      `<circle cx="${x(i)}" cy="${y(v)}" r="3.6" fill="white" stroke="#178e65" stroke-width="2.2"/>`).join('')
    root.innerHTML = `<svg width="100%" height="100%" role="img" aria-label="本期${['流水','交易笔数','付费人数'][['sen','count','players'].indexOf(metric)]}趋势">
      <defs><linearGradient id="mint" x2="0" y2="1"><stop stop-color="#3eb686" stop-opacity=".27"/><stop offset="1" stop-color="#3eb686" stop-opacity=".01"/></linearGradient></defs>
      ${axes}${labels}
      <path d="${line(values)} V${base} H${left}Z" fill="url(#mint)"/>
      ${compare ? `<path d="${line(prior)}" fill="none" stroke="#b6c7c2" stroke-width="2" stroke-dasharray="5 5"/>` : ''}
      <path d="${line(values)}" fill="none" stroke="#178e65" stroke-width="3" stroke-linecap="round"/>${dots}
      <g id="cursor" visibility="hidden"><path d="M0 8V${base}" stroke="#57b691" stroke-dasharray="3 4"/><circle r="5" fill="#178e65" stroke="white" stroke-width="2"/></g>
      </svg><div id="tip" hidden></div>`
    const tip = $('tip'), cursor = $('cursor')
    function inspect(i) {
      const label = row => stamp(row.at).slice(5, values.length === 24 ? 16 : 10)
      const show = row => metric === 'sen' ? money(row.sen) : row[metric]
      const point = current.series[i], last = previous.series[i]
      tip.innerHTML = `${label(point)} <b>${show(point)}</b>${compare ? `<br>${label(last)} <b>${show(last)}</b>` : ''}`
      tip.hidden = false
      tip.style.left = Math.min(w - tip.offsetWidth, Math.max(0, x(i) + (x(i) > w / 2 ? -tip.offsetWidth - 10 : 10))) + 'px'
      tip.style.top = Math.max(0, y(values[i]) - 45) + 'px'
      cursor.setAttribute('visibility','visible')
      cursor.setAttribute('transform',`translate(${x(i)} 0)`)
      cursor.lastElementChild.setAttribute('cy',y(values[i]))
    }
    root.onpointermove = root.onpointerdown = e => inspect(Math.max(0, Math.min(values.length - 1,
      Math.round((e.clientX - root.getBoundingClientRect().left - left) / (right - left) * (values.length - 1)))))
    root.onpointerleave = () => { tip.hidden = true; cursor.setAttribute('visibility','hidden') }
  }

  const tableKey = () => page === 'overview' ? 'orders' : page
  function listing() {
    const rows = report[page]
    const subs = page === 'subscriptions', groups = ['products', 'players'].includes(page)
    const filters = subs ? ['valid','expired','waiting','active','stopped','past_due'] : [...new Set(rows.map(row => row.status))]
    const options = page === 'reviews' ? [...new Set(rows.map(row => reason(row.reason)))].map(r => [r,r])
      : filters.map(key => [key,state(key)])
    if (page === 'orders') options.unshift(['billed','已入账（含复核）'])
    const hints = { orders: '搜索订单号、玩家或商品', products:'搜索商品名称', players:'搜索玩家代号',
      reviews:'搜索订单号、交易号或玩家', subscriptions:'搜索月卡订单或玩家' }
    return `<section class="panel ledger listing">
      <div class="filters">
        <label class="search">${icon('search')}<input id="query" type="search" aria-label="${hints[page]}" placeholder="${hints[page]}" value="${esc(query)}"></label>
        ${groups ? '' : select('channel', '支付渠道', { '':'全部渠道', paypal:'PayPal', stripe:'Stripe' }, provider)}
        ${groups ? '' : select('status', '状态筛选', { '': page === 'reviews' ? '全部类型' : '全部状态', ...Object.fromEntries(options) }, status)}
        <button class="textBtn" data-act="reset">重置</button>
      </div>
      ${page === 'reviews' ? '<p class="info">复核金额为原交易金额。部分退款、争议结果及实际退款金额请在支付平台核对。</p>' : ''}
      ${subs ? '<p class="info">显示当前月卡状态。取消续费后，已付权益保留至到期日。</p>' : ''}
      <div id="rows"></div>
    </section>`
  }
  function filtered() {
    const needle = query.trim().toLowerCase()
    return report[tableKey()].filter(row => {
      if (provider && row.provider !== provider) return false
      if (status === 'billed' ? !row.order : status && ![row.status,row.renewal,reason(row.reason)].includes(status)) return false
      return !needle || [row.id,row.order,row.player,row.product,product(row.product)].some(value => value?.toLowerCase().includes(needle))
    })
  }
  const columns = {
    orders: ['商品','订单号','玩家代号','支付渠道','金额','状态','时间'],
    players: ['玩家代号','成功交易','充值流水','笔均金额','最近收款'],
    products: ['商品','成功交易','付费玩家','充值流水','流水占比'],
    subscriptions: ['玩家代号','订单号','支付渠道','每期金额','续费状态','权益状态','到期时间'],
    reviews: ['复核类型','商品','玩家代号','支付渠道','原交易金额','记录时间'],
  }
  function cells(row, plain = false) {
    const title = product(row.product)
    const name = plain || !row.product ? title : `<span class="product">${art(colors[category(row.product)] ? category(row.product) : 'gift')}${title}</span>`
    const player = plain ? row.player : `<span class="player">${esc(row.player || '—')}</span>`
    const id = row.order || row.id
    const code = plain ? id : `<span class="code">${esc(short(id))}</span>`
    const method = plain ? channel(row.provider) : `<span class="method ${row.provider === 'stripe' ? 'stripe' : 'paypal'}">${channel(row.provider)}</span>`
    const value = plain ? (row.sen == null ? '' : (row.sen / 100).toFixed(2)) : `<b>${row.sen == null ? '—' : money(row.sen)}</b>`
    const time = row.at ? stamp(row.at) : ''
    const badge = key => plain ? state(key) : `<span class="pill ${esc(key)}">${state(key)}</span>`
    switch (tableKey()) {
      case 'products': return [name,row.count,row.players,value,(100 * row.sen / report.current.sen).toFixed(1) + '%']
      case 'players': return [player,row.count,value,plain ? (row.sen / row.count / 100).toFixed(2) : money(Math.round(row.sen / row.count)),time]
      case 'subscriptions': return [player,code,method,value,badge(row.renewal),badge(row.status),row.paidUntil ? stamp(row.paidUntil) : '—']
      case 'reviews': return [reason(row.reason),name,player,method,value,time]
      default: return [name,code,player,method,value,badge(row.status),plain ? time : time.slice(5)]
    }
  }
  function renderTable() {
    const all = filtered(), total = all.length, home = page === 'overview'
    position = Math.min(position, Math.max(Math.ceil(total / limit) - 1, 0))
    shown = home ? all.slice(0, 6) : all.slice(position * limit, (position + 1) * limit)
    const headers = columns[tableKey()].map(name => `<th scope="col">${name}</th>`).join('')
    const rows = shown.map((row,i) => `<tr data-row="${i}">
      ${cells(row).map(cell => `<td>${cell}</td>`).join('')}<td><button aria-label="查看第 ${i+1} 行详情">${icon('right',16)}</button></td></tr>`).join('')
    $('rows').innerHTML = (total ? `<div class="tableWrap"><table>
      <thead><tr>${headers}<th aria-label="详情"></th></tr></thead><tbody>${rows}</tbody></table></div>` :
      `<div class="empty">${icon('receipt',30)}${query || status || provider ? '没有符合条件的记录' : '暂无记录'}</div>`) +
      (home ? '' : `<div class="pager"><span>共 ${total} 条</span>
        <button data-act="prev" aria-label="上一页" ${position ? '' : 'disabled'}>${icon('left',16)}</button>
        ${position + 1} / ${Math.max(1,Math.ceil(total / limit))}
        <button data-act="next" aria-label="下一页" ${(position + 1) * limit >= total ? 'disabled' : ''}>${icon('right',16)}</button></div>`)
    paint($('rows'))
  }

  function exportReport() {
    const table = tableKey()
    const hasCharge = ['orders','reviews'].includes(table)
    const rows = filtered().map(row => {
      const fields = cells(row, true)
      if (hasCharge) fields.push(row.order || table === 'reviews' ? row.id : '', row.reason ?? '')
      if (table === 'reviews') fields.push(row.order ?? '')
      if (table === 'orders') {
        const fee = Number.isSafeInteger(row.fee) ? row.fee : null
        fields.push(fee === null ? '' : (fee / 100).toFixed(2), fee === null ? '' : ((row.sen - fee) / 100).toFixed(2))
      }
      return [modes[data.mode], ...fields]
    })
    if (!rows.length) return notify('没有可导出的记录')
    const header = ['数据环境', ...columns[table]]
    if (hasCharge) header.push('交易标识','复核原因')
    if (table === 'reviews') header.push('订单号')
    if (table === 'orders') header.push('支付手续费','扣费后收入')
    const file = new Blob([csv([header, ...rows])], { type:'text/csv;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    const range = table === 'subscriptions' ? stamp(data.now).slice(0,10) : stamp(report.start).slice(0,10) + '_' + stamp(report.end-1).slice(0,10)
    link.download = `WonderFarm_${modes[data.mode]}_${destinations[table][0]}_${range}_MYR.csv`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 5000)
    notify(`已生成 ${rows.length} 条记录的 CSV 报表`)
  }
  function show(title, content) {
    dialog.innerHTML = `<div class="panelTitle"><h2 id="detailTitle">${title}</h2>
      <button data-act="close" aria-label="关闭">${icon('close',21)}</button></div>${content}`
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
  }
  function details(row) {
    const table = tableKey(), list = []
    const summary = ['products','players'].includes(table)
    const add = (label, value) => list.push(`<dt>${label}</dt><dd>${esc(value ?? '—')}</dd>`)
    if (row.player) add('玩家代号', row.player)
    if (row.product) add('商品', product(row.product))
    add(summary ? '充值流水' : table === 'reviews' ? '原交易金额' : '订单金额', money(row.sen))
    if (summary) {
      add('成功交易', row.count + ' 笔')
      add('最近收款',stamp(row.at))
      for (const provider of ['paypal','stripe']) {
        const subset = row.items.filter(item => item.provider === provider)
        if (subset.length) add(channel(provider), money(revenueReport.sum(subset)) + ` · ${subset.length} 笔`)
      }
    } else {
      add('支付渠道', channel(row.provider))
      if (row.status) add('状态',state(row.status))
      if (row.at) add('记录时间',stamp(row.at))
      if (row.renewal) add('续费状态',state(row.renewal))
      if (row.paidUntil) add('权益到期', stamp(row.paidUntil))
      if (row.reason) add('复核原因',row.reason)
      if (table === 'orders' && row.order) {
        add('支付手续费', money(row.fee))
        add('扣费后收入',money(row.fee == null ? null : row.sen - row.fee))
      }
      add('订单号',table === 'reviews' ? row.order : row.order || row.id)
      if (row.order || table === 'reviews') add('交易标识',row.id)
    }
    const button = (text,id,action) => `<button class="primary" data-act="${action}" data-value="${esc(id)}">${text}</button>`
    const action = summary ? button('查看相关订单',row.player || row.product,'related')
      : button(`${icon('copy',16)}复制${row.order || table === 'reviews' ? '交易标识' : '订单号'}`,row.id,'copy')
    show(destinations[table][0] + '详情', `<dl>${list.join('')}</dl>
      ${row.reason ? '<p>请在对应支付平台核对退款、争议及最终结算状态。</p>' : ''}${action}`)
  }
  function help() {
    show('数据说明', `<h3>统计时间</h3><p>按吉隆坡时间（UTC+8）划分自然日。近 7 天和近 30 天都含今天，上期为此前相同天数。今天的数据截至最近刷新。</p>
      <h3>充值流水与交易</h3><p>流水按游戏服务器记录的收款凭证逐笔加总，包含后来进入复核的收款。每次续费单独计入，未完成和拒绝的订单不计入。付费玩家按账号去重。</p>
      <h3>手续费与扣费后收入</h3><p>扣费后收入仅扣支付手续费，未扣退款、税费或运营成本。${demo ? '当前为演示数据，金额和费用均为虚构。' : '当前账本没有实际手续费，需以支付平台对账单为准。'}</p>
      <h3>订阅与复核</h3><p>有效月卡按当前权益到期时间统计，不受日期筛选影响。复核记录包括退款通知、争议和异常发放，不能视为已退款金额。</p>
      <h3>导出</h3><p>总览导出当前时段的全部订单，其他页面导出筛选后的全部记录。金额均为马来西亚林吉特（MYR）。</p>`)
  }

  document.addEventListener('click', async event => {
    const control = event.target.closest('[data-act],button[data-page],[data-row],[data-metric]')
    if (!control || !data) return
    const { act, page:target, row, value, metric:key } = control.dataset
    if (target) {
      const billed = control.classList.contains('kpi') && target === 'orders'
      return navigate(target, '', billed ? 'billed' : '')
    }
    if (row != null) return details(shown[Number(row)])
    if (key) {
      metric = key
      for (const button of document.querySelectorAll('[data-metric]')) button.setAttribute('aria-pressed',button === control)
      drawChart()
      return
    }
    switch (act) {
      case 'close': return dialog.close()
      case 'help': return help()
      case 'menu': return $app.classList.toggle('expanded')
      case 'logout': return signout()
      case 'export': return exportReport()
      case 'related': return navigate('orders', value, 'billed')
      case 'copy':
        try {
          await navigator.clipboard.writeText(value)
          control.textContent = '已复制'
        } catch { control.textContent = '请选中上方编号复制' }
        return
      case 'reset': return navigate(page)
      case 'prev': position--; return renderTable()
      case 'next': position++; return renderTable()
      case 'compare':
        compare = !compare
        control.setAttribute('aria-pressed',compare)
        return drawChart()
      case 'refresh':
        control.disabled = true
        await reload()
        if (data) notify(demo ? '已刷新演示数据' : '数据已更新')
    }
  })
  $app.addEventListener('input', event => {
    if (event.target.id !== 'query') return
    query = event.target.value
    position = 0
    renderTable()
  })
  $app.addEventListener('change', event => {
    const { id, value } = event.target
    if (id === 'channel') provider = value
    else if (id === 'status') status = value
    else if (id === 'period') {
      period = value
      status = ''
      position = 0
      return render()
    } else return
    position = 0
    renderTable()
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !dialog.open) $app.classList.remove('expanded')
  })
  window.addEventListener('resize', drawChart)
  paint($('gate'))
  function preview() { open(demoRevenue(), preview, null, billingRequest || billingPanel.preview()) }
  if (demo) preview()
  return { open, clear, demo }
})()
