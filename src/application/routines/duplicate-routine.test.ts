import { describe, expect, it, vi } from 'vitest'
import type { Routine } from '../../domain/model'
import type { RoutineRepository } from '../ports/repositories'
import { duplicateRoutine } from './duplicate-routine'

describe('duplicateRoutine', () => {
  it('creates new routine and entry IDs while retaining catalog references and settings', async () => {
    const source: Routine = {
      id: 'routine-1',
      name: { es: 'Fuerza', en: 'Strength' },
      referenceUrl: 'https://example.com/reference',
      entries: [
        { id: 'entry-1', exerciseId: 'exercise-1', position: 0, workSeconds: 30, setCount: 3, restBetweenSetsSeconds: 15, restAfterSeconds: 45 },
        { id: 'entry-2', exerciseId: 'exercise-1', position: 1, workSeconds: 20, setCount: 2, restBetweenSetsSeconds: 10, restAfterSeconds: 0 },
      ],
    }
    const save = vi.fn(async () => undefined)
    const repository = { get: vi.fn(async () => source), save } as unknown as RoutineRepository
    const generated = ['routine-copy', 'entry-copy-1', 'entry-copy-2']
    const ids = { createId: vi.fn(() => generated.shift()!) }

    const copy = await duplicateRoutine(repository, ids, source.id, { es: '— copia', en: '— copy' })

    expect(copy).toMatchObject({
      id: 'routine-copy',
      name: { es: 'Fuerza — copia', en: 'Strength — copy' },
      referenceUrl: 'https://example.com/reference',
    })
    expect(copy?.entries.map(({ id }) => id)).toEqual(['entry-copy-1', 'entry-copy-2'])
    expect(copy?.entries.map(({ exerciseId }) => exerciseId)).toEqual(['exercise-1', 'exercise-1'])
    expect(copy?.entries).toEqual(source.entries.map((entry, index) => ({ ...entry, id: `entry-copy-${index + 1}` })))
    expect(save).toHaveBeenCalledWith(copy)
  })
})
