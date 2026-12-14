export type Locale = 'es' | 'en'

export function detectLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const normalized = language.toLowerCase().split('-')[0]
    if (normalized === 'es' || normalized === 'en') return normalized
  }

  return 'es'
}
