import type { TrainingSession } from '../../domain/model'
import type { SessionClockSnapshot } from './session-clock'

export interface WorkoutCheckpoint {
  readonly version: 1
  readonly savedAt: number
  readonly session: TrainingSession
  readonly activeElapsedMs: number
}

export function createWorkoutCheckpoint(snapshot: SessionClockSnapshot, savedAt = Date.now()): WorkoutCheckpoint | null {
  const { session } = snapshot
  if (session.state !== 'running' && session.state !== 'paused') return null

  return {
    version: 1,
    savedAt,
    session: {
      ...session,
      state: 'paused',
      remainingMs: snapshot.remainingMs,
    },
    activeElapsedMs: snapshot.activeElapsedMs,
  }
}

export function readWorkoutCheckpoint(value: unknown): WorkoutCheckpoint | null {
  if (!isRecord(value) || value.version !== 1 || !isFiniteNumber(value.savedAt) || !isFiniteNumber(value.activeElapsedMs)) return null
  if (value.activeElapsedMs < 0 || !isRecord(value.session)) return null

  const session = value.session
  if (
    session.state !== 'paused' ||
    (session.locale !== 'es' && session.locale !== 'en') ||
    typeof session.id !== 'string' ||
    !isRecord(session.routine) ||
    !isRecord(session.routine.name) ||
    typeof session.routine.id !== 'string' ||
    typeof session.routine.name.es !== 'string' ||
    typeof session.routine.name.en !== 'string' ||
    !Array.isArray(session.routine.entries) ||
    !Array.isArray(session.phases) ||
    !Array.isArray(session.phaseVisits) ||
    !isFiniteNumber(session.currentPhaseIndex) ||
    !Number.isInteger(session.currentPhaseIndex) ||
    !isFiniteNumber(session.remainingMs) ||
    session.currentPhaseIndex < 0 ||
    session.currentPhaseIndex >= session.phases.length
  ) return null

  const phase = session.phases[session.currentPhaseIndex]
  if (!isRecord(phase) || !isFiniteNumber(phase.durationSeconds) || phase.durationSeconds <= 0 || !isRecord(phase.exercise) || typeof phase.exercise.name !== 'string') return null
  if (session.remainingMs < 0 || session.remainingMs > phase.durationSeconds * 1000) return null

  return value as unknown as WorkoutCheckpoint
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}
