import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { canOfferAppUpdate } from '../update-safety'
import type { Locale } from '../locale'
import { AppInstallPrompt } from './AppInstallPrompt'
import { useRoutineDrafts } from '../RoutineDraftProvider'
import { useSettings } from '../SettingsProvider'
import { hasActiveWorkout, useWorkoutSession } from '../../features/workout/WorkoutSessionProvider'

type AppShellProps = {
  locale: Locale
}

const copy = {
  es: {
    skip: 'Saltar al contenido',
    routines: 'Mis rutinas',
    library: 'Biblioteca',
    preferences: 'Preferencias',
    stage: 'Entrenamiento a tu ritmo',
    unsaved: 'Hay cambios de rutina sin guardar. ¿Quieres salir y descartarlos?',
    storageError: 'No se pudo leer el almacenamiento local. Tus datos guardados se conservaron.',
    checkpointError: 'No se pudo guardar o recuperar el punto de sesión. La continuidad tras cerrar la app no está disponible.',
    otherTab: 'Hay un entrenamiento activo en otra pestaña. Volvé a esa pestaña para continuar, o recargá aquí cuando haya terminado.',
    retrySession: 'Reintentar',
    home: 'VivoRank Training — Inicio',
    offlineReady: 'Disponible sin conexión. Los datos del entrenamiento siguen guardados en este dispositivo.',
    offlinePreparing: 'Preparando disponibilidad sin conexión…',
    offlineUnavailable: 'No se pudo preparar el uso sin conexión. La aplicación sigue disponible mientras haya conexión.',
    updateReady: 'Hay una actualización lista.',
    updateDeferred: 'La actualización queda en espera mientras entrenas, editas o ves el resumen.',
    updateAction: 'Actualizar aplicación',
  },
  en: {
    skip: 'Skip to content',
    routines: 'My routines',
    library: 'Exercise library',
    preferences: 'Preferences',
    stage: 'Training at your pace',
    unsaved: 'You have unsaved routine changes. Leave and discard them?',
    storageError: 'Local storage could not be read. Your saved data was preserved.',
    checkpointError: 'The workout checkpoint could not be saved or restored. Session recovery is unavailable after closing the app.',
    otherTab: 'A workout is active in another tab. Return to that tab, or reload here after it ends.',
    retrySession: 'Try again',
    home: 'VivoRank Training — Home',
    offlineReady: 'Available offline. Workout data remains stored on this device.',
    offlinePreparing: 'Preparing offline access…',
    offlineUnavailable: 'Offline use could not be prepared. The app remains available while you have a connection.',
    updateReady: 'An update is ready.',
    updateDeferred: 'The update is waiting while you train, edit, or view the summary.',
    updateAction: 'Update app',
  },
} satisfies Record<Locale, Record<string, string>>

