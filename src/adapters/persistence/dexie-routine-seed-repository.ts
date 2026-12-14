import type { RoutineSeedRepository } from '../../application/ports/repositories'
import type { Routine } from '../../domain/model'
import type { RoutineRecord, TrainingDatabase } from './database'
import { withStorageErrorHandling } from './storage-errors'

export class DexieRoutineSeedRepository implements RoutineSeedRepository {
  constructor(private readonly db: TrainingDatabase) {}

  initializeRoutineSeedsIfNeeded(routines: readonly Routine[]): Promise<{ readonly insertedCount: number }> {
    return withStorageErrorHandling(() =>
      this.db.transaction('rw', this.db.routines, this.db.exercises, this.db.meta, async () => {
        let insertedCount = 0

        for (const routine of routines) {
          const markerKey = `routineSeed:${routine.id}`
          const metadataMarkerKey = `routineSeedMetadata:v1:${routine.id}`
          const marker = await this.db.meta.get(markerKey)
          if (marker?.value === true) {
            const metadataMarker = await this.db.meta.get(metadataMarkerKey)
            if (metadataMarker?.value === true) continue

            const existing = await this.db.routines.get(routine.id)
            if (existing) {
              const missingMetadata: {
                description?: RoutineRecord['description']
                recommendedDaysPerWeek?: number
                restDayBetweenSessions?: boolean
              } = {}
              if (existing.description === undefined && routine.description !== undefined) {
                missingMetadata.description = routine.description
              }
              if (existing.recommendedDaysPerWeek === undefined && routine.recommendedDaysPerWeek !== undefined) {
                missingMetadata.recommendedDaysPerWeek = routine.recommendedDaysPerWeek
              }
              if (existing.restDayBetweenSessions === undefined && routine.restDayBetweenSessions !== undefined) {
                missingMetadata.restDayBetweenSessions = routine.restDayBetweenSessions
              }

              if (Object.keys(missingMetadata).length > 0) {
                await this.db.routines.put({
                  ...existing,
                  ...missingMetadata,
                  updatedAt: new Date().toISOString(),
                })
              }
            }

            await this.db.meta.put({ key: metadataMarkerKey, value: true })
            continue
          }

          const existing = await this.db.routines.get(routine.id)
          if (!existing) {
            const exerciseIds = [...new Set(routine.entries.map(({ exerciseId }) => exerciseId))]
            const existingExercises = await this.db.exercises.bulkGet(exerciseIds)
            if (existingExercises.some((exercise) => !exercise)) {
              continue
            }

            const now = new Date().toISOString()
            const record: RoutineRecord = {
              ...routine,
              entries: routine.entries.map((entry) => ({ ...entry })),
              createdAt: now,
              updatedAt: now,
            }
            await this.db.routines.add(record)
            insertedCount += 1
            await this.db.meta.put({ key: metadataMarkerKey, value: true })
          }

          await this.db.meta.put({ key: markerKey, value: true })
        }

        return { insertedCount }
      }),
    )
  }
}
