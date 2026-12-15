import { INITIAL_PREPARATION_SECONDS, type CatalogExercise, type Routine, type RoutineEntry } from './model'

export type ValidationCode =
  | 'required'
  | 'invalid-source'
  | 'invalid-url'
  | 'invalid-integer'
  | 'must-be-positive'
  | 'must-be-non-negative'
  | 'must-be-at-most'
  | 'duplicate-id'
  | 'duplicate-position'
  | 'unknown-exercise'
  | 'entries-required'
  | 'duration-overflow'

export interface ValidationIssue {
  readonly field: string
  readonly code: ValidationCode
}

export class DomainValidationError extends Error {
  readonly issues: readonly ValidationIssue[]

  constructor(issues: readonly ValidationIssue[]) {
    super('Domain validation failed')
    this.name = 'DomainValidationError'
    this.issues = issues
  }
}

export function validateName(name: string, field = 'name'): ValidationIssue[] {
  return typeof name === 'string' && name.trim().length > 0
    ? []
    : [{ field, code: 'required' }]
}

export function validateCatalogExercise(exercise: CatalogExercise): ValidationIssue[] {
  const issues: ValidationIssue[] = []

  if (typeof exercise.id !== 'string' || exercise.id.trim().length === 0) {
    issues.push({ field: 'id', code: 'required' })
  }

  if (exercise.source === 'seed') {
    issues.push(...validateName(exercise.seedNames.es, 'seedNames.es'))
    issues.push(...validateName(exercise.seedNames.en, 'seedNames.en'))

    if (exercise.customNames !== undefined) {
      issues.push(...validateName(exercise.customNames.es, 'customNames.es'))
      issues.push(...validateName(exercise.customNames.en, 'customNames.en'))
    }
  } else if (exercise.source === 'custom') {
    issues.push(...validateName(exercise.customNames.es, 'customNames.es'))
    issues.push(...validateName(exercise.customNames.en, 'customNames.en'))
  } else {
    issues.push({ field: 'source', code: 'invalid-source' })
  }

  if (exercise.imageId !== undefined && exercise.imageId.trim().length === 0) {
    issues.push({ field: 'imageId', code: 'required' })
  }

  return issues
}

export function validateRoutineEntry(entry: RoutineEntry): ValidationIssue[] {
  const issues: ValidationIssue[] = []

  if (typeof entry.id !== 'string' || entry.id.trim().length === 0) {
    issues.push({ field: 'id', code: 'required' })
  }
  if (typeof entry.exerciseId !== 'string' || entry.exerciseId.trim().length === 0) {
    issues.push({ field: 'exerciseId', code: 'required' })
  }

  issues.push(...validateInteger(entry.position, 'position', 'must-be-non-negative', 0))
  issues.push(...validateInteger(entry.workSeconds, 'workSeconds', 'must-be-positive', 1))
  issues.push(...validateInteger(entry.setCount, 'setCount', 'must-be-positive', 1))
  issues.push(
    ...validateInteger(
      entry.restBetweenSetsSeconds,
      'restBetweenSetsSeconds',
      'must-be-non-negative',
      0,
    ),
  )
  issues.push(
    ...validateInteger(entry.restAfterSeconds, 'restAfterSeconds', 'must-be-non-negative', 0),
  )

  return issues
}

