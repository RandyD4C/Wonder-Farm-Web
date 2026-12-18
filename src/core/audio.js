let tones
function silenceTones() {
  tones?.disconnect()
  tones = null
}
function ding(f, vol = 0.055, len = 0.42, delay = 0) {
  if (!enabled || !sound) return
  if (!tones) {
    tones = sound.createGain()
    tones.connect(sound.destination)
  }
  let a = sound.createOscillator(),
    g = sound.createGain(),
    t = sound.currentTime + delay
  a.connect(g)
  g.connect(tones)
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
  for (const button of document.querySelectorAll('#audio, #heistAudio')) {
    button.innerHTML = icon
    button.setAttribute('aria-pressed', enabled)
  }
}
$('audio').onclick = async () => {
  try {
    sound ??= new AudioContext()
    await sound.resume()
    enabled = !enabled
    soundUI()
    battleMusic.sync()
    if (enabled) chime([523, 659, 784])
    else {
      heistMusic.pause()
      silenceTones()
    }
  } catch {
    note('当前浏览器无法播放音频。')
  }
}
let beat = 0
setInterval(() => {
  if (!enabled || document.hidden || battleMusic.active() || heistMusic.active()) return
  let n = [
    0, 7, 12, 14, 16, 12, 7, 4, 5, 9, 12, 16, 19, 16, 12, 9, 7, 11, 14, 19, 14, 11, 7, 2, 5, 9, 12, 14, 9, 7,
    4, 2,
  ][beat++ % 32]
  ding(196 * 2 ** (n / 12), 0.016, 1.5)
}, 435)
