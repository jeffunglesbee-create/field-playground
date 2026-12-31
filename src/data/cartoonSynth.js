// Native Web Audio API sound engine for DramaSoundscape, GameSymphonyArchive,
// and TerrainFlight. Replaces the previous esm.sh webaudio-tinysynth CDN
// dependency with zero-dependency, continuous pitch-ramp synthesis, a gentle
// master compressor, a subtle procedurally generated stereo room reverb, and
// three live-switchable sound packs:
//   - cartoon   (default): silky glides, brassy wah-wah, mallet runs, air-horn/whoosh
//   - broadcast: warm, polished sports-network stingers & chords
//   - minimal:   restrained, clean sine/triangle UI pings
//
// EVERY SOUND IS SYNTHESIZED algorithmically in Web Audio -- no PCM samples,
// no external CDN requests, works offline and instantaneously on click.

export const SOUND_PACKS = ['cartoon', 'broadcast', 'minimal']

export const SOUND_PACK_META = {
  cartoon: { label: 'Cartoon', desc: 'Cheeky glides, wah-wah trombone, mallet runs & stadium bursts' },
  broadcast: { label: 'Broadcast', desc: 'Warm sports-network chimes, brassy swells & crisp stingers' },
  minimal: { label: 'Minimal', desc: 'Quiet, clean two-tone UI pings' },
}

const PACK_STORAGE_KEY = 'field-playground:soundPack'

export function loadSavedSoundPack() {
  try {
    const val = localStorage.getItem(PACK_STORAGE_KEY)
    return SOUND_PACKS.includes(val) ? val : 'cartoon'
  } catch {
    return 'cartoon'
  }
}

export function saveSoundPack(pack) {
  try {
    if (SOUND_PACKS.includes(pack)) localStorage.setItem(PACK_STORAGE_KEY, pack)
  } catch { /* storage unavailable */ }
}

function midiToHz(note) {
  return 440 * Math.pow(2, (note - 69) / 12)
}

// Short deterministic stereo impulse response (~0.42s) for subtle room air.
function createRoomImpulse(ctx, seconds = 0.42, decay = 2.8) {
  const rate = ctx.sampleRate
  const length = Math.max(1, Math.floor(rate * seconds))
  const impulse = ctx.createBuffer(2, length, rate)
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch)
    for (let i = 0; i < length; i++) {
      const s = Math.sin((i + 1) * 12.9898 + ch * 78.233) * 43758.5453
      const white = (s - Math.floor(s)) * 2 - 1
      data[i] = white * Math.pow(1 - i / length, decay)
    }
  }
  return impulse
}

function createNoiseBuffer(ctx, seconds = 0.8) {
  const rate = ctx.sampleRate
  const length = Math.max(1, Math.floor(rate * seconds))
  const buf = ctx.createBuffer(1, length, rate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < length; i++) {
    const s = Math.sin((i + 1) * 45.164) * 19283.41
    data[i] = (s - Math.floor(s)) * 2 - 1
  }
  return buf
}

