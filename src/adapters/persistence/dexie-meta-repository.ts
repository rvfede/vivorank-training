import type { MetaRepository } from '../../application/ports/repositories'
import type { TrainingDatabase } from './database'
import { withStorageErrorHandling } from './storage-errors'

export class DexieMetaRepository implements MetaRepository {
  constructor(private readonly db: TrainingDatabase) {}

  async get<T = unknown>(key: string): Promise<T | undefined> {
    return (await this.db.meta.get(key))?.value as T | undefined
  }

  save<T>(key: string, value: T): Promise<void> {
    return withStorageErrorHandling(async () => {
      await this.db.transaction('rw', this.db.meta, async () => {
        await this.db.meta.put({ key, value })
      })
    })
  }
}
