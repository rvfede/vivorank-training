import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import type { CatalogExercise, Routine, RoutineEntry } from '../../../domain/model'
import { calculateRoutineDurationSeconds } from '../../../domain/routine'
import { displayExerciseName } from '../../../domain/exercise'
import type { Locale } from '../../../app/locale'
import { useRoutineDrafts } from '../../../app/RoutineDraftProvider'
import { loadExercises, loadRoutine, makeRoutineDraft, saveRoutineDraft } from '../../../app/services'
import { formatDuration } from '../../../shared/format'
import { ExerciseImage } from '../../../shared/components/ExerciseImagePlaceholder'
import { useExerciseImageUrls } from '../../../shared/hooks/useExerciseImageUrls'

type RoutineEditorPageProps = { readonly locale: Locale; readonly mode: 'new' | 'edit' }

export function RoutineEditorPage({ locale, mode }: RoutineEditorPageProps) {
  const { routineId = '' } = useParams()
  const key = mode === 'new' ? 'new' : `edit:${routineId}`
  const navigate = useNavigate()
  const { drafts, originals, setDraft, setOriginal, clearDraft, markDirty } = useRoutineDrafts()
  const draftsRef = useRef(drafts)
  const originalsRef = useRef(originals)
  draftsRef.current = drafts
  originalsRef.current = originals
  const [routine, setRoutine] = useState<Routine | null>(null)
  const [original, setOriginalState] = useState<Routine | null>(null)
  const [catalog, setCatalog] = useState<CatalogExercise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<'load' | 'save' | 'invalid' | null>(null)
  const imageUrls = useExerciseImageUrls(catalog.map((exercise) => exercise.id))
  const selectorPath = mode === 'new'
    ? '/routines/new/exercises'
    : `/routines/${encodeURIComponent(routineId)}/edit/exercises`

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    void (async () => {
      try {
        const [exerciseList, storedRoutine] = await Promise.all([
          loadExercises(),
          mode === 'edit' ? loadRoutine(routineId) : Promise.resolve(undefined),
        ])
        if (!active) return
        setCatalog(exerciseList)
        const initial = draftsRef.current[key] ?? (mode === 'new' ? makeRoutineDraft() : storedRoutine ?? null)
        if (!initial) {
          setError('load')
          return
        }
        const baseline = originalsRef.current[key] ?? storedRoutine ?? initial
        setRoutine(initial)
        setOriginalState(baseline)
        setOriginal(key, baseline)
        setDraft(key, initial)
        markDirty(key, JSON.stringify(initial) !== JSON.stringify(baseline))
      } catch {
        if (active) setError('load')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [key, mode, routineId, setDraft, setOriginal, markDirty])

  const orderedEntries = useMemo(
    () => [...(routine?.entries ?? [])].sort((left, right) => left.position - right.position),
    [routine?.entries],
  )
  let durationSeconds = 0
  try {
    if (routine) durationSeconds = calculateRoutineDurationSeconds({
      ...routine,
      name: { es: routine.name.es.trim() || 'routine', en: routine.name.en.trim() || 'routine' },
    })
  } catch { /* Invalid values remain editable. */ }

  const updateRoutine = (next: Routine) => {
    setRoutine(next)
    setDraft(key, next)
    markDirty(key, original ? JSON.stringify(next) !== JSON.stringify(original) : true)
  }

  const updateDescription = (language: 'es' | 'en', value: string) => {
    if (!routine) return
    updateRoutine({
      ...routine,
      description: {
        es: routine.description?.es ?? '',
        en: routine.description?.en ?? '',
        [language]: value,
      },
    })
  }

  const updateName = (language: 'es' | 'en', value: string) => {
    if (!routine) return
    updateRoutine({ ...routine, name: { ...routine.name, [language]: value } })
  }

  const updateRecommendedDays = (value: string) => {
    if (!routine) return
    const recommendedDaysPerWeek = value === '' ? undefined : Number(value)
    updateRoutine({
      ...routine,
      recommendedDaysPerWeek,
      ...(recommendedDaysPerWeek === undefined ? { restDayBetweenSessions: undefined } : {}),
    })
  }

  const updateEntry = (entryId: string, field: keyof Pick<RoutineEntry, 'workSeconds' | 'setCount' | 'restBetweenSetsSeconds' | 'restAfterSeconds'>, value: number) => {
    if (!routine) return
    updateRoutine({ ...routine, entries: routine.entries.map((entry) => entry.id === entryId ? { ...entry, [field]: value } : entry) })
  }

  const moveEntry = (entryId: string, direction: -1 | 1) => {
    if (!routine) return
    const entries = [...orderedEntries]
    const currentIndex = entries.findIndex((entry) => entry.id === entryId)
    const nextIndex = currentIndex + direction
    if (nextIndex < 0 || nextIndex >= entries.length) return
    ;[entries[currentIndex], entries[nextIndex]] = [entries[nextIndex], entries[currentIndex]]
    updateRoutine({ ...routine, entries: entries.map((entry, position) => ({ ...entry, position })) })
  }

  const removeEntry = (entryId: string) => {
    if (!routine) return
    updateRoutine({
      ...routine,
      entries: orderedEntries.filter((entry) => entry.id !== entryId).map((entry, position) => ({ ...entry, position })),
    })
  }

  const onSave = async () => {
    if (!routine) return
    try {
      await saveRoutineDraft({
        ...routine,
        name: { es: routine.name.es.trim(), en: routine.name.en.trim() },
        referenceUrl: routine.referenceUrl?.trim() || undefined,
        entries: orderedEntries,
      })
      clearDraft(key)
      setError(null)
      navigate('/')
    } catch (cause) {
      setError(cause instanceof Error && cause.name === 'DomainValidationError' ? 'invalid' : 'save')
    }
  }

  const onCancel = () => {
    if (!routine) return
    const dirty = original ? JSON.stringify(routine) !== JSON.stringify(original) : false
    if (dirty && !window.confirm(locale === 'es'
      ? 'Hay cambios sin guardar. ¿Descartar el borrador?'
      : 'There are unsaved changes. Discard this draft?')) return
    clearDraft(key)
    navigate('/')
  }

  const text = locale === 'es'
    ? {
        titleNew: 'Crear rutina', titleEdit: 'Editar rutina', intro: 'Define el nombre y ordena cada incorporación con sus propios tiempos.',
        nameEs: 'Nombre de la rutina en español', nameEn: 'Nombre de la rutina en inglés', namePlaceholderEs: 'Por ejemplo, movilidad de la mañana', namePlaceholderEn: 'Por ejemplo, morning mobility', estimate: 'Duración estimada',
        referenceUrl: 'URL de referencia (opcional)', referenceUrlPlaceholder: 'https://…', referenceUrlHint: 'Puedes enlazar el video de referencia u otra fuente.',
        descriptionEs: 'Descripción en español', descriptionEn: 'Descripción en inglés', descriptionPlaceholderEs: 'Explica el objetivo y la estructura de la rutina.', descriptionPlaceholderEn: 'Describe the goal and structure of the routine.',
        daysPerWeek: 'Días recomendados por semana', restBetweenDays: 'Dejar al menos un día de descanso entre sesiones',
        entries: 'Ejercicios de la rutina', add: 'Agregar ejercicio', empty: 'Todavía no agregaste ejercicios. Puedes guardar la rutina como borrador y completarla después.',
        work: 'Duración de serie', sets: 'Series', restSets: 'Descanso entre series', restAfter: 'Descanso posterior',
        up: 'Subir', down: 'Bajar', configure: 'Configurar', remove: 'Quitar', cancel: 'Cancelar', save: 'Guardar rutina',
        loading: 'Cargando editor…', loadError: 'No se pudo abrir esta rutina desde el almacenamiento local.',
        saveError: 'No se pudo guardar. El borrador sigue disponible para reintentar.', invalid: 'Completa el nombre en ambos idiomas, revisa la URL y los tiempos, y asegúrate de que los días recomendados estén entre 1 y 7.',
        seconds: 's',
      }
    : {
        titleNew: 'Create routine', titleEdit: 'Edit routine', intro: 'Name your routine and arrange entries with their own timing.',
        nameEs: 'Routine name in Spanish', nameEn: 'Routine name in English', namePlaceholderEs: 'For example, movilidad de la mañana', namePlaceholderEn: 'For example, morning mobility', estimate: 'Estimated duration',
        referenceUrl: 'Reference URL (optional)', referenceUrlPlaceholder: 'https://…', referenceUrlHint: 'Link to a reference video or another source.',
        descriptionEs: 'Description in Spanish', descriptionEn: 'Description in English', descriptionPlaceholderEs: 'Describe the goal and structure of the routine in Spanish.', descriptionPlaceholderEn: 'Explain the goal and structure of the routine.',
        daysPerWeek: 'Recommended days per week', restBetweenDays: 'Leave at least one recovery day between sessions',
        entries: 'Routine exercises', add: 'Add exercise', empty: 'You have not added exercises yet. You can save this routine as a draft and finish it later.',
        work: 'Set duration', sets: 'Sets', restSets: 'Rest between sets', restAfter: 'Rest after exercise',
        up: 'Move up', down: 'Move down', configure: 'Configure', remove: 'Remove', cancel: 'Cancel', save: 'Save routine',
        loading: 'Loading editor…', loadError: 'This routine could not be opened from local storage.',
        saveError: 'Could not save. The draft is still available to retry.', invalid: 'Enter the name in both languages, check the URL and timings, and make sure recommended days are between 1 and 7.',
        seconds: 's',
      }

  return (
    <section className="page-content editor-page" aria-labelledby="page-title">
      <div className="page-heading editor-heading">
        <div><p className="eyebrow">{locale === 'es' ? 'EDITOR DE RUTINA' : 'ROUTINE EDITOR'}</p><h1 id="page-title">{mode === 'new' ? text.titleNew : text.titleEdit}</h1><p className="page-description">{text.intro}</p></div>
        {routine && <div className="duration-summary"><span>{text.estimate}</span><strong className="tabular-nums">{formatDuration(durationSeconds)}</strong></div>}
      </div>

      {loading ? <p className="muted" role="status">{text.loading}</p> : !routine ? (
        <div className="inline-error" role="alert">{text.loadError}<Link className="button button-secondary" to="/">{locale === 'es' ? 'Volver a rutinas' : 'Back to routines'}</Link></div>
      ) : <>
        {error && <p className="inline-error" role="alert" id={error === 'invalid' ? 'routine-validation-error' : undefined}>{error === 'load' ? text.loadError : error === 'invalid' ? text.invalid : text.saveError}</p>}
        <div className="editor-form-card">
          <label className="field-label" htmlFor="routine-name-es">{text.nameEs}</label>
          <input id="routine-name-es" className="text-input" autoComplete="off" required aria-describedby={error === 'invalid' ? 'routine-validation-error' : undefined} value={routine.name.es} placeholder={text.namePlaceholderEs} onChange={(event) => updateName('es', event.currentTarget.value)} />
          <label className="field-label routine-description-label" htmlFor="routine-name-en">{text.nameEn}</label>
          <input id="routine-name-en" className="text-input" autoComplete="off" required aria-describedby={error === 'invalid' ? 'routine-validation-error' : undefined} value={routine.name.en} placeholder={text.namePlaceholderEn} onChange={(event) => updateName('en', event.currentTarget.value)} />
          <label className="field-label routine-description-label" htmlFor="routine-reference-url">{text.referenceUrl}</label>
          <input id="routine-reference-url" className="text-input" type="url" inputMode="url" autoComplete="url" value={routine.referenceUrl ?? ''} placeholder={text.referenceUrlPlaceholder} aria-describedby="routine-reference-url-hint" onChange={(event) => updateRoutine({ ...routine, referenceUrl: event.currentTarget.value })} />
          <p className="muted" id="routine-reference-url-hint">{text.referenceUrlHint}</p>
          <label className="field-label routine-description-label" htmlFor="routine-description-es">{text.descriptionEs}</label>
          <textarea id="routine-description-es" className="text-input textarea-input" maxLength={300} value={routine.description?.es ?? ''} placeholder={text.descriptionPlaceholderEs} onChange={(event) => updateDescription('es', event.currentTarget.value)} />
          <label className="field-label routine-description-label" htmlFor="routine-description-en">{text.descriptionEn}</label>
          <textarea id="routine-description-en" className="text-input textarea-input" maxLength={300} value={routine.description?.en ?? ''} placeholder={text.descriptionPlaceholderEn} onChange={(event) => updateDescription('en', event.currentTarget.value)} />
          <div className="routine-recommendation-fields">
            <label className="number-field" htmlFor="routine-days-per-week">
              <span>{text.daysPerWeek}</span>
              <span className="number-input-wrap"><input id="routine-days-per-week" type="number" min={1} max={7} step={1} value={routine.recommendedDaysPerWeek ?? ''} onChange={(event) => updateRecommendedDays(event.currentTarget.value)} /><small>{locale === 'es' ? 'días' : 'days'}</small></span>
            </label>
            {routine.recommendedDaysPerWeek !== undefined && (
              <label className="routine-rest-day-option">
                <input type="checkbox" checked={routine.restDayBetweenSessions ?? false} onChange={(event) => updateRoutine({ ...routine, restDayBetweenSessions: event.currentTarget.checked })} />
                <span>{text.restBetweenDays}</span>
              </label>
            )}
          </div>
        </div>

        <div className="section-heading"><div><p className="eyebrow">{locale === 'es' ? 'SECUENCIA' : 'SEQUENCE'}</p><h2>{text.entries}</h2></div><Link className="button button-secondary" to={selectorPath}>{text.add}</Link></div>
        {orderedEntries.length === 0 ? (
          <div className="empty-inline"><span className="empty-inline-mark" aria-hidden="true">＋</span><p>{text.empty}</p><Link className="button button-secondary" to={selectorPath}>{text.add}</Link></div>
        ) : (
          <ol className="entry-list">
            {orderedEntries.map((entry, index) => {
              const exercise = catalog.find((item) => item.id === entry.exerciseId)
              const name = exercise ? displayExerciseName(exercise, locale) : locale === 'es' ? 'Ejercicio no disponible' : 'Exercise unavailable'
              const instructions = entry.instructions?.[locale].trim() || exercise?.description?.[locale].trim()
              return (
                <li className="entry-card" key={entry.id}>
                  <div className="entry-card-heading">
                    <ExerciseImage label={name} imageUrl={imageUrls[entry.exerciseId]} />
                    <div className="entry-name"><span className="entry-number">{String(index + 1).padStart(2, '0')}</span><h3>{name}</h3></div>
                    <div className="entry-order-actions">
                      <button className="icon-button" type="button" aria-label={`${text.up}: ${name}`} disabled={index === 0} onClick={() => moveEntry(entry.id, -1)}>↑</button>
                      <button className="icon-button" type="button" aria-label={`${text.down}: ${name}`} disabled={index === orderedEntries.length - 1} onClick={() => moveEntry(entry.id, 1)}>↓</button>
                    </div>
                  </div>
                  {instructions && <p className="entry-instructions">{instructions}</p>}
                  <div className="entry-config-grid">
                    <NumberField label={text.work} value={entry.workSeconds} minimum={1} unit={text.seconds} describedBy={error === 'invalid' ? 'routine-validation-error' : undefined} onChange={(value) => updateEntry(entry.id, 'workSeconds', value)} />
                    <NumberField label={text.sets} value={entry.setCount} minimum={1} unit="×" describedBy={error === 'invalid' ? 'routine-validation-error' : undefined} onChange={(value) => updateEntry(entry.id, 'setCount', value)} />
                    <NumberField label={text.restSets} value={entry.restBetweenSetsSeconds} minimum={0} unit={text.seconds} describedBy={error === 'invalid' ? 'routine-validation-error' : undefined} onChange={(value) => updateEntry(entry.id, 'restBetweenSetsSeconds', value)} />
                    <NumberField label={text.restAfter} value={entry.restAfterSeconds} minimum={0} unit={text.seconds} describedBy={error === 'invalid' ? 'routine-validation-error' : undefined} onChange={(value) => updateEntry(entry.id, 'restAfterSeconds', value)} />
                  </div>
                  <div className="entry-card-footer">
                    <Link className="button button-quiet" to={selectorPath} state={{ exerciseId: entry.exerciseId, entryId: entry.id }}>{text.configure}</Link>
                    <button className="button button-danger-quiet" type="button" onClick={() => removeEntry(entry.id)}>{text.remove}</button>
                  </div>
                </li>
              )
            })}
          </ol>
        )}

        <div className="sticky-editor-actions">
          <button className="button button-secondary" type="button" onClick={onCancel}>{text.cancel}</button>
          <button className="button button-primary" type="button" onClick={() => void onSave()}>{text.save}</button>
        </div>
      </>}
    </section>
  )
}

function NumberField({ label, value, minimum, unit, describedBy, onChange }: {
  readonly label: string
  readonly value: number
  readonly minimum: number
  readonly unit: string
  readonly describedBy?: string
  readonly onChange: (value: number) => void
}) {
  return <label className="number-field"><span>{label}</span><span className="number-input-wrap"><input type="number" min={minimum} required step="1" aria-describedby={describedBy} value={value} onChange={(event) => onChange(event.currentTarget.value === '' ? 0 : Number(event.currentTarget.value))} /><small>{unit}</small></span></label>
}
