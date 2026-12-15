import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useNavigate } from 'react-router'
import type { Locale } from '../../app/locale'
import { useSettings } from '../../app/SettingsProvider'
import { CryptoIdGenerator } from '../../adapters/browser/crypto-id-generator'
import { createTrainingSession } from '../../domain/session'
import type { ExerciseImageSnapshot, Routine, TrainingSession } from '../../domain/model'
import {
  loadExercises,
  loadExerciseImage,
  loadRoutine,
  loadWorkoutCheckpoint,
  saveWorkoutCheckpoint,
} from '../../app/services'
import { LocalWorkoutAudio } from './local-workout-audio'
import { SessionClock, type SessionClockSnapshot } from './session-clock'
import { createWorkoutCheckpoint, readWorkoutCheckpoint } from './session-checkpoint'

interface WorkoutSessionContextValue {
  readonly snapshot: SessionClockSnapshot | null
  readonly restoring: boolean
  readonly recoveredFromCheckpoint: boolean
  readonly sessionInOtherTab: boolean
  readonly checkpointError: boolean
  readonly starting: boolean
  readonly startError: boolean
  readonly startRoutine: (routineId: string, locale: Locale) => Promise<boolean>
  readonly returnToWorkout: () => void
  readonly restartWorkout: () => void
  readonly repeat: () => Promise<boolean>
  readonly pause: () => void
  readonly resume: () => void
  readonly previous: () => void
  readonly next: () => void
  readonly cancel: () => void
}

const WorkoutSessionContext = createContext<WorkoutSessionContextValue | null>(null)
const ids = new CryptoIdGenerator()

