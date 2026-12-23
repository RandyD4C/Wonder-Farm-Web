function bulkSale() {
  const t = labelOf, english = bookState.language === 'en'
  const stock = P.store.slice().reverse()
  const batches = [
    ...recipes.map(([, a, b], i) => [exchangeName({ n: i + 6 }, english), [a, b]]),
    ...Object.values(recipesTown).filter(([input]) => input !== null)
      .map(([input, out]) => [exchangeName({ n: out }, english), [input]]),
    ...[0, 1, 2, 3, 4, 5, festivalRoute, craftRoute].filter(contracts.available).map(r => {
      let title = contractName(r) + t('合约', ' contract')
      if (r >= festivalRoute && contracts.available(craftRoute)) title = shipmentName(r) + ' · ' + menuName(r)
      else if (r === 5 || (r === 4 && islandProjects.open())) title = contractName(4) + ' · ' + shipmentName(r)
      return [title, contracts.offer(r).need]
    }),
  ]
  const chosen = new Set(stock.filter(storage.ordinary).map(q => q.id))
  const keep = new Set()
  const dish = plannedDish()
  if (dish) {
    batches.unshift([t('主厨特调', "Chef's special"), dish])
    keep.add(0)
  }
  const perPage = 8, pages = Math.ceil(stock.length / perPage)
  const count = n => t(n + ' 件', n + (n === 1 ? ' item' : ' items'))
  const price = amount => num(amount) + t(' 金币', ' coins')
  const ingredientNames = need => {
    const items = findGoods(need)
    return need.map((n, i) => exchangeName(typeof n === 'number' ? { n, region: items[i]?.region ?? s.isle } : n, english)).join(' + ')
  }
  let page = 0

  function edit() {
    modal(t('批量出售', 'Bulk sell'), `
      <div id="bulkSale" data-intl-ignore>
        <div class="saleChoices">
          <button id="ordinaryStock">${t('普通货品', 'Ordinary')}</button>
          <button id="allStock">${t('全选', 'All')}</button>
          <button id="clearStock">${t('清空', 'Clear')}</button>
        </div>
        <details id="saleReserve">
          <summary>${t('本次出售预留原料', 'Reserve for this sale')} <small id="reservedCount"></small></summary>
          <div class="reserveList">
            <small>${t('缺少成品时，预留能找到的原料。', 'Missing a finished product? Its available ingredients will be kept.')}</small>
            ${batches.map(([out, need], i) => `
              <label><input type="checkbox" value="${i}" ${keep.has(i) ? 'checked' : ''}>
              <span>${out} ×1
                <small>${ingredientNames(need)}</small>
              </span></label>`).join('')}
          </div>
        </details>
        <div id="saleItems"></div>
        ${pages > 1 ? `<div id="salePages" class="row">
          <button id="salePrev">${t('上一页', 'Previous')}</button><span id="salePage"></span>
          <button id="saleNext">${t('下一页', 'Next')}</button></div>` : ''}
        <div class="saleActions"><button id="saleExit">${t('仓库', 'Storage')}</button>
          <button id="reviewSale" class="mainbtn"></button></div>
      </div>`)
    $('saleExit').onclick = () => port(2)
    $('ordinaryStock').onclick = () => choose(storage.ordinary)
    $('clearStock').onclick = () => choose(() => false)
    $('allStock').onclick = () => choose(() => true)
    $('saleReserve').onchange = ({ target }) => {
      if (target.checked) keep.add(+target.value)
      else keep.delete(+target.value)
      refreshSelection()
    }
    $('saleItems').onchange = ({ target }) => {
      if (target.checked) chosen.add(+target.value)
      else chosen.delete(+target.value)
      refreshSelection()
    }
    if (pages > 1) {
      $('salePrev').onclick = () => showPage(page - 1)
      $('saleNext').onclick = () => showPage(page + 1)
    }
    showPage(page)
  }
  function choose(include) {
    chosen.clear()
    for (const q of stock) if (include(q)) chosen.add(q.id)
    refreshSelection()
  }
  function showPage(index) {
    page = index
    const list = $('saleItems')
    list.innerHTML = stock.slice(page * perPage, (page + 1) * perPage).map(q => `
      <label>
        <input type="checkbox" value="${q.id}">
        ${goodPic(q)}
        <span>${exchangeName(exchangeGood(q), english)}<small>${q.n < 6 ? q.mass + ' kg · ' : ''}${price(q.v)}</small></span>
        <b>${t('预留', 'Kept')}</b>
      </label>`).join('')
    icons(list)
    drawGoods(list)
    list.scrollTop = 0
    if (pages > 1) {
      $('salePrev').disabled = !page
      $('saleNext').disabled = page + 1 === pages
      $('salePage').textContent = (page + 1) + ' / ' + pages
    }
    refreshSelection()
  }
  function refreshSelection() {
    const { items, reserved, total } = storage.quote(chosen, [...keep].flatMap(i => batches[i][1]))
    for (const box of $('saleItems').querySelectorAll('input')) {
      box.disabled = reserved.has(+box.value)
      box.checked = !box.disabled && chosen.has(+box.value)
    }
    $('reservedCount').textContent = keep.size ? ' · ' + t('已预留 ' + reserved.size + ' 件', reserved.size + ' kept') : ''
    const review = $('reviewSale')
    review.disabled = !items.length
    review.textContent = t('核对 ', 'Review ') + count(items.length) + ' · ' + num(total)
    review.onclick = () => preview(items, total)
  }
  function preview(items, total) {
    let special = 0
    const groups = new Map()
    for (const q of items) {
      const name = exchangeName(exchangeGood(q), english)
      const group = groups.get(name) ?? { name, count: 0, value: 0, special: false }
      group.count++
      group.value += q.v
      if (!storage.ordinary(q)) {
        group.special = true
        special++
      }
      groups.set(name, group)
    }
    const summary = [...groups.values()].sort((a, b) => b.special - a.special || b.value - a.value)
    modal(t('确认出售', 'Review sale'), `
      <div id="bulkSale" data-intl-ignore>
        <div class="row"><b>${count(items.length)}</b><b>${price(total)}</b></div>
        ${special ? `<strong class="saleWarning">${t('含特殊货品和加工品 ×', 'Includes special goods or crafted batches ×')}${special}</strong>` : ''}
        <div id="saleSummary">${summary.map(group =>
          `<div class="row${group.special ? ' special' : ''}"><span>${group.name} ×${group.count}</span><b>${num(group.value)}</b></div>`
        ).join('')}</div>
        <div class="saleActions">
          <button id="editSale">${t('修改', 'Edit')}</button>
          <button id="confirmSale" class="mainbtn">${t('确认出售', 'Confirm sale')}</button>
        </div>
      </div>`)
    $('editSale').onclick = edit
    $('editSale').focus()
    $('confirmSale').onclick = () => {
      const ids = items.map(q => q.id)
      if (staleBook || olderJournal() || !storage.sell(ids, total)) {
        return port(2, t('库存已变动，请重新核对。', 'Storage changed. Check your selection again.'))
      }
      globalThis.farmCloud?.record('sellBatch', ids, total)
      bookState.revision++
      refresh()
      chime([659, 784, 988])
      port(2, t('已出售 ', 'Sold ') + count(items.length) + ' · +' + price(total))
    }
  }
  edit()
}
