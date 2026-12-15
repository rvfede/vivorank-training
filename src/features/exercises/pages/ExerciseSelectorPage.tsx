import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import type { CatalogExercise, LocalizedRoutineDescription, Routine, RoutineEntry } from '../../../domain/model'
import { displayExerciseName } from '../../../domain/exercise'
import type { Locale } from '../../../app/locale'
import { useRoutineDrafts } from '../../../app/RoutineDraftProvider'
import { loadExercises, makeRoutineEntry } from '../../../app/services'
import { ExerciseImage } from '../../../shared/components/ExerciseImagePlaceholder'
import { useExerciseImageUrls } from '../../../shared/hooks/useExerciseImageUrls'

type Props = { readonly locale: Locale; readonly routineMode: 'new' | 'edit' }
type EntryConfig = Pick<RoutineEntry, 'workSeconds' | 'setCount' | 'restBetweenSetsSeconds' | 'restAfterSeconds'> & {
  readonly instructions: LocalizedRoutineDescription
}
type RouteState = { readonly exerciseId?: string; readonly entryId?: string }

const DEFAULT_CONFIG: EntryConfig = { workSeconds: 30, setCount: 3, restBetweenSetsSeconds: 15, restAfterSeconds: 45, instructions: { es: '', en: '' } }

export function ExerciseSelectorPage({ locale, routineMode }: Props) {
  const { routineId = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const routeState = (location.state ?? {}) as RouteState
  const routineKey = routineMode === 'new' ? 'new' : `edit:${routineId}`
  const editorPath = routineMode === 'new' ? '/routines/new' : `/routines/${encodeURIComponent(routineId)}/edit`
  const { drafts, originals, setDraft, markDirty } = useRoutineDrafts()
  const routineDraft = drafts[routineKey]
  const original = originals[routineKey]
  const [exercises, setExercises] = useState<CatalogExercise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<'load' | 'save' | 'invalid' | null>(null)
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(routeState.exerciseId ?? null)
  const [editingEntryId, setEditingEntryId] = useState<string | null>(routeState.entryId ?? null)
  const [config, setConfig] = useState<EntryConfig>(DEFAULT_CONFIG)
  const imageUrls = useExerciseImageUrls(exercises.map((exercise) => exercise.id))

  useEffect(() => {
    let active = true
    void loadExercises().then((items) => {
      if (active) setExercises(items)
    }).catch(() => {
      if (active) setError('load')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!routeState.exerciseId || loading) return
    const existing = routeState.entryId ? routineDraft?.entries.find((entry) => entry.id === routeState.entryId) : undefined
    setSelectedExerciseId(routeState.exerciseId)
    setEditingEntryId(routeState.entryId ?? null)
    setConfig(existing ? toConfig(existing) : DEFAULT_CONFIG)
  }, [loading, routeState.exerciseId, routeState.entryId, routineDraft])

  const currentExercise = exercises.find((exercise) => exercise.id === selectedExerciseId)
  const catalogOrdered = useMemo(() => [...exercises].sort((a, b) => displayExerciseName(a, locale).localeCompare(displayExerciseName(b, locale), locale)), [exercises, locale])
  const returnToEditor = () => navigate(editorPath)

  const chooseExercise = (exerciseId: string) => {
    setSelectedExerciseId(exerciseId)
    setEditingEntryId(null)
    setConfig(DEFAULT_CONFIG)
    setError(null)
  }

  const saveConfiguration = () => {
    if (!routineDraft || !selectedExerciseId) return
    if (!Number.isSafeInteger(config.workSeconds) || config.workSeconds < 1 ||
      !Number.isSafeInteger(config.setCount) || config.setCount < 1 ||
      !Number.isSafeInteger(config.restBetweenSetsSeconds) || config.restBetweenSetsSeconds < 0 ||
      !Number.isSafeInteger(config.restAfterSeconds) || config.restAfterSeconds < 0) {
      setError('invalid')
      return
    }

    const ordered = [...routineDraft.entries].sort((a, b) => a.position - b.position)
    const editedEntry = editingEntryId ? ordered.find((entry) => entry.id === editingEntryId) : undefined
    let entries: RoutineEntry[]
    if (editedEntry) {
      entries = ordered.map((entry) => entry.id === editedEntry.id ? toEntry(entry.id, entry.exerciseId, entry.position, config) : entry)
    } else {
      const entry = makeRoutineEntry(selectedExerciseId, ordered.length, config)
      entries = [...ordered, toEntry(entry.id, entry.exerciseId, entry.position, config)]
    }
    const next: Routine = { ...routineDraft, entries: entries.map((entry, position) => ({ ...entry, position })) }
    setDraft(routineKey, next)
    markDirty(routineKey, original ? JSON.stringify(next) !== JSON.stringify(original) : true)
    navigate(editorPath)
  }

  const text = locale === 'es'
    ? {
        title: 'Agregar ejercicio', intro: 'Elige un ejercicio del catálogo y configura esta incorporación para la rutina.',
        back: 'Volver al editor', create: 'Crear ejercicio', use: 'Configurar', emptyTitle: 'La biblioteca está vacía',
        empty: 'Agrega un ejercicio propio para continuar. El catálogo no se restaurará automáticamente.',
        configureTitle: 'Configuración en esta rutina', work: 'Duración de serie', sets: 'Cantidad de series',
        restSets: 'Descanso entre series', restAfter: 'Descanso después del ejercicio', instructionsEs: 'Indicaciones en español (opcional)', instructionsEn: 'Instructions in English (optional)', instructionsPlaceholderEs: 'Añade indicaciones específicas para esta rutina.', instructionsPlaceholderEn: 'Add cues specific to this routine entry.', seconds: 's',
        add: 'Agregar a la rutina', update: 'Guardar configuración', close: 'Cancelar',
        loadError: 'No se pudo cargar la biblioteca local. Reintenta desde el editor.', draftError: 'No se encontró el borrador en memoria. Vuelve al editor de rutina.',
        invalid: 'La duración debe ser positiva y los descansos no pueden ser negativos.',
      }
    : {
        title: 'Add exercise', intro: 'Choose an exercise from the catalog and configure this routine entry.',
        back: 'Back to editor', create: 'Create exercise', use: 'Configure', emptyTitle: 'The library is empty',
        empty: 'Add a custom exercise to continue. The catalog will not be restored automatically.',
        configureTitle: 'Settings for this routine', work: 'Set duration', sets: 'Number of sets',
        restSets: 'Rest between sets', restAfter: 'Rest after exercise', instructionsEs: 'Instructions in Spanish (optional)', instructionsEn: 'Instructions in English (optional)', instructionsPlaceholderEs: 'Añade indicaciones específicas para esta rutina.', instructionsPlaceholderEn: 'Add cues specific to this routine entry.', seconds: 's',
        add: 'Add to routine', update: 'Save settings', close: 'Cancel',
        loadError: 'The local library could not be loaded. Retry from the editor.', draftError: 'The in-memory draft was not found. Return to the routine editor.',
        invalid: 'Duration must be positive and rest times cannot be negative.',
      }

  return (
    <section className="page-content selector-page" aria-labelledby="page-title">
      <div className="page-heading">
        <p className="eyebrow">{locale === 'es' ? 'BIBLIOTECA PERSONAL' : 'PERSONAL LIBRARY'}</p>
        <h1 id="page-title">{text.title}</h1>
        <p className="page-description">{text.intro}</p>
      </div>
      <div className="selector-toolbar"><Link className="button button-secondary" to={editorPath}>{text.back}</Link><Link className="button button-primary" to="/exercises/new" state={{ returnTo: location.pathname }}>{text.create}</Link></div>

      {!routineDraft ? <div className="inline-error" role="alert">{text.draftError}<button className="button button-secondary" type="button" onClick={returnToEditor}>{text.back}</button></div> : error === 'load' ? (
        <div className="inline-error" role="alert">{text.loadError}<button className="button button-secondary" type="button" onClick={() => { setLoading(true); setError(null); void loadExercises().then(setExercises).catch(() => setError('load')).finally(() => setLoading(false)) }}>{locale === 'es' ? 'Reintentar' : 'Retry'}</button></div>
      ) : loading ? <p className="muted" role="status">{locale === 'es' ? 'Cargando ejercicios…' : 'Loading exercises…'}</p> : exercises.length === 0 ? (
        <div className="empty-state"><div className="empty-symbol" aria-hidden="true">＋</div><h2>{text.emptyTitle}</h2><p>{text.empty}</p><Link className="button button-primary" to="/exercises/new" state={{ returnTo: location.pathname }}>{text.create}</Link></div>
      ) : <>
        <div className="exercise-list" role="region" aria-label={locale === 'es' ? 'Ejercicios disponibles' : 'Available exercises'}>
          {catalogOrdered.map((exercise) => {
            const name = displayExerciseName(exercise, locale)
            const selected = selectedExerciseId === exercise.id
            return <article className={`exercise-row${selected ? ' exercise-row-selected' : ''}`} key={exercise.id}>
              <ExerciseImage label={name} imageUrl={imageUrls[exercise.id]} />
              <div className="exercise-row-copy"><h2>{name}</h2><p>{exercise.source === 'custom' ? (locale === 'es' ? 'Ejercicio personalizado' : 'Custom exercise') : (locale === 'es' ? 'Catálogo inicial' : 'Starting catalog')}</p></div>
              <button className={selected ? 'button button-secondary button-small' : 'button button-primary button-small'} type="button" onClick={() => chooseExercise(exercise.id)}>{text.use}</button>
            </article>
          })}
        </div>
        {currentExercise && <section className="config-panel" aria-labelledby="config-title">
          <div className="config-panel-heading"><div><p className="eyebrow">{locale === 'es' ? 'INCORPORACIÓN' : 'ROUTINE ENTRY'}</p><h2 id="config-title">{displayExerciseName(currentExercise, locale)}</h2></div><button className="icon-button" type="button" aria-label={text.close} onClick={() => { setSelectedExerciseId(null); setEditingEntryId(null); setError(null) }}>×</button></div>
          <p className="config-panel-label">{text.configureTitle}</p>
          {error === 'invalid' && <p className="field-error" id="config-validation-error" role="alert">{text.invalid}</p>}
          <div className="entry-config-grid selector-config-grid">
            <NumberInput label={text.work} value={config.workSeconds} minimum={1} unit={text.seconds} describedBy={error === 'invalid' ? 'config-validation-error' : undefined} onChange={(value) => setConfig((current) => ({ ...current, workSeconds: value }))} />
            <NumberInput label={text.sets} value={config.setCount} minimum={1} unit="×" describedBy={error === 'invalid' ? 'config-validation-error' : undefined} onChange={(value) => setConfig((current) => ({ ...current, setCount: value }))} />
            <NumberInput label={text.restSets} value={config.restBetweenSetsSeconds} minimum={0} unit={text.seconds} describedBy={error === 'invalid' ? 'config-validation-error' : undefined} onChange={(value) => setConfig((current) => ({ ...current, restBetweenSetsSeconds: value }))} />
            <NumberInput label={text.restAfter} value={config.restAfterSeconds} minimum={0} unit={text.seconds} describedBy={error === 'invalid' ? 'config-validation-error' : undefined} onChange={(value) => setConfig((current) => ({ ...current, restAfterSeconds: value }))} />
          </div>
          <label className="field-label routine-description-label" htmlFor="entry-instructions-es">{text.instructionsEs}</label>
          <textarea id="entry-instructions-es" className="text-input textarea-input" maxLength={1000} value={config.instructions.es} placeholder={text.instructionsPlaceholderEs} onChange={(event) => setConfig((current) => ({ ...current, instructions: { ...current.instructions, es: event.currentTarget.value } }))} />
          <label className="field-label routine-description-label" htmlFor="entry-instructions-en">{text.instructionsEn}</label>
          <textarea id="entry-instructions-en" className="text-input textarea-input" maxLength={1000} value={config.instructions.en} placeholder={text.instructionsPlaceholderEn} onChange={(event) => setConfig((current) => ({ ...current, instructions: { ...current.instructions, en: event.currentTarget.value } }))} />
          <div className="config-panel-actions"><button className="button button-secondary" type="button" onClick={() => { setSelectedExerciseId(null); setEditingEntryId(null); setError(null) }}>{text.close}</button><button className="button button-primary" type="button" onClick={saveConfiguration}>{editingEntryId ? text.update : text.add}</button></div>
        </section>}
      </>}
    </section>
  )
}

function toConfig(entry: RoutineEntry): EntryConfig {
  return {
    workSeconds: entry.workSeconds,
    setCount: entry.setCount,
    restBetweenSetsSeconds: entry.restBetweenSetsSeconds,
    restAfterSeconds: entry.restAfterSeconds,
    instructions: entry.instructions ?? { es: '', en: '' },
  }
}

function toEntry(id: string, exerciseId: string, position: number, config: EntryConfig): RoutineEntry {
  const instructions = { es: config.instructions.es.trim(), en: config.instructions.en.trim() }
  return {
    id,
    exerciseId,
    position,
    workSeconds: config.workSeconds,
    setCount: config.setCount,
    restBetweenSetsSeconds: config.restBetweenSetsSeconds,
    restAfterSeconds: config.restAfterSeconds,
    ...(instructions.es || instructions.en ? { instructions } : {}),
  }
}

function NumberInput({ label, value, minimum, unit, describedBy, onChange }: {
  readonly label: string; readonly value: number; readonly minimum: number; readonly unit: string; readonly describedBy?: string; readonly onChange: (value: number) => void
}) {
  return <label className="number-field"><span>{label}</span><span className="number-input-wrap"><input type="number" min={minimum} required step="1" aria-describedby={describedBy} value={value} onChange={(event) => onChange(event.currentTarget.value === '' ? 0 : Number(event.currentTarget.value))} /><small>{unit}</small></span></label>
}
