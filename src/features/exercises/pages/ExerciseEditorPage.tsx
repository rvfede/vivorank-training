import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import type { CatalogExercise, ExerciseObjective, LocalizedExerciseDescription, LocalizedExerciseNames } from '../../../domain/model'
import { exerciseObjectiveLabel, exerciseObjectives } from '../../../domain/exercise-objectives'
import type { Locale } from '../../../app/locale'
import { useRoutineDrafts } from '../../../app/RoutineDraftProvider'
import {
  loadExercise,
  loadExerciseImage,
  loadRoutines,
  makeCustomExercise,
  removeCatalogExerciseImage,
  saveCatalogExercise,
  saveCatalogExerciseImage,
} from '../../../app/services'
import { ExerciseImage } from '../../../shared/components/ExerciseImagePlaceholder'
import { exerciseIllustrations } from '../../../content/exercise-illustrations'

type ExerciseEditorPageProps = { readonly locale: Locale; readonly mode: 'new' | 'edit' }
type RouteState = { readonly returnTo?: string }

export function ExerciseEditorPage({ locale, mode }: ExerciseEditorPageProps) {
  const { exerciseId = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { markOtherDirty } = useRoutineDrafts()
  const routeState = (location.state ?? {}) as RouteState
  const returnTo = routeState.returnTo
  const [exercise, setExercise] = useState<CatalogExercise | null>(null)
  const [names, setNames] = useState<LocalizedExerciseNames>({ es: '', en: '' })
  const [savedNames, setSavedNames] = useState<LocalizedExerciseNames>({ es: '', en: '' })
  const [description, setDescription] = useState<LocalizedExerciseDescription>({ es: '', en: '' })
  const [savedDescription, setSavedDescription] = useState<LocalizedExerciseDescription>({ es: '', en: '' })
  const [objectives, setObjectives] = useState<ExerciseObjective[]>([])
  const [savedObjectives, setSavedObjectives] = useState<ExerciseObjective[]>([])
  const [imageUrl, setImageUrl] = useState<string | undefined>()
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [hasSavedImage, setHasSavedImage] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<'load' | 'name' | 'storage' | 'image' | 'objectives' | null>(null)

  useEffect(() => {
    let active = true
    let objectUrl: string | undefined
    void (async () => {
      try {
        const current = mode === 'edit' ? await loadExercise(exerciseId) : undefined
        if (mode === 'edit' && !current) throw new Error('Exercise not found')
        if (!active) return
        const savedRoutines = current && current.description === undefined ? await loadRoutines().catch(() => []) : []
        if (!active) return
        const routineDescriptions = savedRoutines.flatMap((routine) =>
          routine.entries
            .filter((entry) => entry.exerciseId === current?.id && entry.instructions !== undefined)
            .map((entry) => entry.instructions!),
        )
        setExercise(current ?? null)
        const initialNames = current
          ? current.source === 'seed' ? current.customNames ?? current.seedNames : current.customNames
          : { es: '', en: '' }
        const initialDescription = current?.description ?? {
          es: routineDescriptions.find((item) => item.es.trim())?.es ?? '',
          en: routineDescriptions.find((item) => item.en.trim())?.en ?? '',
        }
        setNames(initialNames)
        setSavedNames(initialNames)
        setDescription(initialDescription)
        setSavedDescription(initialDescription)
        const initialObjectives = [...(current?.objectives ?? [])]
        setObjectives(initialObjectives)
        setSavedObjectives(initialObjectives)
        setImageUrl(current ? exerciseIllustrations[current.id] : undefined)
        setHasSavedImage(false)
        if (current) {
          const image = await loadExerciseImage(current.id)
          if (!active) return
          if (image && typeof URL.createObjectURL === 'function') {
            objectUrl = URL.createObjectURL(image.blob)
            setImageUrl(objectUrl)
            setHasSavedImage(true)
          }
        }
      } catch {
        if (active) setError('load')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [exerciseId, mode])

  const [selectedFileUrl, setSelectedFileUrl] = useState<string | undefined>()
  useEffect(() => {
    if (!imageFile || typeof URL.createObjectURL !== 'function') {
      setSelectedFileUrl(undefined)
      return
    }
    const objectUrl = URL.createObjectURL(imageFile)
    setSelectedFileUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [imageFile])

  const dirty = imageFile !== null || removeImage || JSON.stringify(names) !== JSON.stringify(savedNames) || JSON.stringify(description) !== JSON.stringify(savedDescription) || JSON.stringify(objectives) !== JSON.stringify(savedObjectives)
  const previewUrl = removeImage ? undefined : selectedFileUrl ?? imageUrl

  useEffect(() => {
    markOtherDirty('exercise-editor', dirty)
    return () => markOtherDirty('exercise-editor', false)
  }, [dirty, markOtherDirty])

  const onSelectImage = (file: File | undefined) => {
    setImageFile(file ?? null)
    if (file) setRemoveImage(false)
    setError(null)
  }

  const onSave = async () => {
    const cleanNames = { es: names.es.trim(), en: names.en.trim() }
    if (!cleanNames.es || !cleanNames.en) {
      setError('name')
      return
    }
    if (objectives.length === 0) {
      setError('objectives')
      return
    }
    try {
      const cleanDescription = { es: description.es.trim(), en: description.en.trim() }
      const descriptionForSave = cleanDescription
      let nextExercise: CatalogExercise
      if (mode === 'new') {
        if (!exercise) {
          nextExercise = await makeCustomExercise(cleanNames, descriptionForSave, objectives)
          setExercise(nextExercise)
        } else {
          nextExercise = { ...exercise, customNames: cleanNames, description: descriptionForSave, objectives }
          if (JSON.stringify(nextExercise) !== JSON.stringify(exercise)) await saveCatalogExercise(nextExercise)
        }
      } else {
        if (!exercise) return
        const matchesSeedNames = exercise.source === 'seed' &&
          cleanNames.es === exercise.seedNames.es && cleanNames.en === exercise.seedNames.en
        const renamedExercise = exercise.source === 'seed'
          ? { ...exercise, customNames: matchesSeedNames ? undefined : cleanNames }
          : { ...exercise, customNames: cleanNames }
        nextExercise = { ...renamedExercise, description: descriptionForSave, objectives }
        await saveCatalogExercise(nextExercise)
      }

      if (imageFile) await saveCatalogExerciseImage(nextExercise.id, imageFile)
      else if (removeImage && hasSavedImage) await removeCatalogExerciseImage(nextExercise.id)

      setExercise(nextExercise)
      setNames(cleanNames)
      setSavedNames(cleanNames)
      setDescription(cleanDescription)
      setSavedDescription(cleanDescription)
      setSavedObjectives(objectives)
      setImageFile(null)
      setRemoveImage(false)
      setError(null)

      if (returnTo) navigate(returnTo, { state: { exerciseId: nextExercise.id } })
      else navigate('/library')
    } catch (cause) {
      setError(cause instanceof Error && cause.name === 'ImageValidationError' ? 'image' : 'storage')
    }
  }

  const onCancel = () => {
    if (dirty && !window.confirm(locale === 'es'
      ? 'Hay cambios sin guardar. ¿Descartar el ejercicio?'
      : 'There are unsaved changes. Discard this exercise?')) return
    navigate(returnTo ?? '/library')
  }

  const text = locale === 'es'
    ? {
        titleNew: 'Nuevo ejercicio', titleEdit: 'Editar ejercicio', intro: 'Dale un nombre en español y en inglés. Puedes añadir una imagen propia o usar la ilustración predeterminada si está disponible.',
        nameEs: 'Nombre del ejercicio en español', nameEn: 'Nombre del ejercicio en inglés', placeholderEs: 'Escribe el nombre en español', placeholderEn: 'Escribe el nombre en inglés', descriptionEs: 'Descripción en español', descriptionEn: 'Description in English', descriptionPlaceholderEs: 'Describe cómo realizarlo y qué tener en cuenta.', descriptionPlaceholderEn: 'Describe how to perform it and any key cues.', image: 'Imagen opcional', choose: 'Elegir imagen',
        replace: 'Cambiar imagen', remove: 'Quitar imagen', formats: 'JPEG, PNG o WebP · máximo 10 MiB',
        cancel: 'Cancelar', save: 'Guardar ejercicio', loading: 'Cargando ejercicio…',
        loadError: 'No se pudo abrir el ejercicio desde el almacenamiento local.', nameError: 'Completa el nombre en español y en inglés.',
        storageError: 'No se pudieron guardar todos los cambios. El formulario sigue abierto para reintentar.', imageError: 'La imagen debe ser JPEG, PNG o WebP válida y no superar 10 MiB.',
        placeholderTitle: 'Sin imagen',
      }
    : {
        titleNew: 'New exercise', titleEdit: 'Edit exercise', intro: 'Enter a name in Spanish and English. Add your own image or use a default illustration if available.',
        nameEs: 'Exercise name in Spanish', nameEn: 'Exercise name in English', placeholderEs: 'Enter the Spanish name', placeholderEn: 'Enter the English name', descriptionEs: 'Description in Spanish', descriptionEn: 'Description in English', descriptionPlaceholderEs: 'Describe cómo realizarlo y qué tener en cuenta.', descriptionPlaceholderEn: 'Describe how to perform it and any key cues.', image: 'Optional image', choose: 'Choose image',
        replace: 'Change image', remove: 'Remove image', formats: 'JPEG, PNG, or WebP · up to 10 MiB',
        cancel: 'Cancel', save: 'Save exercise', loading: 'Loading exercise…',
        loadError: 'This exercise could not be opened from local storage.', nameError: 'Enter the name in Spanish and English.',
        storageError: 'Not all changes could be saved. This form remains open so you can retry.', imageError: 'The image must be a valid JPEG, PNG, or WebP file no larger than 10 MiB.',
        placeholderTitle: 'No image',
      }

  return (
    <section className="page-content exercise-editor-page" aria-labelledby="page-title">
      <div className="page-heading"><p className="eyebrow">{locale === 'es' ? 'BIBLIOTECA PERSONAL' : 'PERSONAL LIBRARY'}</p><h1 id="page-title">{mode === 'new' ? text.titleNew : text.titleEdit}</h1><p className="page-description">{text.intro}</p></div>
      {loading ? <p className="muted" role="status">{text.loading}</p> : error === 'load' ? <div className="inline-error" role="alert">{text.loadError}<Link className="button button-secondary" to={returnTo ?? '/library'}>{locale === 'es' ? 'Volver' : 'Go back'}</Link></div> : <>
        {error && error !== 'objectives' && <p className="inline-error" role="alert" id={error === 'name' ? 'exercise-name-error' : error === 'image' ? 'exercise-image-error' : undefined}>{error === 'name' ? text.nameError : error === 'image' ? text.imageError : text.storageError}</p>}
        <div className="exercise-edit-layout">
          <div className="exercise-image-editor"><ExerciseImage label={names[locale].trim() || text.placeholderTitle} imageUrl={previewUrl} /></div>
          <div className="exercise-form-card">
            <label className="field-label" htmlFor="exercise-name-es">{text.nameEs}</label>
            <input id="exercise-name-es" className="text-input" autoComplete="off" required aria-invalid={error === 'name'} aria-describedby={error === 'name' ? 'exercise-name-error' : undefined} value={names.es} placeholder={text.placeholderEs} onChange={(event) => { setNames((current) => ({ ...current, es: event.currentTarget.value })); setError(null) }} />
            <label className="field-label exercise-description-label" htmlFor="exercise-name-en">{text.nameEn}</label>
            <input id="exercise-name-en" className="text-input" autoComplete="off" required aria-invalid={error === 'name'} aria-describedby={error === 'name' ? 'exercise-name-error' : undefined} value={names.en} placeholder={text.placeholderEn} onChange={(event) => { setNames((current) => ({ ...current, en: event.currentTarget.value })); setError(null) }} />
            <label className="field-label exercise-description-label" htmlFor="exercise-description-es">{text.descriptionEs}</label>
            <textarea id="exercise-description-es" className="text-input textarea-input" maxLength={1000} value={description.es} placeholder={text.descriptionPlaceholderEs} onChange={(event) => { setDescription((current) => ({ ...current, es: event.currentTarget.value })); setError(null) }} />
            <label className="field-label exercise-description-label" htmlFor="exercise-description-en">{text.descriptionEn}</label>
            <textarea id="exercise-description-en" className="text-input textarea-input" maxLength={1000} value={description.en} placeholder={text.descriptionPlaceholderEn} onChange={(event) => { setDescription((current) => ({ ...current, en: event.currentTarget.value })); setError(null) }} />
            <fieldset className="objective-fieldset" aria-invalid={error === 'objectives'} aria-describedby={error === 'objectives' ? 'exercise-objectives-error' : undefined}>
              <legend>{locale === 'es' ? 'Objetivos de entrenamiento' : 'Training objectives'}</legend>
              <p className="muted">{locale === 'es' ? 'Elige al menos uno; puedes seleccionar varios.' : 'Choose at least one; you can select more than one.'}</p>
              {error === 'objectives' && <p className="field-error" id="exercise-objectives-error" role="alert">{locale === 'es' ? 'Selecciona al menos un objetivo.' : 'Select at least one objective.'}</p>}
              <div className="objective-options">
                {exerciseObjectives.map((objective) => <label className="objective-option" key={objective}>
                  <input type="checkbox" checked={objectives.includes(objective)} onChange={() => { setObjectives((current) => current.includes(objective) ? current.filter((item) => item !== objective) : [...current, objective]); setError(null) }} />
                  <span>{exerciseObjectiveLabel(objective, locale)}</span>
                </label>)}
              </div>
            </fieldset>
            <fieldset className="image-fieldset" aria-invalid={error === 'image'} aria-describedby={error === 'image' ? 'exercise-image-error' : undefined}><legend>{text.image}</legend><p className="muted">{text.formats}</p>
              <label className="button button-secondary file-button">{hasSavedImage || imageFile ? text.replace : text.choose}<input type="file" accept="image/jpeg,image/png,image/webp" aria-describedby={error === 'image' ? 'exercise-image-error' : undefined} onChange={(event) => onSelectImage(event.currentTarget.files?.[0])} /></label>
              {(hasSavedImage || imageFile) && <button className="button button-danger-quiet" type="button" onClick={() => { setImageFile(null); setRemoveImage(true); setError(null) }}>{text.remove}</button>}
            </fieldset>
            <div className="form-actions"><button className="button button-secondary" type="button" onClick={onCancel}>{text.cancel}</button><button className="button button-primary" type="button" onClick={() => void onSave()}>{text.save}</button></div>
          </div>
        </div>
      </>}
    </section>
  )
}
