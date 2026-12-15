import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { Routine } from '../../../domain/model'
import { calculateRoutineDurationSeconds } from '../../../domain/routine'
import type { Locale } from '../../../app/locale'
import { copyRoutine, loadRoutines, removeRoutine } from '../../../app/services'
import { formatDuration } from '../../../shared/format'
import { hasActiveWorkout, useWorkoutSession } from '../../workout/WorkoutSessionProvider'

type RoutineListPageProps = { readonly locale: Locale }

export function RoutineListPage({ locale }: RoutineListPageProps) {
  const { snapshot, starting, startError, startRoutine } = useWorkoutSession()
  const workoutAlreadyActive = hasActiveWorkout(snapshot)
  const [routines, setRoutines] = useState<Routine[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<'load' | 'action' | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setRoutines(await loadRoutines())
    } catch {
      setError('load')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  const onDelete = async (routine: Routine) => {
    const question = locale === 'es'
      ? `¿Eliminar «${routine.name.es}»? Esta acción no se puede deshacer.`
      : `Delete “${routine.name.en}”? This action cannot be undone.`
    if (!window.confirm(question)) return
    try {
      await removeRoutine(routine.id)
      setRoutines((current) => current.filter((item) => item.id !== routine.id))
      setError(null)
    } catch {
      setError('action')
    }
  }

  const onDuplicate = async (routine: Routine) => {
    try {
      const copy = await copyRoutine(routine.id, { es: '— copia', en: '— copy' })
      if (copy) setRoutines((current) => [...current, copy])
      setError(null)
    } catch {
      setError('action')
    }
  }

  const text = locale === 'es'
    ? {
        eyebrow: 'TU ESPACIO DE ENTRENAMIENTO', title: 'Mis rutinas', intro: 'Diseña una secuencia a tu medida y deja que el temporizador marque el ritmo.',
        create: 'Crear rutina', library: 'Explorar ejercicios', emptyTitle: 'Tu primera rutina empieza aquí',
        emptyBody: 'Combina ejercicios y define tiempos, series y descansos para crear una secuencia propia.',
        emptyAction: 'Crear mi primera rutina', exercises: (n: number) => `${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}`,
        duration: 'Duración estimada', frequency: 'Frecuencia orientativa', reference: 'Ver referencia', edit: 'Editar', duplicate: 'Duplicar', delete: 'Eliminar', start: 'Iniciar rutina',
        loading: 'Cargando rutinas…', loadError: 'No se pudieron cargar las rutinas. Comprueba el almacenamiento local y vuelve a intentarlo.',
        saveError: 'No se pudo completar la acción. Tus datos guardados se conservaron.',
        startError: 'No se pudo iniciar la rutina. Comprueba los datos guardados e inténtalo de nuevo.',
        activeNotice: 'Ya hay una sesión activa en esta instancia. Vuelve a ella antes de iniciar otra rutina.',
        starting: 'Preparando…',
      }
    : {
        eyebrow: 'YOUR TRAINING SPACE', title: 'My routines', intro: 'Build a sequence that fits your training and let the timer keep the pace.',
        create: 'Create routine', library: 'Browse exercises', emptyTitle: 'Your first routine starts here',
        emptyBody: 'Combine exercises and set work, sets, and rest times to build your own sequence.',
        emptyAction: 'Create my first routine', exercises: (n: number) => `${n} ${n === 1 ? 'exercise' : 'exercises'}`,
        duration: 'Estimated duration', frequency: 'General frequency guide', reference: 'View reference', edit: 'Edit', duplicate: 'Duplicate', delete: 'Delete', start: 'Start routine',
        loading: 'Loading routines…', loadError: 'Routines could not be loaded. Check local storage and try again.',
        saveError: 'The action could not be completed. Your saved data was preserved.',
        startError: 'The routine could not be started. Check saved data and try again.',
        activeNotice: 'A session is already active in this app instance. Return to it before starting another routine.',
        starting: 'Preparing…',
      }

  return (
    <section className="page-content routines-page" aria-labelledby="page-title">
      <div className="page-heading routine-hero">
        <div>
          <p className="eyebrow">{text.eyebrow}</p>
          <h1 id="page-title">{text.title}</h1>
          <p className="page-description">{text.intro}</p>
        </div>
        <div className="hero-actions">
          <Link className="button button-primary" to="/routines/new">{text.create}</Link>
          <Link className="button button-secondary" to="/library">{text.library}</Link>
        </div>
      </div>

      {error && <div className="inline-error" role="alert">{error === 'load' ? text.loadError : text.saveError}{error === 'load' && <button className="button button-quiet" onClick={() => void refresh()} type="button">{locale === 'es' ? 'Reintentar' : 'Retry'}</button>}</div>}
      {startError && <p className="inline-error" role="alert">{text.startError}</p>}
      {workoutAlreadyActive && <p className="inline-error warning-notice" role="status">{text.activeNotice}</p>}
      {loading ? <p className="muted loading-copy" role="status">{text.loading}</p> : routines.length === 0 ? (
        <div className="empty-state">
          <div className="empty-symbol" aria-hidden="true">＋</div>
          <p className="eyebrow">VIVORANK TRAINING</p>
          <h2>{text.emptyTitle}</h2>
          <p>{text.emptyBody}</p>
          <Link className="button button-primary" to="/routines/new">{text.emptyAction}</Link>
        </div>
      ) : (
        <div className="routine-grid" role="region" aria-label={text.title}>
          {routines.map((routine) => {
            let duration = '—:——'
            try { duration = formatDuration(calculateRoutineDurationSeconds(routine)) } catch { /* Invalid legacy data stays visible for editing. */ }
            const fallbackLocale = locale === 'es' ? 'en' : 'es'
            const description = routine.description?.[locale] || routine.description?.[fallbackLocale]
            return (
              <article className="routine-card" key={routine.id}>
                <div className="card-topline"><span className="phase-dot" aria-hidden="true" /> <span>{text.exercises(routine.entries.length)}</span></div>
                <h2>{routine.name[locale]}</h2>
                {description?.trim() && <p className="routine-card-description">{description}</p>}
                {routine.referenceUrl && <p><a className="button button-quiet" href={routine.referenceUrl} target="_blank" rel="noreferrer">{text.reference}<span className="visually-hidden">: {routine.name[locale]}</span></a></p>}
                <dl className="routine-metadata">
                  <div><dt>{text.duration}</dt><dd className="tabular-nums">{duration}</dd></div>
                  {routine.recommendedDaysPerWeek !== undefined && (
                    <div>
                      <dt>{text.frequency}</dt>
                      <dd>
                        {locale === 'es'
                          ? `${routine.recommendedDaysPerWeek} ${routine.recommendedDaysPerWeek === 1 ? 'día' : 'días'} por semana${routine.restDayBetweenSessions ? ' · al menos 1 día entre sesiones' : ''}`
                          : `${routine.recommendedDaysPerWeek} ${routine.recommendedDaysPerWeek === 1 ? 'day' : 'days'} per week${routine.restDayBetweenSessions ? ' · at least 1 day between sessions' : ''}`}
                      </dd>
                    </div>
                  )}
                </dl>
                <div className="routine-card-actions">
                  <button
                    className="button button-primary button-small"
                    type="button"
                    disabled={routine.entries.length === 0 || workoutAlreadyActive || starting}
                    onClick={() => void startRoutine(routine.id, locale)}
                  >{starting ? text.starting : text.start}</button>
                  <Link className="button button-secondary button-small" to={`/routines/${encodeURIComponent(routine.id)}/edit`}>{text.edit}</Link>
                </div>
                <div className="routine-card-footer">
                  <button className="button button-quiet" type="button" onClick={() => void onDuplicate(routine)}>{text.duplicate}</button>
                  <button className="button button-danger-quiet" type="button" onClick={() => void onDelete(routine)}>{text.delete}</button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
