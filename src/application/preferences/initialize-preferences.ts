import type { PreferenceRepository, PreferenceValues } from '../ports/repositories'

export function initializePreferenceDefaults(
  repository: PreferenceRepository,
  locale: PreferenceValues['locale'],
): Promise<void> {
  return repository.initializeDefaultsIfMissing({
    locale,
    soundEnabled: true,
    tickEnabled: true,
    keepAwake: true,
  })
}
