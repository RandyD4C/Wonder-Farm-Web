const purchaseCareUI = (() => {
  const t = labelOf
  const cloud = globalThis.farmCloud
  const request = cloud?.paymentHelp ?? cloud?.checkout?.help
  const dialog = $('purchaseCare')
  const shield = `<svg class="careShield" aria-hidden="true" viewBox="0 0 20 22" shape-rendering="crispEdges">
    <path fill="#493040" d="M8 0h4v1h3v1h4v11h-1v2h-2v2h-2v2h-2v2H8v-2H6v-2H4v-2H2v-2H1V2h4V1h3z"/>
    <path fill="#ffd05b" d="M8 2h4v1h3v1h2v9h-2v2h-2v2h-2v2H9v-2H7v-2H5v-2H3V4h2V3h3z"/>
    <path fill="#107868" d="M8 4h4v1h3v7h-2v2h-2v2H9v-2H7v-2H5V5h3z"/>
    <path fill="#35b98e" d="M8 4h2v10H9v-1H7v-2H5V5h3z"/>
    <path fill="#fffcd3" d="M6 8h2v2h1V9h1V8h1V7h1V6h2v3h-1v1h-1v1h-1v1h-1v1H8v-1H7v-1H6z"/>
  </svg>`
  const title = () => t('购买保障', 'Purchase support')
  const reasons = () => ({
    missing: t('已扣款未到账', 'Payment made, items missing'),
    refund: t('申请退款审核', 'Request a refund review'),
    subscription: t('月卡与续费问题', 'Farm Club or renewal'),
    other: t('其他订单问题', 'Other order issue'),
  })

  function link() {
    const hint = cloud?.checkout?.onHold
      ? t('订单审核中，暂停新购买', 'New orders paused for review')
      : t('查订单 · 未到账 · 退款', 'Orders, missing items & refunds')
    return `<button class="careLink" data-m="care" aria-haspopup="dialog" data-intl-ignore>${shield}
      <b>${title()}</b><span>${hint}</span><i aria-hidden="true">›</i></button>`
  }

  function guide() {
    const sections = [
      [t('付款前', 'Before paying'),
        t('请核对当前账号、商品和马币价格。钻石仅供游戏内使用，高级通行证只在当前赛季有效。请在支付平台完成授权，未成年人请先取得监护人同意。',
          'Check your account, item and MYR price. Gems are for in-game use. Premium passes cover only the current season. Approve payment on the provider’s site. Minors should ask a guardian first.')],
      [t('购买与使用条款', 'Purchase and use terms'),
        t('钻石包和通行证为单次购买。PayPal 仅面向符合条件的马来西亚账号。支付平台确认收款后，商品发到下单的云端庄园。请保留订单号，避免通过第三方代购。',
          'Gem packs and passes are one-time purchases. PayPal is offered to eligible Malaysian accounts. Once payment is confirmed, items go to the cloud farm that placed the order. Keep your order ID and avoid third-party sellers.')],
      [t('扣款后没收到商品', 'Missing items'),
        t('请勿重复付款。用下单账号重新登录，查看支付状态。若仍未到账，在「我的订单」展开对应订单并提交问题，之后在原处查看答复。',
          'Do not pay again. Sign back in with the purchasing account and check payment status. If items are missing, open the order under My orders to request help and check back there for a reply.')],
      [t('退款与复核', 'Refund reviews'),
        t('在订单下选择「申请退款审核」。客服将核对原交易，提交申请不代表已退款。退款结果及到账时间请在支付平台确认。退款或争议复核期间可能暂停新购买，仍可游戏和取消续费。',
          'Choose “Request a refund review” on the order. Support will check the original transaction. Check your payment provider for the refund decision and timing. New orders may pause during a review. Play and renewal cancellation remain available.')],
      [t('月卡与取消续费', 'Farm Club and cancellation'),
        t('庄园月卡每 30 天自动扣款 RM 12.90。请在商城「庄园月卡」中取消续费，已付权益保留至到期。申请退款或停用商城不会自动取消订阅。',
          'Farm Club renews at RM 12.90 every 30 days. Cancel renewal in the shop under Farm Club. Paid access lasts through expiry. Refund requests and a paused shop do not cancel subscriptions.')],
      [t('隐私与安全', 'Privacy and security'),
        t('游戏记录账号、订单、支付状态和客服申请，用于发货、核账和处理问题。支付资料由支付平台处理。请只向客服提供订单号，切勿分享密码、验证码、银行卡号或付款链接。',
          'The game records your account, orders, payment status and requests for delivery, reconciliation and support. Your payment provider handles payment details. Share only the order ID with support. Never share passwords, codes, card numbers or payment links.')],
    ]
    return sections.map(([name, copy]) => `<section><h3>${name}</h3><p>${copy}</p></section>`).join('')
  }

  function orderCard(order, selected) {
    const status = {
      paid: t('已支付', 'Paid'), open: t('未完成', 'Unfinished'), pending: t('确认中', 'Pending'),
      cancelled: t('已取消', 'Cancelled'), declined: t('已拒绝', 'Declined'), review: t('审核中', 'Under review'),
      ineligible: t('地区不支持', 'Region unavailable'), season_ending: t('赛季即将结束', 'Season ending'),
    }
    const { id, product, provider, sen, created, ticket } = order
    const method = provider === 'stripe' ? 'Stripe' : 'PayPal'
    const reply = ticket?.status === 'answered'
    const waiting = ticket?.status === 'open'
    const labels = reasons()
    const card = document.createElement('details')
    card.className = 'careCard'
    card.open = selected
    card.innerHTML = `<summary><span><strong>${farmCheckout.productName(product)}</strong> · RM ${(sen / 100).toFixed(2)}
        <small>${farmCheckout.date(created)} · ${method}</small></span>
        <span>${status[order.status] || t('待核实', 'Unconfirmed')}
          ${ticket ? `<small>${reply ? t('客服已回复', 'Reply received') : t('等待客服', 'Request sent')}</small>` : ''}
        </span></summary>
      <div class="careDetail">
        <div class="careReference">${t('订单号', 'Order ID')} <code>${id}</code>
          <button data-copy>${t('复制', 'Copy')}</button></div>
        ${ticket ? `<div class="careReply"><b>${labels[ticket.reason] || labels.other}</b>
          <small>${farmCheckout.date(ticket.updated)}</small><p></p></div>` : ''}
        ${waiting ? '' : `<form>
          <label>${t('需要帮助？', 'Need help?')}<select name="reason" required>
            <option value="">${t('选择问题类型', 'Choose an issue')}</option>
            ${Object.entries(labels).map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}
          </select></label>
          <button class="careSend">${reply ? t('再次求助', 'Ask again') : t('提交申请', 'Send request')}</button>
        </form>`}
        <div role="status"></div>
      </div>`
    const message = card.querySelector('[role="status"]')
    if (ticket) card.querySelector('.careReply p').textContent = reply ? ticket.reply :
      t('申请已提交。请稍后在本订单查看答复。', 'Request sent. Check this order later for a reply.')
    card.querySelector('[data-copy]').onclick = async () => {
      try {
        await navigator.clipboard.writeText(id)
        message.textContent = t('订单号已复制', 'Order ID copied')
      } catch {
        message.textContent = t('请选中订单号手动复制。', 'Select the order ID to copy it manually.')
      }
    }
    const form = card.querySelector('form')
    if (form) form.onsubmit = async event => {
      event.preventDefault()
      const send = form.querySelector('button')
      if (send.disabled || !form.elements.reason.value) return
      send.disabled = true
      message.textContent = t('正在提交…', 'Sending…')
      try {
        const result = await request({ action: 'report', id, reason: form.elements.reason.value })
        if (card.isConnected) {
          const updated = orderCard({ ...order, ticket: result.ticket }, true)
          card.replaceWith(updated)
          updated.querySelector('summary').focus({ preventScroll: true })
        }
      } catch {
        send.disabled = false
        message.textContent = t('提交未确认，请刷新订单查看后再试。', 'Could not confirm. Refresh orders before retrying.')
      }
    }
    return card
  }

  function open(id, terms = false) {
    const sandbox = cloud?.checkout?.sandbox === true
    dialog.innerHTML = `<header>${shield}<h2 id="careTitle">${title()}</h2>
      <button class="mallX" data-close aria-label="${t('关闭', 'Close')}">×</button></header>
      <nav><button>${t('我的订单', 'My orders')}</button><button>${t('购买须知', 'Purchase terms')}</button></nav>
      <div class="careScroll">
        ${sandbox ? `<strong>${t('测试环境 · 不会真实扣款', 'Sandbox · No real charges')}</strong>` : ''}
        <div data-orders>
          <div class="careIntro"><span>${t('最近 30 笔订单 · 展开可求助', 'Last 30 orders · Open for help')}</span>
            <button data-refresh>${t('刷新', 'Refresh')}</button></div>
          <div data-list></div>
        </div>
        <div data-guide>${guide()}</div>
        <div data-contact hidden></div>
      </div>`
    dialog.querySelector('[data-close]').onclick = () => dialog.close()
    const [ordersTab, termsTab] = dialog.querySelectorAll('nav button')
    const scroll = dialog.querySelector('.careScroll')
    function page(showTerms) {
      ordersTab.setAttribute('aria-pressed', String(!showTerms))
      termsTab.setAttribute('aria-pressed', String(showTerms))
      dialog.querySelector('[data-orders]').hidden = showTerms
      dialog.querySelector('[data-guide]').hidden = !showTerms
      scroll.scrollTop = 0
    }
    ordersTab.onclick = () => page(false)
    termsTab.onclick = () => page(true)
    page(terms)
    if (!dialog.open) dialog.showModal()
    const list = dialog.querySelector('[data-list]')
    const refresh = dialog.querySelector('[data-refresh]')
    const contact = dialog.querySelector('[data-contact]')
    async function load() {
      if (!request) {
        refresh.hidden = true
        list.textContent = t('暂时无法查询订单，请稍后重新登录。', 'Orders unavailable. Sign back in later.')
        return
      }
      refresh.disabled = true
      list.textContent = t('正在读取订单…', 'Loading orders…')
      try {
        const { orders, supportEmail } = await request({ action: 'orders' })
        if (!list.isConnected) return
        contact.hidden = true
        if (/^[\w.%+-]+@[\w.-]+\.[a-z]{2,}$/i.test(supportEmail)) {
          const link = document.createElement('a')
          link.href = 'mailto:' + supportEmail
          link.textContent = supportEmail
          contact.replaceChildren(t('客服邮箱', 'Contact support') + ' ', link)
          contact.hidden = false
        }
        const selected = id && orders.find(row => row.id === id)
        const rows = selected ? [selected, ...orders.filter(row => row !== selected)] : orders
        list.replaceChildren()
        if (id && !selected) list.textContent = t('当前订单未出现在最近记录中，请核对下单账号。', 'This order is not in the recent list. Check your purchasing account.')
        else if (!rows.length) list.textContent = t('此账号暂无订单。', 'No orders for this account yet.')
        for (const order of rows) {
          if (/^[a-f0-9]{32}$/.test(order.id)) list.append(orderCard(order, order === selected))
        }
      } catch {
        list.textContent = t('订单读取失败，请刷新重试。', 'Could not load orders. Refresh to retry.')
      } finally {
        refresh.disabled = false
      }
    }
    refresh.onclick = load
    return load()
  }
  dialog.addEventListener('close', () => {
    if (!dialog.open) dialog.replaceChildren()
  })
  return { link, open }
})()
