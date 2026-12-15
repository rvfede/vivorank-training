import { useState } from 'react'
import { Link } from 'react-router'
import type { Locale } from '../../../app/locale'
import { useSettings } from '../../../app/SettingsProvider'
import { formatDuration } from '../../../shared/format'
import { ExerciseImage } from '../../../shared/components/ExerciseImagePlaceholder'
import { exerciseIllustrations } from '../../../content/exercise-illustrations'
import { getCurrentPhase } from '../../../domain/session'
import type { ExercisePresentationSnapshot, WorkoutPhase } from '../../../domain/model'
import { useWorkoutSession } from '../WorkoutSessionProvider'
import { useSnapshotImageUrl } from '../useSnapshotImageUrl'

const messages = {
  es: {
    interrupted: 'La sesión ya no está disponible',
    interruptedBody: 'No hay una sesión activa guardada en este dispositivo.',
    otherTabTitle: 'Sesi\u00f3n abierta en otra pesta\u00f1a',
    otherTabBody: 'Volv\u00e9 a la otra pesta\u00f1a para continuar el entrenamiento.',
    routines: 'Volver a mis rutinas',
    preparation: 'Preparación',
    work: 'Ejercicio',
    setRest: 'Descanso entre series',
    exerciseRest: 'Descanso entre ejercicios',
    remaining: 'Tiempo restante',
    sessionActions: 'Opciones de sesión',
    paused: 'Pausado',
    set: (current: number, total: number) => `Serie ${current} de ${total}`,
    exercise: (current: number, total: number) => `Ejercicio ${current} de ${total}`,
    nextExercise: (current: number, total: number) => `Siguiente ejercicio · ${current} de ${total}`,
    prepare: 'Prepárate para el siguiente ejercicio',
    initialPrepare: 'Prepárate para comenzar',
    tickStarts: 'El tick empieza con la serie',
    tickSoundOff: 'Activa el sonido para escuchar el tick',
    tickPreferenceOff: 'Activa «Tick durante el ejercicio» en Preferencias',
    afterRest: 'Al terminar el descanso',
    afterWork: 'Al terminar la serie',
    afterPreparation: 'Al terminar la preparación',
    final: 'Fin de la rutina',
    progress: 'Progreso planificado',
    phase: (current: number, total: number) => `Fase ${current} de ${total}`,
    pause: 'Pausar',
    resume: 'Reanudar',
    previous: 'Fase anterior',
    advance: 'Siguiente fase',
    beginNow: 'Comenzar ahora',
    cancel: 'Cancelar sesión',
    cancelConfirm: '¿Cancelar esta sesión? No aparecerá como entrenamiento completado.',
    soundOn: 'Sonido activado',
    soundOff: 'Sonido desactivado',
    soundError: 'No se pudo guardar el cambio de sonido. Se conserva la preferencia anterior.',
    startNext: (name: string, setNumber: number, setCount: number) => `${name} · Serie ${setNumber} de ${setCount}`,
    beginFirst: (name: string) => `${name} · primera serie`,
    restNext: (name: string, setNumber: number, setCount: number) => `${name} · sigue la serie ${setNumber} de ${setCount}`,
  },
  en: {
    interrupted: 'This session is no longer available',
    interruptedBody: 'There is no active workout saved on this device.',
    otherTabTitle: 'Workout open in another tab',
    otherTabBody: 'Return to the other tab to continue this workout.',
    routines: 'Back to my routines',
    preparation: 'Preparation',
    work: 'Exercise',
    setRest: 'Rest between sets',
    exerciseRest: 'Rest between exercises',
    remaining: 'Time remaining',
    sessionActions: 'Session options',
    paused: 'Paused',
    set: (current: number, total: number) => `Set ${current} of ${total}`,
    exercise: (current: number, total: number) => `Exercise ${current} of ${total}`,
    nextExercise: (current: number, total: number) => `Next exercise · ${current} of ${total}`,
    prepare: 'Get ready for the next exercise',
    initialPrepare: 'Get ready to begin',
    tickStarts: 'The tick starts with the set',
    tickSoundOff: 'Turn on sound to hear the tick',
    tickPreferenceOff: 'Turn on “Tick during exercise” in Preferences',
    afterRest: 'When the rest ends',
    afterWork: 'When this set ends',
    afterPreparation: 'When preparation ends',
    final: 'End of routine',
    progress: 'Planned progress',
    phase: (current: number, total: number) => `Phase ${current} of ${total}`,
    pause: 'Pause',
    resume: 'Resume',
    previous: 'Previous phase',
    advance: 'Next phase',
    beginNow: 'Start now',
    cancel: 'Cancel session',
    cancelConfirm: 'Cancel this session? It will not appear as a completed workout.',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    soundError: 'The sound preference could not be saved. The previous setting is kept.',
    startNext: (name: string, setNumber: number, setCount: number) => `${name} · Set ${setNumber} of ${setCount}`,
    beginFirst: (name: string) => `${name} · first set`,
    restNext: (name: string, setNumber: number, setCount: number) => `${name} · set ${setNumber} of ${setCount} follows`,
  },
}

