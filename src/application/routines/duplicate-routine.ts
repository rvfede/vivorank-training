import type { IdGenerator } from '../ports/id-generator'
import type { RoutineRepository } from '../ports/repositories'
import type { Routine } from '../../domain/model'

export async function duplicateRoutine(
  repository: RoutineRepository,
  ids: IdGenerator,
  routineId: string,
  copyLabel: string,
): Promise<Routine | undefined> {
  const source = await repository.get(routineId)
  if (!source) return undefined

  const copy: Routine = {
    id: ids.createId(),
    name: `${source.name} ${copyLabel}`.trim(),
    ...(source.description === undefined ? {} : { description: { ...source.description } }),
    ...(source.recommendedDaysPerWeek === undefined ? {} : { recommendedDaysPerWeek: source.recommendedDaysPerWeek }),
    ...(source.restDayBetweenSessions === undefined ? {} : { restDayBetweenSessions: source.restDayBetweenSessions }),
    entries: source.entries.map((entry, position) => ({
      ...entry,
      id: ids.createId(),
      position,
    })),
  }

  await repository.save(copy)
  return copy
}
