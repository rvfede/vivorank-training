import type {
  CatalogSeedExercise,
  CatalogSeedMigration,
  CatalogSeedRepository,
  CatalogSeedResult,
} from '../../application/ports/repositories'
import type { ExerciseRecord, TrainingDatabase } from './database'
import { withStorageErrorHandling } from './storage-errors'

export class DexieCatalogSeedRepository implements CatalogSeedRepository {
  constructor(private readonly db: TrainingDatabase) {}

  initializeCatalogIfNeeded(
    exercises: readonly CatalogSeedExercise[],
    revision: string,
    migrations: readonly CatalogSeedMigration[] = [],
  ): Promise<CatalogSeedResult> {
    return withStorageErrorHandling(() =>
      this.db.transaction('rw', this.db.exercises, this.db.meta, async () => {
        const marker = await this.db.meta.get('catalogSeeded')
        if (marker?.value === true) {
          const storedRevision = await this.db.meta.get('catalogSeedRevision')
          if (typeof storedRevision?.value !== 'string') {
            return { initialized: false, insertedCount: 0 }
          }

          let currentRevision = storedRevision.value
          let insertedCount = 0

          for (let applied = 0; currentRevision !== revision && applied < migrations.length; applied += 1) {
            const migration = migrations.find(({ fromRevision }) => fromRevision === currentRevision)
            if (!migration || migration.toRevision === currentRevision) break

            const exerciseById = new Map(exercises.map((exercise) => [exercise.id, exercise]))
            const additions = migration.exerciseIds.map((id) => {
              const exercise = exerciseById.get(id)
              if (!exercise) throw new Error(`Catalog migration references unknown exercise: ${id}`)
              return exercise
            })
            const existingRecords = await this.db.exercises.bulkGet(additions.map(({ id }) => id))
            const now = new Date().toISOString()
            const missing = additions.flatMap((exercise, index): ExerciseRecord[] =>
              existingRecords[index]
                ? []
                : [{
                    id: exercise.id,
                    source: 'seed',
                    seedNames: { es: exercise.seedNames.es, en: exercise.seedNames.en },
                    ...(exercise.description === undefined ? {} : { description: { ...exercise.description } }),
                    ...(exercise.objectives === undefined ? {} : { objectives: [...exercise.objectives] }),
                    createdAt: now,
                    updatedAt: now,
                  }],
            )

            if (missing.length > 0) await this.db.exercises.bulkAdd(missing)

            const descriptionsToFill = (migration.descriptionExerciseIds ?? []).flatMap((id) => {
              const exercise = exerciseById.get(id)
              if (!exercise) throw new Error(`Catalog migration references unknown exercise: ${id}`)
              return exercise.description === undefined ? [] : [exercise]
            })
            const existingDescriptionRecords = await this.db.exercises.bulkGet(descriptionsToFill.map(({ id }) => id))
            await Promise.all(descriptionsToFill.flatMap((exercise, index) => {
              const existing = existingDescriptionRecords[index]
              if (!existing || existing.description !== undefined) return []
              return [this.db.exercises.put({ ...existing, description: { ...exercise.description! }, updatedAt: now })]
            }))

            const objectivesToFill = (migration.objectiveExerciseIds ?? []).flatMap((id) => {
              const exercise = exerciseById.get(id)
              if (!exercise) throw new Error(`Catalog migration references unknown exercise: ${id}`)
              return exercise.objectives === undefined ? [] : [exercise]
            })
            const existingObjectiveRecords = await this.db.exercises.bulkGet(objectivesToFill.map(({ id }) => id))
            await Promise.all(objectivesToFill.flatMap((exercise, index) => {
              const existing = existingObjectiveRecords[index]
              if (!existing || existing.objectives !== undefined) return []
              return [this.db.exercises.put({ ...existing, objectives: [...exercise.objectives!], updatedAt: now })]
            }))

            insertedCount += missing.length
            currentRevision = migration.toRevision
            await this.db.meta.put({ key: 'catalogSeedRevision', value: currentRevision })
          }

          return {
            initialized: false,
            insertedCount,
            revision: currentRevision,
          }
        }

        const existingRecords = await this.db.exercises.bulkGet(exercises.map(({ id }) => id))
        const missing: ExerciseRecord[] = []
        const now = new Date().toISOString()

        exercises.forEach((exercise, index) => {
          if (existingRecords[index]) return
          missing.push({
            id: exercise.id,
            source: 'seed',
            seedNames: { es: exercise.seedNames.es, en: exercise.seedNames.en },
            ...(exercise.description === undefined ? {} : { description: { ...exercise.description } }),
            ...(exercise.objectives === undefined ? {} : { objectives: [...exercise.objectives] }),
            createdAt: now,
            updatedAt: now,
          })
        })

        if (missing.length > 0) await this.db.exercises.bulkAdd(missing)
        await this.db.meta.put({ key: 'catalogSeeded', value: true })
        await this.db.meta.put({ key: 'catalogSeedRevision', value: revision })
        return { initialized: true, insertedCount: missing.length, revision }
      }),
    )
  }
}
