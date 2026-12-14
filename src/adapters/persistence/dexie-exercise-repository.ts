import type {
  ExerciseDeletionResult,
  ExerciseRepository,
} from '../../application/ports/repositories'
import type { CatalogExercise } from '../../domain/model'
import type { ExerciseRecord, TrainingDatabase } from './database'
import { withStorageErrorHandling } from './storage-errors'

export class DexieExerciseRepository implements ExerciseRepository {
  constructor(private readonly db: TrainingDatabase) {}

  async list(): Promise<CatalogExercise[]> {
    const records = await this.db.exercises.toArray()
    return records.map(toExercise)
  }

  async get(id: string): Promise<CatalogExercise | undefined> {
    const record = await this.db.exercises.get(id)
    return record && toExercise(record)
  }

  save(exercise: CatalogExercise): Promise<void> {
    return withStorageErrorHandling(async () => {
      await this.db.transaction('rw', this.db.exercises, async () => {
        const previous = await this.db.exercises.get(exercise.id)
        const now = new Date().toISOString()
        const record: ExerciseRecord = {
          ...exercise,
          createdAt: previous?.createdAt ?? now,
          updatedAt: now,
        }
        await this.db.exercises.put(record)
      })
    })
  }

  deleteIfUnreferenced(id: string): Promise<ExerciseDeletionResult> {
    return withStorageErrorHandling(() =>
      this.db.transaction('rw', this.db.exercises, this.db.routines, this.db.images, async () => {
        const routines = await this.db.routines.toArray()
        const referencingRoutineIds = routines
          .filter((routine) => routine.entries.some((entry) => entry.exerciseId === id))
          .map((routine) => routine.id)

        if (referencingRoutineIds.length > 0) {
          return { deleted: false, referencingRoutineIds }
        }

        const existing = await this.db.exercises.get(id)
        if (!existing) return { deleted: false, referencingRoutineIds: [] }

        await this.db.exercises.delete(id)
        await this.db.images.where('exerciseId').equals(id).delete()
        if (existing.imageId) await this.db.images.delete(existing.imageId)
        return { deleted: true, referencingRoutineIds: [] }
      }),
    )
  }
}

function toExercise(record: ExerciseRecord): CatalogExercise {
  return Object.fromEntries(
    Object.entries(record).filter(([key]) => key !== 'createdAt' && key !== 'updatedAt'),
  ) as CatalogExercise
}
