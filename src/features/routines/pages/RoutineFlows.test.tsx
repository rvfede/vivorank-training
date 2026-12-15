// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import type { CatalogExercise, Routine } from '../../../domain/model'
import { RoutineDraftProvider } from '../../../app/RoutineDraftProvider'
import { RoutineEditorPage } from './RoutineEditorPage'
import { ExerciseSelectorPage } from '../../exercises/pages/ExerciseSelectorPage'
import { ExerciseEditorPage } from '../../exercises/pages/ExerciseEditorPage'
import { ExerciseLibraryPage } from '../../exercises/pages/ExerciseLibraryPage'
import { SettingsProvider, useSettings } from '../../../app/SettingsProvider'
import { PreferencesPage } from '../../preferences/pages/PreferencesPage'

const services = vi.hoisted(() => ({
  loadExercises: vi.fn(),
  loadExerciseImage: vi.fn(),
  loadRoutine: vi.fn(),
  loadRoutines: vi.fn(),
  makeRoutineDraft: vi.fn(),
  makeRoutineEntry: vi.fn(),
  saveRoutineDraft: vi.fn(),
  makeCustomExercise: vi.fn(),
  saveCatalogExercise: vi.fn(),
  saveCatalogExerciseImage: vi.fn(),
  removeCatalogExercise: vi.fn(),
  loadPreferences: vi.fn(),
  persistPreference: vi.fn(),
}))

vi.mock('../../../app/services', () => services)

const seed: CatalogExercise = {
  id: 'seed-squat',
  source: 'seed',
  seedNames: { es: 'Sentadilla', en: 'Squat' },
}
let catalog: CatalogExercise[] = [seed]

function renderRoutineFlow(initialEntry = '/routines/new') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <RoutineDraftProvider>
        <Routes>
          <Route path="/routines/new" element={<RoutineEditorPage locale="es" mode="new" />} />
          <Route path="/routines/new/exercises" element={<ExerciseSelectorPage locale="es" routineMode="new" />} />
          <Route path="/exercises/new" element={<ExerciseEditorPage locale="es" mode="new" />} />
          <Route path="/library" element={<ExerciseLibraryPage locale="es" />} />
        </Routes>
      </RoutineDraftProvider>
    </MemoryRouter>,
  )
}

function PreferencesScreen() {
  const { preferences } = useSettings()
  return <PreferencesPage locale={preferences.locale} />
}

