import { useEffect, useState } from 'react'
import { loadExerciseImage } from '../../app/services'
import { exerciseIllustrations } from '../../content/exercise-illustrations'

export function useExerciseImageUrls(exerciseIds: readonly string[]): Readonly<Record<string, string>> {
  const [urls, setUrls] = useState<Record<string, string>>({})
  const key = [...new Set(exerciseIds)].sort().join('|')

  useEffect(() => {
    let active = true
    const created: string[] = []
    const exerciseIdsUnique = [...new Set(exerciseIds)]
    const illustrations = Object.fromEntries(exerciseIdsUnique.flatMap((id) => {
      const url = exerciseIllustrations[id]
      return url ? [[id, url]] : []
    }))
    setUrls(illustrations)

    void Promise.all(exerciseIdsUnique.map(async (id) => {
      try {
        const image = await loadExerciseImage(id)
        if (!active || !image || typeof URL.createObjectURL !== 'function') return undefined
        const url = URL.createObjectURL(image.blob)
        created.push(url)
        return [id, url] as const
      } catch {
        return undefined
      }
    })).then((entries) => {
      if (active) {
        const customImages = Object.fromEntries(entries.filter((entry) => entry !== undefined))
        setUrls((current) => ({ ...current, ...customImages }))
      }
    })

    return () => {
      active = false
      created.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [key])

  return urls
}
