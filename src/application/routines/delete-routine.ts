import type { RoutineRepository } from '../ports/repositories'

export function deleteRoutine(repository: RoutineRepository, routineId: string) {
  return repository.delete(routineId)
}
