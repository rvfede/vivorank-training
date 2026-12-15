import { describe, expect, it } from 'vitest'
import {
  canGoToNextPhase,
  canGoToPreviousPhase,
  cancelSession,
  completeCurrentPhase,
  createTrainingSession,
  elapseCurrentPhase,
  getCurrentPhase,
  goToPreviousPhase,
  pauseSession,
  resumeSession,
  skipToNextPhase,
  summarizeCompletedSession,
  type CatalogExercise,
  type Routine,
  type RoutineEntry,
  type TrainingSession,
} from './index'

function makeEntry(
  id: string,
  exerciseId = id,
  overrides: Partial<RoutineEntry> = {},
): RoutineEntry {
  return {
    id,
    exerciseId,
    position: 0,
    workSeconds: 10,
    setCount: 1,
    restBetweenSetsSeconds: 0,
    restAfterSeconds: 0,
    ...overrides,
  }
}

function makeRoutine(entries: readonly RoutineEntry[]): Routine {
  return { id: 'routine-1', name: { es: 'Sesión', en: 'Session' }, entries }
}

function makeCatalog(entries: readonly RoutineEntry[]): CatalogExercise[] {
  const ids = [...new Set(entries.map((entry) => entry.exerciseId))]
  return ids.map((id) => ({ id, source: 'seed', seedNames: { es: `${id} ES`, en: `${id} EN` } }))
}

function makeSession(entries: readonly RoutineEntry[]): TrainingSession {
  return createTrainingSession({
    id: 'session-1',
    routine: makeRoutine(entries),
    catalog: makeCatalog(entries),
    locale: 'es',
  })
}

