import { INITIAL_PREPARATION_SECONDS } from './model'
import type {
  CatalogExercise,
  ExerciseLocale,
  ExerciseImageSnapshot,
  ExercisePresentationSnapshot,
  ExerciseRestPhase,
  Routine,
  RoutineEntrySnapshot,
  RoutineSnapshot,
  SessionPhaseVisit,
  SessionSummary,
  TrainingSession,
  WorkoutPhase,
} from './model'
import { calculateRoutineDurationSeconds } from './routine'
import { assertValidRoutineForStart, DomainValidationError, validateRoutine } from './validation'

export interface CreateSessionInput {
  readonly id: string
  readonly routine: Routine
  readonly catalog: readonly CatalogExercise[]
  readonly locale: ExerciseLocale
  /** Image data already loaded by the application layer, keyed by catalog image ID. */
  readonly imageSnapshots?: ReadonlyMap<string, ExerciseImageSnapshot>
}

export function resolveExerciseName(exercise: CatalogExercise, locale: ExerciseLocale): string {
  if (exercise.customName !== undefined) return exercise.customName
  return exercise.source === 'seed' ? exercise.seedNames[locale] : exercise.customName
}

export function createRoutineSnapshot(
  routine: Routine,
  catalog: readonly CatalogExercise[],
  locale: ExerciseLocale,
  imageSnapshots?: ReadonlyMap<string, ExerciseImageSnapshot>,
): RoutineSnapshot {
  assertValidRoutineForStart(routine, catalog)
  const catalogById = new Map(catalog.map((exercise) => [exercise.id, exercise]))
  const orderedEntries = [...routine.entries].sort((left, right) => left.position - right.position)

  const entries: RoutineEntrySnapshot[] = orderedEntries.map((entry) => {
    const catalogExercise = catalogById.get(entry.exerciseId)
    if (!catalogExercise) {
      // The reference was validated above. Keep this guard for callers constructing invalid data at runtime.
      throw new DomainValidationError([{ field: `entries.${entry.id}.exerciseId`, code: 'unknown-exercise' }])
    }

    const exercise: ExercisePresentationSnapshot = {
      id: catalogExercise.id,
      name: resolveExerciseName(catalogExercise, locale),
      ...(catalogExercise.imageId === undefined ? {} : { imageId: catalogExercise.imageId }),
      ...(catalogExercise.imageId === undefined || !imageSnapshots?.has(catalogExercise.imageId)
        ? {}
        : { imageSnapshot: cloneImageSnapshot(imageSnapshots.get(catalogExercise.imageId)!) }),
    }
    const instructions = {
      es: catalogExercise.description === undefined
        ? entry.instructions?.es.trim() ?? ''
        : catalogExercise.description.es.trim(),
      en: catalogExercise.description === undefined
        ? entry.instructions?.en.trim() ?? ''
        : catalogExercise.description.en.trim(),
    }
    const hasInstructions = instructions.es.length > 0 || instructions.en.length > 0
    const hasExerciseDescription = catalogExercise.description !== undefined
    return {
      ...entry,
      ...(hasInstructions || hasExerciseDescription ? { instructions } : {}),
      exercise,
      ...(instructions[locale] ? { localizedInstructions: instructions[locale] } : {}),
    }
  })

  return {
    id: routine.id,
    name: routine.name,
    ...(routine.description === undefined ? {} : { description: { ...routine.description } }),
    ...(routine.recommendedDaysPerWeek === undefined ? {} : { recommendedDaysPerWeek: routine.recommendedDaysPerWeek }),
    ...(routine.restDayBetweenSessions === undefined ? {} : { restDayBetweenSessions: routine.restDayBetweenSessions }),
    entries,
  }
}

