let sound = null, enabled = true
const volumes = { music: 80, effects: 80 }
const audioGains = {}
const audioKey = key + ':audio'
try {
  const saved = JSON.parse(localStorage.getItem(audioKey))
  enabled = saved?.muted !== true
  for (const name of Object.keys(volumes)) {
    const level = saved?.[name]
    if (Number.isInteger(level) && level >= 0 && level <= 100) volumes[name] = level
  }
} catch {
  // Audio preferences are local to this browser and optional.
}
function saveAudio() {
  try {
    localStorage.setItem(audioKey, JSON.stringify({ muted: !enabled, ...volumes }))
  } catch {}
}
function audioChannel(name) {
  if (!audioGains[name]) {
    const gain = sound.createGain()
    gain.gain.value = volumes[name] / 100
    gain.connect(sound.destination)
    audioGains[name] = gain
  }
  return audioGains[name]
}
function silenceTones() {
  for (const name of Object.keys(audioGains)) {
    audioGains[name].disconnect()
    delete audioGains[name]
  }
}
function ding(f, vol = 0.055, len = 0.42, delay = 0, channel = 'effects') {
  if (!enabled || !sound) return
  let a = sound.createOscillator(),
    g = sound.createGain(),
    t = sound.currentTime + delay
  a.connect(g)
  g.connect(audioChannel(channel))
  a.frequency.value = f
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  a.start(t)
  a.stop(t + len + 0.03)
}
function chime(list) {
  list.forEach((f, i) => ding(f, 0.052, 0.8, i * 0.095))
}
function soundUI() {
  const icon =
    '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3zM' +
    (enabled ? '16 8q4 4 0 8M19 5q7 7 0 14' : '16 9l6 6m0-6l-6 6') +
    '"/></svg>'
  $('audio').innerHTML = icon
  if ($('heistAudio')) {
    $('heistAudio').innerHTML = icon
    $('heistAudio').setAttribute('aria-pressed', enabled)
  }
  $('muteSound').textContent = enabled ? labelOf('静音', 'Mute sound') : labelOf('开启声音', 'Unmute sound')
  $('musicVolume').previousElementSibling.textContent = labelOf('音乐', 'Music')
  $('effectsVolume').previousElementSibling.textContent = labelOf('音效', 'Effects')
}
async function startAudio() {
  if (!enabled) return
  try {
    sound ??= new AudioContext()
    if (sound.state !== 'running') await sound.resume()
    battleMusic.sync()
  } catch {
    enabled = false
    soundUI()
    note('当前浏览器无法播放音频。')
  }
}
// A restored game can open directly on the map without visiting the title.
function unlockAudio(event) {
  if (!event.isTrusted || !enabled || sound?.state === 'running') return
  if (event.target.closest?.('#entrySound, #heistAudio, #guardAudio, #muteSound')) return
  if (event.type === 'keydown' && (event.repeat || event.ctrlKey || event.altKey || event.metaKey)) return
  startAudio()
}
for (const event of ['pointerup', 'click', 'keydown']) document.addEventListener(event, unlockAudio, true)

async function toggleSound() {
  enabled = !enabled
  saveAudio()
  soundUI()
  if (enabled) {
    await startAudio()
    chime([523, 659, 784])
  } else {
    battleMusic.sync()
    heistMusic.pause()
    silenceTones()
  }
}
$('muteSound').onclick = toggleSound
for (const name of Object.keys(volumes)) {
  const input = $(name + 'Volume')
  input.value = volumes[name]
  input.oninput = () => {
    volumes[name] = input.valueAsNumber
    audioGains[name]?.gain.setTargetAtTime(volumes[name] / 100, sound.currentTime, 0.01)
    saveAudio()
  }
  if (name === 'effects') input.onchange = () => ding(659)
}
const audioPanel = $('audioPanel')
const audioPosition = new ResizeObserver(() => {
  const box = $('audio').getBoundingClientRect()
  const half = audioPanel.offsetWidth / 2 + 8
  audioPanel.style.left = Math.max(half, Math.min(innerWidth - half, box.left + box.width / 2)) + 'px'
  audioPanel.style.top = box.bottom + 10 + 'px'
})
audioPanel.onbeforetoggle = ({ newState }) => {
  if (newState === 'closed') return audioPosition.disconnect()
  soundUI()
  audioPosition.observe($('audio'))
  audioPosition.observe(document.documentElement)
}
let beat = 0
setInterval(() => {
  if (!enabled || !sound || document.hidden || battleMusic.active() || heistMusic.active()) return
  let n = [
    0, 7, 12, 14, 16, 12, 7, 4, 5, 9, 12, 16, 19, 16, 12, 9, 7, 11, 14, 19, 14, 11, 7, 2, 5, 9, 12, 14, 9, 7,
    4, 2,
  ][beat++ % 32]
  ding(196 * 2 ** (n / 12), 0.048, 1.5, 0, 'music')
}, 435)
