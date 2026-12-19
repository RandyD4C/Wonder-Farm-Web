$('save').onclick = () =>
  modal(
    '存档管理',
    '<p>进度保存在当前浏览器。可以下载一份含当前进度的可玩游戏副本，在新浏览器打开副本时会接着当前进度继续。</p><button class="mainbtn" onclick="snapshot()">下载带存档的游戏</button>',
  )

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
  doc.querySelector('body').classList.remove('onStage', 'gameReady')
  doc.querySelector('#welcome').hidden = true
  for (let id of ['welcome', 'travelTools']) doc.querySelector('#' + id).replaceChildren()
  doc.querySelector('#friendAlert').hidden = true
  doc.querySelector('#friendAlert').textContent = ''
  doc.querySelector('#bazaarDue').hidden = true
  doc.querySelector('#bazaarDue').textContent = ''
  doc.querySelector('#townUfo').hidden = true
  for (let id of ['mall', 'trade', 'journal', 'isleSheet', 'social', 'clubSheet', 'pasture', 'seaSheet', 'oceanHub', 'gardenRoom', 'bazaarRoom', 'defense', 'sling', 'heist']) {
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

  // Pending operations are bound to this browser's online identity.
  const { pendingTrade, ...portable } = s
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
