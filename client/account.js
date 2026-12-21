import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { openFarm } from './sync.js'
// Google Identity's approved sign-in mark, developers.google.com/identity/branding-guidelines
import googleMark from './google.png'

const loading = document.getElementById('loading')
const panel = document.createElement('section')
panel.id = 'accountPanel'
loading.append(panel)

let language = navigator.language.startsWith('zh') ? 'zh' : 'en'
let registering = false
const t = (zh, en) => language === 'zh' ? zh : en

function problem(code) {
  switch (code) {
    case 'auth/email-already-in-use':
      return t('此邮箱已注册，请登录。', 'This email is registered. Sign in instead.')
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return t('请使用更强的密码。', 'Choose a stronger password.')
    case 'auth/invalid-email':
      return t('请填写有效邮箱。', 'Enter a valid email address.')
    case 'auth/user-not-found':
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return t('请检查邮箱和密码。', 'Check your email and password.')
    case 'auth/too-many-requests':
      return t('尝试次数过多，请稍后再试。', 'Too many attempts. Try again later.')
    case 'auth/popup-blocked':
      return t('请允许弹出窗口后重试。', 'Allow pop-ups to continue with Google.')
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return ''
    default:
      return t('暂时无法连接，请检查网络后重试。', 'Couldn’t connect. Check your connection and try again.')
  }
}

function showPanel() {
  loading.classList.add('accountOpen')
  loading.removeAttribute('role')
  loading.removeAttribute('aria-label')
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en'
  document.title = t('奇迹庄园', 'Wonder Farm')
}

function unavailable(auth, error) {
  const message = auth?.emulatorConfig && error?.message === 'incompatible_server'
    ? t('本地服务器版本过旧。请在原终端按回车，等待导出完成，再运行 npm.cmd run dev 并重试。',
      'The local server needs an update. Press Enter in its terminal, wait for Export complete, then run npm.cmd run dev and retry.')
    : t('无法加载庄园，请检查网络和浏览器存储后重试。',
      'Couldn’t load your farm. Check your connection and browser storage.')

  showPanel()
  panel.innerHTML = `
    <h1>${document.title}</h1>
    <p role="alert">${message}</p>
    <button class="mainbtn">${t('重试', 'Retry')}</button>
    ${auth?.currentUser ? '<button class="accountLink">' + t('退出登录', 'Sign out') + '</button>' : ''}`
  panel.querySelector('.mainbtn').onclick = () => location.reload()
  const exit = panel.querySelector('.accountLink')
  if (exit) exit.onclick = () => signOut(auth).then(() => location.reload())
}

