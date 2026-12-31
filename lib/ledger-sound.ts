/**
 * Ledger sound: the plucked-rule notes, and the visitor's on/off choice.
 *
 * On by default, but browsers hold all audio until the visitor's first click,
 * tap or key press, so the first note can only follow one (wakeSoundOnGesture).
 * Turning it off is remembered across visits (localStorage), so nobody who
 * silenced the site comes back to noise. Notes are synthesised with Karplus–Strong (a noise burst ringing through a
 * short delay line), so there are no audio files to download.
 */

import { chimeFreq } from "./hero-chime"

const KEY = "ledger-sound"

// Rules further down the page play higher notes, so a sweep through the
// sections climbs a scale. D major pentatonic from A3, pitched where laptop
// speakers still sound warm: no two notes can clash.
const NOTES = [220.0, 246.94, 293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25]
const CONFIRM_NOTE = 2

const MASTER = 0.22
const MIN_GAP_MS = 45

type Listener = () => void

const listeners = new Set<Listener>()
let enabled: boolean | null = null

function stored(): boolean {
  try {
    return window.localStorage.getItem(KEY) !== "off"
  } catch {
    return true
  }
}

export function isSoundOn(): boolean {
  if (typeof window === "undefined") return true
  if (enabled === null) enabled = stored()
  return enabled
}

export function subscribeSound(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setSound(on: boolean) {
  enabled = on
  try {
    if (on) window.localStorage.removeItem(KEY)
    else window.localStorage.setItem(KEY, "off")
  } catch {
    // Storage can be blocked; the choice still holds until the page reloads.
  }
  listeners.forEach((listener) => listener())
  if (!on) {
    void ctx?.suspend().catch(() => {})
    return
  }
  // Called from the toggle's click: the gesture that lets audio start. A soft
  // note confirms that it is on.
  void unlock()?.resume().then(() => playNote(CONFIRM_NOTE, 0.35, 0), () => {})
}

/* ── Synthesis ─────────────────────────────────────────────────────────── */

let ctx: AudioContext | null = null
let out: AudioNode | null = null
const buffers = new Map<string, AudioBuffer>()
const lastPlayed = new Map<number, number>()

/**
 * Creates or resumes the audio context. Only ever called from a click or key
 * press: browsers refuse to start audio otherwise, so creating it earlier
 * would only log a warning.
 */
function unlock(): AudioContext | null {
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
    const gain = ctx.createGain()
    gain.gain.value = MASTER
    // The compressor stops overlapping notes from ever clipping.
    const limiter = ctx.createDynamicsCompressor()
    gain.connect(limiter).connect(ctx.destination)
    out = gain
  }
  if (ctx.state === "suspended") void ctx.resume().catch(() => {})
  return ctx
}

/**
 * Browsers need a gesture on every page load before they will play anything.
 * The first click or key press anywhere wakes the sound.
 */
export function wakeSoundOnGesture(): () => void {
  const wake = () => {
    if (isSoundOn()) unlock()
  }
  window.addEventListener("pointerdown", wake, { once: true, capture: true })
  window.addEventListener("keydown", wake, { once: true, capture: true })
  return () => {
    window.removeEventListener("pointerdown", wake, { capture: true })
    window.removeEventListener("keydown", wake, { capture: true })
  }
}

// One buffer per note and voice, made the first time it plays (about 290KB
// for a ring, 70KB for a tick). A muted string loses its energy fast, so it
// reads as a tick rather than a note.
const RING = { decay: 0.996, seconds: 1.5, fade: 0.3 }
const MUTED = { decay: 0.97, seconds: 0.35, fade: 0.1 }

function pluckBuffer(c: AudioContext, freq: number, muted: boolean): AudioBuffer {
  const key = `${freq}:${muted}`
  const cached = buffers.get(key)
  if (cached) return cached

  const voice = muted ? MUTED : RING
  const rate = c.sampleRate
  const length = Math.floor(rate * voice.seconds)
  const buffer = c.createBuffer(1, length, rate)
  const data = buffer.getChannelData(0)
  const period = Math.max(2, Math.round(rate / freq))

  // Excitation: one period of noise, softened by a one-pole low-pass.
  const ring = new Float32Array(period)
  let lp = 0
  for (let i = 0; i < period; i++) {
    lp += 0.6 * (Math.random() * 2 - 1 - lp)
    ring[i] = lp
  }

  let peak = 0
  for (let i = 0, j = 0; i < length; i++) {
    const next = (j + 1) % period
    const sample = ring[j]
    data[i] = sample
    peak = Math.max(peak, Math.abs(sample))
    ring[j] = voice.decay * 0.5 * (sample + ring[next])
    j = next
  }

  // Normalise, and fade the tail so a note never ends on a click.
  const fade = Math.floor(rate * voice.fade)
  const scale = peak > 0 ? 1 / peak : 0
  for (let i = 0; i < length; i++) {
    const tail = i > length - fade ? (length - i) / fade : 1
    data[i] *= scale * tail
  }

  buffers.set(key, buffer)
  return buffer
}

