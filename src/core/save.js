let canStore = true,
  staleBook = false
function olderJournal() {
  if (cloudFarm) return cloudFarm.state === 'conflict' || cloudFarm.state === 'closed'
  try {
    return (JSON.parse(localStorage.getItem(key))?.journal?.revision || 0) > bookState.revision
  } catch {
    return false
  }
}
function showCloudStatus(state) {
  const t = labelOf
  if (state === 'closed') {
    staleBook = true
    return
  }

  if (state === 'conflict') {
    staleBook = true
    if ($('cloudConflict')) return
    $('cloudNotice')?.remove()

    const dialog = document.createElement('dialog')
    dialog.id = 'cloudConflict'
    dialog.dataset.intlIgnore = ''
    dialog.innerHTML = `
      <h2>${t('云存档已更新', 'Your cloud save changed')}</h2>
      <p>${t('请重新加载最新进度。本页未同步的更改可下载为离线副本。',
        'Reload to use the latest farm. You can keep unsynced changes in an offline copy.')}</p>
      <button class="mainbtn">${t('加载最新进度', 'Reload farm')}</button>
      <button class="secondary">${t('下载离线副本', 'Download offline copy')}</button>`
    dialog.querySelector('.mainbtn').onclick = cloudFarm.reload
    dialog.querySelector('.secondary').onclick = snapshot
    dialog.oncancel = event => event.preventDefault()
    document.body.append(dialog)
    dialog.showModal()
    return
  }

  const saved = state === 'saved'
  const offline = state === 'offline'
  $('save').textContent = saved ? t('云端已保存 · 存档管理', 'Cloud saved · Manage save')
    : offline ? t('同步失败 · 重试', 'Sync failed · Retry') : t('正在同步…', 'Saving…')
  const detail = $('cloudStatus')
  if (detail) detail.textContent = $('save').textContent.split(' · ')[0]

  if (offline && !$('cloudNotice')) {
    const notice = document.createElement('button')
    notice.id = 'cloudNotice'
    notice.dataset.intlIgnore = ''
    notice.textContent = t('未同步，已保留在本机 · 重试', 'Changes on this device only · Retry sync')
    notice.onclick = () => cloudFarm.flush().catch(() => {})
    document.body.append(notice)
  } else if (saved) {
    $('cloudNotice')?.remove()
  }
}

function persistFarm(progress) {
  if (cloudFarm) {
    cloudFarm.stage(progress, farmPlayers.sharedProfile())
  } else {
    localStorage.setItem(key, JSON.stringify(progress))
    $('save').textContent = '已存于本机　·　存档管理'
  }
}

function save() {
  if (cloudFarm && !cloudFarm.onStatus) return
  if (staleBook || olderJournal()) {
    staleBook = true
    $('save').textContent = '其他页面已更新存档，请刷新'
    return
  }
  try {
    persistFarm(s)
    canStore = true
  } catch {
    canStore = false
    $('save').textContent = '无法自动保存，点击导出存档'
  }
}
