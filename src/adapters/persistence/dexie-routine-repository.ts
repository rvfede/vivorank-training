import type { RoutineRepository } from '../../application/ports/repositories'
import type { Routine } from '../../domain/model'
import type { RoutineRecord, TrainingDatabase } from './database'
import { withStorageErrorHandling } from './storage-errors'

export class DexieRoutineRepository implements RoutineRepository {
  constructor(private readonly db: TrainingDatabase) {}

  async list(): Promise<Routine[]> {
    const records = await this.db.routines.toArray()
    return records.map(toRoutine)
  }

  async get(id: string): Promise<Routine | undefined> {
    const record = await this.db.routines.get(id)
    return record && toRoutine(record)
  }

  save(routine: Routine): Promise<void> {
    return withStorageErrorHandling(async () => {
      await this.db.transaction('rw', this.db.routines, this.db.exercises, async () => {
        const exerciseIds = [...new Set(routine.entries.map(({ exerciseId }) => exerciseId))]
        const existingExercises = await this.db.exercises.bulkGet(exerciseIds)
        if (existingExercises.some((exercise) => !exercise)) {
          throw new Error('Routine references an exercise that no longer exists')
        }
        const previous = await this.db.routines.get(routine.id)
        const now = new Date().toISOString()
        const record: RoutineRecord = {
          ...routine,
          entries: routine.entries.map((entry) => ({ ...entry })),
          createdAt: previous?.createdAt ?? now,
          updatedAt: now,
        }
        await this.db.routines.put(record)
      })
    })
  }

  delete(id: string): Promise<void> {
    return withStorageErrorHandling(async () => {
      await this.db.routines.delete(id)
    })
  }
}

function toRoutine(record: RoutineRecord): Routine {
  return Object.fromEntries(
    Object.entries(record).filter(([key]) => key !== 'createdAt' && key !== 'updatedAt'),
  ) as Routine
}
