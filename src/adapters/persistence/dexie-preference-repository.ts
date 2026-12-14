import type {
  PreferenceKey,
  PreferenceRepository,
  PreferenceValues,
} from '../../application/ports/repositories'
import type { TrainingDatabase } from './database'
import { withStorageErrorHandling } from './storage-errors'

export class DexiePreferenceRepository implements PreferenceRepository {
  constructor(private readonly db: TrainingDatabase) {}

  async get<K extends PreferenceKey>(key: K): Promise<PreferenceValues[K] | undefined> {
    return (await this.db.preferences.get(key))?.value as PreferenceValues[K] | undefined
  }

  async list(): Promise<Partial<PreferenceValues>> {
    const records = await this.db.preferences.toArray()
    return Object.fromEntries(records.map(({ key, value }) => [key, value]))
  }

  save<K extends PreferenceKey>(key: K, value: PreferenceValues[K]): Promise<void> {
    return withStorageErrorHandling(async () => {
      await this.db.transaction('rw', this.db.preferences, async () => {
        await this.db.preferences.put({ key, value })
      })
    })
  }

  initializeDefaultsIfMissing(defaults: PreferenceValues): Promise<void> {
    return withStorageErrorHandling(async () => {
      await this.db.transaction('rw', this.db.preferences, async () => {
        const stored = await this.db.preferences.toArray()
        const storedKeys = new Set(stored.map(({ key }) => key))
        const defaultsToSave = Object.entries(defaults).filter(([key]) => !storedKeys.has(key))
        for (const [key, value] of defaultsToSave) {
          await this.db.preferences.put({ key, value })
        }
      })
    })
  }
}