export function WorkoutSessionProvider({ children }: { readonly children: ReactNode }) {
  const navigate = useNavigate()
  const { preferences } = useSettings()
  const preferencesRef = useRef(preferences)
  preferencesRef.current = preferences
  const audioRef = useRef<LocalWorkoutAudio | null>(null)
  if (!audioRef.current) {
    audioRef.current = new LocalWorkoutAudio(() => ({
      soundEnabled: preferencesRef.current.soundEnabled,
      tickEnabled: preferencesRef.current.tickEnabled,
    }))
  }

  const runtimeRef = useRef<SessionClock | null>(null)
  const unsubscribeRef = useRef<(() => void) | null>(null)
  const releaseLockRef = useRef<(() => void) | null>(null)
  const startingRef = useRef(false)
  const restoreStartedRef = useRef(false)
  const checkpointWritesRef = useRef<Promise<void>>(Promise.resolve())
  const lastCheckpointMarkerRef = useRef<string | null>(null)
  const [snapshot, setSnapshot] = useState<SessionClockSnapshot | null>(null)
  const [restoring, setRestoring] = useState(true)
  const [recoveredFromCheckpoint, setRecoveredFromCheckpoint] = useState(false)
  const [sessionInOtherTab, setSessionInOtherTab] = useState(false)
  const [checkpointError, setCheckpointError] = useState(false)
  const [starting, setStarting] = useState(false)
  const [startError, setStartError] = useState(false)

  const persistCheckpoint = useCallback((next: SessionClockSnapshot | null) => {
    const checkpoint = next ? createWorkoutCheckpoint(next) : null
    const write = checkpointWritesRef.current
      .catch(() => undefined)
      .then(() => saveWorkoutCheckpoint(checkpoint))
    checkpointWritesRef.current = write.then(
      () => { setCheckpointError(false) },
      () => { setCheckpointError(true) },
    )
    return checkpointWritesRef.current
  }, [])

  const acquireSessionLock = useCallback(async () => {
    if (releaseLockRef.current) return true
    if (typeof navigator === 'undefined' || !navigator.locks) return true

    let resolveAcquisition: (acquired: boolean) => void = () => undefined
    const acquisition = new Promise<boolean>((resolve) => { resolveAcquisition = resolve })
    try {
      void navigator.locks.request('vivorank-training-active-session', { mode: 'exclusive', ifAvailable: true }, async (lock) => {
        if (!lock) {
          resolveAcquisition(false)
          return
        }
        let releaseHold: (() => void) | undefined
        const held = new Promise<void>((resolve) => { releaseHold = resolve })
        releaseLockRef.current = () => {
          releaseLockRef.current = null
          releaseHold?.()
        }
        resolveAcquisition(true)
        await held
      }).catch(() => resolveAcquisition(false))
    } catch {
      resolveAcquisition(false)
    }
    return acquisition
  }, [])

  const releaseSessionLock = useCallback(() => {
    const release = releaseLockRef.current
    releaseLockRef.current = null
    release?.()
  }, [])

  const setRuntime = useCallback((session: TrainingSession, route?: string, activeElapsedMs = 0, recovered = false) => {
    unsubscribeRef.current?.()
    runtimeRef.current?.dispose()
    lastCheckpointMarkerRef.current = null
    setRecoveredFromCheckpoint(recovered)
    setSessionInOtherTab(false)
    const clock = new SessionClock(session, undefined, (cue) => audioRef.current?.play(cue), activeElapsedMs)
    runtimeRef.current = clock
    unsubscribeRef.current = clock.subscribe(() => {
      const next = clock.snapshot()
      setSnapshot(next)
      const current = next.session
      const marker = `${current.id}:${current.state}:${current.currentPhaseIndex}`
      if (current.state === 'running' || current.state === 'paused') {
        if (marker !== lastCheckpointMarkerRef.current) {
          lastCheckpointMarkerRef.current = marker
          void persistCheckpoint(next)
        }
      } else {
        lastCheckpointMarkerRef.current = marker
        setRecoveredFromCheckpoint(false)
        void persistCheckpoint(null)
        releaseSessionLock()
      }
    })
    clock.start()
    setSnapshot(clock.snapshot())
    if (route) navigate(route, { replace: true })
  }, [navigate, persistCheckpoint, releaseSessionLock])

  const startRoutine = useCallback(async (routineId: string, locale: Locale) => {
    if (restoring || sessionInOtherTab || startingRef.current || snapshot?.session.state === 'running' || snapshot?.session.state === 'paused') return false
    startingRef.current = true
    setStarting(true)
    setStartError(false)
    // Resume/create Web Audio in the initiating click before the catalog reads await.
    audioRef.current?.activate()
    try {
      if (!await acquireSessionLock()) {
        setSessionInOtherTab(true)
        return false
      }
      const [routine, catalog] = await Promise.all([loadRoutine(routineId), loadExercises()])
      if (!routine) throw new Error('Routine not found')
      const exerciseIds = [...new Set(routine.entries.map((entry) => entry.exerciseId))]
      const imageSnapshots = new Map<string, ExerciseImageSnapshot>()
      await Promise.all(exerciseIds.map(async (exerciseId) => {
        const image = await loadExerciseImage(exerciseId)
        if (!image) return
        imageSnapshots.set(image.id, {
          mimeType: image.mimeType,
          bytes: new Uint8Array(await image.blob.arrayBuffer()),
        })
      }))
      const session = createTrainingSession({
        id: ids.createId(),
        routine,
        catalog,
        locale,
        imageSnapshots,
      })
      setRuntime(session, `/workout/${encodeURIComponent(routineId)}`)
      return true
    } catch {
      setStartError(true)
      if (!hasActiveRuntime(runtimeRef.current)) releaseSessionLock()
      return false
    } finally {
      startingRef.current = false
      setStarting(false)
    }
  }, [acquireSessionLock, releaseSessionLock, restoring, sessionInOtherTab, setRuntime, snapshot?.session.state])

  const repeat = useCallback(async () => {
    const finishedSession = snapshot?.session
    if (!finishedSession || finishedSession.state !== 'completed' || startingRef.current) return false
    startingRef.current = true
    setStarting(true)
    audioRef.current?.activate()
    setStartError(false)
    try {
      if (!await acquireSessionLock()) {
        setSessionInOtherTab(true)
        return false
      }
      const repeatedSession = createSessionFromSnapshot(finishedSession)
      setRuntime(repeatedSession, `/workout/${encodeURIComponent(repeatedSession.routine.id)}`)
      return true
    } catch {
      setStartError(true)
      if (!hasActiveRuntime(runtimeRef.current)) releaseSessionLock()
      return false
    } finally {
      startingRef.current = false
      setStarting(false)
    }
  }, [acquireSessionLock, releaseSessionLock, setRuntime, snapshot?.session])

  const pause = useCallback(() => runtimeRef.current?.pause(), [])
  const resume = useCallback(() => {
    setRecoveredFromCheckpoint(false)
    runtimeRef.current?.resume()
  }, [])
  const returnToWorkout = useCallback(() => {
    const clock = runtimeRef.current
    if (!clock) return
    const current = clock.snapshot().session
    if (current.state === 'paused') resume()
    if (current.state === 'running' || current.state === 'paused') {
      navigate(`/workout/${encodeURIComponent(current.routine.id)}`)
    }
  }, [navigate, resume])

  const restartWorkout = useCallback(() => {
    const current = runtimeRef.current?.snapshot().session
    if (!current || (current.state !== 'running' && current.state !== 'paused')) return
    audioRef.current?.activate()
    try {
      const restartedSession = createSessionFromSnapshot(current)
      setRuntime(restartedSession, `/workout/${encodeURIComponent(restartedSession.routine.id)}`)
    } catch {
      setStartError(true)
    }
  }, [setRuntime])

  const previous = useCallback(() => runtimeRef.current?.previous(), [])
  const next = useCallback(() => runtimeRef.current?.next(), [])
  const cancel = useCallback(() => {
    const clock = runtimeRef.current
    if (!clock) return
    clock.cancel()
    clock.dispose()
    unsubscribeRef.current?.()
    unsubscribeRef.current = null
    runtimeRef.current = null
    setSnapshot(null)
    setRecoveredFromCheckpoint(false)
    void persistCheckpoint(null)
    releaseSessionLock()
    navigate('/', { replace: true })
  }, [navigate, persistCheckpoint, releaseSessionLock])

  useEffect(() => {
    if (restoreStartedRef.current) return
    restoreStartedRef.current = true
    void (async () => {
      try {
        const stored = await loadWorkoutCheckpoint()
        const checkpoint = readWorkoutCheckpoint(stored)
        if (checkpoint && await acquireSessionLock()) setRuntime(checkpoint.session, undefined, checkpoint.activeElapsedMs, true)
        else if (checkpoint) setSessionInOtherTab(true)
        else if (stored !== undefined && stored !== null) await persistCheckpoint(null)
      } catch {
        setCheckpointError(true)
      } finally {
        setRestoring(false)
      }
    })()
  }, [acquireSessionLock, persistCheckpoint, setRuntime])

  useEffect(() => {
    if (restoring) return
    const checkpointInterval = window.setInterval(() => {
      const clock = runtimeRef.current
      if (!clock) return
      const current = clock.snapshot()
      if (current.session.state === 'running' || current.session.state === 'paused') {
        void persistCheckpoint(current)
      }
    }, 10_000)
    return () => window.clearInterval(checkpointInterval)
  }, [persistCheckpoint, restoring])

  useEffect(() => {
    const onVisibilityChange = () => {
      const clock = runtimeRef.current
      if (!clock) return
      if (document.visibilityState === 'hidden') {
        clock.hide()
        void persistCheckpoint(clock.snapshot())
      } else {
        clock.show()
      }
    }
    const onPageHide = () => {
      const clock = runtimeRef.current
      if (clock) void persistCheckpoint(clock.snapshot())
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [persistCheckpoint])

  useEffect(() => {
    const session = snapshot?.session
    if (session?.state === 'completed') {
      navigate(`/workout/${encodeURIComponent(session.routine.id)}/summary`, { replace: true })
    }
  }, [navigate, snapshot?.session])

  useWakeLock(snapshot?.session.state === 'running', preferences.keepAwake)

  useEffect(() => () => {
    unsubscribeRef.current?.()
    runtimeRef.current?.dispose()
    releaseSessionLock()
    void audioRef.current?.dispose()
  }, [releaseSessionLock])

  const value = useMemo<WorkoutSessionContextValue>(() => ({
    snapshot,
    restoring,
    recoveredFromCheckpoint,
    sessionInOtherTab,
    checkpointError,
    starting,
    startError,
    startRoutine,
    returnToWorkout,
    restartWorkout,
    repeat,
    pause,
    resume,
    previous,
    next,
    cancel,
  }), [snapshot, restoring, recoveredFromCheckpoint, sessionInOtherTab, checkpointError, starting, startError, startRoutine, returnToWorkout, restartWorkout, repeat, pause, resume, previous, next, cancel])

  return <WorkoutSessionContext.Provider value={value}>{children}</WorkoutSessionContext.Provider>
}

export function useWorkoutSession(): WorkoutSessionContextValue {
  const context = useContext(WorkoutSessionContext)
  if (!context) throw new Error('useWorkoutSession must be used within WorkoutSessionProvider')
  return context
}

export function hasActiveWorkout(snapshot: SessionClockSnapshot | null): boolean {
  return snapshot?.session.state === 'running' || snapshot?.session.state === 'paused'
}

function hasActiveRuntime(clock: SessionClock | null): boolean {
  const state = clock?.snapshot().session.state
  return state === 'running' || state === 'paused'
}

function createSessionFromSnapshot(original: TrainingSession): TrainingSession {
  const catalogById = new Map<string, { readonly id: string; readonly source: 'custom'; readonly customNames: { readonly es: string; readonly en: string }; readonly imageId?: string }>()
  const entries: Routine['entries'][number][] = original.routine.entries.map(({ exercise, ...entry }) => {
    catalogById.set(exercise.id, {
      id: exercise.id,
      source: 'custom',
      customNames: { es: exercise.name, en: exercise.name },
      ...(exercise.imageId === undefined ? {} : { imageId: exercise.imageId }),
    })
    return entry
  })
  const images = new Map<string, ExerciseImageSnapshot>()
  for (const entry of original.routine.entries) {
    if (entry.exercise.imageId && entry.exercise.imageSnapshot) {
      images.set(entry.exercise.imageId, entry.exercise.imageSnapshot)
    }
  }
  return createTrainingSession({
    id: ids.createId(),
    routine: {
      id: original.routine.id,
      name: { ...original.routine.name },
      ...(original.routine.referenceUrl === undefined ? {} : { referenceUrl: original.routine.referenceUrl }),
      ...(original.routine.description === undefined ? {} : { description: { ...original.routine.description } }),
      ...(original.routine.recommendedDaysPerWeek === undefined ? {} : { recommendedDaysPerWeek: original.routine.recommendedDaysPerWeek }),
      ...(original.routine.restDayBetweenSessions === undefined ? {} : { restDayBetweenSessions: original.routine.restDayBetweenSessions }),
      entries,
    },
    catalog: [...catalogById.values()],
    locale: original.locale,
    imageSnapshots: images,
  })
}

function useWakeLock(running: boolean, keepAwake: boolean): void {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || document.visibilityState === 'visible')
  useEffect(() => {
    const onVisibilityChange = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [])

  useEffect(() => {
    let disposed = false
    let lock: WakeLockSentinel | null = null
    const shouldHold = running && keepAwake && visible
    const release = () => {
      const current = lock
      lock = null
      if (!current || current.released) return
      try { void current.release().catch(() => undefined) } catch { /* Wake Lock is optional. */ }
    }
    const wakeLock = 'wakeLock' in navigator ? navigator.wakeLock : undefined
    if (shouldHold && wakeLock) {
      try {
        void wakeLock.request('screen').then((requestedLock) => {
          if (disposed || !shouldHold) {
            if (!requestedLock.released) void requestedLock.release().catch(() => undefined)
            return
          }
          lock = requestedLock
        }).catch(() => undefined)
      } catch { /* Unsupported or rejected Wake Lock never blocks the session. */ }
    }
    return () => {
      disposed = true
      release()
    }
  }, [running, keepAwake, visible])
}
