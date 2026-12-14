import { describe, expect, it } from 'vitest'
import type { PreferenceValues } from '../../application/ports/repositories'
import { LocalWorkoutAudio } from './local-workout-audio'

interface PlayedTone {
  readonly frequency: number
  readonly startsAt: number
  readonly stopsAt: number
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = []
  readonly state: AudioContextState = 'running'
  readonly currentTime = 0
  readonly destination = {}
  readonly tones: PlayedTone[] = []
  resumed = false
  closed = false

  constructor() { FakeAudioContext.instances.push(this) }
  resume(): Promise<void> { this.resumed = true; return Promise.resolve() }
  close(): Promise<void> { this.closed = true; return Promise.resolve() }

  createOscillator() {
    const tone: { frequency: number; startsAt: number; stopsAt: number } = { frequency: 0, startsAt: 0, stopsAt: 0 }
    this.tones.push(tone)
    return {
      type: 'sine' as OscillatorType,
      frequency: { setValueAtTime: (frequency: number) => { tone.frequency = frequency } },
      connect: () => undefined,
      start: (startsAt: number) => { tone.startsAt = startsAt },
      stop: (stopsAt: number) => { tone.stopsAt = stopsAt },
    }
  }

  createGain() {
    return {
      gain: {
        setValueAtTime: () => undefined,
        exponentialRampToValueAtTime: () => undefined,
      },
      connect: () => undefined,
    }
  }
}

describe('LocalWorkoutAudio', () => {
  it('activates locally from the start gesture and applies master and tick preferences separately', async () => {
    const target = globalThis as typeof globalThis & { AudioContext?: new () => AudioContext }
    const original = target.AudioContext
    FakeAudioContext.instances = []
    target.AudioContext = FakeAudioContext as unknown as new () => AudioContext
    let preferences: Pick<PreferenceValues, 'soundEnabled' | 'tickEnabled'> = {
      soundEnabled: true,
      tickEnabled: false,
    }
    const audio = new LocalWorkoutAudio(() => preferences)

    try {
      audio.activate()
      const context = FakeAudioContext.instances[0]
      expect(context?.resumed).toBe(true)
      audio.play('tick')
      expect(context?.tones).toHaveLength(0)
      audio.play('work-start')
      expect(context?.tones[0]).toMatchObject({ frequency: 740, startsAt: 0 })

      preferences = { soundEnabled: false, tickEnabled: true }
      audio.play('work-end')
      audio.play('tick')
      expect(context?.tones).toHaveLength(1)

      preferences = { soundEnabled: true, tickEnabled: true }
      audio.play('tick')
      expect(context?.tones[1]?.frequency).toBe(1000)
      expect(context?.tones[1]?.startsAt).toBeGreaterThan(context?.tones[0]?.stopsAt ?? 0)
    } finally {
      await audio.dispose()
      if (original) target.AudioContext = original
      else Reflect.deleteProperty(target, 'AudioContext')
    }
  })

  it('continues without audio when Web Audio is unavailable', async () => {
    const target = globalThis as typeof globalThis & { AudioContext?: new () => AudioContext }
    const original = target.AudioContext
    Reflect.deleteProperty(target, 'AudioContext')
    const audio = new LocalWorkoutAudio(() => ({ soundEnabled: true, tickEnabled: true }))
    try {
      expect(() => {
        audio.activate()
        audio.play('work-start')
      }).not.toThrow()
    } finally {
      await audio.dispose()
      if (original) target.AudioContext = original
    }
  })
})
