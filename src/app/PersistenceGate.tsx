import { useEffect, useState, type ReactNode } from 'react'
import seedManifestUrl from '../content/exercises-v1.json?url'
import { initializeCatalogIfNeeded } from '../application/catalog/initialize-catalog'
import { initializeRoutineSeedsIfNeeded } from '../application/routines/initialize-routine-seeds'
import { initializePreferenceDefaults } from '../application/preferences/initialize-preferences'
import { repositories } from '../adapters/persistence/repositories'
import { detectLocale } from './locale'
import type { CatalogSeedMigration } from '../application/ports/repositories'
import { routineSeeds } from '../content/routine-seeds'

type BootstrapState = { readonly ready: true } | { readonly ready: false; readonly error: boolean }
type ExerciseSeedManifest = {
  readonly catalogVersion: string
  readonly exercises: readonly {
    readonly id: string
    readonly name: { readonly es: string; readonly en: string }
    readonly description: { readonly es: string; readonly en: string }
    readonly objectives: readonly import('../domain/exercise-objectives').ExerciseObjective[]
  }[]
  readonly migrations?: readonly CatalogSeedMigration[]
}

async function loadExerciseSeedManifest(): Promise<ExerciseSeedManifest> {
  const response = await fetch(seedManifestUrl)
  if (!response.ok) throw new Error('The local exercise catalog could not be loaded')
  return response.json() as Promise<ExerciseSeedManifest>
}

export function PersistenceGate({ children }: { readonly children: ReactNode }) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<BootstrapState>({ ready: false, error: false })
  const locale = detectLocale(navigator.languages)

  useEffect(() => {
    let active = true
    setState({ ready: false, error: false })

    void (async () => {
      const seedManifest = await loadExerciseSeedManifest()
      await initializeCatalogIfNeeded(
        repositories.catalogSeed,
        seedManifest.exercises.map(({ id, name, description, objectives }) => ({ id, seedNames: name, description, objectives })),
        seedManifest.catalogVersion,
        seedManifest.migrations,
      )
      await initializeRoutineSeedsIfNeeded(repositories.routineSeed, routineSeeds)
      await initializePreferenceDefaults(repositories.preferences, locale)
    })().then(
      () => {
        if (active) setState({ ready: true })
      },
      () => {
        if (active) setState({ ready: false, error: true })
      },
    )

    return () => {
      active = false
    }
  }, [attempt, locale])

  if (state.ready) return children

  const message = locale === 'es'
    ? 'No se pudo preparar el almacenamiento local. Tus datos guardados se conservaron.'
    : 'Local storage could not be prepared. Your saved data was preserved.'
  const retryLabel = locale === 'es' ? 'Reintentar' : 'Retry'

  return (
    <main className="persistence-error" aria-live="polite">
      <p className="eyebrow">VIVORANK TRAINING</p>
      <h1>{state.error ? message : locale === 'es' ? 'Preparando la biblioteca' : 'Preparing your library'}</h1>
      {state.error && (
        <button type="button" onClick={() => setAttempt((value) => value + 1)}>
          {retryLabel}
        </button>
      )}
    </main>
  )
}
