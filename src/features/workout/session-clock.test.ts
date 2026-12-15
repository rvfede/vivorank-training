import { describe, expect, it } from 'vitest'
import { completeCurrentPhase, createTrainingSession, summarizeCompletedSession } from '../../domain/session'
import type { RoutineEntry, TrainingSession } from '../../domain/model'
import { SessionClock, type SessionClockPort, type WorkoutCue } from './session-clock'

class FakeClock implements SessionClockPort {
  private monotonicMs = 0
  private wallMs = 1_000_000
  private nextId = 1
  private tasks = new Map<number, { readonly at: number; readonly callback: () => void }>()

  monotonicNow(): number { return this.monotonicMs }
  wallNow(): number { return this.wallMs }

  schedule(callback: () => void, delayMs: number): unknown {
    const id = this.nextId++
    this.tasks.set(id, { at: this.monotonicMs + Math.max(0, delayMs), callback })
    return id
  }

  cancel(handle: unknown): void { this.tasks.delete(handle as number) }

  advanceBy(durationMs: number): void {
    const target = this.monotonicMs + durationMs
    let guard = 0
    while (true) {
      const next = [...this.tasks.entries()]
        .filter(([, task]) => task.at <= target)
        .sort((left, right) => left[1].at - right[1].at || left[0] - right[0])[0]
      if (!next) break
      if (guard++ > 20_000) throw new Error('Fake clock callback limit exceeded')
      this.monotonicMs = next[1].at
      this.tasks.delete(next[0])
      next[1].callback()
    }
    this.monotonicMs = target
  }

  advanceWallBy(durationMs: number): void { this.wallMs += durationMs }
}

function makeEntry(id: string, position: number, overrides: Partial<RoutineEntry> = {}): RoutineEntry {
  return {
    id,
    exerciseId: `exercise-${id}`,
    position,
    workSeconds: 5,
    setCount: 1,
    restBetweenSetsSeconds: 0,
    restAfterSeconds: 0,
    ...overrides,
  }
}

function makeSession(entries: readonly RoutineEntry[]): TrainingSession {
  const exerciseIds = [...new Set(entries.map((entry) => entry.exerciseId))]
  return createTrainingSession({
    id: 'test-session',
    routine: { id: 'test-routine', name: { es: 'Rutina de prueba', en: 'Test routine' }, entries },
    catalog: exerciseIds.map((id) => ({ id, source: 'custom', customNames: { es: id, en: id } })),
    locale: 'en',
  })
}

