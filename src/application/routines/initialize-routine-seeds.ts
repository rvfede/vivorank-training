import type { Routine } from '../../domain/model'
import type { RoutineSeedRepository } from '../ports/repositories'

export async function initializeRoutineSeedsIfNeeded(
  repository: RoutineSeedRepository,
  routines: readonly Routine[],
): Promise<{ readonly insertedCount: number }> {
  return repository.initializeRoutineSeedsIfNeeded(routines)
}
