import type { ExerciseDeletionResult, ExerciseRepository } from '../ports/repositories'

export function deleteExercise(
  repository: ExerciseRepository,
  exerciseId: string,
): Promise<ExerciseDeletionResult> {
  return repository.deleteIfUnreferenced(exerciseId)
}
