import type { ExerciseImageRepository } from '../ports/repositories'

export function removeExerciseImage(repository: ExerciseImageRepository, exerciseId: string) {
  return repository.removeForExercise(exerciseId)
}
