import { DomainValidationError, validateCatalogExercise } from '../../domain/validation'
import type { CatalogExercise, ExerciseObjective, LocalizedExerciseDescription, LocalizedExerciseNames } from '../../domain/model'
import type { ExerciseRepository } from '../ports/repositories'
import type { IdGenerator } from '../ports/id-generator'

export async function createCustomExercise(
  repository: ExerciseRepository,
  ids: IdGenerator,
  customNames: LocalizedExerciseNames,
  description?: LocalizedExerciseDescription,
  objectives?: readonly ExerciseObjective[],
): Promise<CatalogExercise> {
  const exercise: CatalogExercise = {
    id: ids.createId(),
    source: 'custom',
    customNames,
    ...(description === undefined ? {} : { description }),
    ...(objectives === undefined ? {} : { objectives: [...objectives] }),
  }
  const issues = validateCatalogExercise(exercise)
  if (issues.length > 0) throw new DomainValidationError(issues)
  await repository.save(exercise)
  return exercise
}