export function buildWorkoutPhases(routine: RoutineSnapshot): WorkoutPhase[] {
  const unvalidatedRoutine: Routine = {
    id: routine.id,
    name: routine.name,
    entries: routine.entries,
  }
  const issues = validateRoutine(unvalidatedRoutine)
  if (issues.length > 0) throw new DomainValidationError(issues)

  const phases: WorkoutPhase[] = []
  const orderedEntries = [...routine.entries].sort((left, right) => left.position - right.position)

  const firstEntry = orderedEntries[0]
  if (firstEntry) {
    phases.push({
      id: createPhaseId('preparation', firstEntry.id),
      index: phases.length,
      kind: 'preparation',
      durationSeconds: INITIAL_PREPARATION_SECONDS,
      entryId: firstEntry.id,
      exercise: firstEntry.exercise,
      ...(firstEntry.localizedInstructions === undefined ? {} : { instructions: firstEntry.localizedInstructions }),
      exercisePosition: 1,
    })
  }

  orderedEntries.forEach((entry, entryIndex) => {
    const exercisePosition = entryIndex + 1

    for (let setNumber = 1; setNumber <= entry.setCount; setNumber += 1) {
      phases.push({
        id: createPhaseId('work', entry.id, setNumber),
        index: phases.length,
        kind: 'work',
        durationSeconds: entry.workSeconds,
        entryId: entry.id,
        exercise: entry.exercise,
        ...(entry.localizedInstructions === undefined ? {} : { instructions: entry.localizedInstructions }),
        exercisePosition,
        setNumber,
        setCount: entry.setCount,
      })

      if (setNumber < entry.setCount && entry.restBetweenSetsSeconds > 0) {
        phases.push({
          id: createPhaseId('set-rest', entry.id, setNumber + 1),
          index: phases.length,
          kind: 'set-rest',
          durationSeconds: entry.restBetweenSetsSeconds,
          entryId: entry.id,
          exercise: entry.exercise,
          ...(entry.localizedInstructions === undefined ? {} : { instructions: entry.localizedInstructions }),
          exercisePosition,
          setNumber: setNumber + 1,
          setCount: entry.setCount,
        })
      }
    }

    const nextEntry = orderedEntries[entryIndex + 1]
    if (nextEntry && entry.restAfterSeconds > 0) {
      const phase: ExerciseRestPhase = {
        id: createPhaseId('exercise-rest', entry.id),
        index: phases.length,
        kind: 'exercise-rest',
        durationSeconds: entry.restAfterSeconds,
        entryId: entry.id,
        exercise: entry.exercise,
        ...(entry.localizedInstructions === undefined ? {} : { instructions: entry.localizedInstructions }),
        exercisePosition,
        nextExercise: nextEntry.exercise,
        ...(nextEntry.localizedInstructions === undefined ? {} : { nextInstructions: nextEntry.localizedInstructions }),
        nextExercisePosition: entryIndex + 2,
      }
      phases.push(phase)
    }
  })

  return phases
}

export function createTrainingSession(input: CreateSessionInput): TrainingSession {
  if (typeof input.id !== 'string' || input.id.trim().length === 0) {
    throw new DomainValidationError([{ field: 'id', code: 'required' }])
  }

  const routine = createRoutineSnapshot(
    input.routine,
    input.catalog,
    input.locale,
    input.imageSnapshots,
  )
  const phases = buildWorkoutPhases(routine)
  const firstPhase = phases[0]

  if (!firstPhase) {
    throw new DomainValidationError([{ field: 'entries', code: 'entries-required' }])
  }

  const initialVisit: SessionPhaseVisit = {
    visitNumber: 1,
    phaseId: firstPhase.id,
    phaseIndex: firstPhase.index,
    kind: firstPhase.kind,
    outcome: 'active',
  }

  return {
    id: input.id,
    routine,
    phases,
    plannedDurationSeconds: calculateRoutineDurationSeconds(input.routine),
    state: 'running',
    currentPhaseIndex: firstPhase.index,
    remainingMs: firstPhase.durationSeconds * 1000,
    phaseVisits: [initialVisit],
    nextVisitNumber: 2,
  }
}

export function getCurrentPhase(session: TrainingSession): WorkoutPhase | undefined {
  if (session.state !== 'running' && session.state !== 'paused') return undefined
  return session.phases[session.currentPhaseIndex]
}

export function canGoToPreviousPhase(session: TrainingSession): boolean {
  return isActive(session) && session.currentPhaseIndex > 0
}

export function canGoToNextPhase(session: TrainingSession): boolean {
  return isActive(session)
}

/** Marks a running phase complete, as called by the clock when its deadline expires. */
export function completeCurrentPhase(session: TrainingSession): TrainingSession {
  if (session.state !== 'running') return session
  return transitionToNextPhase(session, 'completed')
}

/** Marks a phase as elapsed while the app was unavailable; it is not reported as completed work. */
export function elapseCurrentPhase(session: TrainingSession): TrainingSession {
  if (session.state !== 'running') return session
  return transitionToNextPhase(session, 'elapsed')
}

/** Skips the remaining time in the current phase and records that visit as skipped. */
export function skipToNextPhase(session: TrainingSession): TrainingSession {
  if (!isActive(session)) return session
  return transitionToNextPhase(session, 'skipped')
}

/** Returns to the preceding planned phase at its full duration, preserving the session state. */
export function goToPreviousPhase(session: TrainingSession): TrainingSession {
  if (!canGoToPreviousPhase(session)) return session

  const settledVisits = settleActiveVisit(session, 'skipped')
  const previousIndex = session.currentPhaseIndex - 1
  const previousPhase = session.phases[previousIndex]
  if (!previousPhase) return session

  const visit = createActiveVisit(session.nextVisitNumber, previousPhase)
  return {
    ...session,
    currentPhaseIndex: previousIndex,
    remainingMs: previousPhase.durationSeconds * 1000,
    phaseVisits: [...settledVisits, visit],
    nextVisitNumber: session.nextVisitNumber + 1,
  }
}

/** Freezes the exact remaining milliseconds supplied by the timer controller. */
export function pauseSession(session: TrainingSession, remainingMs: number): TrainingSession {
  if (session.state !== 'running') return session
  assertRemainingTime(session, remainingMs)
  return { ...session, state: 'paused', remainingMs }
}

export function resumeSession(session: TrainingSession): TrainingSession {
  if (session.state !== 'paused') return session
  return { ...session, state: 'running' }
}

