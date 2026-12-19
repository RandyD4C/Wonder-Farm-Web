// The game never handles card details or applies a receipt to the wallet.
// A return from either provider opens a fresh, server-verified farm.
const testCheckout = (() => {
  const checkout = globalThis.farmCloud?.checkout
  const t = labelOf
  const providers = {
    stripe: 'https://checkout.stripe.com',
    paypal: 'https://www.sandbox.paypal.com',
  }

  function productName(id) {
    const pack = gemPacks.find(item => item.id === id)
    if (pack) return num(pack.base + pack.gift) + t(' 钻石', ' gems')
    if (Object.hasOwn(farmClub.offers, id)) return farmClub.name(id)
    return t('测试购买', 'Test purchase')
  }

  function ledger({ at, i, delta, balance, provider, sen }, icon) {
    const method = provider === 'stripe' ? 'Stripe' : 'PayPal'
    const date = new Date(at).toLocaleDateString(t('zh-CN', 'en-GB'))
    const credit = delta ? '+' + num(delta) + t(' 钻石', ' gems') : t('已解锁', 'Unlocked')

    return `<div class="ledgerRow" data-intl-ignore>${icon}
      <div><strong>${t('测试 · ', 'Test · ')}${productName(i)}</strong>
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
    button.onclick = () => navigate(run)
    $('body').querySelector('.checkout').append(button)
    return button
  }

  function redirect(order) {
    const url = new URL(order.url)
    if (url.origin !== providers[order.provider]) throw Error('invalid_provider')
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
      if (error.message === 'in_progress' || error.message === 'unavailable_product') {
        location.reload()
        return
      }
      status.textContent = t('连接失败，请重试。', 'Couldn’t connect. Try again.')
    }
  }

  function open(id) {
    if (!checkout) return
    if (checkout.result) return receipt(checkout.result)

    const pack = gemPacks.find(item => item.id === id)
    const cost = pack ? pack.price.toFixed(2) : farmClub.offers[id][2]
    show(t('测试支付', 'Test payment'), `
      <strong>${productName(id)} · RM ${cost}</strong>
      <div>${t('仅使用测试账号或测试卡，不会真实扣款。', 'Use a test card or sandbox account. No real charges.')}</div>`)

    for (const provider of checkout.methods) {
      const label = provider === 'stripe' ? t('银行卡 · Stripe', 'Bank card · Stripe') : 'PayPal'
      const button = action(label, async () => {
        const order = await checkout.request({ action: 'start', product: id, provider })
        if (order.status === 'open') return redirect(order)
        checkout.busy = false
        receipt(order)
      })
      button.dataset.provider = provider
    }
  }

  function receipt(order) {
    const { status, product, id } = order
    const messages = {
      paid: t('测试购买成功', 'Test purchase complete'),
      cancelled: t('测试支付已取消', 'Test payment cancelled'),
      open: t('测试支付未完成', 'Unfinished test payment'),
      pending: t('正在确认测试支付', 'Test payment pending'),
      unavailable: t('无法连接测试支付平台', 'Test checkout unavailable'),
      review: t('权益已过期或已领取，未重复发放。', 'Offer expired or already claimed. No rewards added.'),
    }
    const provider = order.provider === 'stripe' ? 'Stripe' : 'PayPal'
    const detail = product ? productName(product) + ' · RM ' + (order.sen / 100).toFixed(2) + ' · ' + provider : ''
    const bonus = order.first ? t('赠送金冠小鸡', 'Royal Chick added') : ''
    show(messages[status], `<div data-receipt>${detail}</div>${bonus}`)
    if (['paid', 'cancelled', 'review'].includes(status)) {
      checkout.result = null
      return
    }

    checkout.result = order
    const path = id ? '/?checkout=' + encodeURIComponent(id) : '/'
    if (status === 'open') action(t('继续支付', 'Resume checkout'), () => redirect(order))
    action(t('查看支付状态', 'Check payment'), () => location.replace(path), status === 'open')
    if (id && status !== 'pending') {
      action(t('取消支付', 'Cancel checkout'), () => location.replace(path + '&cancel=1'), true)
    }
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

  return { open, landing, ledger }
})()
