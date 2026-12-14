import type { CatalogExercise, ExerciseObjective, Routine } from '../../domain/model'

export interface RoutineRepository {
  list(): Promise<Routine[]>
  get(id: string): Promise<Routine | undefined>
  save(routine: Routine): Promise<void>
  delete(id: string): Promise<void>
}

export interface RoutineSeedRepository {
  /** Adds each editorial routine once without recreating seeds a user removed. */
  initializeRoutineSeedsIfNeeded(routines: readonly Routine[]): Promise<{ readonly insertedCount: number }>
}

export interface ExerciseRepository {
  list(): Promise<CatalogExercise[]>
  get(id: string): Promise<CatalogExercise | undefined>
  save(exercise: CatalogExercise): Promise<void>
  deleteIfUnreferenced(id: string): Promise<ExerciseDeletionResult>
}

export interface ExerciseDeletionResult {
  readonly deleted: boolean
  readonly referencingRoutineIds: readonly string[]
}

export interface ExerciseImage {
  readonly id: string
  readonly exerciseId: string
  readonly blob: Blob
  readonly mimeType: string
  readonly byteLength: number
}

export interface ExerciseImageRepository {
  getForExercise(exerciseId: string): Promise<ExerciseImage | undefined>
  /** Saves the blob and updates the exercise reference in one transaction. */
  replaceForExercise(exerciseId: string, blob: Blob): Promise<string>
  /** Deletes the blob and clears the exercise reference in one transaction. */
  removeForExercise(exerciseId: string): Promise<void>
}

export interface PreferenceValues {
  readonly locale: 'es' | 'en'
  readonly soundEnabled: boolean
  readonly tickEnabled: boolean
  readonly keepAwake: boolean
}

export type PreferenceKey = keyof PreferenceValues
export type PreferenceValue = PreferenceValues[PreferenceKey]

export interface PreferenceRepository {
  get<K extends PreferenceKey>(key: K): Promise<PreferenceValues[K] | undefined>
  list(): Promise<Partial<PreferenceValues>>
  save<K extends PreferenceKey>(key: K, value: PreferenceValues[K]): Promise<void>
  initializeDefaultsIfMissing(defaults: PreferenceValues): Promise<void>
}

export interface MetaRepository {
  get<T = unknown>(key: string): Promise<T | undefined>
  save<T>(key: string, value: T): Promise<void>
}

export interface CatalogSeedExercise {
  readonly id: string
  readonly seedNames: { readonly es: string; readonly en: string }
  readonly description?: { readonly es: string; readonly en: string }
  readonly objectives?: readonly ExerciseObjective[]
}

export interface CatalogSeedMigration {
  readonly fromRevision: string
  readonly toRevision: string
  /** Adds newly introduced exercises when they do not already exist. */
  readonly exerciseIds: readonly string[]
  /** Fills descriptions on existing exercises without restoring deleted catalog entries. */
  readonly descriptionExerciseIds?: readonly string[]
  /** Fills objectives on existing exercises without restoring deleted catalog entries. */
  readonly objectiveExerciseIds?: readonly string[]
}

export interface CatalogSeedRepository {
  /** Seeds a new catalog or atomically applies explicit additive migrations. */
  initializeCatalogIfNeeded(
    exercises: readonly CatalogSeedExercise[],
    revision: string,
    migrations?: readonly CatalogSeedMigration[],
  ): Promise<CatalogSeedResult>
}

export interface CatalogSeedResult {
  readonly initialized: boolean
  readonly insertedCount: number
  readonly revision?: string
}
