// A 152 BPM chip tune. Schedule short phrases on the audio clock so frame rate
// and the animation speed setting never affect the beat.
const battleMusic = (() => {
  const panel = $('defense')
  const active = () => panel.open && panel.dataset.mode === 'battle'
  const step = 60 / 152 / 4
  const bass = [0, -4, -2, -5, 0, -4, -5, -7, 3, -2, 0, -4, -5, -4, -2, -5]
  // Semitones from D4. Rests leave space for the offbeat arpeggio.
  const lead = [
    [12, null, 12, 10, 9, null, 5, 7],
    [9, null, 5, null, 2, 5, 7, 9],
    [10, null, 10, 9, 7, 5, 4, 2],
    [4, null, 1, 4, 7, null, 9, 13],
    [14, null, 17, 16, 14, null, 12, 9],
    [10, null, 14, 12, 10, 9, 7, 5],
    [4, 7, 9, null, 13, null, 16, 13],
    [14, null, null, 12, 9, 7, 5, 4],
    [5, null, 9, 12, 17, null, 16, 12],
    [16, null, 14, 10, 7, null, 10, 12],
    [14, 12, 9, 5, 2, null, 5, 9],
    [10, null, 9, 5, 2, null, 9, 10],
    [13, null, 16, 19, 21, null, 19, 16],
    [17, null, 14, 12, 10, 9, 5, 2],
    [4, 7, 10, 14, 16, 14, 10, 7],
    [9, null, 13, 16, 21, null, 16, 13],
  ]
  let bus, noise, timer, next
  let tick = 0

  function noteAt(at, type, hz, length, volume, endHz) {
    const node = type === 'noise' ? sound.createBufferSource() : sound.createOscillator()
    if (type === 'noise') node.buffer = noise
    else {
      node.type = type
      node.frequency.setValueAtTime(hz, at)
      if (endHz) node.frequency.exponentialRampToValueAtTime(endHz, at + length)
    }
    const env = sound.createGain()
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(volume, at + 0.004)
    env.gain.exponentialRampToValueAtTime(0.0001, at + length)
    node.connect(env).connect(bus)
    node.start(at)
    node.stop(at + length)
  }

  function schedule() {
    const now = sound.currentTime
    if (next < now) next = now
    while (next < now + 0.15) {
      const bar = (tick >> 4) % lead.length
      const i = tick % 16
      const root = 73.42 * 2 ** (bass[bar] / 12)
      const pitch = lead[bar][i >> 1]
      if (i % 2 === 0) {
        noteAt(next, 'triangle', root * (i % 4 ? 2 : 1), 0.26, 0.13)
        if (pitch != null) noteAt(next, 'square', 293.66 * 2 ** (pitch / 12), 0.29, 0.029)
      } else {
        noteAt(next, 'sawtooth', root * [4, 6, 8, 6][(i >> 1) % 4], 0.12, 0.021)
      }
      if ([0, 6, 8, 11].includes(i)) noteAt(next, 'sine', 155, 0.19, 0.21, 38)
      if (i % 8 === 4 || (bar % 4 === 3 && i >= 14)) {
        noteAt(next, 'triangle', 240, 0.12, 0.085, 130)
        noteAt(next, 'noise', 0, 0.14, 0.076)
      } else if (i % 2 === 0) noteAt(next, 'noise', 0, 0.045, 0.027)
      next += step
      tick++
    }
  }

  function stop(reset = true) {
    if (reset) tick = 0
    if (!bus) return
    clearInterval(timer)
    bus.gain.setTargetAtTime(0, sound.currentTime, 0.012)
    const fading = bus
    setTimeout(() => fading.disconnect(), 100)
    bus = null
  }

  function sync() {
    if (!active()) return stop()
    if (!enabled || !sound || document.hidden || $('guardPause')?.hidden === false) return stop(false)
    if (bus) return
    silenceTones()
    if (!noise) {
      noise = sound.createBuffer(1, Math.ceil(sound.sampleRate * 0.15), sound.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    bus = sound.createGain()
    bus.connect(audioChannel('music'))
    next = sound.currentTime
    schedule()
    timer = setInterval(schedule, 50)
  }
  panel.addEventListener('close', sync)
  document.addEventListener('visibilitychange', sync)
  window.addEventListener('pagehide', stop)
  window.addEventListener('pageshow', sync)
  return { active, sync, stop }
})()
