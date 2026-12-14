import { DomainValidationError, validateCatalogExercise } from '../../domain/validation'
import type { CatalogExercise, LocalizedExerciseDescription } from '../../domain/model'
import type { ExerciseRepository } from '../ports/repositories'
import type { IdGenerator } from '../ports/id-generator'

export async function createCustomExercise(
  repository: ExerciseRepository,
  ids: IdGenerator,
  customName: string,
  description?: LocalizedExerciseDescription,
): Promise<CatalogExercise> {
  const exercise: CatalogExercise = {
    id: ids.createId(),
    source: 'custom',
    customName,
    ...(description === undefined ? {} : { description }),
  }
  const issues = validateCatalogExercise(exercise)
  if (issues.length > 0) throw new DomainValidationError(issues)
  await repository.save(exercise)
  return exercise
}
