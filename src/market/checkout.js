// The game never handles card details or applies a receipt to the wallet.
// A return from either provider opens a fresh, server-verified farm.
const farmCheckout = (() => {
  const checkout = globalThis.farmCloud?.checkout
  const t = labelOf
  const sandbox = checkout?.sandbox !== false
  const finished = ['paid', 'cancelled', 'declined', 'review', 'ineligible', 'not_found', 'season_ending']
  let pendingButton
  const providers = {
    stripe: 'https://checkout.stripe.com',
    paypal: sandbox ? 'https://www.sandbox.paypal.com' : 'https://www.paypal.com',
  }

  // An authenticated product map replaces the older store-wide options.
  // A missing SKU in that map is closed, even if another pack is for sale.
  function methodsFor(id) {
    if (!checkout || checkout.onHold || (id === 'gift' && !sandbox)) return []
    const choices = checkout.products !== undefined
      ? checkout.products?.[id]
      : id === 'member' ? checkout.subscriptions : checkout.methods
    return Array.isArray(choices) ? choices.filter(name => Object.hasOwn(providers, name)) : []
  }

  function productName(id) {
    const pack = gemPacks.find(item => item.id === id)
    if (pack) return num(pack.base + pack.gift) + t(' 钻石', ' gems')
    if (Object.hasOwn(farmClub.offers, id)) return farmClub.name(id)
    return t('购买', 'Purchase')
  }

  function ledger({ at, i, delta, balance, provider, sen, type }, icon) {
    const prefix = type === 'sandbox' ? t('测试 · ', 'Test · ') : ''
    const method = provider === 'stripe' ? 'Stripe' : 'PayPal'
    const date = new Date(at).toLocaleDateString(t('zh-CN', 'en-GB'))
    const credit = delta ? '+' + num(delta) + t(' 钻石', ' gems') : t('已解锁', 'Unlocked')

    return `<div class="ledgerRow" data-intl-ignore>${icon}
      <div><strong>${prefix}${productName(i)}</strong>
        <small>${date} · ${method} · RM ${(sen / 100).toFixed(2)}</small></div>
      <div class="income"><b>${credit}</b><small>${t('余额 ', 'Balance ')}${num(balance)}</small></div></div>`
  }

  function show(title, content) {
    modal(title, `<div class="checkout" data-intl-ignore>${content}<div role="status"></div></div>`)
  }

  function action(label, run, secondary = false) {
    const button = document.createElement('button')
    button.className = secondary ? 'secondary' : 'mainbtn'
    button.textContent = label
    button.onclick = run ? () => navigate(run) : closeModal
    $('body').querySelector('.checkout').append(button)
    return button
  }

  function helpButton(id, guide = false) {
    if (typeof purchaseCareUI === 'undefined') return
    const label = guide ? t('购买保障与退款说明', 'Purchase and refund terms') : t('订单与购买保障', 'Orders and support')
    const button = action(label, null, true)
    button.onclick = () => {
      if (!checkout.busy) purchaseCareUI.open(id, guide)
    }
  }

  function redirect(order) {
    const url = new URL(order.url)
    if (url.origin !== providers[order.provider] || url.username || url.password) throw Error('invalid_provider')
    location.assign(url.href)
  }

  async function navigate(run) {
    if (checkout.busy) return
    if (!canStore || olderJournal()) return note(t('请先同步存档。', 'Sync your farm first.'))

    checkout.busy = true
    const status = $('body').querySelector('[role="status"]')
    status.textContent = t('正在连接…', 'Connecting…')
    try {
      await cloudFarm.flush()
      await run()
    } catch (error) {
      checkout.busy = false
      if (['in_progress', 'unavailable_product', 'payment_review'].includes(error.message)) {
        location.reload()
        return
      }
      status.textContent = t('连接失败，请重试。', 'Couldn’t connect. Try again.')
    }
  }

  function renewalTerms(cost) {
    const terms = t(
      '我同意每 30 天自动扣款 RM ' + cost + '。可在庄园月卡中随时取消，已付权益保留至到期。',
      'I agree to pay RM ' + cost + ' every 30 days until I cancel. Cancel anytime in Farm Club and keep paid access until it expires.',
    )
    return `<label><input type="checkbox" data-renewal><span>${terms}</span></label>`
  }

  function confirmRenewal() {
    const consent = $('body').querySelector('[data-renewal]')
    if (!consent) return
    const buttons = $('body').querySelectorAll('[data-provider]')
    function update() {
      for (const button of buttons) button.disabled = !consent.checked
    }
    consent.onchange = update
    update()
  }

  function open(id) {
    if (!checkout || checkout.onHold) return
    if (checkout.result) return receipt(checkout.result)
    const recurring = id === 'member'
    const methods = methodsFor(id)
    if (!methods.length) return

    const pack = gemPacks.find(item => item.id === id)
    const cost = pack ? pack.price.toFixed(2) : farmClub.offers[id][2]
    const warning = sandbox ? t('仅使用测试账号或测试卡，不会真实扣款。', 'Use a test card or sandbox account. No real charges.') : ''
    const offer = recurring ? productName(id) : productName(id) + ' · RM ' + cost
    const season = id === 'pass' ? t('仅解锁本赛季的高级奖励。', 'Premium rewards for this season only.') : ''
    show(sandbox ? t('测试支付', 'Test payment') : t('确认购买', 'Confirm purchase'), `
      <strong>${offer}</strong>
      ${season ? '<div>' + season + '</div>' : ''}
      ${warning ? '<div>' + warning + '</div>' : ''}
      ${recurring ? renewalTerms(cost) : ''}`)

    for (const provider of methods) {
      const label = provider === 'stripe' ? t('银行卡 · Stripe', 'Bank card · Stripe') : t('PayPal · 马来西亚', 'PayPal · Malaysia')
      const button = action(label, async () => {
        const order = await checkout.request({ action: recurring ? 'subscribe' : 'start', product: id, provider })
        if (order.status === 'open') return redirect(order)
        checkout.busy = false
        receipt(order)
      })
      button.dataset.provider = provider
    }
    confirmRenewal()
    helpButton(null, true)
  }

  function date(at) {
    return new Date(at).toLocaleString(t('zh-CN', 'en-GB'), { dateStyle: 'medium', timeStyle: 'short' })
  }

  function stopRenewal() {
    const club = checkout?.club
    if (!club || club.renewal === 'stopped') return
    const until = club.paidUntil > gameTime()
      ? t('已付权益保留至 ', 'You keep access until ') + date(club.paidUntil) + t('。', '.')
      : t('将停止自动续费。', 'This stops future renewals.')
    show(t('取消自动续费？', 'Cancel renewal?'), until)
    action(t('确认取消续费', 'Cancel renewal'), async () => {
      await checkout.request({ action: 'cancelRenewal', id: club.id })
      history.replaceState(null, '', '/#membership')
      location.reload()
    })
    action(t('保留自动续费', 'Keep renewal'), null, true)
  }

  function waiting() {
    return Boolean(pendingButton?.isConnected && $('modal').open)
  }

  // A webhook can finish the order and clear the account's checkout lock.
  // Keep checking this specific order, even when Club management is available.
  function watchPayment(id, button, reload) {
    const dialog = $('modal')
    const status = $('body').querySelector('[role="status"]')
    const delays = [2, 3, 5, 5, 5, 10, 15, 15]
    let timer
    pendingButton = button
    const current = () => pendingButton === button && waiting()

    function stop() {
      clearTimeout(timer)
      dialog.removeEventListener('close', onClose)
      if (pendingButton === button) pendingButton = null
    }
    function onClose() {
      // A queued close event can belong to an earlier use of this dialog.
      if (!current()) stop()
    }
    function schedule() {
      if (!delays.length) {
        status.textContent = t('暂未确认到账，请稍后点击「查看支付状态」。无需重复付款。',
          'Still waiting for confirmation. Use “Check payment” again later. Don’t pay again.')
        return
      }
      timer = setTimeout(check, delays.shift() * 1000)
    }
    async function check() {
      if (!current() || checkout.busy || !canStore || olderJournal()) return stop()
      if ($('purchaseCare')?.open) return schedule()
      button.disabled = true
      let result
      try {
        await cloudFarm.flush()
        if (!current()) return stop()
        result = await checkout.request({ action: 'check', id })
      } catch {
        // A lost response is not a failed payment. Keep the manual check.
      } finally {
        button.disabled = false
      }
      if (!current() || checkout.busy || !canStore || olderJournal()) return stop()
      if ($('purchaseCare')?.open || result?.id !== id || !finished.includes(result.status)) return schedule()

      // Reopen the authoritative save and its receipt together. The polling
      // response alone must never change a player's wallet or membership.
      return navigate(() => {
        if (current()) reload()
        else checkout.busy = false
      })
    }

    dialog.addEventListener('close', onClose)
    status.textContent = t('正在自动查询，到账后会更新庄园。请勿重复付款。',
      'Checking automatically. Your farm will refresh once confirmed. Don’t pay again.')
    schedule()
  }

  function receipt(order) {
    const { status, product, id } = order
    const messages = {
      paid: sandbox ? t('测试购买成功', 'Test purchase complete') : t('购买成功', 'Purchase complete'),
      cancelled: sandbox ? t('测试支付已取消', 'Test payment cancelled') : t('已取消支付', 'Payment cancelled'),
      declined: t('PayPal 拒绝了此次付款', 'PayPal declined this payment'),
      open: sandbox ? t('测试支付未完成', 'Unfinished test payment') : t('支付未完成', 'Unfinished payment'),
      pending: sandbox ? t('正在确认测试支付', 'Test payment pending') : t('正在确认支付', 'Payment pending'),
      unavailable: sandbox ? t('无法连接测试支付平台', 'Test checkout unavailable') : t('暂时无法支付', 'Checkout unavailable'),
      review: t('支付待审核，未发放奖励', 'Payment under review'),
      not_found: t('请使用下单的账号登录', 'Sign in to the account used at checkout'),
      ineligible: t('仅限马来西亚 PayPal 账号', 'Use a Malaysian PayPal account'),
      season_ending: t('本季即将结束', 'Season ending soon'),
    }
    const provider = order.provider === 'stripe' ? 'Stripe' : 'PayPal'
    const detail = product ? productName(product) + ' · RM ' + (order.sen / 100).toFixed(2) + ' · ' + provider : ''
    const bonus = order.first ? t('赠送金冠小鸡', 'Royal Chick added') : ''
    const terms = order.recurring && status === 'open' ? renewalTerms((order.sen / 100).toFixed(2)) : ''
    let extra = ''
    if (status === 'declined') {
      extra = t('请回到商城重新下单，在 PayPal 选择其他付款方式。', 'Return to the shop and choose another payment method in PayPal.')
    }
    if (status === 'season_ending') {
      extra = t('本赛季最后 30 分钟无法使用银行卡购买。', 'Card checkout closes 30 minutes before the season ends.')
    }
    const reference = /^[a-f0-9]{32}$/.test(id) ? `<div class="careReference">${t('订单号', 'Order ID')} <code>${id}</code></div>` : ''
    show(messages[status], `<div data-receipt>${detail}</div>${bonus}${terms}<div>${extra}</div>${reference}`)
    if (finished.includes(status)) {
      checkout.result = null
      helpButton(id)
      return
    }

    checkout.result = order
    const checkId = id || order.retryId
    const path = checkId ? '/?checkout=' + encodeURIComponent(checkId) : '/'
    if (status === 'open' && !checkout.onHold) {
      const resume = action(t('继续支付', 'Resume checkout'), () => redirect(order))
      resume.dataset.provider = order.provider
      confirmRenewal()
    }
    const check = () => checkId ? location.replace(path) : location.reload()
    const button = action(t('查看支付状态', 'Check payment'), check, status === 'open')
    if (status === 'pending' && id) watchPayment(id, button, check)
    if (status === 'pending' && id && checkout.club?.id === id && checkout.club.renewal !== 'stopped') {
      checkout.result = null
      const manage = action(t('管理庄园月卡', 'Manage Farm Club'), null, true)
      manage.onclick = () => {
        closeModal()
        clubPanel.open('member', 'topup')
      }
    }
    if (id && status !== 'pending') {
      action(t('取消支付', 'Cancel checkout'), () => location.replace(path + '&cancel=1'), true)
    }
    helpButton(checkId)
  }

  function landing() {
    if (!checkout || olderJournal()) return
    if (checkout.result.status === 'none') {
      checkout.result = null
      return
    }

    market.page('topup')
    receipt(checkout.result)
  }

  return { open, landing, ledger, date, stopRenewal, waiting, methodsFor, productName }
})()
