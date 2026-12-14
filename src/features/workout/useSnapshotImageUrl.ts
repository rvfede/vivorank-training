import { useEffect, useState } from 'react'
import type { ExercisePresentationSnapshot } from '../../domain/model'

export function useSnapshotImageUrl(exercise: ExercisePresentationSnapshot | undefined): string | undefined {
  const [imageUrl, setImageUrl] = useState<string>()

  useEffect(() => {
    const image = exercise?.imageSnapshot
    if (!image) {
      setImageUrl(undefined)
      return
    }
    if (typeof URL.createObjectURL !== 'function') {
      setImageUrl(undefined)
      return
    }
    const bytes = new Uint8Array(image.bytes.length)
    bytes.set(image.bytes)
    try {
      const url = URL.createObjectURL(new Blob([bytes.buffer], { type: image.mimeType }))
      setImageUrl(url)
      return () => {
        if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url)
      }
    } catch {
      setImageUrl(undefined)
    }
  }, [exercise?.id, exercise?.imageSnapshot])

  return imageUrl
}
