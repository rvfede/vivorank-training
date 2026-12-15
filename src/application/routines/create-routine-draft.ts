import type { IdGenerator } from '../ports/id-generator'
import type { Routine } from '../../domain/model'

export function createRoutineDraft(ids: IdGenerator): Routine {
  return { id: ids.createId(), name: { es: '', en: '' }, entries: [] }
}
