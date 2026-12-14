import Dexie, { type Table } from 'dexie'
import type { CatalogExercise, Routine } from '../../domain/model'

export interface RoutineRecord extends Routine {
  readonly createdAt: string
  readonly updatedAt: string
}

export type ExerciseRecord = CatalogExercise & {
  readonly createdAt: string
  readonly updatedAt: string
}

export interface ImageRecord {
  readonly id: string
  readonly exerciseId: string
  readonly blob: Blob
  readonly mimeType: string
  readonly byteLength: number
  readonly createdAt: string
}

export interface PreferenceRecord {
  readonly key: string
  readonly value: string | boolean
}

export interface MetaRecord {
  readonly key: string
  readonly value: unknown
}

export class TrainingDatabase extends Dexie {
  routines!: Table<RoutineRecord, string>
  exercises!: Table<ExerciseRecord, string>
  images!: Table<ImageRecord, string>
  preferences!: Table<PreferenceRecord, string>
  meta!: Table<MetaRecord, string>

  constructor(name = 'vivorank-training') {
    super(name)

    this.version(1).stores({
      routines: '&id, updatedAt',
      exercises: '&id, source',
      preferences: '&key',
      meta: '&key',
    })

    // Version 2 only adds the image store/index and records the schema marker.
    this.version(2)
      .stores({
        routines: '&id, updatedAt',
        exercises: '&id, source',
        images: '&id, &exerciseId',
        preferences: '&key',
        meta: '&key',
      })
      .upgrade(async (transaction) => {
        await transaction.table('meta').put({ key: 'schemaVersion', value: 2 })
      })
  }
}

export const trainingDatabase = new TrainingDatabase()
