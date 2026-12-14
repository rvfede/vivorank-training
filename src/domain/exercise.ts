import type { CatalogExercise, ExerciseLocale } from './model'

export function displayExerciseName(exercise: CatalogExercise, locale: ExerciseLocale): string {
  if (exercise.customName !== undefined) return exercise.customName
  return exercise.source === 'seed' ? exercise.seedNames[locale] : exercise.customName
}
