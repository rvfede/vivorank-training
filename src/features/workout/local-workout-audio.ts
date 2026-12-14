import type { PreferenceValues } from '../../application/ports/repositories'
import type { WorkoutCue } from './session-clock'

type AudioContextConstructor = new () => AudioContext

export class LocalWorkoutAudio {
  private context: AudioContext | null = null
  private nextToneAt = 0

  constructor(private readonly preferences: () => Pick<PreferenceValues, 'soundEnabled' | 'tickEnabled'>) {}

  /** Must be called synchronously from the user's Start/Repeat gesture. */
  activate(): void {
    try {
      const AudioContextType = (globalThis as typeof globalThis & { AudioContext?: AudioContextConstructor }).AudioContext
      if (!AudioContextType) return
      if (!this.context || this.context.state === 'closed') this.context = new AudioContextType()
      void this.context.resume().catch(() => undefined)
    } catch {
      // Audio is optional; the visual session continues when the browser blocks it.
    }
  }

  play(cue: WorkoutCue): void {
    const preferences = this.preferences()
    if (!preferences.soundEnabled || (cue === 'tick' && !preferences.tickEnabled)) return
    const context = this.context
    if (!context || context.state !== 'running') return

    const notes = notesForCue(cue)
    let at = Math.max(context.currentTime, this.nextToneAt)
    try {
      for (const { frequency, duration } of notes) {
        playTone(context, frequency, at, duration)
        at += duration + 0.035
      }
      this.nextToneAt = at
    } catch {
      // Failure to create a tone must never stop or delay the session clock.
    }
  }

  async dispose(): Promise<void> {
    const context = this.context
    this.context = null
    if (context && context.state !== 'closed') {
      try { await context.close() } catch { /* Closing audio is best effort. */ }
    }
  }
}

function playTone(context: AudioContext, frequency: number, startAt: number, duration: number): void {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(frequency, startAt)
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(0.08, startAt + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start(startAt)
  oscillator.stop(startAt + duration)
}

function notesForCue(cue: WorkoutCue): readonly { frequency: number; duration: number }[] {
  switch (cue) {
    case 'work-start': return [{ frequency: 740, duration: 0.13 }]
    case 'work-end': return [{ frequency: 440, duration: 0.16 }]
    case 'routine-end': return [
      { frequency: 620, duration: 0.14 },
      { frequency: 880, duration: 0.2 },
    ]
    case 'tick': return [{ frequency: 1000, duration: 0.045 }]
  }
}
