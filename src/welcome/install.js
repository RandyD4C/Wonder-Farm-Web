// Chrome can offer installation while the player is still signing in.
(() => {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  const android = /Android/.test(navigator.userAgent)
  if (!window.isSecureContext || (!ios && !android)) return
  if (navigator.standalone || window.matchMedia('(display-mode: standalone)').matches) return

  let deferredPrompt
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    deferredPrompt = event
  })

  function installed() {
    deferredPrompt = null
    window.installGame = null

    const button = document.getElementById('entryInstall')
    if (button === document.activeElement) document.getElementById('entryAccount')?.focus()
    button?.remove()
  }

  window.addEventListener('appinstalled', installed)

  window.installGame = async () => {
    if (deferredPrompt) {
      const request = deferredPrompt
      deferredPrompt = null

      try {
        const choice = await request.prompt()
        if (choice?.outcome === 'accepted') installed()

        return
      } catch {
        // The browser can withdraw a prompt. Its menu is still available.
      }
    }

    const steps = ios
      ? labelOf(
          '在 Safari 中点「共享」→「添加到主屏幕」。若有「作为网页 App 打开」选项，请开启后再点「添加」。',
          'In Safari, tap Share → Add to Home Screen. Turn on Open as Web App if shown, then tap Add.',
        )
      : labelOf(
          '在 Chrome 中打开游戏，点右上角的 ⋮ →「安装并创建快捷方式」→「安装」。',
          'Open the game in Chrome. Tap ⋮ → Install and create shortcut → Install.',
        )

    modal(labelOf('安装游戏', 'Install game'), steps)
  }
})()
