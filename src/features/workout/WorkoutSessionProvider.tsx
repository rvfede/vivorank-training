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
import { loadExercises, loadExerciseImage, loadRoutine } from '../../app/services'
import { LocalWorkoutAudio } from './local-workout-audio'
import { SessionClock, type SessionClockSnapshot } from './session-clock'

interface WorkoutSessionContextValue {
  readonly snapshot: SessionClockSnapshot | null
  readonly starting: boolean
  readonly startError: boolean
  readonly startRoutine: (routineId: string, locale: Locale) => Promise<boolean>
  readonly repeat: () => boolean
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
  const startingRef = useRef(false)
  const [snapshot, setSnapshot] = useState<SessionClockSnapshot | null>(null)
  const [starting, setStarting] = useState(false)
  const [startError, setStartError] = useState(false)

  const setRuntime = useCallback((session: TrainingSession, route: string) => {
    unsubscribeRef.current?.()
    runtimeRef.current?.dispose()
    const clock = new SessionClock(session, undefined, (cue) => audioRef.current?.play(cue))
    runtimeRef.current = clock
    unsubscribeRef.current = clock.subscribe(() => setSnapshot(clock.snapshot()))
    clock.start()
    setSnapshot(clock.snapshot())
    navigate(route, { replace: true })
  }, [navigate])

  const startRoutine = useCallback(async (routineId: string, locale: Locale) => {
    if (startingRef.current || snapshot?.session.state === 'running' || snapshot?.session.state === 'paused') return false
    startingRef.current = true
    setStarting(true)
    setStartError(false)
    // Resume/create Web Audio in the initiating click before the catalog reads await.
    audioRef.current?.activate()
    try {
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
      return false
    } finally {
      startingRef.current = false
      setStarting(false)
    }
  }, [setRuntime, snapshot?.session.state])

  const repeat = useCallback(() => {
    const finishedSession = snapshot?.session
    if (!finishedSession || finishedSession.state !== 'completed') return false
    audioRef.current?.activate()
    setStartError(false)
    try {
      const repeatedSession = createSessionFromSnapshot(finishedSession)
      setRuntime(repeatedSession, `/workout/${encodeURIComponent(repeatedSession.routine.id)}`)
      return true
    } catch {
      setStartError(true)
      return false
    }
  }, [setRuntime, snapshot?.session])

  const pause = useCallback(() => runtimeRef.current?.pause(), [])
  const resume = useCallback(() => runtimeRef.current?.resume(), [])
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
    navigate('/', { replace: true })
  }, [navigate])

  useEffect(() => {
    const onVisibilityChange = () => {
      const clock = runtimeRef.current
      if (!clock) return
      if (document.visibilityState === 'hidden') clock.hide()
      else clock.show()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [])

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
    void audioRef.current?.dispose()
  }, [])

  const value = useMemo<WorkoutSessionContextValue>(() => ({
    snapshot,
    starting,
    startError,
    startRoutine,
    repeat,
    pause,
    resume,
    previous,
    next,
    cancel,
  }), [snapshot, starting, startError, startRoutine, repeat, pause, resume, previous, next, cancel])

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
