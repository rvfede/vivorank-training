import { DomainValidationError, validateRoutine } from '../../domain/validation'
import type { ExerciseRepository, RoutineRepository } from '../ports/repositories'

export async function saveRoutine(
  routines: RoutineRepository,
  exercises: ExerciseRepository,
  routine: Parameters<RoutineRepository['save']>[0],
): Promise<void> {
  const catalog = await exercises.list()
  const issues = validateRoutine(routine, catalog)
  if (issues.length > 0) throw new DomainValidationError(issues)
  await routines.save(routine)
}
