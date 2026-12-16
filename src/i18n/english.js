// UI strings only. Names and game data keep their original save format.
var gameEnglish = (() => {
  const phrases = new Map()
  const define = (lines) => {
    for (const line of lines.trim().split('\n')) {
      const divider = line.indexOf('=')
      if (divider > 0) phrases.set(line.slice(0, divider), line.slice(divider + 1))
    }
  }
  defineEnglishPhrases(define)
  const containsHan = /[\u3400-\u9fff]/
  const keys = [...phrases.keys()].sort((a, b) => b.length - a.length)
  const matcher = new RegExp(keys.map((k) => k.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&')).join('|'), 'g')
  function translate(str) {
    if (!containsHan.test(str)) return str
    let s = str.replace(/\s+/g, ' ').trim()
    if (phrases.has(s)) return phrases.get(s)
    s = s
      .replace(/已选中第 (\d+) 块新田，在种子袋里选一种作物吧。/, 'Plot $1 is ready. Choose a seed.')
      .replace(/第 (\d+) 块田已种下/, 'Plot $1 · Planted ')
      .replace(/已选中第 (\d+) 块田/, 'Selected plot $1')
      .replace(/第 (\d+) 块田/, 'Plot $1')
      .replace(/累计收获 鸡蛋 (\d+) 枚 · 牛奶 (\d+) 瓶/, 'Total · Eggs $1 · Milk $2')
      .replace(/模拟充值 RM (\d+)，获得 (\d+) 钻石/, 'Demo RM $1 for $2 gems')
      .replace(/买入一粒([^，]+)种子，放入种子袋/, 'Buy 1 $1 seed for later')
      .replace(/购买([^，]+)种子还差 ([\d,]+) 金币。/, 'Need $2 more coins for a $1 seed.')
      .replace(/(\d+) 位居民/, '$1 residents')
      .replace(/(\d+) 秒生产一次/, '$1s per cycle')
      .replace(/(\d+) 份饲料，/, '$1 feed · ')
      .replace(/(\d+) 秒产出/, '$1s for ')
      .replace(/(\d+) 秒产/, '$1s for ')
      .replace(/(\d+) 秒后完成/, '$1s left')
      .replace(/(\d+) 秒后到站/, '$1s to arrival')
      .replace(/(\d+) 秒成熟 · 基础售价/, '$1s · Base')
      .replace(/(\d+) 秒成熟/, '$1s left')
      .replace(/(\d+) 秒刷新/, '$1s')
      .replace(/(\d+) 秒后/, 'in $1s')
      .replace(/(\d+) 秒/, '$1s')
      .replace(/^(\d+(\.\d+)?)万$/, (_, n) => Number(n) * 10 + 'k')
    // Single pass to keep English proper names distinct from source text.
    return s
      .replace(matcher, (k) => ' ' + phrases.get(k) + ' ')
      .replace(/[，、]/g, ', ')
      .replace(/。/g, '. ')
      .replace(/！/g, '! ')
      .replace(/（/g, '(')
      .replace(/）/g, ')')
      .replace(/\s+/g, ' ')
      .replace(/ ([.!?,])/g, '$1')
      .replace(/# /g, '#')
      .trim()
  }
  const attrs = ['aria-label', 'title', 'placeholder']
  const saved = new WeakMap(),
    ignored = 'script,style,[data-intl-ignore]'
  function apply(node, attribute) {
    const raw = attribute ? node.getAttribute(attribute) : node.data
    if (raw == null) return
    let row = saved.get(node)
    const previous = row?.[attribute]
    if (previous && raw === previous.value) return
    if (previous) delete row[attribute]
    if (!containsHan.test(raw)) return
    const value = translate(raw)
    if (value === raw) return
    if (!row) saved.set(node, (row = {}))
    row[attribute] = { raw, value }
    if (attribute) node.setAttribute(attribute, value)
    else node.data = value
  }
  function revert(node, attribute) {
    const prev = saved.get(node)?.[attribute]
    if (!prev) return
    if (attribute) {
      if (node.getAttribute(attribute) === prev.value) node.setAttribute(attribute, prev.raw)
    } else if (node.data === prev.value) node.data = prev.raw
    delete saved.get(node)[attribute]
  }
  function visit(node, fn) {
    if (node.nodeType === 3) {
      fn(node, '')
      return
    }
    if (node.nodeType !== 1 || node.matches(ignored)) return
    for (const k of attrs) if (node.hasAttribute(k)) fn(node, k)
    for (let p = node.firstChild; p; p = p.nextSibling) visit(p, fn)
  }
  const talk = new MutationObserver((records) => {
    for (const r of records) {
      let container = r.target.nodeType === 1 ? r.target : r.target.parentElement
      if (!container?.isConnected || container.closest(ignored)) continue
      if (r.type === 'childList') {
        for (const node of r.addedNodes) if (node.isConnected) visit(node, apply)
      } else apply(r.target, r.attributeName || '')
    }
    talk.takeRecords()
  })
  let active = false
  function setLanguage(enable) {
    talk.disconnect()
    active = Boolean(enable)
    document.documentElement.classList.toggle('enFarm', active)
    visit(document.documentElement, active ? apply : revert)
    if (active)
      talk.observe(document.documentElement, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: attrs,
      })
  }
  setLanguage.copySource = () => {
    if (!active) return document.documentElement.cloneNode(true)
    setLanguage(false)
    try {
      return document.documentElement.cloneNode(true)
    } finally {
      setLanguage(true)
    }
  }
  return setLanguage
})()
