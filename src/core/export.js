$('save').onclick = () => {
  if (!cloudFarm) {
    modal(
      '存档管理',
      '<p>进度保存在当前浏览器。可以下载一份含当前进度的可玩游戏副本，在新浏览器打开副本时会接着当前进度继续。</p><button class="mainbtn" onclick="snapshot()">下载带存档的游戏</button>',
    )
    return
  }

  const t = labelOf
  modal(t('账号与存档', 'Account & save'), `
    <div data-intl-ignore>
      <b id="accountEmailLabel"></b>
      <span id="cloudStatus" role="status"></span>
      <p id="cloudError" role="alert"></p>
      <button class="mainbtn" id="syncNow">${t('立即同步', 'Sync now')}</button>
      <button class="secondary" id="downloadCopy">${t('下载离线副本', 'Download offline copy')}</button>
      <button class="accountLink" id="signOut">${t('退出登录', 'Sign out')}</button>
    </div>`)
  $('accountEmailLabel').textContent = cloudFarm.email
  showCloudStatus(cloudFarm.state)
  $('downloadCopy').onclick = snapshot

  async function sync(exit) {
    const error = $('cloudError')
    const button = $('signOut')
    button.disabled = true
    error.textContent = ''
    try {
      persistFarm(s)
      await cloudFarm.flush()
      if (exit) await cloudFarm.signOut()
    } catch {
      error.textContent = t('请联网并完成同步后再退出。', 'Reconnect and sync before signing out.')
    } finally {
      button.disabled = false
    }
  }

  $('syncNow').onclick = () => sync(false)
  $('signOut').onclick = () => sync(true)
}

// Inline the same resources, in document order, so a downloaded copy also
// works offline and can export another copy without contacting the server.
async function inlineResources(doc) {
  const files = doc.querySelectorAll(
    'link[href^="styles/"], script[src^="src/"], img[src^="src/"], source[srcset^="src/"]',
  )
  await Promise.all(
    Array.from(files, async (file) => {
      const css = file.tagName === 'LINK'
      const attr = css ? 'href' : file.tagName === 'SOURCE' ? 'srcset' : 'src'
      const url = file.getAttribute(attr)
      const response = await fetch(url)
      if (!response.ok) throw new Error('Unable to load ' + url)
      if (file.tagName === 'IMG' || file.tagName === 'SOURCE') {
        const blob = await response.blob()
        const data = await new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result)
          reader.onerror = () => reject(reader.error)
          reader.readAsDataURL(blob)
        })
        file.setAttribute(attr, data)
        return
      }
      const inline = document.createElement(css ? 'style' : 'script')
      inline.textContent = await response.text()
      file.replaceWith(inline)
    }),
  )
}

async function snapshot() {
  let doc =
    typeof gameEnglish === 'function' && gameEnglish.copySource
      ? gameEnglish.copySource()
      : document.documentElement.cloneNode(true)
  doc.querySelector('body').classList.remove('onStage', 'onFifth', 'gameReady')
  const island = doc.querySelector('#fifthIsland')
  island.hidden = true
  island.className = ''
  island.replaceChildren()
  const onlineOnly = '#accountPanel, #cloudNotice, #cloudConflict, [data-install], iframe, script[src^="http"]'
  for (const el of doc.querySelectorAll(onlineOnly)) {
    el.remove()
  }
  doc.querySelector('#save').textContent = ''
  doc.querySelector('#welcome').hidden = true
  for (let id of ['welcome', 'travelTools']) doc.querySelector('#' + id).replaceChildren()
  doc.querySelector('#friendAlert').hidden = true
  doc.querySelector('#friendAlert').textContent = ''
  doc.querySelector('#bazaarDue').hidden = true
  doc.querySelector('#bazaarDue').textContent = ''
  doc.querySelector('#townUfo').hidden = true
  doc.querySelector('#manorRise').hidden = true
  for (let id of ['mall', 'trade', 'journal', 'manorSheet', 'isleSheet', 'social', 'clubSheet', 'pasture', 'seaSheet', 'oceanHub', 'gardenRoom', 'bazaarRoom', 'defense', 'sling', 'heist']) {
    const panel = doc.querySelector('#' + id)
    panel.removeAttribute('open')
    panel.replaceChildren()
  }
  doc.querySelector('#modal').removeAttribute('open')
  doc.querySelector('#body').innerHTML = ''
  doc.querySelector('#toast').className = ''
  doc.querySelector('#seeds').innerHTML = ''
  for (const id of ['seaRoutes', 'seaLog', 'seaMap', 'seaSpot']) doc.querySelector('#' + id).replaceChildren()
  let id = 'windbell-copy-' + Date.now()

  // Neither account-specific data nor unsettled market operations are portable.
  const { pendingTrade, farmer, ...portable } = s
  doc.querySelector('#save-data').textContent = JSON.stringify({ key: id, embedded: portable }).replace(
    /</g,
    '\\u003c',
  )
  try {
    await inlineResources(doc)
  } catch (error) {
    console.error(error)
    note(
      labelOf(
        '导出失败，请检查本地服务器或网络连接。',
        'Export failed. Check the server or network connection.',
      ),
    )
    return
  }
  let a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob(['<!doctype html>', doc.outerHTML], { type: 'text/html;charset=utf-8' }),
  )
  a.download = '风铃岛-' + Date.now() + '.html'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  closeModal()
}
