// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import type { CatalogExercise, Routine } from '../../domain/model'
import { SettingsProvider } from '../../app/SettingsProvider'
import { WorkoutSessionProvider } from './WorkoutSessionProvider'
import { RoutineListPage } from '../routines/pages/RoutineListPage'
import { WorkoutSessionPage } from './pages/WorkoutSessionPage'
import { WorkoutSummaryPage } from './pages/WorkoutSummaryPage'

const services = vi.hoisted(() => ({
  loadRoutine: vi.fn(),
  loadRoutines: vi.fn(),
  loadExercises: vi.fn(),
  loadExerciseImage: vi.fn(),
  loadPreferences: vi.fn(),
  persistPreference: vi.fn(),
}))

vi.mock('../../app/services', () => services)

const routine: Routine = {
  id: 'routine-1',
  name: { es: 'Circuito en casa', en: 'At-home circuit' },
  entries: [{
    id: 'entry-1',
    exerciseId: 'exercise-1',
    position: 0,
    workSeconds: 30,
    setCount: 1,
    restBetweenSetsSeconds: 0,
    restAfterSeconds: 0,
  }],
}
const exercise: CatalogExercise = {
  id: 'exercise-1',
  source: 'custom',
  customNames: { es: 'Sentadilla', en: 'Squat' },
}

function renderWorkoutFlow() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <SettingsProvider>
        <WorkoutSessionProvider>
          <Routes>
            <Route path="/" element={<RoutineListPage locale="es" />} />
            <Route path="/workout/:routineId" element={<WorkoutSessionPage locale="es" />} />
            <Route path="/workout/:routineId/summary" element={<WorkoutSummaryPage locale="es" />} />
          </Routes>
        </WorkoutSessionProvider>
      </SettingsProvider>
    </MemoryRouter>,
  )
}

describe('workout session flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('confirm', vi.fn(() => true))
    services.loadRoutine.mockResolvedValue(routine)
    services.loadRoutines.mockResolvedValue([routine])
    services.loadExercises.mockResolvedValue([exercise])
    services.loadExerciseImage.mockResolvedValue(undefined)
    services.loadPreferences.mockResolvedValue({ locale: 'es', soundEnabled: true, tickEnabled: true, keepAwake: false })
    services.persistPreference.mockResolvedValue(undefined)
  })

  it('shows preparation, omits skipped work in the summary, repeats the snapshot and cancels', async () => {
    renderWorkoutFlow()
    fireEvent.click(await screen.findByRole('button', { name: 'Iniciar rutina' }))

    expect(await screen.findByRole('button', { name: 'Pausar' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Sentadilla' })).toBeTruthy()
    expect(screen.getByText('00:10')).toBeTruthy()
    expect(screen.getByText('Prepárate para comenzar')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Comenzar ahora' }))
    expect(screen.getByText('00:30')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Siguiente fase/ }))

    expect(await screen.findByRole('heading', { name: 'Circuito en casa' })).toBeTruthy()
    expect(screen.getByText('0 / 1')).toBeTruthy()
    expect(screen.getByText('1 serie(s) omitida(s) manualmente.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Repetir rutina' }))
    expect(await screen.findByRole('button', { name: 'Pausar' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }))
    expect(screen.getAllByText('Pausado').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'Reanudar' }))
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar sesión' }))

    expect(window.confirm).toHaveBeenCalledOnce()
    expect(await screen.findByRole('heading', { name: 'Mis rutinas' })).toBeTruthy()
  })
})
