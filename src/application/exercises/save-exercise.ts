import { DomainValidationError, validateCatalogExercise } from '../../domain/validation'
import type { CatalogExercise } from '../../domain/model'
import type { ExerciseRepository } from '../ports/repositories'

export async function saveExercise(
  repository: ExerciseRepository,
  exercise: CatalogExercise,
): Promise<void> {
  const issues = validateCatalogExercise(exercise)
  if (issues.length > 0) throw new DomainValidationError(issues)
  await repository.save(exercise)
}
