import { CryptoIdGenerator } from '../adapters/browser/crypto-id-generator'
import { repositories } from '../adapters/persistence/repositories'
import { createCustomExercise } from '../application/exercises/create-custom-exercise'
import { deleteExercise } from '../application/exercises/delete-exercise'
import { getExercise } from '../application/exercises/get-exercise'
import { getExerciseImage } from '../application/exercises/get-exercise-image'
import { listExercises } from '../application/exercises/list-exercises'
import { removeExerciseImage } from '../application/exercises/remove-exercise-image'
import { saveExercise } from '../application/exercises/save-exercise'
import { saveExerciseImage } from '../application/exercises/save-exercise-image'
import { listPreferences } from '../application/preferences/list-preferences'
import { savePreference } from '../application/preferences/save-preference'
import { createRoutineDraft } from '../application/routines/create-routine-draft'
import { createRoutineEntry, type RoutineEntryConfiguration } from '../application/routines/create-routine-entry'
import { deleteRoutine } from '../application/routines/delete-routine'
import { duplicateRoutine } from '../application/routines/duplicate-routine'
import { getRoutine } from '../application/routines/get-routine'
import { listRoutines } from '../application/routines/list-routines'
import { saveRoutine } from '../application/routines/save-routine'
import type { CatalogExercise, ExerciseObjective, LocalizedExerciseDescription, LocalizedExerciseNames, LocalizedRoutineName, Routine } from '../domain/model'
import type { PreferenceKey, PreferenceValues } from '../application/ports/repositories'

const ids = new CryptoIdGenerator()

export const loadRoutines = () => listRoutines(repositories.routines)
export const loadRoutine = (id: string) => getRoutine(repositories.routines, id)
export const makeRoutineDraft = () => createRoutineDraft(ids)
export const makeRoutineEntry = (exerciseId: string, position: number, configuration: RoutineEntryConfiguration) =>
  createRoutineEntry(ids, exerciseId, position, configuration)
export const saveRoutineDraft = (routine: Routine) =>
  saveRoutine(repositories.routines, repositories.exercises, routine)
export const removeRoutine = (id: string) => deleteRoutine(repositories.routines, id)
export const copyRoutine = (id: string, copyLabel: LocalizedRoutineName) =>
  duplicateRoutine(repositories.routines, ids, id, copyLabel)

export const loadExercises = () => listExercises(repositories.exercises)
export const loadExercise = (id: string) => getExercise(repositories.exercises, id)
export const makeCustomExercise = (names: LocalizedExerciseNames, description?: LocalizedExerciseDescription, objectives?: readonly ExerciseObjective[]) =>
  createCustomExercise(repositories.exercises, ids, names, description, objectives)
export const saveCatalogExercise = (exercise: CatalogExercise) =>
  saveExercise(repositories.exercises, exercise)
export const removeCatalogExercise = (id: string) => deleteExercise(repositories.exercises, id)
export const loadExerciseImage = (id: string) => getExerciseImage(repositories.images, id)
export const saveCatalogExerciseImage = (id: string, image: Blob) =>
  saveExerciseImage(repositories.images, id, image)
export const removeCatalogExerciseImage = (id: string) => removeExerciseImage(repositories.images, id)

export const loadPreferences = () => listPreferences(repositories.preferences)
export const persistPreference = <K extends PreferenceKey>(
  key: K,
  value: PreferenceValues[K],
) => savePreference(repositories.preferences, key, value)

export const loadWorkoutCheckpoint = () => repositories.meta.get<unknown>('activeWorkoutCheckpoint')
export const saveWorkoutCheckpoint = (checkpoint: unknown) =>
  repositories.meta.save('activeWorkoutCheckpoint', checkpoint)
