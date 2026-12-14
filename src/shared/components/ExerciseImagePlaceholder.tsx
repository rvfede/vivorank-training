import { useEffect, useState } from 'react'

export function ExerciseImagePlaceholder({ label }: { readonly label: string }) {
  return <ExerciseImage label={label} />
}

export function ExerciseImage({
  label,
  imageUrl,
}: {
  readonly label: string
  readonly imageUrl?: string
}) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [imageUrl])

  return (
    <img
      className="exercise-image-placeholder"
      src={failed || !imageUrl ? '/exercise-placeholder.svg' : imageUrl}
      alt={imageUrl ? label : ''}
      onError={() => setFailed(true)}
    />
  )
}