export function WorkoutSessionPage({ locale }: { readonly locale: Locale }) {
  const { snapshot, restoring, recoveredFromCheckpoint, sessionInOtherTab, pause, resume, previous, next, cancel, restartWorkout } = useWorkoutSession()
  const { preferences, save } = useSettings()
  const [soundError, setSoundError] = useState(false)
  const strings = messages[locale]
  const session = snapshot?.session

  if (restoring) {
    return (
      <section className="page-content workout-unavailable" aria-labelledby="page-title" role="status">
        <p className="eyebrow">VIVORANK TRAINING</p>
        <h1 id="page-title">{locale === 'es' ? 'Recuperando sesión' : 'Restoring workout'}</h1>
        <p className="page-description">{locale === 'es' ? 'Estamos buscando el último punto guardado.' : 'Looking for your latest saved checkpoint.'}</p>
      </section>
    )
  }

  if (!snapshot || !session || (session.state !== 'running' && session.state !== 'paused')) {
    return (
      <section className="page-content workout-unavailable" aria-labelledby="page-title">
        <p className="eyebrow">VIVORANK TRAINING</p>
        <h1 id="page-title">{sessionInOtherTab ? strings.otherTabTitle : strings.interrupted}</h1>
        <p className="page-description">{sessionInOtherTab ? strings.otherTabBody : strings.interruptedBody}</p>
        <Link className="button button-primary" to="/">{strings.routines}</Link>
      </section>
    )
  }

  const phase = getCurrentPhase(session)
  if (!phase) return null
  const paused = session.state === 'paused'
  const phaseTitle = getPhaseTitle(phase, strings)
  const displayedExercise = phase.kind === 'exercise-rest' ? phase.nextExercise : phase.exercise
  const displayedInstructions = phase.kind === 'exercise-rest' ? phase.nextInstructions : phase.instructions
  const displayedPosition = phase.kind === 'exercise-rest'
    ? strings.nextExercise(phase.nextExercisePosition, session.routine.entries.length)
    : strings.exercise(phase.exercisePosition, session.routine.entries.length)
  const isRestPhase = phase.kind === 'set-rest' || phase.kind === 'exercise-rest'
  const tickHint = isRestPhase && !paused
    ? !preferences.soundEnabled
      ? strings.tickSoundOff
      : !preferences.tickEnabled
        ? strings.tickPreferenceOff
        : strings.tickStarts
    : null
  const elapsedInPhase = Math.max(0, phase.durationSeconds * 1000 - snapshot.remainingMs)
  const phaseProgress = Math.min(1, Math.max(0, elapsedInPhase / (phase.durationSeconds * 1000)))
  const progress = Math.min(100, ((session.currentPhaseIndex + phaseProgress) / session.phases.length) * 100)
  const upcomingPhase = session.phases[session.currentPhaseIndex + 1]
  const nextDescription = upcomingPhase ? getNextDescription(upcomingPhase, strings) : strings.final
  const transitionLabel = !upcomingPhase
    ? strings.final
    : phase.kind === 'preparation'
      ? strings.afterPreparation
      : isRestPhase
        ? strings.afterRest
        : strings.afterWork

  const toggleSound = async () => {
    setSoundError(false)
    try {
      await save('soundEnabled', !preferences.soundEnabled)
    } catch {
      setSoundError(true)
    }
  }

  return (
    <section className={`page-content workout-page phase-${phase.kind}${paused ? ' is-paused' : ''}`} aria-labelledby="page-title">
      <header className="workout-heading">
        <div>
          <p className="eyebrow">VIVORANK TRAINING</p>
          <h1 id="page-title">{session.routine.name[locale]}</h1>
          {session.routine.referenceUrl && <a className="button button-quiet" href={session.routine.referenceUrl} target="_blank" rel="noreferrer">{locale === 'es' ? 'Video de referencia' : 'Reference video'}</a>}
        </div>
      </header>

      <div className="workout-panel">
        <div className="workout-exercise">
          <SnapshotExercise exercise={displayedExercise} />
          <div className="workout-exercise-copy">
            <p className="workout-position">{displayedPosition}</p>
            <h2>{displayedExercise.name}</h2>
            {phase.kind === 'work' && <p className="workout-set-label">{strings.set(phase.setNumber, phase.setCount)}</p>}
            {phase.kind === 'set-rest' && <p className="workout-set-label">{strings.restNext(phase.exercise.name, phase.setNumber, phase.setCount)}</p>}
            {phase.kind === 'preparation' && <p className="workout-set-label">{strings.initialPrepare}</p>}
            {phase.kind === 'exercise-rest' && <p className="workout-set-label">{strings.prepare}</p>}
          </div>
        </div>
        {displayedInstructions && <p className="workout-instructions">{displayedInstructions}</p>}

        <div className={`workout-phase-badge phase-badge-${phase.kind} workout-timer-phase`}>
          <span className="phase-dot" aria-hidden="true" />
          <span>{paused ? strings.paused : phaseTitle}</span>
        </div>
        <div className="workout-timer">
          <span className="tabular-nums" role="timer" aria-label={strings.remaining} aria-live="off">
            {formatDuration(Math.ceil(snapshot.remainingMs / 1000))}
          </span>
          {tickHint && <p className="workout-tick-hint">{tickHint}</p>}
        </div>
        <p className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
          {paused
            ? `${strings.paused}: ${phaseTitle}, ${displayedExercise.name}`
            : phase.kind === 'work'
              ? `${phaseTitle}: ${displayedExercise.name}, ${strings.set(phase.setNumber, phase.setCount)}`
              : `${phaseTitle}: ${displayedExercise.name}`}
        </p>

        <div className="workout-progress-copy">
          <span>{strings.progress}</span>
          <span>{strings.phase(session.currentPhaseIndex + 1, session.phases.length)}</span>
        </div>
        <div
          className="workout-progress-track"
          role="progressbar"
          aria-label={strings.progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          <span style={{ width: `${progress}%` }} />
        </div>

        <div className="workout-next">
          <span>{transitionLabel}</span>
          <strong>{nextDescription}</strong>
          {upcomingPhase && <small>{formatDuration(upcomingPhase.durationSeconds)}</small>}
        </div>
      </div>

      {paused && <p className="workout-paused-notice" role="status">{strings.paused}</p>}
      {recoveredFromCheckpoint && paused && <div className="workout-recovery-notice">
        <p role="status">{locale === 'es' ? 'Sesi\u00f3n recuperada y pausada.' : 'Workout restored and paused.'}</p>
        <button className="button button-secondary button-small" type="button" onClick={() => {
          const confirmation = locale === 'es'
            ? 'Se reiniciar\u00e1 la rutina desde el comienzo y se perder\u00e1 el progreso recuperado.'
            : 'This will restart the routine from the beginning and discard the recovered progress.'
          if (window.confirm(confirmation)) restartWorkout()
        }}>{locale === 'es' ? 'Reiniciar rutina' : 'Restart routine'}</button>
      </div>}
      {soundError && <p className="inline-error" role="alert">{strings.soundError}</p>}

      <div className="workout-controls" role="group" aria-label={locale === 'es' ? 'Controles de sesión' : 'Session controls'}>
        <button className="button button-secondary" type="button" disabled={session.currentPhaseIndex === 0} onClick={previous}>
          <span aria-hidden="true">‹</span>{strings.previous}
        </button>
        <button className="button button-primary workout-main-control" type="button" onClick={paused ? resume : pause}>
          <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>{paused ? strings.resume : strings.pause}
        </button>
        <button className="button button-secondary" type="button" onClick={next}>
          {phase.kind === 'preparation' ? strings.beginNow : strings.advance}<span aria-hidden="true">›</span>
        </button>
      </div>

      <div className="workout-footer-controls" role="group" aria-label={strings.sessionActions}>
        <button className="button button-quiet workout-sound-control" type="button" aria-pressed={preferences.soundEnabled} onClick={() => void toggleSound()}>
          <span aria-hidden="true">{preferences.soundEnabled ? '♫' : '♪̸'}</span>
          {preferences.soundEnabled ? strings.soundOn : strings.soundOff}
        </button>
        <button className="button button-danger-quiet" type="button" onClick={() => {
          if (window.confirm(strings.cancelConfirm)) cancel()
        }}>{strings.cancel}</button>
      </div>
    </section>
  )
}

function SnapshotExercise({ exercise }: { readonly exercise: ExercisePresentationSnapshot }) {
  const imageUrl = useSnapshotImageUrl(exercise)
  return <ExerciseImage label={exercise.name} imageUrl={imageUrl ?? exerciseIllustrations[exercise.id]} />
}

function getPhaseTitle(phase: WorkoutPhase, strings: typeof messages.es): string {
  if (phase.kind === 'preparation') return strings.preparation
  if (phase.kind === 'work') return strings.work
  return phase.kind === 'set-rest' ? strings.setRest : strings.exerciseRest
}

function getNextDescription(phase: WorkoutPhase, strings: typeof messages.es): string {
  if (phase.kind === 'preparation') return strings.beginFirst(phase.exercise.name)
  if (phase.kind === 'work') return strings.startNext(phase.exercise.name, phase.setNumber, phase.setCount)
  if (phase.kind === 'set-rest') return strings.restNext(phase.exercise.name, phase.setNumber, phase.setCount)
  return phase.nextExercise.name
}
