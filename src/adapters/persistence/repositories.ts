import { trainingDatabase } from './database'
import { DexieCatalogSeedRepository } from './dexie-catalog-seed-repository'
import { DexieExerciseRepository } from './dexie-exercise-repository'
import { DexieImageRepository } from './dexie-image-repository'
import { DexieMetaRepository } from './dexie-meta-repository'
import { DexiePreferenceRepository } from './dexie-preference-repository'
import { DexieRoutineRepository } from './dexie-routine-repository'
import { DexieRoutineSeedRepository } from './dexie-routine-seed-repository'

/** Composition root: application use cases receive these ports, never Dexie itself. */
export const repositories = {
  routines: new DexieRoutineRepository(trainingDatabase),
  exercises: new DexieExerciseRepository(trainingDatabase),
  images: new DexieImageRepository(trainingDatabase),
  preferences: new DexiePreferenceRepository(trainingDatabase),
  meta: new DexieMetaRepository(trainingDatabase),
  catalogSeed: new DexieCatalogSeedRepository(trainingDatabase),
  routineSeed: new DexieRoutineSeedRepository(trainingDatabase),
}
