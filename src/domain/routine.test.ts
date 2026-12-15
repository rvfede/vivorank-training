import { describe, expect, it } from 'vitest'
import {
  calculateRoutineDurationSeconds,
  createTrainingSession,
  resolveExerciseName,
  validateCatalogExercise,
  validateName,
  validateRoutine,
  validateRoutineEntry,
  type CatalogExercise,
  type Routine,
  type RoutineEntry,
} from './index'

function seedExercise(id: string, es = `${id} ES`, en = `${id} EN`): CatalogExercise {
  return { id, source: 'seed', seedNames: { es, en } }
}

function routineEntry(
  id: string,
  exerciseId = id,
  position = 0,
  overrides: Partial<RoutineEntry> = {},
): RoutineEntry {
  return {
    id,
    exerciseId,
    position,
    workSeconds: 10,
    setCount: 1,
    restBetweenSetsSeconds: 0,
    restAfterSeconds: 0,
    ...overrides,
  }
}

function routine(entries: readonly RoutineEntry[], name = 'Rutina de prueba'): Routine {
  return { id: 'routine-1', name: { es: name, en: name }, entries }
}

describe('validación del dominio', () => {
  it('rechaza nombres vacíos sin normalizar nombres válidos', () => {
    expect(validateName('   ')).toEqual([{ field: 'name', code: 'required' }])
    expect(validateName('  Peso muerto  ')).toEqual([])
  })

  it('valida nombres del catálogo y resuelve nombres seed por locale', () => {
    expect(validateCatalogExercise({ id: 'custom', source: 'custom', customNames: { es: '   ', en: '  ' } })).toContainEqual({
      field: 'customNames.es',
      code: 'required',
    })
    expect(resolveExerciseName(seedExercise('squat', 'Sentadilla', 'Squat'), 'es')).toBe('Sentadilla')
    expect(resolveExerciseName(seedExercise('squat', 'Sentadilla', 'Squat'), 'en')).toBe('Squat')
    expect(
      resolveExerciseName(
        { id: 'custom', source: 'custom', customNames: { es: '  Peso muerto  ', en: '  Deadlift  ' } },
        'en',
      ),
    ).toBe('  Deadlift  ')
  })

  it.each([
    ['workSeconds', 0, 'must-be-positive'],
    ['workSeconds', 1.5, 'invalid-integer'],
    ['setCount', 0, 'must-be-positive'],
    ['restBetweenSetsSeconds', -1, 'must-be-non-negative'],
    ['restAfterSeconds', 2.25, 'invalid-integer'],
    ['position', -1, 'must-be-non-negative'],
  ] as const)('valida el parámetro %s', (field, value, code) => {
    const invalid = routineEntry('entry-1', 'exercise-1', 0, { [field]: value })
    expect(validateRoutineEntry(invalid)).toContainEqual({ field, code })
  })

  it('detecta entradas duplicadas y posiciones repetidas', () => {
    const invalidRoutine = routine([
      routineEntry('same', 'exercise-1', 0),
      routineEntry('same', 'exercise-2', 0),
    ])
    const issues = validateRoutine(invalidRoutine)

    expect(issues).toContainEqual({ field: 'entries[1].id', code: 'duplicate-id' })
    expect(issues).toContainEqual({ field: 'entries[1].position', code: 'duplicate-position' })
    expect(validateRoutine(routine([routineEntry('unknown')]), [])).toContainEqual({
      field: 'entries[0].exerciseId',
      code: 'unknown-exercise',
    })
  })

  it('permite borradores vacíos y exige al menos una entrada para iniciar', () => {
    expect(validateRoutine(routine([]))).toEqual([])
    expect(() => createTrainingSession({ id: 'session-1', routine: routine([]), catalog: [], locale: 'es' }))
      .toThrowError(/validation/i)
  })
})

