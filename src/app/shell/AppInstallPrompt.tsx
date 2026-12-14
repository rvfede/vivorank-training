import { useEffect, useState } from 'react'
import type { Locale } from '../locale'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

type InstallPlatform = 'android' | 'ios' | 'desktop'

const DISMISSED_KEY = 'vivorank-install-prompt-dismissed'

const copy = {
  es: {
    eyebrow: 'TU ENTRENAMIENTO, SIEMPRE A MANO',
    title: 'Lleva VivoRank a tu pantalla de inicio',
    body: 'Accede a tus rutinas desde un icono propio y disfruta una experiencia más cómoda, en pantalla completa.',
    install: 'Instalar aplicación',
    howTo: 'Cómo instalar',
    hideHowTo: 'Ocultar pasos',
    later: 'Ahora no',
    installing: 'Abriendo…',
    instructionsTitle: 'Instálala en unos pasos',
    androidSteps: [
      'Abre el menú del navegador.',
      'Elige «Instalar aplicación» o «Añadir a pantalla de inicio».',
    ],
    iosSteps: [
      'Abre el menú Compartir del navegador.',
      'Elige «Añadir a pantalla de inicio» y confirma.',
    ],
    desktopSteps: [
      'En Chrome o Edge, selecciona el icono de instalación en la barra de direcciones o abre el menú.',
      'Elige «Instalar VivoRank Training».',
    ],
    closeInstructions: 'Pasos de instalación',
  },
  en: {
    eyebrow: 'YOUR TRAINING, ALWAYS CLOSE',
    title: 'Add VivoRank to your home screen',
    body: 'Open your routines from their own icon and enjoy a more focused, full-screen experience.',
    install: 'Install app',
    howTo: 'How to install',
    hideHowTo: 'Hide steps',
    later: 'Not now',
    installing: 'Opening…',
    instructionsTitle: 'Install in a few steps',
    androidSteps: [
      'Open your browser menu.',
      'Choose “Install app” or “Add to Home screen”.',
    ],
    iosSteps: [
      'Open the browser Share menu.',
      'Choose “Add to Home Screen” and confirm.',
    ],
    desktopSteps: [
      'In Chrome or Edge, select the install icon in the address bar or open the browser menu.',
      'Choose “Install VivoRank Training”.',
    ],
    closeInstructions: 'Installation steps',
  },
} satisfies Record<Locale, Record<string, string | readonly string[]>>

export function AppInstallPrompt({ locale, suppressed = false }: { readonly locale: Locale; readonly suppressed?: boolean }) {
  const text = copy[locale]
  const [installed, setInstalled] = useState(isInstalled)
  const [dismissed, setDismissed] = useState(readDismissed)
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null)
  const [showInstructions, setShowInstructions] = useState(false)
  const [installing, setInstalling] = useState(false)
  const platform = getInstallPlatform()

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as InstallPromptEvent)
    }
    const handleAppInstalled = () => {
      setInstalled(true)
      setPromptEvent(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const dismiss = () => {
    setDismissed(true)
    try { window.sessionStorage.setItem(DISMISSED_KEY, 'true') } catch { /* The prompt still dismisses for this render. */ }
  }

  const handlePrimaryAction = async () => {
    if (!promptEvent) {
      setShowInstructions((visible) => !visible)
      return
    }

    setInstalling(true)
    try {
      await promptEvent.prompt()
      const choice = await promptEvent.userChoice
      setPromptEvent(null)
      if (choice.outcome === 'accepted') dismiss()
    } catch {
      setPromptEvent(null)
      setShowInstructions(true)
    } finally {
      setInstalling(false)
    }
  }

  if (installed || dismissed || suppressed) return null

  const steps = platform === 'ios' ? text.iosSteps : platform === 'android' ? text.androidSteps : text.desktopSteps

  return (
    <aside className="install-prompt" aria-labelledby="install-prompt-title">
      <div className="install-prompt-icon" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none">
          <rect x="7" y="3.5" width="18" height="25" rx="4" stroke="currentColor" strokeWidth="1.8" />
          <path d="M13 23.5h6M16 8v9m-3.5-3.5L16 17l3.5-3.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      </div>
      <div className="install-prompt-copy">
        <p className="eyebrow">{text.eyebrow}</p>
        <p className="install-prompt-title" id="install-prompt-title">{text.title}</p>
        <p>{text.body}</p>
        <div className="install-prompt-steps" id="install-prompt-instructions" role="region" aria-label={text.closeInstructions} hidden={!showInstructions}>
          <p className="install-prompt-steps-title">{text.instructionsTitle}</p>
          <ol>{steps.map((step) => <li key={step}>{step}</li>)}</ol>
        </div>
      </div>
      <div className="install-prompt-actions">
        <button
          className="button button-primary button-small"
          type="button"
          onClick={() => void handlePrimaryAction()}
          disabled={installing}
          aria-controls="install-prompt-instructions"
          aria-expanded={showInstructions}
        >
          {installing ? text.installing : promptEvent ? text.install : showInstructions ? text.hideHowTo : text.howTo}
        </button>
        <button className="button button-quiet" type="button" onClick={dismiss}>{text.later}</button>
      </div>
    </aside>
  )
}

function isInstalled(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  return standalone || iosStandalone
}

function readDismissed(): boolean {
  if (typeof window === 'undefined') return false
  try { return window.sessionStorage.getItem(DISMISSED_KEY) === 'true' } catch { return false }
}

function getInstallPlatform(): InstallPlatform {
  if (typeof navigator === 'undefined') return 'desktop'
  const userAgent = navigator.userAgent.toLowerCase()
  const isIOS = /iphone|ipad|ipod/.test(userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (isIOS) return 'ios'
  if (/android/.test(userAgent)) return 'android'
  return 'desktop'
}
