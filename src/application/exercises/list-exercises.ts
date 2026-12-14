import type { ExerciseRepository } from '../ports/repositories'

export function listExercises(repository: ExerciseRepository) {
  return repository.list()
}
