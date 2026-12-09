// Synthesised sound effects (no audio files): step forward, step back, blocked, chip, win.
import { ref } from 'vue'
let ctx: AudioContext | null = null
const muted = ref(false)

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  try {
    ctx ??= new (window.AudioContext || (window as any).webkitAudioContext)()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, at = 0, slideTo?: number) {
  const a = audio()
  if (!a || muted.value) return
  const t0 = a.currentTime + at
  const osc = a.createOscillator()
  const gain = a.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain).connect(a.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

export function useSfx() {
  return {
    muted,
    /** bright rising blip = "yes, you moved" */
    step: () => tone(660, 0.09, 'triangle', 0.18, 0, 880),
    /** soft falling blip = "you stepped back" */
    back: () => tone(440, 0.1, 'triangle', 0.14, 0, 300),
    /** low buzz = "blocked, can't go" */
    blocked: () => {
      tone(140, 0.18, 'square', 0.08)
      tone(110, 0.18, 'square', 0.06, 0.06)
    },
    chip: () => {
      tone(880, 0.08, 'sine', 0.16)
      tone(1320, 0.1, 'sine', 0.14, 0.06)
    },
    spin: () => tone(300, 0.22, 'sawtooth', 0.06, 0, 900),
    warp: () => tone(1200, 0.25, 'sine', 0.12, 0, 200),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.1))
  }
}