/**
 * Plays the note for the `index`-th rule on the page. `strength` (0–1) is how
 * far the rule was drawn; `pan` (−1 to 1) is where along it it was caught.
 * `muted` plays the same note as a short tick.
 *
 * Every sound on the site goes through here, and each answers the visitor's
 * own hand (a pluck, a click), never the page moving by itself.
 */
export function playNote(index: number, strength: number, pan: number, { muted = false }: { muted?: boolean } = {}) {
  // Until a gesture has started audio there is nothing to play into; a note
  // queued on a suspended context would sound late, on the next click.
  const c = ctx
  if (!isSoundOn() || !c || !out || c.state !== "running") return

  const now = performance.now()
  if (now - (lastPlayed.get(index) ?? -Infinity) < MIN_GAP_MS) return
  lastPlayed.set(index, now)

  const s = Math.min(Math.max(strength, 0), 1)
  const freq = NOTES[((index % NOTES.length) + NOTES.length) % NOTES.length]
  const source = c.createBufferSource()
  source.buffer = pluckBuffer(c, freq, muted)
  // A hair of detune per note keeps repeated plucks from sounding sampled.
  source.playbackRate.value = 1 + (Math.random() - 0.5) * 0.006

  // A harder pluck is louder and brighter; a gentle one stays woody.
  const tone = c.createBiquadFilter()
  tone.type = "lowpass"
  tone.frequency.value = 1400 + 2800 * s
  const level = c.createGain()
  level.gain.value = 0.3 + 0.7 * s

  let node: AudioNode = source.connect(tone).connect(level)
  if (typeof c.createStereoPanner === "function") {
    const panner = c.createStereoPanner()
    panner.pan.value = Math.min(Math.max(pan, -1), 1) * 0.6
    node = node.connect(panner)
  }
  node.connect(out)
  source.start()
}

/* ── The hero's chime ──────────────────────────────────────────────────── */

// A soft bell for clicks in the hero's dots: a sine with a few quiet
// overtones, a gentle attack and a long fade, its tone mellowing as it dies.
// Each click plays the next note of a ten-note tune (lib/hero-chime.ts).
const CHIME = { level: 0.55, attack: 0.015, release: 2.6, bright: 2400, dark: 650 }
const CHIME_GAP_MS = 60

let chimeWave: PeriodicWave | null = null
let chimeCount = 0
let chimeLast = -Infinity

export function playChime(pan: number) {
  const c = ctx
  if (!isSoundOn() || !c || !out || c.state !== "running") return
  const now = performance.now()
  if (now - chimeLast < CHIME_GAP_MS) return
  chimeLast = now

  if (!chimeWave) {
    // Harmonic weights: the fundamental, then soft overtones.
    const real = new Float32Array([0, 0, 0, 0, 0])
    const imag = new Float32Array([0, 1, 0.22, 0.07, 0.025])
    chimeWave = c.createPeriodicWave(real, imag)
  }
  const t = c.currentTime
  const osc = c.createOscillator()
  osc.setPeriodicWave(chimeWave)
  osc.frequency.value = chimeFreq(chimeCount++)

  const tone = c.createBiquadFilter()
  tone.type = "lowpass"
  tone.frequency.setValueAtTime(CHIME.bright, t)
  tone.frequency.exponentialRampToValueAtTime(CHIME.dark, t + CHIME.release)

  const level = c.createGain()
  level.gain.setValueAtTime(0.0001, t)
  level.gain.linearRampToValueAtTime(CHIME.level, t + CHIME.attack)
  level.gain.exponentialRampToValueAtTime(0.0001, t + CHIME.release)

  let node: AudioNode = osc.connect(tone).connect(level)
  if (typeof c.createStereoPanner === "function") {
    const panner = c.createStereoPanner()
    panner.pan.value = Math.min(Math.max(pan, -1), 1) * 0.5
    node = node.connect(panner)
  }
  node.connect(out)
  osc.start(t)
  osc.stop(t + CHIME.release + 0.05)
}
