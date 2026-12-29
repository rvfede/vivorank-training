import { useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { AppShell } from './shell/AppShell'
import { SettingsProvider, useSettings } from './SettingsProvider'
import { RoutineDraftProvider } from './RoutineDraftProvider'
import { RoutineListPage } from '../features/routines/pages/RoutineListPage'
import { RoutineEditorPage } from '../features/routines/pages/RoutineEditorPage'
import { ExerciseLibraryPage } from '../features/exercises/pages/ExerciseLibraryPage'
import { ExerciseEditorPage } from '../features/exercises/pages/ExerciseEditorPage'
import { ExerciseSelectorPage } from '../features/exercises/pages/ExerciseSelectorPage'
import { PreferencesPage } from '../features/preferences/pages/PreferencesPage'
import { WorkoutSessionPage } from '../features/workout/pages/WorkoutSessionPage'
import { WorkoutSummaryPage } from '../features/workout/pages/WorkoutSummaryPage'
import { WorkoutSessionProvider } from '../features/workout/WorkoutSessionProvider'
import { NotFoundPage } from '../shared/components/NotFoundPage'
import { AnalyticsPageViews } from './analytics'

function AppRoutes() {
  const { preferences } = useSettings()
  const locale = preferences.locale

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = locale === 'es' ? 'VivoRank Training — Entrenamiento' : 'VivoRank Training — Workout'
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (description) {
      description.content = locale === 'es'
        ? 'Entrenamiento local con rutinas y temporizador.'
        : 'Local workouts with routines and timers.'
    }
  }, [locale])

  return (
    <>
      <AnalyticsPageViews />
      <Routes>
        <Route element={<AppShell locale={locale} />}>
          <Route index element={<RoutineListPage locale={locale} />} />
          <Route path="routines/new" element={<RoutineEditorPage locale={locale} mode="new" />} />
          <Route path="routines/new/exercises" element={<ExerciseSelectorPage locale={locale} routineMode="new" />} />
          <Route path="routines/:routineId/edit" element={<RoutineEditorPage locale={locale} mode="edit" />} />
          <Route path="routines/:routineId/edit/exercises" element={<ExerciseSelectorPage locale={locale} routineMode="edit" />} />
          <Route path="library" element={<ExerciseLibraryPage locale={locale} />} />
          <Route path="exercises/new" element={<ExerciseEditorPage locale={locale} mode="new" />} />
          <Route path="exercises/:exerciseId/edit" element={<ExerciseEditorPage locale={locale} mode="edit" />} />
          <Route path="preferences" element={<PreferencesPage locale={locale} />} />
          <Route path="workout/:routineId" element={<WorkoutSessionPage locale={locale} />} />
          <Route path="workout/:routineId/summary" element={<WorkoutSummaryPage locale={locale} />} />
          <Route path="*" element={<NotFoundPage locale={locale} />} />
        </Route>
      </Routes>
    </>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <WorkoutSessionProvider>
          <RoutineDraftProvider>
            <AppRoutes />
          </RoutineDraftProvider>
        </WorkoutSessionProvider>
      </SettingsProvider>
    </BrowserRouter>
  )
}
