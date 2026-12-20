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
    let heading = t('云存档已更新', 'Your cloud save changed')
    if (['unverified', 'invalid'].includes(cloudFarm.rejection)) {
      heading = t('服务器未能验证更改', 'The server couldn’t verify this change')
    } else if (cloudFarm.rejection === 'too_large') {
      heading = t('存档超出云端大小限制', 'This save exceeds the cloud size limit')
    } else if (cloudFarm.rejection === 'unauthorized') {
      heading = t('请重新登录', 'Please sign in again')
    }

    dialog.innerHTML = `
      <h2>${heading}</h2>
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
  if (saved) {
    showCoins()
    market.updateDoor()
    for (const amount of document.querySelectorAll('output[data-wallet]')) {
      amount.textContent = num(cloudFarm.wallet[amount.dataset.wallet])
    }
  }

  $('save').textContent = saved ? t('云端已保存 · 存档管理', 'Cloud saved · Manage save')
    : offline ? t('同步失败 · 重试', 'Sync failed · Retry') : t('正在同步…', 'Saving…')
  const detail = $('cloudStatus')
  if (detail) detail.textContent = $('save').textContent.split(' · ')[0]

  if ((offline || state === 'pending') && !$('cloudNotice')) {
    const notice = document.createElement('dialog')
    notice.id = 'cloudNotice'
    notice.dataset.intlIgnore = ''
    notice.innerHTML = `
      <p></p>
      <button class="mainbtn">${t('重试', 'Retry')}</button>`
    notice.oncancel = event => event.preventDefault()
    notice.querySelector('button').onclick = () => cloudFarm.flush().catch(() => {})
    document.body.append(notice)
    notice.showModal()
  }

  if (offline || state === 'pending') {
    $('cloudNotice').querySelector('p').textContent = offline
      ? t('连接中断，重新连接后会自动重试。', 'Connection lost. Your farm will sync when you reconnect.')
      : t('等待服务器计时结束，将自动重试。', 'Waiting for the server timer. Your farm will retry automatically.')
  } else if (saved) {
    $('cloudNotice')?.remove()
  }
}

if (cloudFarm) {
  // Protect the interval between a local animation and its server receipt.
  // Keep the connection and conflict dialogs usable while play is paused.
  function waitForSave(event) {
    if (event.target.closest?.('#cloudNotice, #cloudConflict')) return
    if (!cloudFarm.paused) return
    event.preventDefault()
    event.stopImmediatePropagation()
    // A sweep already committed on pointerup. Its follow-up click must not
    // replace the harvest or planting summary with a saving notice.
    if (event.type === 'click' && !(event.target.closest?.('#mapViewport') && farmSweep.active())) {
      note(labelOf('正在同步…', 'Saving…'))
    }
  }

  for (const type of ['pointerdown', 'click', 'keydown']) {
    document.addEventListener(type, waitForSave, true)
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
  // Protect XP from older tabs, including on their pagehide autosave.
  if (manor.sync()) bookState.revision++
  try {
    persistFarm(s)
    canStore = true
  } catch {
    canStore = false
    $('save').textContent = '无法自动保存，点击导出存档'
  }
}