describe('routine management flows', () => {
  beforeEach(() => {
    cleanup()
    vi.clearAllMocks()
    vi.stubGlobal('confirm', vi.fn(() => true))
    catalog = [seed]
    services.loadExercises.mockImplementation(async () => [...catalog])
    services.loadExerciseImage.mockResolvedValue(undefined)
    services.loadRoutine.mockResolvedValue(undefined)
    services.loadRoutines.mockResolvedValue([])
    services.makeRoutineDraft.mockReturnValue({ id: 'routine-new', name: { es: '', en: '' }, entries: [] })
    services.makeRoutineEntry.mockImplementation((exerciseId: string, position: number, config: object) => ({
      id: 'entry-new', exerciseId, position, ...config,
    }))
    services.saveRoutineDraft.mockResolvedValue(undefined)
    services.makeCustomExercise.mockImplementation(async (names: { es: string; en: string }) => {
      const exercise: CatalogExercise = { id: 'exercise-custom', source: 'custom', customNames: names }
      catalog.push(exercise)
      return exercise
    })
    services.saveCatalogExercise.mockResolvedValue(undefined)
    services.saveCatalogExerciseImage.mockResolvedValue('image-1')
    services.removeCatalogExercise.mockResolvedValue({ deleted: false, referencingRoutineIds: ['routine-used'] })
    services.loadPreferences.mockResolvedValue({ locale: 'es', soundEnabled: true, tickEnabled: true, keepAwake: true })
    services.persistPreference.mockResolvedValue(undefined)
  })

  it('keeps the routine draft in memory while creating an exercise, then adds its configured entry', async () => {
    renderRoutineFlow()

    fireEvent.change(await screen.findByLabelText('Nombre de la rutina en español'), { target: { value: 'Circuito personal' } })
    fireEvent.change(screen.getByLabelText('Nombre de la rutina en inglés'), { target: { value: 'Personal circuit' } })
    fireEvent.click(screen.getAllByRole('link', { name: 'Agregar ejercicio' })[0]!)
    fireEvent.click(await screen.findByRole('link', { name: 'Crear ejercicio' }))
    fireEvent.change(await screen.findByLabelText('Nombre del ejercicio en español'), { target: { value: 'Mi ejercicio' } })
    fireEvent.change(screen.getByLabelText('Nombre del ejercicio en inglés'), { target: { value: 'My exercise' } })
    fireEvent.click(screen.getByLabelText('Fuerza'))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar ejercicio' }))

    expect((await screen.findAllByRole('heading', { name: 'Mi ejercicio' })).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'Agregar a la rutina' }))
    expect(await screen.findByText('Mi ejercicio')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar rutina' }))

    await waitFor(() => expect(services.saveRoutineDraft).toHaveBeenCalledTimes(1))
    const saved = services.saveRoutineDraft.mock.calls[0]?.[0] as Routine
    expect(saved.name).toEqual({ es: 'Circuito personal', en: 'Personal circuit' })
    expect(saved.entries).toHaveLength(1)
    expect(saved.entries[0]).toMatchObject({ exerciseId: 'exercise-custom', workSeconds: 30, setCount: 3, restBetweenSetsSeconds: 15, restAfterSeconds: 45 })
  })

  it('asks before discarding an edited routine and keeps it open when cancelled', async () => {
    renderRoutineFlow()
    fireEvent.change(await screen.findByLabelText('Nombre de la rutina en español'), { target: { value: 'Borrador' } })
    vi.mocked(window.confirm).mockReturnValue(false)
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(window.confirm).toHaveBeenCalledOnce()
    expect(screen.getByLabelText('Nombre de la rutina en español')).toBeTruthy()
    expect(services.saveRoutineDraft).not.toHaveBeenCalled()
  })

  it('explains which routine prevents deleting a referenced exercise', async () => {
    services.loadRoutines.mockResolvedValue([{ id: 'routine-used', name: { es: 'Fuerza en casa', en: 'Home strength' }, entries: [] }])
    renderRoutineFlow('/library')
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText('Fuerza en casa')).toBeTruthy()
    expect(services.removeCatalogExercise).toHaveBeenCalledWith('seed-squat')
    expect(window.confirm).toHaveBeenCalledOnce()
  })

  it('keeps the exercise editor open and reports image quota failures for retry', async () => {
    services.saveCatalogExerciseImage.mockRejectedValueOnce(
      new DOMException('Quota exceeded', 'QuotaExceededError'),
    )
    renderRoutineFlow('/exercises/new')

    fireEvent.change(await screen.findByLabelText('Nombre del ejercicio en español'), {
      target: { value: 'Imagen local' },
    })
    fireEvent.change(screen.getByLabelText('Nombre del ejercicio en inglés'), {
      target: { value: 'Local image' },
    })
    fireEvent.click(screen.getByLabelText('Fuerza'))
    const image = new File(
      [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
      'pixel.png',
      { type: 'image/png' },
    )
    fireEvent.change(screen.getByLabelText('Elegir imagen'), { target: { files: [image] } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar ejercicio' }))

    expect((await screen.findByRole('alert')).textContent).toContain(
      'El formulario sigue abierto para reintentar.',
    )
    expect((screen.getByLabelText('Nombre del ejercicio en español') as HTMLInputElement).value).toBe('Imagen local')
    expect(services.makeCustomExercise).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Guardar ejercicio' }))

    await waitFor(() => expect(services.saveCatalogExerciseImage).toHaveBeenCalledTimes(2))
    expect(await screen.findByRole('heading', { name: 'Biblioteca de ejercicios' })).toBeTruthy()
    expect(services.makeCustomExercise).toHaveBeenCalledTimes(1)
  })

  it('persists the language choice and updates the preference screen', async () => {
    render(<SettingsProvider><PreferencesScreen /></SettingsProvider>)
    fireEvent.change(await screen.findByLabelText('Idioma'), { target: { value: 'en' } })

    await waitFor(() => expect(services.persistPreference).toHaveBeenCalledWith('locale', 'en'))
    expect(await screen.findByRole('heading', { name: 'Preferences' })).toBeTruthy()
  })
})
