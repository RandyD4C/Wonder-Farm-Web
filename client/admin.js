import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator, getAuth, GoogleAuthProvider, onAuthStateChanged,
  signInWithEmailAndPassword, signInWithPopup, signOut,
} from 'firebase/auth'
import googleMark from './google.png'

const dashboard = window.wonderReports
const element = id => document.getElementById(id)

function gate(message, mode = 'retry') {
  dashboard.clear()
  element('message').textContent = message
  element('login').hidden = mode !== 'login'
  element('retry').hidden = mode === 'login' || mode === 'wait'
  element('switch').hidden = !['forbidden', 'failed'].includes(mode)
}

async function connect() {
  const response = await fetch('/api/config', { mode: 'same-origin', redirect: 'error', cache: 'no-store' })
  if (!response.ok) throw Error('config')
  const { emulator, payments, ...config } = await response.json()
  const auth = getAuth(initializeApp(config))
  if (emulator) connectAuthEmulator(auth, 'http://' + emulator, { disableWarnings: true })
  const form = element('login')
  const signout = () => signOut(auth).catch(() => gate('无法退出，请重试。', 'failed'))
  element('switch').onclick = signout
  element('google').innerHTML = '<img width="18" height="18" alt="" src="' + googleMark + '">使用 Google 登录'
  async function login(run) {
    const buttons = form.querySelectorAll('button')
    buttons.forEach(button => { button.disabled = true })
    try {
      await run()
      form.reset()
    } catch {
      element('message').textContent = '登录未完成，请检查账号或网络后重试。'
    } finally {
      buttons.forEach(button => { button.disabled = false })
    }
  }
  form.onsubmit = event => {
    event.preventDefault()
    login(() => signInWithEmailAndPassword(auth, form.elements.email.value.trim(), form.elements.password.value))
  }
  element('google').onclick = () => login(() => signInWithPopup(auth, new GoogleAuthProvider()))

  let revision = 0
  async function load(user) {
    const request = ++revision
    const current = () => revision === request && auth.currentUser === user
    // Check the same auth session again for every billing action. Permissions
    // are evaluated by the server, independently of the report viewer.
    async function billing(command) {
      if (!current()) throw Error('unauthorized')
      const token = await user.getIdToken()
      if (!current()) throw Error('unauthorized')
      const response = await fetch('/api/admin/billing', {
        mode: 'same-origin', method: 'POST', redirect: 'error', cache: 'no-store',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(command), signal: AbortSignal.timeout(30000),
      })
      if (current() && response.status === 401) gate('登录已失效，请退出后重新登录。', 'failed')
      const settings = await response.json()
      if (!current()) throw Error('unauthorized')
      if (!response.ok) throw Error(settings.error || 'unavailable')
      return settings
    }
    try {
      const token = await user.getIdToken()
      if (!current()) return
      const response = await fetch('/api/admin/revenue', {
        mode: 'same-origin', method: 'POST', redirect: 'error', cache: 'no-store',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'overview' }), signal: AbortSignal.timeout(30000),
      })
      const data = await response.json()
      if (!current()) return
      if (response.status === 403) return gate('这个账号没有营收查看权限，请联系庄园管理员。', 'forbidden')
      if (response.status === 401) return gate('登录已失效，请退出后重新登录。', 'failed')
      if (response.status === 429) return gate('刷新过于频繁，请稍后重试。', 'failed')
      if (data.error === 'report_too_large') return gate('账本超过本页容量，已停止汇总以避免遗漏。', 'failed')
      if (!response.ok || !['sandbox', 'live'].includes(data.mode)) throw Error('report')
      dashboard.open(data, () => load(user), signout, billing)
    } catch {
      if (current()) gate('暂时无法读取营收数据，请稍后重试。', 'failed')
    }
  }
  onAuthStateChanged(auth, user => {
    revision++
    if (!user) return gate(emulator ? '本地测试环境，请使用测试账号。' : '请使用获得授权的庄园账号登录。', 'login')
    gate('正在验证管理员权限…', 'wait')
    load(user)
  })
  window.addEventListener('pagehide', () => { revision++; dashboard.clear() })
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload() })
}

if (dashboard && !dashboard.demo) {
  element('retry').onclick = () => location.reload()
  connect().catch(() => gate('无法连接登录服务，请稍后重试。'))
}
