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

    this.version(3)
      .stores({
        routines: '&id, updatedAt',
        exercises: '&id, source',
        images: '&id, &exerciseId',
        preferences: '&key',
        meta: '&key',
      })
      .upgrade(async (transaction) => {
        const routinesTable = transaction.table('routines')
        const routineRecords = await routinesTable.toArray() as Array<Record<string, unknown>>
        for (const record of routineRecords) {
          if (typeof record.name !== 'string') continue
          await routinesTable.put({
            ...record,
            name: { es: record.name, en: record.name },
          })
        }

        const exercisesTable = transaction.table('exercises')
        const exerciseRecords = await exercisesTable.toArray() as Array<Record<string, unknown>>
        for (const record of exerciseRecords) {
          if (typeof record.customName !== 'string') continue
          const { customName, ...exercise } = record
          const seedNames = record.seedNames as { es?: unknown; en?: unknown } | undefined
          const isSeedLabel = record.source === 'seed' &&
            (customName === seedNames?.es || customName === seedNames?.en)
          const customNames = record.customNames ?? (isSeedLabel ? undefined : { es: customName, en: customName })
          await exercisesTable.put({
            ...exercise,
            ...(customNames === undefined ? {} : { customNames }),
          })
        }

        await transaction.table('meta').put({ key: 'schemaVersion', value: 3 })
      })
  }
}

export const trainingDatabase = new TrainingDatabase()
