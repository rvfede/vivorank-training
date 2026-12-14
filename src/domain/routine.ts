import { INITIAL_PREPARATION_SECONDS, type Routine } from './model'
import { DomainValidationError, validateRoutine } from './validation'

export function calculateRoutineDurationSeconds(routine: Routine): number {
  const issues = validateRoutine(routine)
  if (issues.length > 0) throw new DomainValidationError(issues)

  const orderedEntries = [...routine.entries].sort((left, right) => left.position - right.position)
  let totalSeconds = orderedEntries.length > 0 ? BigInt(INITIAL_PREPARATION_SECONDS) : 0n

  for (const [index, entry] of orderedEntries.entries()) {
    totalSeconds += BigInt(entry.workSeconds) * BigInt(entry.setCount)
    totalSeconds += BigInt(entry.restBetweenSetsSeconds) * BigInt(entry.setCount - 1)
    if (index < orderedEntries.length - 1) totalSeconds += BigInt(entry.restAfterSeconds)
  }

  return Number(totalSeconds)
}
