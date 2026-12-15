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
          const metadataMarkerKey = `routineSeedMetadata:v3:${routine.id}`
          const marker = await this.db.meta.get(markerKey)
          if (marker?.value === true) {
            const metadataMarker = await this.db.meta.get(metadataMarkerKey)
            if (metadataMarker?.value === true) continue

            const existing = await this.db.routines.get(routine.id)
            if (existing) {
              const legacyCombinedName = `${routine.name.es} / ${routine.name.en}`
              const knownSeedNames: RoutineRecord['name'][] = [
                { es: routine.name.es, en: routine.name.es },
                { es: legacyCombinedName, en: legacyCombinedName },
              ]
              if (routine.id === 'seed-tennis-conditioning-30-second-circuit') {
                knownSeedNames.push(
                  { es: 'Preparación física para tenis', en: 'Tennis Conditioning' },
                  { es: 'Preparación física para tenis', en: 'Preparación física para tenis' },
                  { es: 'Tennis Conditioning', en: 'Tennis Conditioning' },
                  { es: 'Preparación física para tenis / Tennis Conditioning', en: 'Preparación física para tenis / Tennis Conditioning' },
                )
              }
              const nameIsUnmodifiedSeed = knownSeedNames.some(
                ({ es, en }) => existing.name.es === es && existing.name.en === en,
              )
              const missingMetadata: {
                name?: RoutineRecord['name']
                description?: RoutineRecord['description']
                referenceUrl?: string
                recommendedDaysPerWeek?: number
                restDayBetweenSessions?: boolean
              } = {}
              if (nameIsUnmodifiedSeed) {
                missingMetadata.name = routine.name
              }
              if (existing.description === undefined && routine.description !== undefined) {
                missingMetadata.description = routine.description
              }
              if (existing.referenceUrl === undefined && routine.referenceUrl !== undefined) {
                missingMetadata.referenceUrl = routine.referenceUrl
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
