// The PayPal environment switch always belongs to Cloud Run. This panel
// can narrow access for new orders, never change the merchant environment.
const billingPanel = (() => {
  const { products, prices, stamp } = revenueReport
  const packs = ['gems60', 'gems200', 'gems360', 'gems880']
  const sku = [...packs, 'pass', 'member']
  const audience = { closed: '暂停全部', allowlist: '仅白名单', all: '全部玩家' }
  const reasons = { missing: '付款未到账', refund: '申请退款', subscription: '月卡与续费', other: '其他问题' }
  const gateways = { paused: '暂停新订单', live: '正式通道', sandbox: '沙箱通道', off: '未连接' }

  function codes(text) {
    const entries = text.split(/[\s,，、]+/).filter(Boolean)
    if (entries.some(id => !/^[A-HJ-NP-Z2-9]{8}$/i.test(id))) throw Error('invalid_code')
    const list = [...new Set(entries.map(value => value.toUpperCase()))]
    if (list.length > 100) throw Error('too_many_players')
    return list
  }

  // This in-memory fixture exists only in the local report preview. Reloading
  // the page resets changes. It never takes or invokes an API callback.
  function preview() {
    const updated = Date.now() - 3600000
    const example = (id, product, reason, reply = '') => ({
      id: id.repeat(8), product, provider: 'paypal', sen: prices[product], reason,
      status: reply ? 'answered' : 'open', reply, updated,
    })
    const settings = {
      mode: 'demo', editable: true, paypal: 'paused', version: 1, updated, supportEmail: '',
      audience: 'allowlist', products: ['gems60'], players: ['FARM7X2A', 'N8K4H9BC'],
      history: [{ at: updated, version: 1, audience: 'allowlist', products: ['gems60'], playerCount: 2 }],
      tickets: [example('a6c9', 'gems60', 'missing'), example('efe8', 'member', 'subscription',
        '可在云端商城的庄园月卡中取消续费，已付权益会保留至到期。')],
    }
    return async command => {
      const { action, version, audience, products, players, supportEmail, id, reply } = command
      const at = Date.now()
      if (action === 'save') {
        if (settings.version !== version) throw Error('conflict')
        Object.assign(settings, { version: version + 1, updated: at, audience, products, players, supportEmail })
        settings.history.unshift({ at, version: settings.version, audience, products, playerCount: players.length })
      } else if (action === 'reply') {
        const ticket = settings.tickets.find(item => item.id === id)
        if (!ticket || ticket.status !== 'open' || ticket.updated !== command.updated) throw Error('conflict')
        Object.assign(ticket, { updated: at, status: 'answered', reply })
      }
      return structuredClone(settings)
    }
  }

  function mount(root, request, ui) {
    const { demo, mode, dialog, show, esc, money, channel, product, art, paint, icon, notify } = ui
    const $ = selector => root.querySelector(selector)
    let snapshot, busy = false, dirty = false, tab = 'policy'
    const editable = () => snapshot?.editable === true
    const canLeave = () => !busy && (!dirty || window.confirm('还有未保存的充值设置，确定放弃修改吗？'))
    const labels = { policy: '充值策略', tickets: '玩家工单', history: '修改记录' }
    const errors = {
      forbidden: '当前账号没有操作权限，请重新加载后确认权限。',
      conflict: '其他管理员或玩家已更新记录，请重新加载后核对。',
      unknown_player: '有好友码未匹配到已保存的庄园，请核对后重试。',
      invalid_code: '每个好友码由 8 位英文字母或数字组成，不含 I、O、0、1。',
      too_many_players: '白名单最多保存 100 个好友码。',
      invalid: '信息格式有误，请检查好友码、邮箱或回复内容。',
      limit: '请求过于频繁，请稍后重试。',
    }
    const names = ids => sku.filter(id => ids.includes(id)).map(product).join('、') || '未选商品'

    function impact({ audience: scope, products: items, players }) {
      if (demo) return '当前为本地演示，不会真实扣款。刷新浏览器后恢复初始数据。'
      if (snapshot.paypal === 'paused') return 'PayPal 已暂停新订单。通道恢复后将使用这里保存的设置。'
      if (snapshot.paypal === 'off') return 'PayPal 未连接，保存后仍无法下新订单。'
      if (!items.length || scope === 'closed' || (scope === 'allowlist' && !players.length)) {
        return '当前设置会阻止所有 PayPal 新订单。'
      }
      if (snapshot.paypal === 'sandbox') return '仅限沙箱模拟，不会真实扣款。'
      return (scope === 'all' ? '所有符合条件的玩家' : '白名单内符合条件的玩家') + '可以使用 PayPal 真实付款。'
    }

    function banner() {
      const { paypal, updated } = snapshot
      const opened = paypal === 'live' || paypal === 'sandbox'
      return `<section class="billingState panel">
        <div class="billingIcon">${art('logo')}</div>
        <div><h2>PayPal <span class="pill ${opened ? 'valid' : 'pending'}">${esc(gateways[paypal])}</span></h2>
          <p>${impact(snapshot)} 已有订单和订阅不受商品开关影响。</p>
          <small>通道状态由服务器控制 · ${updated ? '策略更新于 ' + stamp(updated) : '尚未保存策略'}</small>
        </div><span class="billingRole">${icon(editable() ? 'sliders' : 'shield', 16)}${demo ? '演示管理' : editable() ? '可编辑' : '只读权限'}</span>
      </section>`
    }

    function toggle(id) {
      return `<label class="skuToggle">
        ${id.startsWith('gems') ? '' : art(id)}
        <span>${products[id]}<small>${money(prices[id])}${id === 'member' ? ' / 30 天 · 自动续费' : ''}</small></span>
        <input type="checkbox" name="products" value="${id}" aria-label="${products[id]}" ${snapshot.products.includes(id) ? 'checked' : ''}>
      </label>`
    }

    function policy() {
      const { players, supportEmail } = snapshot
      return `<form id="policyForm" autocomplete="off">
        <fieldset class="policyGrid" ${editable() ? '' : 'disabled'}>
          <section class="panel">
            <div class="panelTitle"><h2>购买范围</h2>${icon('users', 19)}</div>
            <div class="audience" role="radiogroup" aria-label="购买范围">
              ${Object.entries(audience).map(([value, label]) => `<label>
                <input type="radio" name="audience" value="${value}" ${snapshot.audience === value ? 'checked' : ''}>${label}
              </label>`).join('')}
            </div>
            <p id="audienceNote"></p>
            <label class="billingField" for="billingCodes">充值白名单 <span id="codeCount"></span></label>
            <textarea id="billingCodes" rows="4" name="players" spellcheck="false" autocapitalize="characters"
              placeholder="例如 FARM7X2A" aria-describedby="codeHint">${esc(players.join('\n'))}</textarea>
            <p id="codeHint">填写游戏好友页的 8 位好友码，用逗号、空格或换行分隔。相同号码只保留一次。</p>
            <label class="billingField" for="supportEmail">客服邮箱 <span>选填</span></label>
            <input id="supportEmail" name="supportEmail" type="email" maxlength="254" value="${esc(supportEmail)}" placeholder="填写后将在购买保障中公开">
            <p>留空时玩家仍可按订单提交工单。</p>
          </section>
          <section class="panel">
            <div class="panelTitle"><h2>商品开关</h2><small id="productCount"></small></div>
            <label class="skuToggle packHeading">${art('gems')}<span>钻石礼包<small>全部档位</small></span>
              <input type="checkbox" id="allPacks" aria-label="全部钻石礼包">
            </label>
            <div class="packGrid">${packs.map(toggle).join('')}</div>
            ${toggle('pass')}${toggle('member')}
            <p>关闭月卡只停止新订阅。已有订阅仍可能续费，玩家可在游戏中取消。</p>
          </section>
        </fieldset>
        ${editable() ? `<div class="panel billingBar"><span id="dirty" role="status"></span>
          <button type="button" class="textBtn" data-reset>还原</button>
          <button class="primary" type="submit">保存设置</button></div>` : ''}
      </form>`
    }

    function values(form) {
      const inputs = new FormData(form)
      return {
        action: 'save', version: snapshot.version, audience: inputs.get('audience'),
        players: codes(inputs.get('players')), products: inputs.getAll('products'),
        supportEmail: inputs.get('supportEmail').trim(),
      }
    }

    function sync(form) {
      const selected = form.querySelectorAll('[name=products]:checked')
      const count = [...selected].filter(box => packs.includes(box.value)).length
      $('#allPacks').checked = count === packs.length
      $('#allPacks').indeterminate = count > 0 && count < packs.length
      $('#productCount').textContent = `已选 ${selected.length} / ${sku.length} 项`
      const scope = form.elements.audience.value
      $('#audienceNote').textContent = {
        closed: '阻止所有 PayPal 新订单，已保存的白名单和商品选择会保留。',
        allowlist: '只允许名单内的玩家购买，留空时所有人都无法下新订单。',
        all: '白名单将不再限制购买，所有符合条件的玩家都可购买选中的商品。',
      }[scope]
      const input = form.elements.players
      try {
        $('#codeCount').textContent = codes(input.value).length + ' / 100'
        input.setCustomValidity('')
      } catch (error) {
        $('#codeCount').textContent = '格式有误'
        input.setCustomValidity(errors[error.message])
      }
      if (!editable()) return
      const email = form.elements.supportEmail
      const valid = /^[a-z0-9][a-z0-9._+%-]{0,63}@[a-z0-9][a-z0-9.-]*\.[a-z]{2,63}$/i.test(email.value)
      email.setCustomValidity(email.value && !valid ? '请填写完整的客服邮箱或留空。' : '')
      dirty = true
      if (form.checkValidity()) {
        const next = values(form)
        const same = key => next[key].length === snapshot[key].length && next[key].every(id => snapshot[key].includes(id))
        dirty = next.audience !== snapshot.audience || next.supportEmail !== snapshot.supportEmail ||
          !same('players') || !same('products')
      }
      $('#dirty').textContent = dirty ? '有未保存的修改' : '暂无修改'
      $('[data-reset]').disabled = !dirty
      $('[type=submit]').disabled = !dirty
    }

    function confirmPolicy(form) {
      const draft = values(form)
      const players = draft.players.join('、') || '空名单'
      show('确认充值设置', `<dl>
        <dt>PayPal 通道</dt><dd>${esc(gateways[snapshot.paypal])}（不变）</dd>
        <dt>购买范围</dt><dd>${audience[draft.audience]}</dd>
        <dt>白名单</dt><dd>${esc(players)}</dd>
        <dt>已选商品</dt><dd>${names(draft.products)}</dd>
        <dt>公开客服邮箱</dt><dd>${esc(draft.supportEmail) || '未填写'}</dd>
      </dl><p>${impact(draft)}</p>
      ${draft.products.includes('member') ? '<p>月卡按每 30 天 RM 12.90 自动续费。</p>' : ''}
      <p>保存不会取消已有订阅，也不会改变 Stripe 设置。</p>
      <button class="primary" data-confirm>${demo ? '保存演示设置' : '确认保存'}</button>
      <button class="textBtn cancelBilling" data-act="close">继续编辑</button>`)
      dialog.querySelector('[data-confirm]').onclick = () => run(draft)
    }

    function tickets() {
      const rows = snapshot.tickets.map((item, i) => `<button class="ticket" data-ticket="${i}">
        <span class="pill ${item.status === 'open' ? 'pending' : 'paid'}">${item.status === 'open' ? '待答复' : '已答复'}</span>
        <span><b>${esc(reasons[item.reason])}</b><small>${esc(product(item.product))} · ${esc(channel(item.provider))} · ${money(item.sen)}</small></span>
        <span class="ticketOrder">${esc(item.id)}<small>${stamp(item.updated)}</small></span>
        ${icon('right')}
      </button>`).join('')
      return `<section class="panel billingList"><h2>玩家工单</h2>
        <p>核对订单后可答复玩家。退款、争议及订阅操作须在支付平台处理。</p>
        ${rows || '<div class="empty">暂无玩家工单</div>'}</section>`
    }

    function ticketDetails(ticket) {
      const pending = ticket.status === 'open'
      const canReply = pending && editable()
      show('玩家工单', `<dl>
        <dt>申请类型</dt><dd>${esc(reasons[ticket.reason])}</dd>
        <dt>最近更新</dt><dd>${stamp(ticket.updated)}</dd>
        <dt>订单号</dt><dd>${esc(ticket.id)}<br><button class="textBtn" data-act="copy" data-value="${esc(ticket.id)}">${icon('copy', 15)}复制订单号</button></dd>
        <dt>商品</dt><dd>${esc(product(ticket.product))}</dd>
        <dt>订单金额</dt><dd>${esc(channel(ticket.provider))} · ${money(ticket.sen)}</dd>
      </dl>${canReply ? `<form id="billingReply"><label for="reply">答复玩家</label>
        <textarea id="reply" rows="4" required maxlength="300" placeholder="最多 300 字"></textarea>
        <p>答复将出现在玩家的购买保障中。请勿索取或填写密码、验证码、银行卡或其他敏感信息。发送答复不会执行退款或补发奖励。</p>
        <button class="primary">${demo ? '模拟发送答复' : '发送答复'}</button></form>` :
        `<h3>${pending ? '等待管理员答复' : '已答复'}</h3><p class="ticketAnswer">${esc(ticket.reply)}</p>`}`)
      if (!canReply) return
      const form = dialog.querySelector('#billingReply')
      const field = form.querySelector('textarea')
      field.oninput = () => field.setCustomValidity(field.value.trim() ? '' : '请填写答复。')
      form.onsubmit = event => {
        event.preventDefault()
        const reply = field.value.trim()
        if (reply) run({ action: 'reply', id: ticket.id, updated: ticket.updated, reply })
      }
    }

    function history() {
      return `<section class="panel billingList"><h2>修改记录</h2>
        <p>最近 20 次保存的策略，实际购买范围还取决于 PayPal 通道状态。</p>
        ${snapshot.history.slice(0, 20).map(item => `<div class="billingEntry">
          <b>版本 ${esc(item.version)}<small>${stamp(item.at)}</small></b>
          <span>${esc(audience[item.audience])}<small>白名单 ${esc(item.playerCount)} 人</small></span>
          <span>${names(item.products)}</span>
        </div>`).join('') || '<div class="empty">暂无修改记录</div>'}</section>`
    }

    function render() {
      dirty = false
      const pending = snapshot.tickets.filter(item => item.status === 'open').length
      const access = document.getElementById('accessLabel')
      access.textContent = demo ? '本地演示' : editable() ? '可编辑充值设置' : '只读权限'
      root.innerHTML = `<div class="billingNav"><div>
        ${Object.entries(labels).map(([key, text]) => `<button data-billing="${key}" aria-pressed="${tab === key}">
          ${text}${key === 'tickets' && pending ? `<span>${pending}</span>` : ''}</button>`).join('')}
        </div><button type="button" data-reload class="textBtn" title="刷新设置" aria-label="刷新设置">${icon('refresh', 16)}<span>刷新</span></button>
      </div><div class="billingError" role="alert"></div>
      ${banner()}${tab === 'policy' ? policy() : tab === 'tickets' ? tickets() : history()}`
      paint(root)
      const form = $('#policyForm')
      if (form) {
        sync(form)
        form.oninput = event => {
          if (event.target.id === 'allPacks') {
            for (const box of form.querySelectorAll('[name=products]')) {
              if (packs.includes(box.value)) box.checked = event.target.checked
            }
          }
          sync(form)
        }
        form.onsubmit = event => {
          event.preventDefault()
          if (!busy && dirty && editable()) confirmPolicy(form)
        }
      }
    }

    async function run(command) {
      if (busy || !root.isConnected) return
      const read = command.action === 'get'
      if (!read && !editable()) return
      busy = true
      root.inert = true
      root.setAttribute('aria-busy', 'true')
      if (read) {
        root.innerHTML = '<div class="empty" role="status">正在加载充值设置…</div>'
      } else {
        dialog.close()
        dialog.replaceChildren()
        $('.billingError').textContent = ''
      }
      try {
        const result = await request(command)
        if (!root.isConnected) return
        if (result.mode !== mode) throw Error('unavailable')
        snapshot = result
        render()
        if (!read) notify(command.action === 'reply' ? (demo ? '已模拟答复' : '已发送答复') : (demo ? '已保存演示设置' : '充值设置已保存'))
      } catch (error) {
        if (!root.isConnected) return
        const blocked = read || error.message === 'forbidden'
        if (blocked) {
          snapshot = null
          dirty = false
          root.innerHTML = `<div class="panel empty"><div class="billingError" role="alert"></div>
            <button class="textBtn" data-reload>重新加载</button></div>`
        }
        const alert = $('.billingError')
        alert.textContent = errors[error.message] || (read ? '无法加载充值设置，请稍后重试。' : '未能确认操作结果，请刷新后核对。')
        alert.scrollIntoView({ block: 'nearest' })
      } finally {
        busy = false
        root.inert = false
        root.removeAttribute('aria-busy')
      }
    }

    root.onclick = event => {
      const button = event.target.closest('button')
      if (!button || busy) return
      if ('reload' in button.dataset && canLeave()) return run({ action: 'get' })
      if ('reset' in button.dataset) return render()
      if ('ticket' in button.dataset) return ticketDetails(snapshot.tickets[button.dataset.ticket])
      if (button.dataset.billing && button.dataset.billing !== tab && canLeave()) {
        tab = button.dataset.billing
        render()
      }
    }
    run({ action: 'get' })
    return { canLeave }
  }
  return { mount, preview, codes }
})()