export function AppShell({ locale }: AppShellProps) {
  const text = copy[locale]
  const location = useLocation()
  const previousPath = useRef(location.pathname)
  const { dirtyKeys, otherDirtyKeys, clearAll } = useRoutineDrafts()
  const { storageError } = useSettings()
  const { snapshot, checkpointError, sessionInOtherTab } = useWorkoutSession()
  const activeWorkout = hasActiveWorkout(snapshot) ? snapshot?.session : null
  const hasDirtyDraft = dirtyKeys.size > 0 || otherDirtyKeys.size > 0
  const safeToUpdate = canOfferAppUpdate({
    sessionActive: Boolean(activeWorkout),
    draftDirty: hasDirtyDraft,
    pathname: location.pathname,
  })
  const safeToUpdateRef = useRef(safeToUpdate)
  safeToUpdateRef.current = safeToUpdate
  const waitingReloadRef = useRef(false)
  const [updateReloadPending, setUpdateReloadPending] = useState(false)
  const reloadWhenSafe = useCallback(() => {
    if (safeToUpdateRef.current) {
      window.location.reload()
      return
    }
    waitingReloadRef.current = true
    setUpdateReloadPending(true)
  }, [])
  const [offlineStatus, setOfflineStatus] = useState<'preparing' | 'ready' | 'unavailable'>(
    () => typeof navigator === 'undefined' || !('serviceWorker' in navigator) || !window.isSecureContext
      ? 'unavailable'
      : 'preparing',
  )
  const markOfflineReady = useCallback(() => setOfflineStatus('ready'), [])
  const markOfflineUnavailable = useCallback(() => setOfflineStatus('unavailable'), [])
  const observeRegistration = useCallback((_url: string, registration: ServiceWorkerRegistration | undefined) => {
    if (registration?.active || navigator.serviceWorker.controller) {
      markOfflineReady()
      return
    }
    const installing = registration?.installing
    if (!installing) return
    const checkInstall = () => {
      if (installing.state === 'redundant') markOfflineUnavailable()
    }
    installing.addEventListener('statechange', checkInstall)
    checkInstall()
  }, [markOfflineReady, markOfflineUnavailable])
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    immediate: true,
    onOfflineReady: markOfflineReady,
    onRegisterError: markOfflineUnavailable,
    onNeedReload: reloadWhenSafe,
    onRegisteredSW: observeRegistration,
  })

  useEffect(() => {
    if (previousPath.current === location.pathname) return
    previousPath.current = location.pathname
    document.getElementById('main-content')?.focus()
  }, [location.pathname])

  useEffect(() => {
    if (!safeToUpdate || !waitingReloadRef.current) return
    waitingReloadRef.current = false
    window.location.reload()
  }, [safeToUpdate])

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const markControlled = () => markOfflineReady()
    if (navigator.serviceWorker.controller) markControlled()
    navigator.serviceWorker.addEventListener('controllerchange', markControlled)
    return () => navigator.serviceWorker.removeEventListener('controllerchange', markControlled)
  }, [markOfflineReady])
  const confirmNavigation = (event: MouseEvent<HTMLAnchorElement>) => {
    if (dirtyKeys.size === 0 && otherDirtyKeys.size === 0) return
    if (!window.confirm(text.unsaved)) {
      event.preventDefault()
      return
    }
    clearAll()
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">{text.skip}</a>
      <header className={location.pathname.endsWith('/summary') ? 'site-header site-header-summary' : 'site-header'}>
        <Link className="wordmark" to="/" aria-label={text.home}>
          VivoRank <span>Training</span>
        </Link>
        <nav className="primary-nav" aria-label={locale === 'es' ? 'Navegación principal' : 'Primary navigation'}>
          <NavLink end to="/" onClick={confirmNavigation}>{text.routines}</NavLink>
          <NavLink to="/library" onClick={confirmNavigation}>{text.library}</NavLink>
          <NavLink to="/preferences" onClick={confirmNavigation}>{text.preferences}</NavLink>
          {activeWorkout && <NavLink to={`/workout/${encodeURIComponent(activeWorkout.routine.id)}`}>
            {locale === 'es' ? `Sesión: ${activeWorkout.routine.name.es}` : `Session: ${activeWorkout.routine.name.en}`}
          </NavLink>}
        </nav>
      </header>
      <main id="main-content" className="main-content" tabIndex={-1}>
        {storageError && <p className="storage-banner" role="status">{text.storageError}</p>}
        {checkpointError && <p className="storage-banner warning-notice" role="status">{text.checkpointError}</p>}
        {sessionInOtherTab && <div className="storage-banner warning-notice" role="status">
          <span>{text.otherTab}</span>
          <button className="button button-secondary button-small" type="button" onClick={() => window.location.reload()}>{text.retrySession}</button>
        </div>}
        {offlineStatus === 'ready' && <p className="storage-banner offline-banner" role="status">{text.offlineReady}</p>}
        {offlineStatus === 'preparing' && <p className="storage-banner" role="status">{text.offlinePreparing}</p>}
        {offlineStatus === 'unavailable' && <p className="storage-banner warning-notice" role="status">{text.offlineUnavailable}</p>}
        {(needRefresh || updateReloadPending) && !safeToUpdate && <p className="storage-banner" role="status">{text.updateDeferred}</p>}
        {needRefresh && safeToUpdate && <div className="storage-banner update-banner" role="status">
          <span>{text.updateReady}</span>
          <button className="button button-secondary button-small" type="button" onClick={() => void updateServiceWorker()}>{text.updateAction}</button>
        </div>}
        <AppInstallPrompt locale={locale} suppressed={Boolean(activeWorkout) || location.pathname === '/preferences'} />
        <Outlet />
      </main>
      <footer className="site-footer">
        <span>VivoRank Training</span>
        <span className="footer-stage">{text.stage}</span>
      </footer>
    </div>
  )
}
