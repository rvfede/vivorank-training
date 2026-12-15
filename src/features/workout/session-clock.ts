import {
  cancelSession,
  completeCurrentPhase,
  elapseCurrentPhase,
  getCurrentPhase,
  goToPreviousPhase,
  pauseSession,
  resumeSession,
  skipToNextPhase,
} from '../../domain/session'
import type { TrainingSession, WorkoutPhase } from '../../domain/model'

export type WorkoutCue = 'work-start' | 'work-end' | 'whistle' | 'routine-end' | 'tick'

export interface SessionClockPort {
  monotonicNow(): number
  wallNow(): number
  schedule(callback: () => void, delayMs: number): unknown
  cancel(handle: unknown): void
}

export interface SessionClockSnapshot {
  readonly session: TrainingSession
  readonly remainingMs: number
  readonly activeElapsedMs: number
}

const browserClock: SessionClockPort = {
  monotonicNow: () => performance.now(),
  wallNow: () => Date.now(),
  schedule: (callback, delayMs) => globalThis.setTimeout(callback, delayMs),
  cancel: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
}

/** Deadline based timer. Its running clock is transient; checkpoints restore it paused. */
export class SessionClock {
  private session: TrainingSession
  private deadline: number | null
  private timeoutHandle: unknown
  private hiddenAt: number | null = null
  private hiddenRemainingMs = 0
  private activeElapsedBaseMs = 0
  private activeSince: number | null
  private lastTickSecond = 0
  private listeners = new Set<() => void>()
  private started = false

