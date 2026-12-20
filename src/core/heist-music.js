// Two 16-bar scores. Each bar holds the two bass notes, the chord voicing,
// and eight melody slots in MIDI pitches. Zero leaves a rest.
const heistMusic = (() => {
  const bakery = [
    [[45, 52], [60, 64, 71], [69,  0, 72, 76,  0, 75, 76,  0]], // Am
    [[44, 52], [59, 62, 68], [ 0, 71, 68,  0, 64,  0, 62, 64]], // E7/G#
    [[43, 50], [60, 64, 69], [67,  0, 69, 72,  0, 71, 72, 76]],
    [[42, 49], [60, 63, 69], [75,  0,  0, 72, 69,  0, 66,  0]],
    [[41, 48], [57, 60, 64], [65,  0, 69, 72, 76,  0,  0, 72]],
    [[47, 53], [57, 62, 65], [71,  0, 74,  0, 77, 76, 74,  0]],
    [[40, 47], [56, 62, 65], [68, 71,  0, 74,  0, 77, 76, 74]],
    [[45, 47], [57, 60, 64], [72,  0, 69,  0,  0, 64, 68, 69]],
    [[50, 45], [60, 65, 69], [77,  0,  0, 76, 74,  0, 69,  0]], // Dm7
    [[43, 50], [59, 65, 69], [71,  0, 74, 77,  0, 76, 74, 71]],
    [[48, 43], [59, 64, 67], [72,  0, 76, 79,  0, 78, 79,  0]],
    [[45, 52], [61, 64, 67], [ 0, 76, 73,  0, 69,  0, 67, 69]],
    [[50, 45], [59, 65, 69], [74,  0, 77, 81,  0, 79, 77,  0]],
    [[47, 53], [57, 62, 65], [74,  0,  0, 71,  0, 69, 65,  0]],
    [[40, 47], [56, 62, 65], [64, 68, 71,  0, 74, 77, 76, 74]],
    [[45, 40], [60, 64, 69], [72,  0, 69,  0,  0,  0, 64, 68]],
  ]
  const ranch = [
    [[43, 38], [55, 59, 62], [67, 71, 74, 71, 79, 74, 71, 67]], // G
    [[43, 50], [55, 59, 62], [69, 70, 71,  0, 67,  0, 64, 62]],
    [[48, 43], [55, 60, 64], [64, 67, 72, 76, 79, 76, 72, 67]], // C
    [[43, 38], [55, 59, 62], [71,  0, 67, 62,  0, 67, 69, 70]],
    [[43, 50], [55, 59, 62], [71, 74, 79, 74, 83, 79, 74, 71]],
    [[40, 47], [55, 59, 64], [76,  0, 71, 67, 64,  0, 67, 69]],
    [[45, 40], [57, 61, 67], [73, 76, 79, 76, 73, 69, 67, 64]],
    [[38, 45], [54, 60, 62], [66,  0, 69, 72, 74,  0,  0, 66]], // D7
    [[43, 38], [55, 59, 62], [67,  0, 71, 74,  0, 76, 74, 71]],
    [[43, 50], [53, 59, 62], [77, 74, 71, 67, 65,  0, 67, 71]],
    [[48, 43], [55, 60, 64], [72,  0, 76, 79, 81, 79, 76, 72]],
    [[49, 45], [55, 61, 64], [73, 76, 79, 76,  0, 73, 69, 67]],
    [[50, 43], [55, 59, 62], [71, 74, 79, 83,  0, 79, 74, 71]],
    [[38, 45], [54, 60, 62], [69, 72, 78, 81,  0, 78, 74, 72]],
    [[43, 50], [55, 59, 62], [71,  0, 74, 71, 67,  0,  0, 62]],
    [[38, 45], [54, 60, 62], [66, 69, 72, 74,  0, 62, 64, 66]],
  ]

  // Make a short sample of each instrument just once. The higher partials
  // die away first, leaving a softer ringing string behind the attack.
  function instruments() {
    const rate = 24000, sin = Math.sin, noise = () => Math.random() * 2 - 1
    function voice(key, seconds, pan, wave) {
      const frames = Math.ceil(seconds * rate)
      const buffer = sound.createBuffer(2, frames, rate)
      const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
      const hz = 440 * 2 ** ((key - 69) / 12)
      for (let i = 0; i < frames; i++) {
        const t = i / rate
        const edge = Math.exp(-t * 22)
        const envelope = Math.min(1, t * 420, (seconds - t) * 80) * Math.exp(-5.5 * t / seconds)
        const value = wave(2 * Math.PI * hz * t, edge, t) * envelope
        // Two short reflections give the acoustic instruments some room.
        left[i] = value * (1 - pan) + (i >= 743 ? .12 * right[i - 743] : 0)
        right[i] = value * (1 + pan) + (i >= 1091 ? .12 * left[i - 1091] : 0)
      }
      return { key, buffer }
    }
    return {
      bass: voice(43, 1, 0, (x, e) =>
        .87 * sin(x) + .48 * sin(2 * x) + e * (.54 * sin(3 * x) + .27 * sin(5 * x) + .06 * noise())),
      pluck: voice(64, .58, -.14, (x, e) => {
        const a = x - .6 * e
        return .76 * sin(a) + .32 * sin(2 * a) + e * (.45 * sin(3 * a) + .3 * sin(4 * a) +
          .25 * sin(5.02 * a) + .18 * sin(7 * a) + e * (.24 * sin(9.85 * a) + .18 * noise()))
      }),
      piano: voice(62, 1.75, .15, (x, e, t) =>
        (1 - Math.exp(-t * 220)) * (.58 * sin(x) + .42 * sin(1.003 * x) + .45 * sin(2.0006 * x)
          + (.16 + .28 * e) * sin(3.002 * x) + e * (.25 * sin(4.006 * x) + .15 * sin(6.02 * x) + .08 * noise()))),
      banjo: voice(67, .97, -.12, (x, e) => {
        const a = x - .84 * e
        return .54 * sin(a) + .61 * sin(2 * a) + .28 * sin(3 * a) + .19 * sin(4.005 * a)
          + e * (.43 * sin(3 * a) + .49 * sin(5 * a) + .42 * sin(6.02 * a) - .28 * sin(10 * a)
          + .22 * sin(1.51 * x) + .19 * sin(2.36 * x) + e * (.42 * noise() - .34 * sin(13.05 * a) + .26 * sin(17.1 * a)))
      }),
      hoof: voice(48, .18, .12, (x, e) =>
        .86 * sin(x - e) + .6 * sin(3.84 * x) + e * (.58 * sin(6.43 * x) + .58 * sin(9.8 * x) + .64 * noise())),
      brush: voice(60, .14, .19, noise),
    }
  }

  let kit, bus, job, next
  let pulse = 0

  function hit(voice, pitch, at, level, slide = false) {
    if (!pitch || !level) return
    const source = sound.createBufferSource(), gain = sound.createGain()
    source.buffer = voice.buffer
    const rate = 2 ** ((pitch - voice.key) / 12)
    if (slide) {
      source.playbackRate.setValueAtTime(rate * .9, at)
      source.playbackRate.exponentialRampToValueAtTime(rate, at + .055)
    } else source.playbackRate.value = rate
    gain.gain.value = level
    source.connect(gain).connect(bus)
    source.start(at)
  }

  function beat(place, index, at, left) {
    const chase = place === 'ranch'
    const score = chase ? ranch : bakery
    const bar = Math.floor(index / 8) % score.length, i = index % 8
    const [bass, chord, tune] = score[bar]
    const duration = heistGame.limit / heistGame.hz
    const build = Math.min(1, (duration - left) / (duration - 10))
    const urgent = left <= 10
    const sprint = urgent ? 1 - left / 10 : 0
    const bpm = (chase ? 132 : 102) + build * 6 + sprint * 16
    const swing = chase ? .035 : .13
    const step = 30 / bpm * (1 + (i % 2 ? -swing : swing))

    if (i % 4 === 0) hit(kit.bass, bass[i / 4], at, .046 + .01 * build)
    if (chase) {
      const slide = (i === 0 && bar % 4 === 0) || tune[i - 1] === 70
      hit(kit.banjo, tune[i], at + .011, i % 2 ? .019 : .026, slide)
      if (i % 4 === 2) chord.forEach((pitch, k) => hit(kit.pluck, pitch, at + .012 * k, .014))
      // The heels land just behind the toe. Fill in the gallop as the clock runs down.
      if (i % 4 === 0) {
        hit(kit.hoof, 43, at, .048)
        hit(kit.hoof, 56, at + .104, .043)
      } else if (i % 4 === 3) hit(kit.hoof, 49, at + .039, .037)
      else if (i % 4 === 2) hit(kit.hoof, 46, at, .031 * build)
      if (i % 2 && (urgent || i === 7)) {
        hit(kit.banjo, chord[(bar + i) % 3] + 12, at + step * .5, urgent ? .016 : .012 * build)
      }
    } else {
      // Swap the pizzicato and piano parts for the bridge.
      const bridge = bar >= 8 && bar < 12
      hit(bridge ? kit.piano : kit.pluck, tune[i], at, i % 2 ? .033 : .042)
      if (i === 2 || i === 5) {
        chord.forEach((pitch, k) => hit(bridge ? kit.pluck : kit.piano, pitch, at + .009 * k, .016))
      }
      if (i % 4 === 3) hit(kit.pluck, bass[i >> 2] + 12, at, .022 * build)
      if (urgent && i % 2) hit(kit.piano, chord[i % 3] + 12, at + step * .5, .016)
    }
    if (i % 2) hit(kit.brush, 57, at, .009 * build)
    if (urgent) {
      if (i % 2 === 0) hit(kit.bass, bass[i >> 2] + 12, at, .022)
      hit(kit.brush, 66, at + step * .5, .008 + .009 * sprint)
    }
    return step
  }

  function pause() {
    if (!bus) return
    const fading = bus
    bus = null
    fading.gain.setTargetAtTime(0, sound.currentTime, .015)
    setTimeout(() => fading.disconnect(), 100)
  }

  // The simulation controls intensity. Short lookahead on the audio clock
  // keeps the swing even and lets each chicken pick up the tune mid-phrase.
  function play(place, left) {
    if (!enabled || !sound || document.hidden) return
    if (job !== place) {
      pause()
      job = place
      pulse = 0
    }
    if (!bus) {
      kit ??= instruments()
      bus = sound.createGain()
      bus.gain.value = .74
      bus.connect(audioChannel('music'))
      next = sound.currentTime + .01
    }
    const now = sound.currentTime
    if (next < now) next = now
    while (next < now + .14) next += beat(place, pulse++, next, left)
  }

  const panel = $('heist')
  const active = () => panel.open && !!$('heistRoom')
  panel.addEventListener('close', pause)
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
  window.addEventListener('pagehide', pause)
  return { active, play, pause }
})()