export function cancelSession(session: TrainingSession): TrainingSession {
  if (!isActive(session)) return session
  return {
    ...session,
    state: 'cancelled',
    phaseVisits: settleActiveVisit(session, 'cancelled'),
  }
}

/** Returns a result only for completed sessions; cancelled sessions are never summarized as completed. */
export function summarizeCompletedSession(session: TrainingSession): SessionSummary | undefined {
  if (session.state !== 'completed') return undefined

  const plannedWorkPhases = session.phases.filter((phase) => phase.kind === 'work')
  const completedWorkPhaseIds = plannedWorkPhases
    .filter((phase) => hasVisitOutcome(session, phase.id, 'completed'))
    .map((phase) => phase.id)
  const omittedWorkPhaseIds = plannedWorkPhases
    .filter(
      (phase) =>
        !hasVisitOutcome(session, phase.id, 'completed') &&
        hasVisitOutcome(session, phase.id, 'skipped'),
    )
    .map((phase) => phase.id)
  const elapsedWorkPhaseIds = plannedWorkPhases
    .filter((phase) =>
      hasVisitOutcome(session, phase.id, 'elapsed') &&
      !hasVisitOutcome(session, phase.id, 'completed'),
    )
    .map((phase) => phase.id)
  const repeatedWorkPhaseIds = plannedWorkPhases
    .filter((phase) => session.phaseVisits.filter((visit) => visit.phaseId === phase.id).length > 1)
    .map((phase) => phase.id)
  const completedRepeatedWorkCount = plannedWorkPhases.reduce((count, phase) => {
    const completedVisits = session.phaseVisits.filter(
      (visit) => visit.phaseId === phase.id && visit.outcome === 'completed',
    ).length
    return count + Math.max(0, completedVisits - 1)
  }, 0)

  return {
    plannedDurationSeconds: session.plannedDurationSeconds,
    plannedWorkPhaseCount: plannedWorkPhases.length,
    completedWorkPhaseIds,
    omittedWorkPhaseIds,
    elapsedWorkPhaseIds,
    repeatedWorkPhaseIds,
    completedRepeatedWorkCount,
    omittedPhaseIds: [
      ...new Set(
        session.phaseVisits
          .filter((visit) => visit.outcome === 'skipped' && visit.kind !== 'preparation')
          .map((visit) => visit.phaseId),
      ),
    ],
  }
}

function transitionToNextPhase(
  session: TrainingSession,
  outcome: 'completed' | 'skipped' | 'elapsed',
): TrainingSession {
  const settledVisits = settleActiveVisit(session, outcome)
  const nextIndex = session.currentPhaseIndex + 1
  const nextPhase = session.phases[nextIndex]

  if (!nextPhase) {
    return {
      ...session,
      state: 'completed',
      remainingMs: 0,
      phaseVisits: settledVisits,
    }
  }

  const visit = createActiveVisit(session.nextVisitNumber, nextPhase)
  return {
    ...session,
    currentPhaseIndex: nextIndex,
    remainingMs: nextPhase.durationSeconds * 1000,
    phaseVisits: [...settledVisits, visit],
    nextVisitNumber: session.nextVisitNumber + 1,
  }
}

function createActiveVisit(visitNumber: number, phase: WorkoutPhase): SessionPhaseVisit {
  return {
    visitNumber,
    phaseId: phase.id,
    phaseIndex: phase.index,
    kind: phase.kind,
    outcome: 'active',
  }
}

function settleActiveVisit(
  session: TrainingSession,
  outcome: Exclude<SessionPhaseVisit['outcome'], 'active'>,
): SessionPhaseVisit[] {
  const visits = [...session.phaseVisits]
  let activeIndex = -1
  for (let index = visits.length - 1; index >= 0; index -= 1) {
    if (visits[index]?.outcome === 'active') {
      activeIndex = index
      break
    }
  }
  if (activeIndex < 0) return visits

  visits[activeIndex] = { ...visits[activeIndex]!, outcome }
  return visits
}

function hasVisitOutcome(
  session: TrainingSession,
  phaseId: string,
  outcome: SessionPhaseVisit['outcome'],
): boolean {
  return session.phaseVisits.some((visit) => visit.phaseId === phaseId && visit.outcome === outcome)
}

function assertRemainingTime(session: TrainingSession, remainingMs: number): void {
  const phase = session.phases[session.currentPhaseIndex]
  if (
    !phase ||
    !Number.isFinite(remainingMs) ||
    remainingMs < 0 ||
    remainingMs > phase.durationSeconds * 1000
  ) {
    throw new RangeError('remainingMs must be within the current phase duration')
  }
}

function isActive(session: TrainingSession): boolean {
  return session.state === 'running' || session.state === 'paused'
}

function createPhaseId(kind: WorkoutPhase['kind'], entryId: string, ordinal?: number): string {
  return JSON.stringify([kind, entryId, ordinal ?? null])
}

function cloneImageSnapshot(snapshot: ExerciseImageSnapshot): ExerciseImageSnapshot {
  return { mimeType: snapshot.mimeType, bytes: snapshot.bytes.slice() }
}
