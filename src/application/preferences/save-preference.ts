import type { PreferenceKey, PreferenceRepository, PreferenceValues } from '../ports/repositories'

export function savePreference<K extends PreferenceKey>(
  repository: PreferenceRepository,
  key: K,
  value: PreferenceValues[K],
): Promise<void> {
  return repository.save(key, value)
}