function showLogin(auth) {
  showPanel()
  auth.languageCode = document.documentElement.lang
  const email = panel.querySelector('#accountEmail')?.value || ''
  const submit = registering ? t('注册账号', 'Create account') : t('登录', 'Sign in')
  const googleLabel = t('使用 Google 账号继续', 'Continue with Google')

  panel.innerHTML = `
    <div class="accountHeading">
      <h1>${document.title}</h1>
      <button class="accountLink" id="accountLanguage">${t('EN', '中文')}</button>
    </div>
    ${auth.emulatorConfig ? '<small>' + t('本地测试环境，请使用测试账号。', 'Local emulator. Use test credentials only.') + '</small>' : ''}
    <form>
      <label for="accountEmail">${t('邮箱', 'Email')}</label>
      <input id="accountEmail" name="email" type="email" autocomplete="email" required>
      <label for="accountPassword">${t('密码', 'Password')}</label>
      <input id="accountPassword" name="password" type="password"
        autocomplete="${registering ? 'new-password' : 'current-password'}"
        ${registering ? 'minlength="6" placeholder="' + t('至少 6 位', 'At least 6 characters') + '"' : ''} required>
      <p role="alert" id="accountError"></p>
      <button class="mainbtn" type="submit">${submit}</button>
      <button type="button" id="googleSignIn">
        <img src="${googleMark}" width="20" height="20" alt="">
        <span>${googleLabel}</span>
      </button>
    </form>
    <div class="accountActions">
      <button class="accountLink" id="switchAccount">${registering ? t('已有账号？登录', 'Back to sign in') : t('注册账号', 'Create account')}</button>
      ${registering ? '' : '<button class="accountLink" id="forgotPassword">' + t('忘记密码', 'Forgot password?') + '</button>'}
    </div>`
  const form = panel.querySelector('form')
  const address = form.elements.email
  address.value = email
  const error = panel.querySelector('#accountError')

  async function run(task) {
    error.textContent = ''
    const buttons = panel.querySelectorAll('button')
    for (const button of buttons) button.disabled = true
    try {
      await task()
    } catch (err) {
      error.textContent = problem(err.code)
    } finally {
      for (const button of buttons) button.disabled = false
    }
  }

  form.onsubmit = event => {
    event.preventDefault()
    const login = registering ? createUserWithEmailAndPassword : signInWithEmailAndPassword
    run(() => login(auth, address.value.trim(), form.elements.password.value))
  }

  const google = panel.querySelector('#googleSignIn')
  google.onclick = async () => {
    const signIn = () => signInWithPopup(auth, new GoogleAuthProvider())
    if (!navigator.standalone) return run(signIn)

    // In an iOS Home Screen app Firebase can't detect a dismissed popup.
    // Keep the form usable. A second attempt replaces the pending popup.
    error.textContent = ''
    const label = google.querySelector('span')
    label.textContent = t('重试 Google 登录', 'Retry Google sign-in')

    try {
      await signIn()
    } catch (err) {
      if (err.code === 'auth/cancelled-popup-request') return

      label.textContent = googleLabel
      error.textContent = problem(err.code)
    }
  }

  panel.querySelector('#switchAccount').onclick = () => {
    registering = !registering
    showLogin(auth)
  }
  panel.querySelector('#accountLanguage').onclick = () => {
    language = t('en', 'zh')
    showLogin(auth)
  }

  if (!registering) {
    panel.querySelector('#forgotPassword').onclick = () => {
      if (!address.reportValidity()) return
      run(async () => {
        await sendPasswordResetEmail(auth, address.value.trim())
        error.textContent = t('如已注册，请查收重设密码邮件。', 'If registered, check your email for a reset link.')
      })
    }
  }
}

// The game uses ordered classic scripts that capture references to the farm
// during initialization. Start them only once the account's save is available.
function launchGame() {
  const template = document.getElementById('gameScripts')
  for (const file of template.content.querySelectorAll('script')) {
    const script = document.createElement('script')
    script.async = false
    script.src = file.getAttribute('src')
    script.onerror = () => unavailable()
    document.body.append(script)
  }
  template.remove()
  panel.replaceChildren()
  loading.classList.remove('accountOpen')
  document.getElementById('accountBoot').remove()
}

async function boot() {
  const response = await fetch('/api/config', { mode: 'same-origin', redirect: 'error' })
  if (!response.ok) throw Error('config')
  const { emulator, payments, ...config } = await response.json()
  const auth = getAuth(initializeApp(config))
  if (emulator) connectAuthEmulator(auth, 'http://' + emulator, { disableWarnings: true })

  let owner
  onAuthStateChanged(auth, async user => {
    if (owner) {
      if (owner !== user?.uid) {
        window.farmCloud?.close()
        location.reload()
      }
      return
    }
    if (!user) return showLogin(auth)

    owner = user.uid
    panel.replaceChildren()
    loading.classList.remove('accountOpen')
    try {
      const session = await openFarm(user, config.projectId, payments)
      if (auth.currentUser?.uid !== owner) return

      session.language = language
      session.email = user.email
      session.signOut = async () => {
        await session.flush()
        await signOut(auth)
      }
      window.farmCloud = session
      launchGame()
    } catch (error) {
      unavailable(auth, error)
    }
  })
}

boot().catch(() => unavailable())