describe('SessionClock', () => {
  it('shows a ten-second preparation phase before work and follows only valid phases', () => {
    const session = makeSession([
      makeEntry('a', 0, { workSeconds: 2, setCount: 2, restBetweenSetsSeconds: 1, restAfterSeconds: 20 }),
      makeEntry('b', 1, { workSeconds: 3 }),
    ])
    const port = new FakeClock()
    const cues: WorkoutCue[] = []
    const clock = new SessionClock(session, port, (cue) => cues.push(cue))

    expect(clock.snapshot().session.phases.map((phase) => phase.kind)).toEqual([
      'preparation', 'work', 'set-rest', 'work', 'exercise-rest', 'work',
    ])
    clock.start()
    expect(cues).toEqual([])
    expect(clock.snapshot().remainingMs).toBe(10_000)
    port.advanceBy(13_000)
    expect(cues[0]).toBe('whistle')
    expect(clock.snapshot().session.currentPhaseIndex).toBe(3)
    expect(clock.snapshot().remainingMs).toBe(2_000)
    clock.dispose()
  })

  it('freezes remaining time and suppresses transitions and ticks during a voluntary pause', () => {
    const port = new FakeClock()
    const cues: WorkoutCue[] = []
    const session = completeCurrentPhase(makeSession([makeEntry('a', 0, { workSeconds: 2 })]))
    const clock = new SessionClock(session, port, (cue) => cues.push(cue))
    clock.start()
    port.advanceBy(800)
    clock.pause()
    const paused = clock.snapshot()
    expect(paused.session.state).toBe('paused')
    expect(paused.remainingMs).toBe(1_200)
    port.advanceBy(10_000)
    expect(clock.snapshot().remainingMs).toBe(1_200)
    expect(cues).toEqual(['work-start'])
    clock.resume()
    port.advanceBy(1_200)
    expect(clock.snapshot().session.state).toBe('completed')
    expect(clock.snapshot().activeElapsedMs).toBe(2_000)
    clock.dispose()
  })

  it('preserves pause while stepping, restarts the previous phase, and records omissions', () => {
    const port = new FakeClock()
    const clock = new SessionClock(makeSession([
      makeEntry('a', 0, { setCount: 2, restBetweenSetsSeconds: 2 }),
    ]), port)
    clock.start()
    clock.pause()
    clock.next()
    expect(clock.snapshot().session.state).toBe('paused')
    expect(clock.snapshot().session.currentPhaseIndex).toBe(1)
    expect(clock.snapshot().remainingMs).toBe(5_000)
    clock.previous()
    expect(clock.snapshot().session.state).toBe('paused')
    expect(clock.snapshot().session.currentPhaseIndex).toBe(0)
    expect(clock.snapshot().remainingMs).toBe(10_000)
    clock.next()
    clock.next()
    clock.next()
    clock.next()
    const summary = summarizeCompletedSession(clock.snapshot().session)
    expect(summary?.completedWorkPhaseIds).toEqual([])
    expect(summary?.omittedWorkPhaseIds).toHaveLength(2)
    clock.dispose()
  })

  it('reconciles multiple hidden phases without sounds and labels elapsed work unverified', () => {
    const port = new FakeClock()
    const cues: WorkoutCue[] = []
    const session = completeCurrentPhase(makeSession([
      makeEntry('a', 0, { workSeconds: 10, setCount: 2, restBetweenSetsSeconds: 5 }),
    ]))
    const clock = new SessionClock(session, port, (cue) => cues.push(cue))
    clock.start()
    port.advanceBy(4_000)
    const cuesBeforeHide = [...cues]
    clock.hide()
    port.advanceWallBy(18_000)
    clock.show()

    const resumed = clock.snapshot()
    expect(resumed.session.currentPhaseIndex).toBe(3)
    expect(resumed.remainingMs).toBe(3_000)
    expect(resumed.activeElapsedMs).toBe(22_000)
    expect(cues).toEqual(cuesBeforeHide)
    port.advanceBy(1_000)
    expect(cues.slice(cuesBeforeHide.length)).toEqual(['tick'])
    port.advanceBy(2_000)
    const summary = summarizeCompletedSession(clock.snapshot().session)
    expect(summary?.completedWorkPhaseIds).toEqual([session.phases[3]?.id])
    expect(summary?.elapsedWorkPhaseIds).toEqual([session.phases[1]?.id])
    clock.dispose()
  })

  it('keeps a voluntary pause unchanged while hidden', () => {
    const port = new FakeClock()
    const session = completeCurrentPhase(makeSession([makeEntry('a', 0, { workSeconds: 10 })]))
    const clock = new SessionClock(session, port)
    clock.start()
    port.advanceBy(4_000)
    clock.pause()
    clock.hide()
    port.advanceWallBy(90_000)
    clock.show()
    expect(clock.snapshot()).toMatchObject({
      session: { state: 'paused', currentPhaseIndex: 1 },
      remainingMs: 6_000,
      activeElapsedMs: 4_000,
    })
    clock.resume()
    port.advanceBy(6_000)
    expect(clock.snapshot().activeElapsedMs).toBe(10_000)
    clock.dispose()
  })

  it('clamps a backward wall-clock adjustment to zero and documents forward clock jumps', () => {
    const backwardPort = new FakeClock()
    const backward = new SessionClock(makeSession([makeEntry('a', 0, { workSeconds: 10 })]), backwardPort)
    backward.start()
    backwardPort.advanceBy(2_000)
    backward.hide()
    backwardPort.advanceWallBy(-60_000)
    backward.show()
    expect(backward.snapshot().remainingMs).toBe(8_000)
    backward.dispose()

    const forwardPort = new FakeClock()
    const forward = new SessionClock(makeSession([makeEntry('a', 0, { workSeconds: 10 })]), forwardPort)
    forward.start()
    forward.hide()
    forwardPort.advanceWallBy(60_000)
    forward.show()
    expect(forward.snapshot().session.state).toBe('completed')
    forward.dispose()
  })

  it('keeps 60 minutes of phase deadlines within the documented 500 ms target without accumulated drift', () => {
    const entries = Array.from({ length: 60 }, (_, index) => makeEntry(`phase-${index}`, index, { workSeconds: 60 }))
    const port = new FakeClock()
    const clock = new SessionClock(makeSession(entries), port)
    const transitionTimes: number[] = []
    let previousIndex = 0
    let previousState = 'running'
    clock.subscribe(() => {
      const current = clock.snapshot().session
      if (current.currentPhaseIndex !== previousIndex || current.state !== previousState) {
        transitionTimes.push(port.monotonicNow())
        previousIndex = current.currentPhaseIndex
        previousState = current.state
      }
    })
    clock.start()
    port.advanceBy(60 * 60 * 1000 + 10_000)

    const expectedTimes = [
      10_000,
      ...Array.from({ length: 60 }, (_, index) => (index + 1) * 60_000 + 10_000),
    ]
    const maxAbsoluteErrorMs = Math.max(...transitionTimes.map((actual, index) => Math.abs(actual - (expectedTimes[index] ?? actual))))
    expect(clock.snapshot().session.state).toBe('completed')
    expect(clock.snapshot().activeElapsedMs).toBe(60 * 60 * 1000 + 10_000)
    expect(transitionTimes).toEqual(expectedTimes)
    expect(maxAbsoluteErrorMs).toBe(0)
    expect(maxAbsoluteErrorMs).toBeLessThanOrEqual(500)
    clock.dispose()
  })

  it('signals work starts, ticks, series ends and routine end without a transition tick', () => {
    const port = new FakeClock()
    const cues: WorkoutCue[] = []
    const clock = new SessionClock(makeSession([
      makeEntry('a', 0, { workSeconds: 2, setCount: 2, restBetweenSetsSeconds: 1 }),
    ]), port, (cue) => cues.push(cue))
    clock.start()
    port.advanceBy(15_000)
    expect(cues).toEqual([
      'whistle', 'tick', 'whistle', 'whistle', 'tick', 'work-end', 'routine-end',
    ])
    clock.dispose()
  })
})
