const fifthAdventures = (() => {
  let current

  function close() {
    current?.close?.()
    current = null
  }

  function open(host, kind, api) {
    close()
    const root = document.createElement('section')
    root.className = 'fifth-adventure'
    root.dataset.game = kind
    root.lang = labelOf('zh-CN', 'en')
    root.dataset.intlIgnore = ''
    host.replaceChildren(root)

    function name(id) {
      if (id === api.me) return labelOf('你', 'You')
      return fifthUI.nickname(api.members.find(member => member.id === id))
    }

    async function send(move) {
      if (api.busy || root.hasAttribute('aria-busy')) return false
      root.setAttribute('aria-busy', 'true')
      try {
        return await api.send({ type: 'adventure', kind, ...move })
      } finally {
        root.removeAttribute('aria-busy')
      }
    }

    const games = { heist: fifthHeist, ufo: fifthDefense, ocean: fifthVoyage }
    current = games[kind]({
      api, root, name, send, t: labelOf,
      get state() {
        return api.game.adventures[kind]
      },
    })
    current.update()
  }

  return {
    open, close,
    update() {
      current?.update()
    },
    frame(ms) {
      current?.frame(ms)
    },
  }
})()
