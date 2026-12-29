import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

type Gtag = (...args: unknown[]) => void

declare global {
  interface Window {
    dataLayer: IArguments[]
    gtag: Gtag
  }
}

const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim()

function safePagePath(pathname: string): string {
  if (pathname === '/') return '/'
  if (pathname === '/routines/new') return pathname
  if (pathname === '/routines/new/exercises') return pathname
  if (/^\/routines\/[^/]+\/edit\/exercises$/.test(pathname)) return '/routines/:routineId/edit/exercises'
  if (/^\/routines\/[^/]+\/edit$/.test(pathname)) return '/routines/:routineId/edit'
  if (pathname === '/library') return pathname
  if (pathname === '/exercises/new') return pathname
  if (/^\/exercises\/[^/]+\/edit$/.test(pathname)) return '/exercises/:exerciseId/edit'
  if (pathname === '/preferences') return pathname
  if (/^\/workout\/[^/]+\/summary$/.test(pathname)) return '/workout/:routineId/summary'
  if (/^\/workout\/[^/]+$/.test(pathname)) return '/workout/:routineId'
  return '/not-found'
}

function ensureGoogleAnalytics(): boolean {
  if (!measurementId || !/^G-[A-Z0-9]+$/.test(measurementId) || !navigator.onLine) return false

  window.dataLayer ??= []
  window.gtag ??= function () {
    window.dataLayer.push(arguments)
  }

  if (!document.querySelector('script[data-vivorank-google-analytics]')) {
    const script = document.createElement('script')
    script.async = true
    script.dataset.vivorankGoogleAnalytics = 'true'
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`
    document.head.append(script)

    window.gtag('js', new Date())
    window.gtag('config', measurementId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    })
  }

  return true
}

export function AnalyticsPageViews() {
  const location = useLocation()
  const previousPage = useRef<string | null>(null)
  const reportedLocation = useRef('')

  useEffect(() => {
    const pagePath = safePagePath(location.pathname)
    const locationKey = `${location.key}:${pagePath}`

    const track = () => {
      if (!ensureGoogleAnalytics() || reportedLocation.current === locationKey) return

      const pageLocation = new URL(pagePath, window.location.origin).toString()
      const pageReferrer = previousPage.current
        ? new URL(previousPage.current, window.location.origin).toString()
        : getSafeExternalReferrer()

      window.gtag('event', 'page_view', {
        page_path: pagePath,
        page_location: pageLocation,
        page_referrer: pageReferrer,
        page_title: document.title,
      })

      previousPage.current = pagePath
      reportedLocation.current = locationKey
    }

    track()
    window.addEventListener('online', track)
    return () => window.removeEventListener('online', track)
  }, [location.key, location.pathname])

  return null
}

function getSafeExternalReferrer(): string {
  if (!document.referrer) return ''

  try {
    const referrer = new URL(document.referrer)
    if (referrer.origin === window.location.origin) {
      return new URL(safePagePath(referrer.pathname), window.location.origin).toString()
    }
    return referrer.origin
  } catch {
    return ''
  }
}
