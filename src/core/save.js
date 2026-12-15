let canStore = true,
  staleBook = false
function olderJournal() {
  try {
    return (JSON.parse(localStorage.getItem(key))?.journal?.revision || 0) > bookState.revision
  } catch {
    return false
  }
}
function save() {
  if (staleBook || olderJournal()) {
    staleBook = true
    $('save').textContent = '其他页面已领取奖励，请刷新'
    return
  }
  try {
    localStorage.setItem(key, JSON.stringify(s))
    canStore = true
    $('save').textContent = '已存于本机　·　存档管理'
  } catch {
    canStore = false
    $('save').textContent = '无法自动保存，点击导出存档'
  }
}
