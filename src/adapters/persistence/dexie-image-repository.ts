import type {
  ExerciseImage,
  ExerciseImageRepository,
} from '../../application/ports/repositories'
import type { ImageRecord, TrainingDatabase } from './database'
import { withStorageErrorHandling } from './storage-errors'

export class DexieImageRepository implements ExerciseImageRepository {
  constructor(
    private readonly db: TrainingDatabase,
    private readonly createId: () => string = () => globalThis.crypto.randomUUID(),
  ) {}

  async getForExercise(exerciseId: string): Promise<ExerciseImage | undefined> {
    const record = await this.db.images.where('exerciseId').equals(exerciseId).first()
    return record && toImage(record)
  }

  replaceForExercise(exerciseId: string, blob: Blob): Promise<string> {
    return withStorageErrorHandling(() =>
      this.db.transaction('rw', this.db.exercises, this.db.images, async () => {
        const exercise = await this.db.exercises.get(exerciseId)
        if (!exercise) throw new Error(`Exercise not found: ${exerciseId}`)

        const id = this.createId()
        const now = new Date().toISOString()
        const record: ImageRecord = {
          id,
          exerciseId,
          blob,
          mimeType: blob.type.toLowerCase(),
          byteLength: blob.size,
          createdAt: now,
        }

        await this.db.images.where('exerciseId').equals(exerciseId).delete()
        if (exercise.imageId) await this.db.images.delete(exercise.imageId)
        await this.db.images.put(record)
        await this.db.exercises.put({ ...exercise, imageId: id, updatedAt: now })
        return id
      }),
    )
  }

  removeForExercise(exerciseId: string): Promise<void> {
    return withStorageErrorHandling(async () => {
      await this.db.transaction('rw', this.db.exercises, this.db.images, async () => {
        const exercise = await this.db.exercises.get(exerciseId)
        if (!exercise) return

        await this.db.images.where('exerciseId').equals(exerciseId).delete()
        if (exercise.imageId) await this.db.images.delete(exercise.imageId)
        const withoutImage = { ...exercise, updatedAt: new Date().toISOString() }
        Reflect.deleteProperty(withoutImage, 'imageId')
        await this.db.exercises.put(withoutImage)
      })
    })
  }
}

function toImage(record: ImageRecord): ExerciseImage {
  return {
    id: record.id,
    exerciseId: record.exerciseId,
    blob: record.blob,
    mimeType: record.mimeType,
    byteLength: record.byteLength,
  }
}
