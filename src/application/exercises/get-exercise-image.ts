import type { ExerciseImageRepository } from '../ports/repositories'

export function getExerciseImage(repository: ExerciseImageRepository, exerciseId: string) {
  return repository.getForExercise(exerciseId)
}
