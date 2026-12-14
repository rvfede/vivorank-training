import type { RoutineRepository } from '../ports/repositories'

export function getRoutine(repository: RoutineRepository, routineId: string) {
  return repository.get(routineId)
}
