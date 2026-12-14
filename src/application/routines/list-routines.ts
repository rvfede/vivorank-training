import type { RoutineRepository } from '../ports/repositories'

export function listRoutines(repository: RoutineRepository) {
  return repository.list()
}
