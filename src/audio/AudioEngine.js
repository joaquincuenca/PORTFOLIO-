/**
 * Tiny procedural audio engine (no audio files).
 *
 *  - start()/stop()/toggle(): gentle generative groove (pad + soft kick + hats + plucks)
 *  - getLevel(): smoothed bass energy 0..1, used by the 3D scene so particles "dance" to the beat
 *  - blip(): short pentatonic ping for UI / physics collisions
 *
 * Browsers only allow audio after a user gesture, so start() must be called from a click.
 */

const BPM = 92
const STEP = 60 / BPM / 4 // one 16th note, in seconds
const LOOKAHEAD = 0.14 // seconds scheduled ahead of the clock
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12)

// Am7 – Fmaj7 – Cmaj7 – G : one bar each
const CHORDS = [
  [57, 60, 64, 67],
  [53, 57, 60, 64],
  [48, 55, 59, 64],
  [55, 59, 62, 67],
]
const PENTATONIC = [0, 3, 5, 7, 10] // A minor pentatonic degrees, used for blips

class AudioEngine {
  constructor() {
    this.ctx = null
    this.enabled = false
    this.listeners = new Set()
    this.level = 0
    this.step = 0
    this.nextTime = 0
    this.timer = null
    this.lastBlip = 0

    // useSyncExternalStore needs stable references
    this.subscribe = (fn) => {
      this.listeners.add(fn)
      return () => this.listeners.delete(fn)
    }
    this.getSnapshot = () => this.enabled
  }

  _emit() {
    this.listeners.forEach((fn) => fn())
  }

  _build() {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return false
    const ctx = new Ctx()
    this.ctx = ctx

    this.master = ctx.createGain()
    this.master.gain.value = 0

    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -18
    comp.ratio.value = 4

    this.bus = ctx.createGain()
    this.bus.connect(comp)
    comp.connect(this.master)
    this.master.connect(ctx.destination)

    // analyser for the visuals
    this.analyser = ctx.createAnalyser()
    this.analyser.fftSize = 256
    this.analyser.smoothingTimeConstant = 0.75
    this.freq = new Uint8Array(this.analyser.frequencyBinCount)
    this.master.connect(this.analyser)

    // cheap algorithmic reverb (decaying noise impulse)
    const len = ctx.sampleRate * 2.2
    const impulse = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = impulse.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
    }
    this.reverb = ctx.createConvolver()
    this.reverb.buffer = impulse
    const wet = ctx.createGain()
    wet.gain.value = 0.35
    this.reverb.connect(wet)
    wet.connect(comp)

    // shared white-noise buffer for hats
    const nlen = ctx.sampleRate * 0.25
    this.noise = ctx.createBuffer(1, nlen, ctx.sampleRate)
    const nd = this.noise.getChannelData(0)
    for (let i = 0; i < nlen; i++) nd[i] = Math.random() * 2 - 1

    return true
  }

  async start() {
    if (this.enabled) return
    if (!this.ctx && !this._build()) return
    try {
      await this.ctx.resume()
    } catch {
      return
    }
    const t = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(t)
    this.master.gain.setValueAtTime(this.master.gain.value, t)
    this.master.gain.linearRampToValueAtTime(0.55, t + 1.2)

    this.enabled = true
    this.nextTime = t + 0.08
    this.timer = setInterval(() => this._schedule(), 25)
    this._emit()
  }

  stop() {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(t)
    this.master.gain.setValueAtTime(this.master.gain.value, t)
    this.master.gain.linearRampToValueAtTime(0, t + 0.5)
    clearInterval(this.timer)
    this.timer = null
    this.enabled = false
    this._emit()
  }

  toggle() {
    return this.enabled ? this.stop() : this.start()
  }

  /** Smoothed bass energy in 0..1. Cheap enough to call every frame. */
  getLevel() {
    if (!this.enabled || !this.analyser) {
      this.level *= 0.9
      return this.level
    }
    this.analyser.getByteFrequencyData(this.freq)
    // ~0–170 Hz: the kick and pad fundamentals
    const raw = (this.freq[0] + this.freq[1] + this.freq[2] + this.freq[3]) / (4 * 255)
    // fast attack, slower release
    this.level = raw > this.level ? raw : this.level * 0.92 + raw * 0.08
    return this.level
  }

  // ---------------------------------------------------------------- scheduling

  _schedule() {
    if (!this.ctx) return
    while (this.nextTime < this.ctx.currentTime + LOOKAHEAD) {
      this._playStep(this.step, this.nextTime)
      this.nextTime += STEP
      this.step++
    }
  }

  _playStep(s, t) {
    const i = s % 16
    const chord = CHORDS[Math.floor(s / 16) % CHORDS.length]

    if (i === 0) this._pad(chord, t, STEP * 16)
    if (i % 8 === 0 || (i === 10 && Math.random() < 0.35)) this._kick(t)
    if (i % 4 === 2) this._hat(t, i === 14 ? 0.1 : 0.06)
    if (i % 2 === 0 && Math.random() < 0.5) {
      const note = chord[Math.floor(Math.random() * chord.length)] + (Math.random() < 0.3 ? 24 : 12)
      this._pluck(note, t)
    }
  }

  // ---------------------------------------------------------------- voices

  _kick(t) {
    const { ctx } = this
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.setValueAtTime(130, t)
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14)
    g.gain.setValueAtTime(0.9, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38)
    o.connect(g)
    g.connect(this.bus)
    o.start(t)
    o.stop(t + 0.4)
  }

  _hat(t, vol) {
    const { ctx } = this
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 7500
    const g = ctx.createGain()
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05)
    src.connect(hp)
    hp.connect(g)
    g.connect(this.bus)
    src.start(t)
    src.stop(t + 0.06)
  }

  _pad(chord, t, dur) {
    const { ctx } = this
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(500, t)
    lp.frequency.linearRampToValueAtTime(1300, t + dur * 0.5)
    lp.frequency.linearRampToValueAtTime(500, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.05, t + dur * 0.35)
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.4)
    lp.connect(g)
    g.connect(this.bus)
    g.connect(this.reverb)

    chord.forEach((n) => {
      ;[-7, 7].forEach((cents) => {
        const o = ctx.createOscillator()
        o.type = 'sawtooth'
        o.frequency.value = midi(n)
        o.detune.value = cents
        o.connect(lp)
        o.start(t)
        o.stop(t + dur + 0.5)
      })
    })
  }

  _pluck(note, t, vol = 0.13) {
    const { ctx } = this
    const o = ctx.createOscillator()
    o.type = 'triangle'
    o.frequency.value = midi(note)
    const g = ctx.createGain()
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.7)
    o.connect(g)
    g.connect(this.bus)
    g.connect(this.reverb)
    o.start(t)
    o.stop(t + 0.75)
  }

  /** Short ping — used for physics collisions and the 3D burst. Only sounds when audio is on. */
  blip(intensity = 0.5, seed = 0) {
    if (!this.enabled || !this.ctx) return
    const now = performance.now()
    if (now - this.lastBlip < 55) return // throttle
    this.lastBlip = now
    const degree = PENTATONIC[Math.abs(Math.floor(seed)) % PENTATONIC.length]
    const octave = 12 * (1 + Math.floor(Math.abs(seed) / PENTATONIC.length) % 2)
    this._pluck(69 + degree + octave, this.ctx.currentTime, 0.04 + 0.12 * Math.min(1, intensity))
  }
}

export const audio = new AudioEngine()
