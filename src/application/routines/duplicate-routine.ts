import type { IdGenerator } from '../ports/id-generator'
import type { RoutineRepository } from '../ports/repositories'
import type { LocalizedRoutineName, Routine } from '../../domain/model'

export async function duplicateRoutine(
  repository: RoutineRepository,
  ids: IdGenerator,
  routineId: string,
  copyLabel: LocalizedRoutineName,
): Promise<Routine | undefined> {
  const source = await repository.get(routineId)
  if (!source) return undefined

  const copy: Routine = {
    id: ids.createId(),
    name: {
      es: `${source.name.es} ${copyLabel.es}`.trim(),
      en: `${source.name.en} ${copyLabel.en}`.trim(),
    },
    ...(source.referenceUrl === undefined ? {} : { referenceUrl: source.referenceUrl }),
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
