import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { Routine } from '../../../domain/model'
import { calculateRoutineDurationSeconds } from '../../../domain/routine'
import { getCurrentPhase } from '../../../domain/session'
import type { Locale } from '../../../app/locale'
import { copyRoutine, loadRoutines, removeRoutine } from '../../../app/services'
import { formatDuration } from '../../../shared/format'
import { hasActiveWorkout, useWorkoutSession } from '../../workout/WorkoutSessionProvider'

type RoutineListPageProps = { readonly locale: Locale }

export function RoutineListPage({ locale }: RoutineListPageProps) {
  const { snapshot, starting, startError, startRoutine, returnToWorkout, restartWorkout, cancel, restoring, recoveredFromCheckpoint, sessionInOtherTab } = useWorkoutSession()
  const workoutAlreadyActive = hasActiveWorkout(snapshot)
  const activeSession = workoutAlreadyActive ? snapshot?.session : null
  const activePhase = activeSession ? getCurrentPhase(activeSession) : undefined
  const currentExercise = activePhase?.kind === 'exercise-rest' ? activePhase.nextExercise : activePhase?.exercise
  const activeProgress = snapshot && activeSession && activePhase
    ? Math.min(100, ((activeSession.currentPhaseIndex + 1 - snapshot.remainingMs / (activePhase.durationSeconds * 1000)) / activeSession.phases.length) * 100)
    : 0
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
        activeTitle: 'Entrenamiento activo', current: 'Ahora',
        set: (current: number, total: number) => `Serie ${current} de ${total}`,
        running: 'En curso', paused: 'Pausada', remaining: 'en esta fase', progress: 'Progreso de la rutina',
        returnToWorkout: 'Volver al entrenamiento', resumeSession: 'Reanudar sesión',
        lockedHint: 'Termina o cancela esta sesión para iniciar otra rutina.',
        otherTabStart: 'Hay un entrenamiento activo en otra pestaña. Volvé a esa pestaña o recargá esta página cuando haya terminado.',
        recovered: 'Sesión recuperada y pausada', restartWorkout: 'Reiniciar rutina', discardWorkout: 'Descartar sesión',
        restartConfirm: 'Se reiniciará la rutina desde el comienzo y se perderá el progreso recuperado.',
        discardConfirm: 'Se descartará la sesión y se perderá el progreso guardado.',
        eyebrow: 'TU ESPACIO DE ENTRENAMIENTO', title: 'Mis rutinas', intro: 'Diseña una secuencia a tu medida y deja que el temporizador marque el ritmo.',
        create: 'Crear rutina', library: 'Explorar ejercicios', emptyTitle: 'Tu primera rutina empieza aquí',
        emptyBody: 'Combina ejercicios y define tiempos, series y descansos para crear una secuencia propia.',
        emptyAction: 'Crear mi primera rutina', exercises: (n: number) => `${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}`,
        duration: 'Duración estimada', frequency: 'Frecuencia orientativa', reference: 'Ver referencia', edit: 'Editar', duplicate: 'Duplicar', delete: 'Eliminar', start: 'Iniciar rutina',
        loading: 'Cargando rutinas…', loadError: 'No se pudieron cargar las rutinas. Comprueba el almacenamiento local y vuelve a intentarlo.',
        saveError: 'No se pudo completar la acción. Tus datos guardados se conservaron.',
        startError: 'No se pudo iniciar la rutina. Comprueba los datos guardados e inténtalo de nuevo.',
        starting: 'Preparando…',
      }
    : {
        activeTitle: 'Workout in progress', current: 'Now',
        set: (current: number, total: number) => `Set ${current} of ${total}`,
        running: 'In progress', paused: 'Paused', remaining: 'left in this phase', progress: 'Workout progress',
        returnToWorkout: 'Return to workout', resumeSession: 'Resume workout',
        lockedHint: 'Finish or cancel this workout before starting another routine.',
        otherTabStart: 'A workout is active in another tab. Return to it or reload this page after it ends.',
        recovered: 'Workout restored and paused', restartWorkout: 'Restart routine', discardWorkout: 'Discard workout',
        restartConfirm: 'This will restart the routine from the beginning and discard the recovered progress.',
        discardConfirm: 'This will discard the workout and its saved progress.',
        eyebrow: 'YOUR TRAINING SPACE', title: 'My routines', intro: 'Build a sequence that fits your training and let the timer keep the pace.',
        create: 'Create routine', library: 'Browse exercises', emptyTitle: 'Your first routine starts here',
        emptyBody: 'Combine exercises and set work, sets, and rest times to build your own sequence.',
        emptyAction: 'Create my first routine', exercises: (n: number) => `${n} ${n === 1 ? 'exercise' : 'exercises'}`,
        duration: 'Estimated duration', frequency: 'General frequency guide', reference: 'View reference', edit: 'Edit', duplicate: 'Duplicate', delete: 'Delete', start: 'Start routine',
        loading: 'Loading routines…', loadError: 'Routines could not be loaded. Check local storage and try again.',
        saveError: 'The action could not be completed. Your saved data was preserved.',
        startError: 'The routine could not be started. Check saved data and try again.',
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
      {sessionInOtherTab && <p className="visually-hidden" id="active-session-lock-note">{text.otherTabStart}</p>}
      {workoutAlreadyActive && snapshot && activeSession && activePhase && currentExercise && <aside className="active-workout-card" aria-labelledby="active-workout-title">
        <div className="active-workout-copy">
          <div className="active-workout-status"><span className="phase-dot" aria-hidden="true" />
            <span>{text.activeTitle}</span><span className="active-workout-state">{activeSession.state === 'paused' ? text.paused : text.running}</span>
          </div>
          <h2 id="active-workout-title">{activeSession.routine.name[locale]}</h2>
          <p className="active-workout-current"><span>{text.current}</span><strong>{currentExercise.name}</strong>
            {activePhase.kind === 'work' && <small>{text.set(activePhase.setNumber, activePhase.setCount)}</small>}
            {activePhase.kind === 'set-rest' && <small>{locale === 'es' ? 'Descanso entre series' : 'Rest between sets'}</small>}
            {activePhase.kind === 'exercise-rest' && <small>{locale === 'es' ? 'Descanso entre ejercicios' : 'Rest between exercises'}</small>}
            {activePhase.kind === 'preparation' && <small>{locale === 'es' ? 'Preparación' : 'Preparation'}</small>}
          </p>
          <div className="active-workout-progress-copy">
            <span>{text.progress}</span>
            <span className="tabular-nums">{formatDuration(Math.ceil(snapshot.remainingMs / 1000))} {text.remaining}</span>
          </div>
          <div className="active-workout-progress" role="progressbar" aria-label={text.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(activeProgress)}>
            <span style={{ width: `${activeProgress}%` }} />
          </div>
          <p className="active-workout-lock-hint" id="active-session-lock-note">{text.lockedHint}</p>
        </div>
        <div className="active-workout-actions">
          <button className="button button-primary active-workout-action" type="button" disabled={restoring} onClick={returnToWorkout}>
            {activeSession.state === 'paused' ? text.resumeSession : text.returnToWorkout}
          </button>
          {recoveredFromCheckpoint && activeSession.state === 'paused' && <div className="active-workout-recovery-actions">
            <span className="active-workout-recovered-label" role="status">{text.recovered}</span>
            <button className="button button-secondary button-small" type="button" onClick={() => {
              if (window.confirm(text.restartConfirm)) restartWorkout()
            }}>{text.restartWorkout}</button>
            <button className="button button-danger-quiet button-small" type="button" onClick={() => {
              if (window.confirm(text.discardConfirm)) cancel()
            }}>{text.discardWorkout}</button>
          </div>}
        </div>
      </aside>}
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
                    disabled={routine.entries.length === 0 || workoutAlreadyActive || sessionInOtherTab || starting || restoring}
                    aria-describedby={workoutAlreadyActive || sessionInOtherTab ? 'active-session-lock-note' : undefined}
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
