import type { CatalogExercise, ExerciseLocale } from './model'

export function displayExerciseName(exercise: CatalogExercise, locale: ExerciseLocale): string {
  if (exercise.source === 'custom') return exercise.customNames[locale]
  return exercise.customNames?.[locale] ?? exercise.seedNames[locale]
}