export function validateRoutine(
  routine: Routine,
  catalog?: readonly CatalogExercise[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = []

  if (typeof routine.id !== 'string' || routine.id.trim().length === 0) {
    issues.push({ field: 'id', code: 'required' })
  }
  issues.push(...validateName(routine.name.es, 'name.es'))
  issues.push(...validateName(routine.name.en, 'name.en'))

  if (routine.referenceUrl !== undefined && !isValidReferenceUrl(routine.referenceUrl)) {
    issues.push({ field: 'referenceUrl', code: 'invalid-url' })
  }

  if (routine.recommendedDaysPerWeek !== undefined) {
    issues.push(...validateInteger(routine.recommendedDaysPerWeek, 'recommendedDaysPerWeek', 'must-be-positive', 1))
    if (Number.isSafeInteger(routine.recommendedDaysPerWeek) && routine.recommendedDaysPerWeek > 7) {
      issues.push({ field: 'recommendedDaysPerWeek', code: 'must-be-at-most' })
    }
  }

  const entryIds = new Set<string>()
  const positions = new Set<number>()
  const exerciseIds = new Set(catalog?.map((exercise) => exercise.id))

  routine.entries.forEach((entry, index) => {
    for (const issue of validateRoutineEntry(entry)) {
      issues.push({ field: `entries[${index}].${issue.field}`, code: issue.code })
    }

    if (entry.id.trim().length > 0) {
      if (entryIds.has(entry.id)) {
        issues.push({ field: `entries[${index}].id`, code: 'duplicate-id' })
      }
      entryIds.add(entry.id)
    }

    if (Number.isSafeInteger(entry.position) && entry.position >= 0) {
      if (positions.has(entry.position)) {
        issues.push({ field: `entries[${index}].position`, code: 'duplicate-position' })
      }
      positions.add(entry.position)
    }

    if (catalog && !exerciseIds.has(entry.exerciseId)) {
      issues.push({ field: `entries[${index}].exerciseId`, code: 'unknown-exercise' })
    }
  })

  if (catalog) {
    const catalogIds = new Set<string>()
    catalog.forEach((exercise, index) => {
      if (catalogIds.has(exercise.id)) {
        issues.push({ field: `catalog[${index}].id`, code: 'duplicate-id' })
      }
      catalogIds.add(exercise.id)

      for (const issue of validateCatalogExercise(exercise)) {
        issues.push({ field: `catalog[${index}].${issue.field}`, code: issue.code })
      }
    })
  }

  if (!issues.some((issue) => issue.code === 'invalid-integer' || issue.code === 'must-be-positive' || issue.code === 'must-be-non-negative' || issue.code === 'must-be-at-most')) {
    const durationIssue = getDurationOverflowIssue(routine)
    if (durationIssue) issues.push(durationIssue)
  }

  return issues
}

function isValidReferenceUrl(value: string): boolean {
  if (value.trim().length === 0) return true
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

export function validateRoutineForStart(
  routine: Routine,
  catalog: readonly CatalogExercise[],
): ValidationIssue[] {
  const issues = validateRoutine(routine, catalog)
  if (routine.entries.length === 0) {
    issues.push({ field: 'entries', code: 'entries-required' })
  }
  return issues
}

export function assertValidRoutineForStart(
  routine: Routine,
  catalog: readonly CatalogExercise[],
): void {
  const issues = validateRoutineForStart(routine, catalog)
  if (issues.length > 0) throw new DomainValidationError(issues)
}

function validateInteger(
  value: number,
  field: string,
  minimumCode: 'must-be-positive' | 'must-be-non-negative',
  minimum: number,
): ValidationIssue[] {
  if (!Number.isSafeInteger(value)) return [{ field, code: 'invalid-integer' }]
  if (value < minimum) return [{ field, code: minimumCode }]
  return []
}

function getDurationOverflowIssue(routine: Routine): ValidationIssue | undefined {
  const orderedEntries = [...routine.entries].sort((left, right) => left.position - right.position)
  let total = orderedEntries.length > 0 ? BigInt(INITIAL_PREPARATION_SECONDS) : 0n

  for (const [index, entry] of orderedEntries.entries()) {
    if (
      !Number.isSafeInteger(entry.workSeconds) ||
      !Number.isSafeInteger(entry.setCount) ||
      !Number.isSafeInteger(entry.restBetweenSetsSeconds) ||
      !Number.isSafeInteger(entry.restAfterSeconds) ||
      entry.workSeconds < 1 ||
      entry.setCount < 1 ||
      entry.restBetweenSetsSeconds < 0 ||
      entry.restAfterSeconds < 0
    ) {
      continue
    }

    total += BigInt(entry.workSeconds) * BigInt(entry.setCount)
    total += BigInt(entry.restBetweenSetsSeconds) * BigInt(entry.setCount - 1)
    if (index < orderedEntries.length - 1) total += BigInt(entry.restAfterSeconds)

    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      return { field: 'duration', code: 'duration-overflow' }
    }
  }

  return undefined
}
