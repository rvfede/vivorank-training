import { ImageValidationError } from '../errors'
import type { ExerciseImageRepository } from '../ports/repositories'

export const MAX_EXERCISE_IMAGE_BYTES = 10 * 1024 * 1024
const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export async function saveExerciseImage(
  repository: ExerciseImageRepository,
  exerciseId: string,
  blob: Blob,
): Promise<string> {
  const mimeType = blob.type.toLowerCase()
  if (!SUPPORTED_IMAGE_TYPES.has(mimeType)) throw new ImageValidationError('unsupported-type')
  if (blob.size > MAX_EXERCISE_IMAGE_BYTES) throw new ImageValidationError('too-large')
  if (blob.size === 0) throw new ImageValidationError('empty')

  const bytes = new Uint8Array(await blob.slice(0, 12).arrayBuffer())
  if (!matchesSignature(mimeType, bytes)) throw new ImageValidationError('invalid-content')

  return repository.replaceForExercise(exerciseId, blob)
}

function matchesSignature(mimeType: string, bytes: Uint8Array): boolean {
  if (mimeType === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  if (mimeType === 'image/png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    )
  }
  if (mimeType === 'image/webp') {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    )
  }
  return false
}