describe('duración y construcción de fases', () => {
  const exampleRoutine = routine([
    routineEntry('squats', 'squats', 0, {
      workSeconds: 30,
      setCount: 3,
      restBetweenSetsSeconds: 15,
      restAfterSeconds: 45,
    }),
    routineEntry('pushups', 'pushups', 1, {
      workSeconds: 20,
      setCount: 4,
      restBetweenSetsSeconds: 20,
      restAfterSeconds: 45,
    }),
    routineEntry('plank', 'plank', 2, {
      workSeconds: 40,
      setCount: 3,
      restBetweenSetsSeconds: 15,
      restAfterSeconds: 30,
    }),
    routineEntry('side-hops', 'side-hops', 3, {
      workSeconds: 15,
      setCount: 6,
      restBetweenSetsSeconds: 10,
      restAfterSeconds: 0,
    }),
  ])
  const exampleCatalog = ['squats', 'pushups', 'plank', 'side-hops'].map((id) => seedExercise(id))

  it('incluye diez segundos de preparación en la duración de la rutina', () => {
    expect(calculateRoutineDurationSeconds(exampleRoutine)).toBe(680)
  })

  it('genera 16 series, 12 descansos entre series y 3 descansos entre ejercicios', () => {
    const session = createTrainingSession({
      id: 'example-session',
      routine: exampleRoutine,
      catalog: exampleCatalog,
      locale: 'es',
    })

    expect(session.phases.filter((phase) => phase.kind === 'work')).toHaveLength(16)
    expect(session.phases.filter((phase) => phase.kind === 'set-rest')).toHaveLength(12)
    expect(session.phases.filter((phase) => phase.kind === 'exercise-rest')).toHaveLength(3)
    expect(session.phases.filter((phase) => phase.kind === 'preparation')).toHaveLength(1)
    expect(session.phases.reduce((total, phase) => total + phase.durationSeconds, 0)).toBe(680)
    expect(session.phases[0]).toMatchObject({ kind: 'preparation', durationSeconds: 10, exercise: { id: 'squats' } })
    expect(session.phases.find((phase) => phase.kind === 'work')).toMatchObject({
      kind: 'work',
      setNumber: 1,
      durationSeconds: 30,
    })
    expect(session.phases.find((phase) => phase.kind === 'exercise-rest')).toMatchObject({
      entryId: 'squats',
      exercise: { id: 'squats' },
      nextExercise: { id: 'pushups' },
      nextExercisePosition: 2,
    })
  })

  it('no agrega descansos de cero segundos, descanso entre una serie o descanso posterior final', () => {
    const singleExercise = routine([
      routineEntry('only-entry', 'exercise-1', 0, {
        setCount: 1,
        restBetweenSetsSeconds: 30,
        restAfterSeconds: 45,
      }),
    ])
    const session = createTrainingSession({
      id: 'single-session',
      routine: singleExercise,
      catalog: [seedExercise('exercise-1')],
      locale: 'en',
    })

    expect(session.phases.map((phase) => phase.kind)).toEqual(['preparation', 'work'])
  })

  it('omite descansos cero con varias series y ejercicios', () => {
    const zeroRestRoutine = routine([
      routineEntry('entry-1', 'exercise-1', 0, { setCount: 2 }),
      routineEntry('entry-2', 'exercise-2', 1),
    ])
    const session = createTrainingSession({
      id: 'zero-rest-session',
      routine: zeroRestRoutine,
      catalog: [seedExercise('exercise-1'), seedExercise('exercise-2')],
      locale: 'en',
    })

    expect(session.phases.map((phase) => phase.kind)).toEqual(['preparation', 'work', 'work', 'work'])
  })

  it('ordena por posición y congela nombre, imagen y parámetros al iniciar', () => {
    const entries = [
      routineEntry('second-entry', 'shared-exercise', 1, { workSeconds: 25 }),
      routineEntry('first-entry', 'shared-exercise', 0, { workSeconds: 12 }),
    ]
    const catalog: CatalogExercise[] = [
      { id: 'shared-exercise', source: 'seed', seedNames: { es: 'Equilibrio', en: 'Balance' }, customNames: { es: 'Mi nombre', en: 'My name' }, imageId: 'image-1' },
    ]
    const imageBytes = new Uint8Array([1, 2, 3])
    const session = createTrainingSession({
      id: 'snapshot-session',
      routine: routine(entries),
      catalog,
      locale: 'en',
      imageSnapshots: new Map([['image-1', { mimeType: 'image/png', bytes: imageBytes }]]),
    })
    imageBytes[0] = 99

    expect(session.routine.entries.map((entry) => entry.id)).toEqual(['first-entry', 'second-entry'])
    expect(session.routine.entries.map((entry) => entry.workSeconds)).toEqual([12, 25])
    expect(session.phases.filter((phase) => phase.kind === 'work').map((phase) => phase.durationSeconds)).toEqual([
      12,
      25,
    ])
    expect(session.routine.entries[0]?.exercise).toEqual({
      id: 'shared-exercise',
      name: 'My name',
      imageId: 'image-1',
      imageSnapshot: { mimeType: 'image/png', bytes: new Uint8Array([1, 2, 3]) },
    })
    expect(session.phases[0]?.exercise.name).toBe('My name')
  })

  it('valida que el cálculo se mantenga dentro del rango entero seguro', () => {
    const hugeRoutine = routine([
      routineEntry('huge', 'exercise-1', 0, {
        workSeconds: Number.MAX_SAFE_INTEGER,
        setCount: 2,
      }),
    ])

    expect(validateRoutine(hugeRoutine)).toContainEqual({ field: 'duration', code: 'duration-overflow' })
  })
})
