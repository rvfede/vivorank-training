import type { RoutineEntry } from '../../domain/model'
import type { IdGenerator } from '../ports/id-generator'

export type RoutineEntryConfiguration = Omit<RoutineEntry, 'id' | 'position' | 'exerciseId'>

export function createRoutineEntry(
  ids: IdGenerator,
  exerciseId: string,
  position: number,
  configuration: RoutineEntryConfiguration,
): RoutineEntry {
  return { id: ids.createId(), exerciseId, position, ...configuration }
}
