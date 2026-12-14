import type { PreferenceRepository } from '../ports/repositories'

export function listPreferences(repository: PreferenceRepository) {
  return repository.list()
}