export async function createCartoonSynth({ volume = 0.6, pack = loadSavedSoundPack() } = {}) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) throw new Error('Web Audio API is unavailable in this browser')

  const ctx = new AudioCtx()
  if (ctx.state === 'suspended') {
    try { await ctx.resume() } catch { /* will resume on next gesture */ }
  }

  let currentPack = SOUND_PACKS.includes(pack) ? pack : 'cartoon'

  // Master bus:
  //   dry -> compressor -> subHPF (65Hz) -> presenceShelf (3.8kHz +3.2dB) -> masterGain -> destination
  //   wet -> reverbHPF (320Hz) -> short room Convolver (0.22s) -> wetGain (0.16) -> compressor
  const masterGain = ctx.createGain()
  masterGain.gain.value = Math.max(0, Math.min(1, volume))

  const subHighPass = ctx.createBiquadFilter()
  subHighPass.type = 'highpass'
  subHighPass.frequency.value = 65
  subHighPass.Q.value = 0.7

  const presenceShelf = ctx.createBiquadFilter()
  presenceShelf.type = 'highshelf'
  presenceShelf.frequency.value = 3800
  presenceShelf.gain.value = 3.2

  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -14
  compressor.knee.value = 12
  compressor.ratio.value = 4.5
  compressor.attack.value = 0.003
  compressor.release.value = 0.11

  const dryBus = ctx.createGain()
  dryBus.gain.value = 0.94

  const wetBus = ctx.createGain()
  wetBus.gain.value = 0.16

  const reverbHighPass = ctx.createBiquadFilter()
  reverbHighPass.type = 'highpass'
  reverbHighPass.frequency.value = 320
  reverbHighPass.Q.value = 0.7

  const convolver = ctx.createConvolver()
  convolver.buffer = createRoomImpulse(ctx, 0.22, 4.2)

  dryBus.connect(compressor)
  reverbHighPass.connect(convolver)
  convolver.connect(wetBus)
  wetBus.connect(compressor)
  compressor.connect(subHighPass)
  subHighPass.connect(presenceShelf)
  presenceShelf.connect(masterGain)
  masterGain.connect(ctx.destination)

  const noiseBuffer = createNoiseBuffer(ctx, 0.9)

  // Optional manifest-driven sample-pack loader (public/sounds/manifest.json).
  // Only fetches URLs explicitly listed in the manifest so missing samples
  // never trigger 404 console noise.
  const loadedSamples = new Map()
  let manifestLoaded = false

  async function loadSampleManifest() {
    if (manifestLoaded) return
    manifestLoaded = true
    try {
      const res = await fetch('/sounds/manifest.json', { cache: 'no-cache' })
      if (!res.ok) return
      const json = await res.json()
      const files = json?.files
      if (!files || typeof files !== 'object') return
      const entries = Object.entries(files).filter(([, url]) => typeof url === 'string' && url.length > 0)
      await Promise.allSettled(
        entries.map(async ([key, url]) => {
          const audioRes = await fetch(url)
          if (!audioRes.ok) return
          const buf = await audioRes.arrayBuffer()
          const decoded = await ctx.decodeAudioData(buf)
          loadedSamples.set(key, decoded)
        }),
      )
    } catch {
      /* offline or invalid manifest -- native synth stays active */
    }
  }

  // Fire-and-forget so audio enable is always instantaneous.
  loadSampleManifest()

  function playSampleIfAvailable(cueKey, wet = 0.35, gain = 0.85) {
    const buf = loadedSamples.get(`${currentPack}/${cueKey}`) ?? loadedSamples.get(cueKey)
    if (!buf) return false
    const src = ctx.createBufferSource()
    src.buffer = buf
    const g = ctx.createGain()
    g.gain.value = gain
    src.connect(g)
    connectVoice(g, wet)
    src.start(ctx.currentTime)
    return true
  }

  function connectVoice(node, wetScale = 1) {
    node.connect(dryBus)
    if (wetScale > 0) {
      const send = ctx.createGain()
      send.gain.value = wetScale
      node.connect(send)
      send.connect(reverbHighPass)
    }
  }

  function ensureRunning() {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
  }

  // Short crisp attack transient (6-12ms filtered click/chiff) for definition.
  function attackClick({ start = 0, freq = 3200, dur = 0.012, gain = 0.06, q = 2.2 } = {}) {
    const t0 = ctx.currentTime + start
    const tEnd = t0 + dur
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer
    const filt = ctx.createBiquadFilter()
    filt.type = 'bandpass'
    filt.frequency.value = freq
    filt.Q.value = q
    const env = ctx.createGain()
    env.gain.setValueAtTime(gain, t0)
    env.gain.exponentialRampToValueAtTime(0.0001, tEnd)
    src.connect(filt)
    filt.connect(env)
    env.connect(dryBus)
    src.start(t0)
    src.stop(tEnd + 0.02)
  }

  // Smooth tone primitive with optional pitch glide, filter envelope, and vibrato.
  function tone({
    freq,
    endFreq = null,
    type = 'triangle',
    start = 0,
    dur = 0.2,
    attack = 0.008,
    gain = 0.22,
    filterHz = null,
    filterEndHz = null,
    filterQ = 1.5,
    vibRate = 0,
    vibDepth = 0,
    wet = 0.7,
  }) {
    const t0 = ctx.currentTime + start
    const tEnd = t0 + dur

    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(Math.max(25, freq), t0)
    if (endFreq != null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), tEnd)
    }

    if (vibRate > 0 && vibDepth > 0) {
      const lfo = ctx.createOscillator()
      const lfoGain = ctx.createGain()
      lfo.frequency.value = vibRate
      lfoGain.gain.value = vibDepth
      lfo.connect(lfoGain)
      lfoGain.connect(osc.frequency)
      lfo.start(t0)
      lfo.stop(tEnd + 0.04)
    }

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, t0)
    env.gain.linearRampToValueAtTime(gain, t0 + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, tEnd)

    let out = osc
    if (filterHz != null) {
      const filt = ctx.createBiquadFilter()
      filt.type = 'lowpass'
      filt.Q.value = filterQ
      filt.frequency.setValueAtTime(filterHz, t0)
      if (filterEndHz != null) {
        filt.frequency.exponentialRampToValueAtTime(Math.max(60, filterEndHz), tEnd)
      }
      osc.connect(filt)
      out = filt
    }

    out.connect(env)
    connectVoice(env, wet)

    osc.start(t0)
    osc.stop(tEnd + 0.05)
    return osc
  }

  function noiseBurst({ start = 0, dur = 0.25, gain = 0.08, freq = 1200, endFreq = 2600, q = 1.2, wet = 0.6 }) {
    const t0 = ctx.currentTime + start
    const tEnd = t0 + dur
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer

    const filt = ctx.createBiquadFilter()
    filt.type = 'bandpass'
    filt.Q.value = q
    filt.frequency.setValueAtTime(freq, t0)
    filt.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), tEnd)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, t0)
    env.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.04, dur * 0.25))
    env.gain.exponentialRampToValueAtTime(0.0001, tEnd)

    src.connect(filt)
    filt.connect(env)
    connectVoice(env, wet)

    src.start(t0)
    src.stop(tEnd + 0.05)
  }

  function bellNote(note, start = 0, dur = 0.45, gain = 0.16) {
    const f = midiToHz(note)
    tone({ freq: f, type: 'sine', start, dur, attack: 0.003, gain, wet: 0.9 })
    tone({ freq: f * 2.003, type: 'sine', start, dur: dur * 0.6, attack: 0.002, gain: gain * 0.35, wet: 0.85 })
    tone({ freq: f * 3.01, type: 'sine', start, dur: dur * 0.28, attack: 0.002, gain: gain * 0.14, wet: 0.6 })
  }

  function brassNote(note, start = 0, dur = 0.25, gain = 0.16, { scoop = false, wah = false, vib = false } = {}) {
    const f = midiToHz(note)
    const t0 = ctx.currentTime + start
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    if (scoop) {
      osc.frequency.setValueAtTime(f * 0.9, t0)
      osc.frequency.exponentialRampToValueAtTime(f, t0 + 0.06)
    } else {
      osc.frequency.setValueAtTime(f, t0)
    }
    if (vib) {
      const lfo = ctx.createOscillator()
      const lg = ctx.createGain()
      lfo.frequency.value = 6.2
      lg.gain.value = f * 0.022
      lfo.connect(lg)
      lg.connect(osc.frequency)
      lfo.start(t0 + Math.min(0.08, dur * 0.3))
      lfo.stop(t0 + dur + 0.05)
    }
    const filt = ctx.createBiquadFilter()
    filt.type = 'lowpass'
    filt.Q.value = wah ? 4.5 : 1.8
    if (wah) {
      filt.frequency.setValueAtTime(320, t0)
      filt.frequency.exponentialRampToValueAtTime(1450, t0 + Math.min(0.09, dur * 0.35))
      filt.frequency.exponentialRampToValueAtTime(380, t0 + dur)
    } else {
      filt.frequency.setValueAtTime(1800, t0)
      filt.frequency.exponentialRampToValueAtTime(620, t0 + dur)
    }
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, t0)
    env.gain.linearRampToValueAtTime(gain, t0 + 0.015)
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

    osc.connect(filt)
    filt.connect(env)
    connectVoice(env, 0.75)
    osc.start(t0)
    osc.stop(t0 + dur + 0.05)
  }

  function ping(noteA, noteB = null, dur = 0.22, gain = 0.14) {
    tone({ freq: midiToHz(noteA), type: 'sine', start: 0, dur, attack: 0.006, gain, wet: 0.5 })
    if (noteB != null) {
      tone({ freq: midiToHz(noteB), type: 'sine', start: 0.08, dur: dur * 1.15, attack: 0.006, gain: gain * 0.9, wet: 0.5 })
    }
  }

  // --- Nine distinct gestures across 3 sound packs ---

  function playBoing() {
    ensureRunning()
    if (playSampleIfAvailable('leadChange', 0.25)) return
    if (currentPack === 'minimal') return ping(64, 71, 0.18, 0.13)
    if (currentPack === 'broadcast') {
      attackClick({ freq: 3800, dur: 0.008, gain: 0.05 })
      bellNote(67, 0, 0.26, 0.14)
      bellNote(74, 0.07, 0.36, 0.15)
      return
    }
    attackClick({ freq: 2600, dur: 0.01, gain: 0.06 })
    tone({ freq: 240, endFreq: 690, type: 'triangle', start: 0, dur: 0.105, attack: 0.004, gain: 0.23, wet: 0.45 })
    tone({ freq: 690, endFreq: 510, type: 'triangle', start: 0.095, dur: 0.26, attack: 0.003, gain: 0.21, vibRate: 18, vibDepth: 48, wet: 0.5 })
    noiseBurst({ start: 0, dur: 0.06, gain: 0.045, freq: 1600, endFreq: 3200, q: 2.2, wet: 0.4 })
  }

  function playWahTrombone() {
    ensureRunning()
    if (playSampleIfAvailable('blowout', 0.25)) return
    if (currentPack === 'minimal') return ping(55, 48, 0.26, 0.13)
    if (currentPack === 'broadcast') {
      brassNote(55, 0, 0.22, 0.15)
      brassNote(52, 0.21, 0.36, 0.15)
      return
    }
    const notes = [55, 53, 50, 48] // G3 F3 D3 C3
    notes.forEach((n, i) => {
      brassNote(n, i * 0.205, i === 3 ? 0.54 : 0.18, i === 3 ? 0.21 : 0.17, {
        scoop: true,
        wah: true,
        vib: i === 3,
      })
    })
  }

  function playXyloRun() {
    ensureRunning()
    if (playSampleIfAvailable('comeback', 0.2)) return
    if (currentPack === 'minimal') return ping(67, 72, 0.19, 0.13)
    if (currentPack === 'broadcast') {
      [60, 64, 67, 72].forEach((n, i) => {
        attackClick({ start: i * 0.052, freq: 3400, dur: 0.007, gain: 0.045 })
        tone({ freq: midiToHz(n), type: 'triangle', start: i * 0.052, dur: 0.24, attack: 0.003, gain: 0.15, wet: 0.55 })
      })
      return
    }
    const notes = [60, 62, 64, 67, 72]
    notes.forEach((n, i) => {
      const f = midiToHz(n)
      const isLast = i === notes.length - 1
      attackClick({ start: i * 0.052, freq: 3000 + i * 320, dur: 0.008, gain: 0.065 })
      tone({
        freq: f,
        endFreq: isLast ? f * 1.07 : null,
        type: 'triangle',
        start: i * 0.052,
        dur: isLast ? 0.21 : 0.1,
        attack: 0.002,
        gain: 0.17 + i * 0.015,
        wet: 0.5,
      })
      tone({ freq: f * 4, type: 'sine', start: i * 0.052, dur: 0.025, attack: 0.001, gain: 0.07, wet: 0.2 })
    })
  }

  function playDing() {
    ensureRunning()
    if (playSampleIfAvailable('slateLead', 0.35)) return
    if (currentPack === 'minimal') return ping(76, 84, 0.22, 0.12)
    attackClick({ freq: 4400, dur: 0.007, gain: 0.05 })
    if (currentPack === 'broadcast') {
      bellNote(72, 0, 0.38, 0.15)
      bellNote(79, 0.075, 0.5, 0.16)
      return
    }
    bellNote(76, 0, 0.4, 0.18)
    bellNote(84, 0.105, 0.52, 0.19)
  }

  function playSuspense() {
    ensureRunning()
    if (playSampleIfAvailable('extraFrames', 0.2)) return
    if (currentPack === 'minimal') return ping(48, 43, 0.3, 0.14)
    if (currentPack === 'broadcast') {
      brassNote(43, 0, 0.44, 0.15)
      brassNote(48, 0.11, 0.4, 0.11)
      return
    }
    brassNote(36, 0, 0.15, 0.19)
    brassNote(36, 0.18, 0.15, 0.2)
    brassNote(31, 0.36, 0.46, 0.23, { vib: true })
  }

  function playTaDa() {
    ensureRunning()
    if (playSampleIfAvailable('dramaticFinal', 0.35)) return
    if (currentPack === 'minimal') return ping(67, 79, 0.3, 0.13)
    attackClick({ freq: 3600, dur: 0.009, gain: 0.05 })
    if (currentPack === 'broadcast') {
      [60, 64, 67, 72].forEach((n, i) => brassNote(n, i * 0.065, 0.5, 0.12))
      bellNote(84, 0.23, 0.62, 0.15)
      return
    }
    const notes = [60, 64, 67]
    notes.forEach((n, i) => brassNote(n, i * 0.085, 0.22, 0.14))
    [60, 64, 67, 72].forEach(n => bellNote(n, 0.25, 0.62, 0.11))
    brassNote(72, 0.25, 0.58, 0.14, { vib: true })
  }

  function playWalkOff() {
    ensureRunning()
    if (playSampleIfAvailable('walkOff', 0.35)) return
    if (currentPack === 'minimal') return ping(72, 84, 0.34, 0.15)
    attackClick({ freq: 3200, dur: 0.01, gain: 0.065 })
    if (currentPack === 'broadcast') {
      [60, 67, 72, 76].forEach((n, i) => brassNote(n, i * 0.055, 0.58, 0.13))
      noiseBurst({ start: 0.07, dur: 0.48, gain: 0.065, freq: 850, endFreq: 2600, q: 0.8, wet: 0.65 })
      return
    }
    tone({ freq: 392, endFreq: 1046, type: 'triangle', start: 0, dur: 0.26, attack: 0.008, gain: 0.2, wet: 0.55 })
    tone({ freq: 1046, endFreq: 988, type: 'sine', start: 0.24, dur: 0.32, attack: 0.005, gain: 0.16, vibRate: 11, vibDepth: 28, wet: 0.65 })
    noiseBurst({ start: 0.05, dur: 0.46, gain: 0.085, freq: 900, endFreq: 3200, q: 1.0, wet: 0.6 })
    bellNote(72, 0.24, 0.48, 0.14)
    bellNote(79, 0.28, 0.52, 0.13)
  }

  function playPhotoFinish() {
    ensureRunning()
    if (playSampleIfAvailable('photoFinish', 0.2)) return
    if (currentPack === 'minimal') return ping(74, 77, 0.15, 0.13)
    if (currentPack === 'broadcast') {
      for (let i = 0; i < 4; i++) {
        attackClick({ start: i * 0.06, freq: 4000, dur: 0.006, gain: 0.05 })
        tone({ freq: midiToHz(69 + (i % 2) * 5), type: 'triangle', start: i * 0.06, dur: 0.055, attack: 0.002, gain: 0.15 })
      }
      bellNote(81, 0.26, 0.34, 0.17)
      return
    }
    let t = 0
    for (let i = 0; i < 7; i++) {
      const gap = Math.max(0.034, 0.07 - i * 0.006)
      attackClick({ start: t, freq: 3600 + i * 180, dur: 0.006, gain: 0.06 })
      tone({ freq: midiToHz(i % 2 === 0 ? 64 : 67), type: 'square', start: t, dur: 0.034, attack: 0.002, gain: 0.085, filterHz: 2100, wet: 0.25 })
      t += gap
    }
    bellNote(84, t, 0.26, 0.19)
  }

  function playMilestone() {
    ensureRunning()
    if (playSampleIfAvailable('milestoneDrama', 0.3)) return
    if (currentPack === 'minimal') return ping(72, 79, 0.26, 0.12)
    if (currentPack === 'broadcast') {
      [67, 71, 74, 79].forEach((n, i) => {
        attackClick({ start: i * 0.05, freq: 4200, dur: 0.006, gain: 0.04 })
        bellNote(n, i * 0.05, 0.44, 0.13)
      })
      return
    }
    const notes = [72, 76, 79, 84]
    notes.forEach((n, i) => {
      attackClick({ start: i * 0.048, freq: 3800 + i * 260, dur: 0.006, gain: 0.05 })
      bellNote(n, i * 0.048, i === 3 ? 0.5 : 0.26, 0.13 + i * 0.02)
    })
  }

  function setVolume(v) {
    masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, v)), ctx.currentTime, 0.015)
  }

  function setPack(nextPack) {
    if (SOUND_PACKS.includes(nextPack)) {
      currentPack = nextPack
      saveSoundPack(nextPack)
    }
  }

  function getPack() {
    return currentPack
  }

  function getLoadedSamples() {
    return [...loadedSamples.keys()]
  }

  function getAudioContext() {
    return ctx
  }

  function dispose() {
    try { ctx.close() } catch { /* ignore */ }
  }

  return {
    playBoing, playWahTrombone, playXyloRun, playDing, playSuspense, playTaDa,
    playWalkOff, playPhotoFinish, playMilestone,
    setVolume, setMasterVol: setVolume,
    setPack, getPack, getLoadedSamples, getAudioContext,
    dispose,
  }
}

export const CUE_TO_GESTURE = {
  leadChange: 'playBoing',
  comeback: 'playXyloRun',
  blowout: 'playWahTrombone',
  walkOff: 'playWalkOff',
  photoFinish: 'playPhotoFinish',
  milestoneDrama: 'playMilestone',
  extraFrames: 'playSuspense',
  dramaticFinal: 'playTaDa',
}
