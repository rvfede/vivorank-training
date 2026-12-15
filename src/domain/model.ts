import type { ExerciseObjective } from './exercise-objectives'
export type { ExerciseObjective } from './exercise-objectives'
export type ExerciseLocale = 'es' | 'en'
export const INITIAL_PREPARATION_SECONDS = 10

export interface LocalizedTextPair {
  readonly es: string
  readonly en: string
}

export type LocalizedExerciseNames = LocalizedTextPair
export type LocalizedExerciseDescription = LocalizedTextPair
export type LocalizedRoutineName = LocalizedTextPair
export type LocalizedRoutineDescription = LocalizedTextPair

export type CatalogExercise =
  | {
      readonly id: string
      readonly source: 'seed'
      readonly seedNames: LocalizedExerciseNames
      readonly customNames?: LocalizedExerciseNames
      readonly imageId?: string
      readonly description?: LocalizedExerciseDescription
      readonly objectives?: readonly ExerciseObjective[]
    }
  | {
      readonly id: string
      readonly source: 'custom'
      readonly customNames: LocalizedExerciseNames
      readonly imageId?: string
      readonly description?: LocalizedExerciseDescription
      readonly objectives?: readonly ExerciseObjective[]
    }

export interface RoutineEntry {
  readonly id: string
  readonly exerciseId: string
  /** Zero-based order within a routine. */
  readonly position: number
  /** Optional per-routine exercise cues, shown while the exercise is active. */
  readonly instructions?: LocalizedRoutineDescription
  readonly workSeconds: number
  readonly setCount: number
  readonly restBetweenSetsSeconds: number
  readonly restAfterSeconds: number
}

export interface Routine {
  readonly id: string
  readonly name: LocalizedRoutineName
  readonly referenceUrl?: string
  readonly description?: LocalizedRoutineDescription
  readonly recommendedDaysPerWeek?: number
  readonly restDayBetweenSessions?: boolean
  readonly entries: readonly RoutineEntry[]
}

export interface ExercisePresentationSnapshot {
  readonly id: string
  readonly name: string
  readonly imageId?: string
  /** Optional in-memory image bytes supplied by the application layer. */
  readonly imageSnapshot?: ExerciseImageSnapshot
}

export interface ExerciseImageSnapshot {
  readonly mimeType: string
  readonly bytes: Uint8Array
}

export interface RoutineEntrySnapshot extends RoutineEntry {
  readonly exercise: ExercisePresentationSnapshot
  /** Instructions resolved for the active locale. */
  readonly localizedInstructions?: string
}

export interface RoutineSnapshot {
  readonly id: string
  readonly name: LocalizedRoutineName
  readonly referenceUrl?: string
  readonly description?: LocalizedRoutineDescription
  readonly recommendedDaysPerWeek?: number
  readonly restDayBetweenSessions?: boolean
  readonly entries: readonly RoutineEntrySnapshot[]
}

interface WorkoutPhaseBase {
  readonly id: string
  readonly index: number
  readonly durationSeconds: number
  /** The routine entry whose work/rest setting produced this phase. */
  readonly entryId: string
  /** Exercise whose settings produced this phase. */
  readonly exercise: ExercisePresentationSnapshot
  /** Per-routine cue resolved for this phase, when supplied. */
  readonly instructions?: string
  /** One-based position in the ordered routine snapshot. */
  readonly exercisePosition: number
}

export interface WorkPhase extends WorkoutPhaseBase {
  readonly kind: 'work'
  readonly setNumber: number
  readonly setCount: number
}

export interface PreparationPhase extends WorkoutPhaseBase {
  readonly kind: 'preparation'
}

export interface SetRestPhase extends WorkoutPhaseBase {
  readonly kind: 'set-rest'
  /** The set that follows this rest. */
  readonly setNumber: number
  readonly setCount: number
}

export interface ExerciseRestPhase extends WorkoutPhaseBase {
  readonly kind: 'exercise-rest'
  /** The next exercise shown during this rest, if any. */
  readonly nextExercise: ExercisePresentationSnapshot
  /** Instructions for the exercise that follows this rest. */
  readonly nextInstructions?: string
  readonly nextExercisePosition: number
}

export type WorkoutPhase = PreparationPhase | WorkPhase | SetRestPhase | ExerciseRestPhase

export type SessionState = 'running' | 'paused' | 'completed' | 'cancelled'

export type SessionPhaseVisitOutcome = 'active' | 'completed' | 'skipped' | 'elapsed' | 'cancelled'

export interface SessionPhaseVisit {
  /** Monotonically increasing visit number; revisiting a phase creates a new visit. */
  readonly visitNumber: number
  readonly phaseId: string
  readonly phaseIndex: number
  readonly kind: WorkoutPhase['kind']
  readonly outcome: SessionPhaseVisitOutcome
}

export interface TrainingSession {
  readonly id: string
  readonly locale: ExerciseLocale
  readonly routine: RoutineSnapshot
  readonly phases: readonly WorkoutPhase[]
  readonly plannedDurationSeconds: number
  readonly state: SessionState
  readonly currentPhaseIndex: number
  /** Milliseconds remaining in the current phase; frozen while paused. */
  readonly remainingMs: number
  readonly phaseVisits: readonly SessionPhaseVisit[]
  readonly nextVisitNumber: number
}

export interface SessionSummary {
  readonly plannedDurationSeconds: number
  readonly plannedWorkPhaseCount: number
  /** Distinct planned work phases completed at least once. */
  readonly completedWorkPhaseIds: readonly string[]
  /** Planned work phases manually skipped and never completed. */
  readonly omittedWorkPhaseIds: readonly string[]
  /** Work phases whose deadlines passed while hidden and were never later completed; activity is unverified. */
  readonly elapsedWorkPhaseIds: readonly string[]
  /** Work phases visited more than once, whether or not each visit finished. */
  readonly repeatedWorkPhaseIds: readonly string[]
  /** Completed work visits beyond the first completed visit for each phase. */
  readonly completedRepeatedWorkCount: number
  readonly omittedPhaseIds: readonly string[]
}
