import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { CatalogExercise, ExerciseObjective, Routine } from '../../../domain/model'
import { displayExerciseName } from '../../../domain/exercise'
import { exerciseObjectiveLabel, exerciseObjectives } from '../../../domain/exercise-objectives'
import type { Locale } from '../../../app/locale'
import { loadExercises, loadRoutines, removeCatalogExercise } from '../../../app/services'
import { ExerciseImage } from '../../../shared/components/ExerciseImagePlaceholder'
import { useExerciseImageUrls } from '../../../shared/hooks/useExerciseImageUrls'

export function ExerciseLibraryPage({ locale }: { readonly locale: Locale }) {
  const [exercises, setExercises] = useState<CatalogExercise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [selectedObjective, setSelectedObjective] = useState<ExerciseObjective | 'all' | 'uncategorized'>('all')
  const [notice, setNotice] = useState<{ readonly kind: 'blocked' | 'missing' | 'storage'; readonly routines?: string[] } | null>(null)
  const imageUrls = useExerciseImageUrls(exercises.map((exercise) => exercise.id))
  const visibleExercises = selectedObjective === 'all'
    ? exercises
    : selectedObjective === 'uncategorized'
      ? exercises.filter((exercise) => !exercise.objectives?.length)
      : exercises.filter((exercise) => exercise.objectives?.includes(selectedObjective))

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(false)
    try { setExercises(await loadExercises()) }
    catch { setError(true) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  const onDelete = async (exercise: CatalogExercise) => {
    const name = displayExerciseName(exercise, locale)
    const confirmed = window.confirm(locale === 'es'
      ? `¿Eliminar «${name}» de la biblioteca? Esta acción no se puede deshacer.`
      : `Delete “${name}” from the library? This action cannot be undone.`)
    if (!confirmed) return
    setNotice(null)
    try {
      const result = await removeCatalogExercise(exercise.id)
      if (result.deleted) {
        setExercises((current) => current.filter((item) => item.id !== exercise.id))
        return
      }
      const routines: Routine[] = await loadRoutines()
      const referenced = routines.filter((routine) => result.referencingRoutineIds.includes(routine.id)).map((routine) => routine.name[locale])
      setNotice(referenced.length > 0 ? { kind: 'blocked', routines: referenced } : { kind: 'missing' })
    } catch {
      setNotice({ kind: 'storage' })
    }
  }

  const text = locale === 'es'
    ? {
        eyebrow: 'CATÁLOGO LOCAL', title: 'Biblioteca de ejercicios', intro: 'Todos tus ejercicios en un solo lugar. La imagen es opcional y los cambios se reflejan en cada rutina que los usa.',
        add: 'Crear ejercicio', emptyTitle: 'Biblioteca vacía', empty: 'Puedes crear tus propios ejercicios cuando quieras. No volveremos a cargar elementos eliminados.',
        edit: 'Editar', delete: 'Eliminar', loading: 'Cargando biblioteca…', loadError: 'No se pudo cargar la biblioteca local.',
        retry: 'Reintentar', blocked: 'Este ejercicio está usado en estas rutinas. Quítalo de ellas antes de eliminarlo:',
        blockedEmpty: 'Este ejercicio está en uso por una rutina. Quítalo de la rutina antes de eliminarlo.', missing: 'El ejercicio ya no está en la biblioteca. Actualiza la lista para continuar.', storage: 'No se pudo completar la eliminación. Los datos guardados se conservaron.',
      }
    : {
        eyebrow: 'LOCAL CATALOG', title: 'Exercise library', intro: 'All your exercises in one place. Images are optional, and changes appear in every routine that uses an exercise.',
        add: 'Create exercise', emptyTitle: 'Library is empty', empty: 'You can create your own exercises at any time. Deleted items will not be reloaded.',
        edit: 'Edit', delete: 'Delete', loading: 'Loading library…', loadError: 'The local library could not be loaded.',
        retry: 'Retry', blocked: 'This exercise is used in these routines. Remove it from them before deleting it:',
        blockedEmpty: 'This exercise is used by a routine. Remove it from the routine before deleting it.', missing: 'This exercise is no longer in the library. Refresh the list to continue.', storage: 'Deletion could not be completed. Your saved data was preserved.',
      }

  return (
    <section className="page-content library-page" aria-labelledby="page-title">
      <div className="page-heading library-heading">
        <div><p className="eyebrow">{text.eyebrow}</p><h1 id="page-title">{text.title}</h1><p className="page-description">{text.intro}</p></div>
        <Link className="button button-primary" to="/exercises/new">{text.add}</Link>
      </div>
      {error && <div className="inline-error" role="alert">{text.loadError}<button className="button button-secondary" type="button" onClick={() => void refresh()}>{text.retry}</button></div>}
      {notice && <div className={`inline-error ${notice.kind === 'blocked' ? 'warning-notice' : ''}`} role="alert">
        {notice.kind === 'storage' ? text.storage : notice.kind === 'missing' ? <>{text.missing}<button className="button button-secondary" type="button" onClick={() => void refresh()}>{text.retry}</button></> : <>{text.blocked}{notice.routines?.length ? <ul>{notice.routines.map((name) => <li key={name}>{name}</li>)}</ul> : <p>{text.blockedEmpty}</p>}</>}
      </div>}
      {loading ? <p className="muted" role="status">{text.loading}</p> : error ? null : exercises.length === 0 ? (
        <div className="empty-state"><div className="empty-symbol" aria-hidden="true">＋</div><h2>{text.emptyTitle}</h2><p>{text.empty}</p><Link className="button button-primary" to="/exercises/new">{text.add}</Link></div>
      ) : <>
        <div className="objective-filter-bar" role="group" aria-label={locale === 'es' ? 'Filtrar por objetivo' : 'Filter by objective'}>
          <button className={`button button-small ${selectedObjective === 'all' ? 'button-filter-active' : 'button-secondary'}`} type="button" aria-pressed={selectedObjective === 'all'} onClick={() => setSelectedObjective('all')}>{locale === 'es' ? 'Todos' : 'All'}<span>{exercises.length}</span></button>
          <button className={`button button-small ${selectedObjective === 'uncategorized' ? 'button-filter-active' : 'button-secondary'}`} type="button" aria-pressed={selectedObjective === 'uncategorized'} onClick={() => setSelectedObjective('uncategorized')}>{locale === 'es' ? 'Sin clasificar' : 'Uncategorized'}<span>{exercises.filter((exercise) => !exercise.objectives?.length).length}</span></button>
          {exerciseObjectives.map((objective) => {
            const count = exercises.filter((exercise) => exercise.objectives?.includes(objective)).length
            const active = selectedObjective === objective
            return <button className={`button button-small ${active ? 'button-filter-active' : 'button-secondary'}`} type="button" key={objective} aria-pressed={active} onClick={() => setSelectedObjective(objective)}>{exerciseObjectiveLabel(objective, locale)}<span>{count}</span></button>
          })}
        </div>
        {visibleExercises.length === 0 ? <div className="empty-inline"><p>{locale === 'es' ? 'No hay ejercicios en esta categoría.' : 'There are no exercises in this category.'}</p><button className="button button-secondary" type="button" onClick={() => setSelectedObjective('all')}>{locale === 'es' ? 'Ver todos' : 'View all'}</button></div> : <div className="exercise-grid" role="region" aria-label={text.title}>
        {visibleExercises.map((exercise) => {
          const name = displayExerciseName(exercise, locale)
          return <article className="exercise-card" key={exercise.id}>
            <ExerciseImage label={name} imageUrl={imageUrls[exercise.id]} />
            <div className="exercise-card-content"><h2>{name}</h2>{(exercise.objectives?.length ?? 0) > 0 && <ul className="objective-tags" aria-label={locale === 'es' ? 'Objetivos de entrenamiento' : 'Training objectives'}>{exercise.objectives?.map((objective) => <li key={objective}>{exerciseObjectiveLabel(objective, locale)}</li>)}</ul>}<div className="exercise-card-actions"><Link className="button button-secondary button-small" to={`/exercises/${encodeURIComponent(exercise.id)}/edit`}>{text.edit}</Link><button className="button button-danger-quiet button-small" type="button" onClick={() => void onDelete(exercise)}>{text.delete}</button></div></div>
          </article>
        })}
        </div>}
      </>}
    </section>
  )
}
