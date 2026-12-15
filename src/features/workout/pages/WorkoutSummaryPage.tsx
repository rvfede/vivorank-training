import { useState } from 'react'
import { Link } from 'react-router'
import type { Locale } from '../../../app/locale'
import { summarizeCompletedSession } from '../../../domain/session'
import { formatDuration } from '../../../shared/format'
import { useWorkoutSession } from '../WorkoutSessionProvider'

export function WorkoutSummaryPage({ locale }: { readonly locale: Locale }) {
  const { snapshot, repeat, startError, starting } = useWorkoutSession()
  const [repeatFailed, setRepeatFailed] = useState(false)
  const session = snapshot?.session
  const summary = session ? summarizeCompletedSession(session) : undefined

  if (!session || !summary) {
    return (
      <section className="page-content workout-unavailable" aria-labelledby="page-title">
        <p className="eyebrow">VIVORANK TRAINING</p>
        <h1 id="page-title">{locale === 'es' ? 'El resumen no está disponible' : 'Summary unavailable'}</h1>
        <p className="page-description">
          {locale === 'es'
            ? 'Los resúmenes solo permanecen mientras esta instancia de la aplicación siga abierta.'
            : 'Summaries stay available only while this app instance remains open.'}
        </p>
        <Link className="button button-primary" to="/">{locale === 'es' ? 'Volver a mis rutinas' : 'Back to my routines'}</Link>
      </section>
    )
  }

  const planned = summary.plannedWorkPhaseCount
  const completed = summary.completedWorkPhaseIds.length
  const repeated = summary.repeatedWorkPhaseIds.length
  const elapsedSeconds = Math.floor((snapshot?.activeElapsedMs ?? 0) / 1000)
  const onRepeat = async () => {
    setRepeatFailed(false)
    if (!await repeat()) setRepeatFailed(true)
  }

  return (
    <section className="page-content workout-summary" aria-labelledby="page-title">
      <div className="summary-mark" aria-hidden="true">✓</div>
      <p className="eyebrow">{locale === 'es' ? 'SESIÓN FINALIZADA' : 'SESSION FINISHED'}</p>
      <h1 id="page-title">{session.routine.name[locale]}</h1>
      {session.routine.referenceUrl && <p><a className="button button-quiet" href={session.routine.referenceUrl} target="_blank" rel="noreferrer">{locale === 'es' ? 'Video de referencia' : 'Reference video'}</a></p>}
      <p className="page-description">
        {locale === 'es' ? 'Resumen de esta sesión, disponible solo en memoria.' : 'A summary of this session, kept in memory only.'}
      </p>

      <dl className="summary-stat-grid">
        <div className="summary-stat">
          <dt>{locale === 'es' ? 'Duración planificada' : 'Planned duration'}</dt>
          <dd className="tabular-nums">{formatDuration(summary.plannedDurationSeconds)}</dd>
        </div>
        <div className="summary-stat">
          <dt>{locale === 'es' ? 'Tiempo de sesión, sin pausas' : 'Session time, excluding pauses'}</dt>
          <dd className="tabular-nums">{formatDuration(elapsedSeconds)}</dd>
        </div>
        <div className="summary-stat">
          <dt>{locale === 'es' ? 'Series completadas' : 'Completed sets'}</dt>
          <dd>{completed} / {planned}</dd>
        </div>
      </dl>

      {(summary.omittedWorkPhaseIds.length > 0 || summary.elapsedWorkPhaseIds.length > 0 || repeated > 0) && (
        <div className="summary-notes">
          <h2>{locale === 'es' ? 'Detalles de la secuencia' : 'Sequence details'}</h2>
          <ul>
            {summary.omittedWorkPhaseIds.length > 0 && <li>
              {locale === 'es'
                ? `${summary.omittedWorkPhaseIds.length} serie(s) omitida(s) manualmente.`
                : `${summary.omittedWorkPhaseIds.length} set(s) manually skipped.`}
            </li>}
            {summary.elapsedWorkPhaseIds.length > 0 && <li>
              {locale === 'es'
                ? `${summary.elapsedWorkPhaseIds.length} serie(s) transcurrieron mientras la app estaba oculta; no se verificó la actividad física.`
                : `${summary.elapsedWorkPhaseIds.length} set(s) elapsed while the app was hidden; physical activity was not verified.`}
            </li>}
            {repeated > 0 && <li>
              {locale === 'es'
                ? `${repeated} serie(s) se visitaron más de una vez.`
                : `${repeated} set(s) were visited more than once.`}
            </li>}
          </ul>
        </div>
      )}

      {(repeatFailed || startError) && <p className="inline-error" role="alert">
        {locale === 'es' ? 'No se pudo repetir la sesión. Puedes volver a tus rutinas.' : 'The session could not be repeated. You can return to your routines.'}
      </p>}
      <div className="summary-actions">
        <button className="button button-primary" type="button" disabled={starting} onClick={() => void onRepeat()}>{locale === 'es' ? 'Repetir rutina' : 'Repeat routine'}</button>
        <Link className="button button-secondary" to="/">{locale === 'es' ? 'Volver a mis rutinas' : 'Back to my routines'}</Link>
      </div>
    </section>
  )
}