describe('transiciones de sesión', () => {
  it('inicia con diez segundos para prepararse con el primer ejercicio visible', () => {
    const session = makeSession([makeEntry('entry-1')])

    expect(session.state).toBe('running')
    expect(session.currentPhaseIndex).toBe(0)
    expect(getCurrentPhase(session)).toMatchObject({
      kind: 'preparation',
      durationSeconds: 10,
      exercise: { id: 'entry-1', name: 'entry-1 ES' },
    })
    expect(session.remainingMs).toBe(10_000)
    expect(getCurrentPhase(completeCurrentPhase(session))).toMatchObject({ kind: 'work', setNumber: 1 })
  })

  it('pausa con el restante exacto y no avanza hasta reanudar', () => {
    const running = makeSession([makeEntry('entry-1', 'exercise-1', { setCount: 2, restBetweenSetsSeconds: 5 })])
    const paused = pauseSession(running, 2_345.5)

    expect(paused.state).toBe('paused')
    expect(paused.remainingMs).toBe(2_345.5)
    expect(completeCurrentPhase(paused)).toBe(paused)
    expect(paused.currentPhaseIndex).toBe(0)

    const resumed = resumeSession(paused)
    expect(resumed.state).toBe('running')
    expect(resumed.remainingMs).toBe(2_345.5)
    expect(getCurrentPhase(resumed)?.id).toBe(getCurrentPhase(running)?.id)
  })

  it('rechaza un restante de pausa fuera de la duración de la fase', () => {
    const running = makeSession([makeEntry('entry-1')])

    expect(() => pauseSession(running, -1)).toThrow(RangeError)
    expect(() => pauseSession(running, 10_001)).toThrow(RangeError)
  })

  it('anterior no cambia la primera fase y está deshabilitado al inicio', () => {
    const session = makeSession([makeEntry('entry-1')])

    expect(canGoToPreviousPhase(session)).toBe(false)
    expect(goToPreviousPhase(session)).toBe(session)
  })

  it('anterior reinicia la fase previa y conserva la pausa', () => {
    const running = makeSession([
      makeEntry('entry-1', 'exercise-1', { setCount: 2, restBetweenSetsSeconds: 5 }),
    ])
    const onRest = completeCurrentPhase(completeCurrentPhase(running))
    const pausedOnRest = pauseSession(onRest, 1_500)
    const previous = goToPreviousPhase(pausedOnRest)

    expect(canGoToPreviousPhase(pausedOnRest)).toBe(true)
    expect(previous.state).toBe('paused')
    expect(previous.currentPhaseIndex).toBe(1)
    expect(previous.remainingMs).toBe(10_000)
    expect(getCurrentPhase(previous)).toMatchObject({ kind: 'work', setNumber: 1 })
    expect(previous.phaseVisits.map((visit) => visit.outcome)).toEqual(['completed', 'completed', 'skipped', 'active'])
  })

  it('siguiente omite la fase actual y respeta el estado pausado', () => {
    const running = makeSession([
      makeEntry('entry-1', 'exercise-1', { setCount: 2, restBetweenSetsSeconds: 5 }),
    ])
    const paused = pauseSession(running, 4_000)
    const afterPreparation = skipToNextPhase(paused)
    const afterNext = skipToNextPhase(afterPreparation)

    expect(canGoToNextPhase(paused)).toBe(true)
    expect(afterNext.state).toBe('paused')
    expect(afterPreparation.currentPhaseIndex).toBe(1)
    expect(getCurrentPhase(afterPreparation)).toMatchObject({ kind: 'work', setNumber: 1 })
    expect(afterNext.currentPhaseIndex).toBe(2)
    expect(getCurrentPhase(afterNext)).toMatchObject({ kind: 'set-rest', setNumber: 2 })
    expect(afterNext.remainingMs).toBe(5_000)
    expect(afterNext.phaseVisits[0]?.outcome).toBe('skipped')
  })

  it('completar fases naturalmente registra trabajo y finaliza en la última', () => {
    let session = makeSession([makeEntry('entry-1', 'exercise-1', { setCount: 2, restBetweenSetsSeconds: 5 })])
    session = completeCurrentPhase(session)
    expect(getCurrentPhase(session)).toMatchObject({ kind: 'work', setNumber: 1 })
    session = completeCurrentPhase(session)
    expect(getCurrentPhase(session)).toMatchObject({ kind: 'set-rest' })
    session = completeCurrentPhase(session)
    expect(getCurrentPhase(session)).toMatchObject({ kind: 'work', setNumber: 2 })
    session = completeCurrentPhase(session)

    expect(session.state).toBe('completed')
    expect(session.remainingMs).toBe(0)
    expect(session.phaseVisits.map((visit) => visit.outcome)).toEqual(['completed', 'completed', 'completed', 'completed'])
    expect(summarizeCompletedSession(session)).toMatchObject({
      plannedWorkPhaseCount: 2,
      completedWorkPhaseIds: [session.phases[1]?.id, session.phases[3]?.id],
      omittedWorkPhaseIds: [],
      completedRepeatedWorkCount: 0,
    })
  })

  it('registra trabajo omitido al avanzar manualmente y no lo cuenta como realizado', () => {
    let session = makeSession([
      makeEntry('entry-1', 'exercise-1', { setCount: 2, restBetweenSetsSeconds: 5 }),
    ])
    session = skipToNextPhase(session)
    session = skipToNextPhase(session)
    session = skipToNextPhase(session)
    session = skipToNextPhase(session)

    expect(session.state).toBe('completed')
    expect(session.phaseVisits.map((visit) => visit.outcome)).toEqual(['skipped', 'skipped', 'skipped', 'skipped'])
    expect(summarizeCompletedSession(session)).toMatchObject({
      plannedWorkPhaseCount: 2,
      completedWorkPhaseIds: [],
      omittedWorkPhaseIds: [session.phases[1]?.id, session.phases[3]?.id],
      omittedPhaseIds: [session.phases[1]?.id, session.phases[2]?.id, session.phases[3]?.id],
    })
  })

  it('separa el trabajo transcurrido en segundo plano del trabajo completado', () => {
    const session = makeSession([
      makeEntry('entry-1', 'exercise-1', { setCount: 2, restBetweenSetsSeconds: 5 }),
    ])
    const started = completeCurrentPhase(session)
    const afterHiddenWork = elapseCurrentPhase(started)
    const afterRest = completeCurrentPhase(afterHiddenWork)
    const completed = completeCurrentPhase(afterRest)
    const summary = summarizeCompletedSession(completed)

    expect(completed.phaseVisits.map((visit) => visit.outcome)).toEqual(['completed', 'elapsed', 'completed', 'completed'])
    expect(summary?.completedWorkPhaseIds).toEqual([session.phases[3]?.id])
    expect(summary?.elapsedWorkPhaseIds).toEqual([session.phases[1]?.id])
    expect(summary?.omittedWorkPhaseIds).toEqual([])
  })

  it('distingue una fase de trabajo repetida y cuenta solo su trabajo completado', () => {
    let session = makeSession([
      makeEntry('entry-1', 'exercise-1', { setCount: 2, restBetweenSetsSeconds: 5 }),
    ])
    session = completeCurrentPhase(session)
    session = completeCurrentPhase(session)
    session = goToPreviousPhase(session)
    session = completeCurrentPhase(session)
    session = completeCurrentPhase(session)
    session = completeCurrentPhase(session)

    const summary = summarizeCompletedSession(session)
    expect(session.state).toBe('completed')
    expect(summary?.completedWorkPhaseIds).toHaveLength(2)
    expect(summary?.omittedWorkPhaseIds).toEqual([])
    expect(summary?.repeatedWorkPhaseIds).toEqual([session.phases[1]?.id])
    expect(summary?.completedRepeatedWorkCount).toBe(1)
  })

  it('finaliza al omitir la última fase', () => {
    const session = makeSession([makeEntry('entry-1')])
    const completed = skipToNextPhase(skipToNextPhase(session))

    expect(completed.state).toBe('completed')
    expect(summarizeCompletedSession(completed)?.omittedWorkPhaseIds).toEqual([session.phases[1]?.id])
  })

  it('cancela sin construir un resumen de entrenamiento completado', () => {
    const session = cancelSession(makeSession([makeEntry('entry-1')]))

    expect(session.state).toBe('cancelled')
    expect(session.phaseVisits[0]?.outcome).toBe('cancelled')
    expect(summarizeCompletedSession(session)).toBeUndefined()
    expect(skipToNextPhase(session)).toBe(session)
  })
})