  constructor(
    initialSession: TrainingSession,
    private readonly port: SessionClockPort = browserClock,
    private readonly emitCue: (cue: WorkoutCue) => void = () => undefined,
    initialActiveElapsedMs = 0,
  ) {
    this.session = initialSession
    this.activeElapsedBaseMs = Math.max(0, initialActiveElapsedMs)
    const now = port.monotonicNow()
    this.deadline = initialSession.state === 'running' ? now + initialSession.remainingMs : null
    this.activeSince = initialSession.state === 'running' ? now : null
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  snapshot(): SessionClockSnapshot {
    const now = this.port.monotonicNow()
    const remainingMs = this.hiddenAt !== null
      ? this.hiddenRemainingMs
      : this.session.state === 'running' && this.deadline !== null
        ? Math.max(0, this.deadline - now)
        : this.session.remainingMs
    const liveElapsed = this.session.state === 'running' && this.activeSince !== null && this.hiddenAt === null
      ? Math.max(0, now - this.activeSince)
      : 0
    return {
      session: this.session,
      remainingMs,
      activeElapsedMs: this.activeElapsedBaseMs + liveElapsed,
    }
  }

  start(): void {
    if (this.started) return
    this.started = true
    const phase = getCurrentPhase(this.session)
    if (this.session.state === 'running' && phase?.kind === 'work') this.emitCue('work-start')
    this.scheduleNext()
    this.notify()
  }

  pause(): void {
    if (this.session.state !== 'running') return
    const now = this.port.monotonicNow()
    const remainingMs = this.currentRemaining(now)
    this.settleActiveTime(now)
    this.clearScheduled()
    this.deadline = null
    this.session = pauseSession(this.session, remainingMs)
    this.notify()
  }

  resume(): void {
    if (this.session.state !== 'paused') return
    const now = this.port.monotonicNow()
    this.session = resumeSession(this.session)
    this.activeSince = now
    this.deadline = now + this.session.remainingMs
    this.lastTickSecond = elapsedWholeSeconds(this.session, this.session.remainingMs)
    this.scheduleNext()
    this.notify()
  }

  next(): void {
    if (this.session.state !== 'running' && this.session.state !== 'paused') return
    this.clearScheduled()
    const previousPhase = getCurrentPhase(this.session)
    this.session = skipToNextPhase(this.session)
    this.anchorAfterManualMove(previousPhase)
    this.notify()
  }

  previous(): void {
    if (this.session.state !== 'running' && this.session.state !== 'paused') return
    this.clearScheduled()
    this.session = goToPreviousPhase(this.session)
    this.anchorAfterManualMove()
    this.notify()
  }

  cancel(): TrainingSession {
    if (this.session.state === 'running') this.settleActiveTime(this.port.monotonicNow())
    this.clearScheduled()
    this.deadline = null
    this.activeSince = null
    this.session = cancelSession(this.session)
    this.notify()
    return this.session
  }

  dispose(): void {
    this.clearScheduled()
    this.deadline = null
    this.activeSince = null
    this.listeners.clear()
  }

  hide(): void {
    if (this.hiddenAt !== null) return
    const now = this.port.monotonicNow()
    this.hiddenRemainingMs = this.currentRemaining(now)
    this.hiddenAt = this.port.wallNow()
    if (this.session.state === 'running') this.settleActiveTime(now)
    this.clearScheduled()
    this.deadline = null
    this.notify()
  }

  show(): void {
    if (this.hiddenAt === null) return
    const hiddenMs = Math.max(0, this.port.wallNow() - this.hiddenAt)
    this.hiddenAt = null

    if (this.session.state === 'running') {
      const remainingAtHide = this.hiddenRemainingMs
      const activeUntilEnd = remainingAtHide + this.session.phases
        .slice(this.session.currentPhaseIndex + 1)
        .reduce((sum, phase) => sum + phase.durationSeconds * 1000, 0)
      this.activeElapsedBaseMs += Math.min(hiddenMs, activeUntilEnd)
      this.reconcileHiddenTime(hiddenMs, remainingAtHide)
      if (this.session.state === 'running') {
        const now = this.port.monotonicNow()
        this.deadline = now + this.session.remainingMs
        this.activeSince = now
        this.lastTickSecond = elapsedWholeSeconds(this.session, this.session.remainingMs)
        this.scheduleNext()
      } else {
        this.deadline = null
        this.activeSince = null
      }
    }

    this.notify()
  }

  private reconcileHiddenTime(hiddenMs: number, initialRemainingMs: number): void {
    let remainingMs = initialRemainingMs
    let unspentMs = hiddenMs

    while (this.session.state === 'running' && unspentMs >= remainingMs) {
      unspentMs -= remainingMs
      this.session = { ...this.session, remainingMs }
      this.session = elapseCurrentPhase(this.session)
      if (this.session.state !== 'running') break
      const nextPhase = getCurrentPhase(this.session)
      if (!nextPhase) break
      remainingMs = nextPhase.durationSeconds * 1000
    }

    if (this.session.state === 'running') {
      this.session = { ...this.session, remainingMs: Math.max(0, remainingMs - unspentMs) }
    } else {
      this.session = { ...this.session, remainingMs: 0 }
    }

  }

  private scheduleNext(): void {
    this.clearScheduled()
    if (this.session.state !== 'running' || this.deadline === null || this.hiddenAt !== null) return
    const now = this.port.monotonicNow()
    const remainingMs = Math.max(0, this.deadline - now)
    if (remainingMs === 0) {
      this.timeoutHandle = this.port.schedule(() => this.onTimeout(), 0)
      return
    }
    const nextSecondBoundary = remainingMs - (Math.ceil(remainingMs / 1000) - 1) * 1000
    const delayMs = Math.max(0, Math.min(remainingMs, nextSecondBoundary))
    this.timeoutHandle = this.port.schedule(() => this.onTimeout(), delayMs)
  }

  private onTimeout(): void {
    this.timeoutHandle = undefined
    if (this.session.state !== 'running' || this.deadline === null || this.hiddenAt !== null) return
    const now = this.port.monotonicNow()

    if (now >= this.deadline) {
      this.advanceExpiredPhases(now)
    } else {
      this.emitTickIfDue(this.currentRemaining(now))
    }

    this.notify()
    this.scheduleNext()
  }

  private advanceExpiredPhases(now: number): void {
    let transitions = 0
    while (this.session.state === 'running' && this.deadline !== null && now >= this.deadline) {
      const boundary = this.deadline
      const previousPhase = getCurrentPhase(this.session)
      this.session = completeCurrentPhase(this.session)
      transitions += 1

      if (this.session.state === 'completed') {
        this.deadline = null
        this.settleActiveTime(now)
        if (now - boundary <= 80) {
          if (previousPhase?.kind === 'work') this.emitCue('work-end')
          this.emitCue('routine-end')
        }
        break
      }

      const nextPhase = getCurrentPhase(this.session)
      if (!nextPhase) break
      this.deadline = boundary + nextPhase.durationSeconds * 1000
      this.lastTickSecond = 0
      if (now - boundary <= 80) this.emitTransitionCues(previousPhase, nextPhase)
    }

    // If a callback was delayed across several boundaries, emit at most the current work tick.
    if (transitions > 0 && this.session.state === 'running') {
      const remainingMs = this.currentRemaining(now)
      this.emitTickIfDue(remainingMs)
    }
  }

  private emitTickIfDue(remainingMs: number): void {
    const phase = getCurrentPhase(this.session)
    if (phase?.kind !== 'work') return
    const elapsedSecond = Math.floor((phase.durationSeconds * 1000 - remainingMs) / 1000)
    if (elapsedSecond > 0 && elapsedSecond > this.lastTickSecond) {
      this.lastTickSecond = elapsedSecond
      this.emitCue('tick')
    }
  }

  private emitTransitionCues(previous: WorkoutPhase | undefined, next: WorkoutPhase): void {
    if (previous?.kind === 'work') {
      this.emitCue(isRestPhase(next) ? 'whistle' : 'work-end')
    }
    if (next.kind === 'work') {
      this.emitCue(isRestPhase(previous) || previous?.kind === 'preparation' ? 'whistle' : 'work-start')
    }
  }

  private anchorAfterManualMove(previousPhase?: WorkoutPhase): void {
    const currentPhase = getCurrentPhase(this.session)
    if (this.session.state === 'completed') {
      const now = this.port.monotonicNow()
      if (this.activeSince !== null) this.settleActiveTime(now)
      this.deadline = null
      this.activeSince = null
      return
    }

    if (this.session.state === 'running' && currentPhase) {
      if (currentPhase.kind === 'work') {
        this.emitCue(isRestPhase(previousPhase) || previousPhase?.kind === 'preparation' ? 'whistle' : 'work-start')
      } else if (previousPhase?.kind === 'work' && isRestPhase(currentPhase)) {
        this.emitCue('whistle')
      }
    }
    this.lastTickSecond = 0
    if (this.session.state === 'running') {
      const now = this.port.monotonicNow()
      this.deadline = now + this.session.remainingMs
      this.activeSince ??= now
      this.scheduleNext()
    } else {
      this.deadline = null
    }
  }

  private currentRemaining(now: number): number {
    if (this.hiddenAt !== null) return this.hiddenRemainingMs
    if (this.session.state !== 'running' || this.deadline === null) return this.session.remainingMs
    return Math.max(0, this.deadline - now)
  }

  private settleActiveTime(now: number): void {
    if (this.activeSince === null) return
    this.activeElapsedBaseMs += Math.max(0, now - this.activeSince)
    this.activeSince = null
  }

  private clearScheduled(): void {
    if (this.timeoutHandle === undefined) return
    this.port.cancel(this.timeoutHandle)
    this.timeoutHandle = undefined
  }

  private notify(): void {
    this.listeners.forEach((listener) => listener())
  }
}

function isRestPhase(phase: WorkoutPhase | undefined): boolean {
  return phase?.kind === 'set-rest' || phase?.kind === 'exercise-rest'
}

function elapsedWholeSeconds(session: TrainingSession, remainingMs: number): number {
  const phase = getCurrentPhase(session)
  if (!phase || phase.kind !== 'work') return 0
  return Math.max(0, Math.floor((phase.durationSeconds * 1000 - remainingMs) / 1000))
}
