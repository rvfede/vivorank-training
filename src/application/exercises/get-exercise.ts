import type { ExerciseRepository } from '../ports/repositories'

export function getExercise(repository: ExerciseRepository, exerciseId: string) {
  return repository.get(exerciseId)
}
