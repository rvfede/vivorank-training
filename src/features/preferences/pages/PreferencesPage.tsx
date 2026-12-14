import { useState } from 'react'
import type { Locale } from '../../../app/locale'
import { useSettings } from '../../../app/SettingsProvider'
import type { PreferenceKey, PreferenceValues } from '../../../application/ports/repositories'

export function PreferencesPage({ locale }: { readonly locale: Locale }) {
  const { preferences, save } = useSettings()
  const [error, setError] = useState(false)
  const [savingKey, setSavingKey] = useState<PreferenceKey | null>(null)

  const update = async <K extends PreferenceKey>(key: K, value: PreferenceValues[K]) => {
    setSavingKey(key)
    setError(false)
    try { await save(key, value) }
    catch { setError(true) }
    finally { setSavingKey(null) }
  }

  const text = locale === 'es'
    ? {
        eyebrow: 'VIVORANK TRAINING', title: 'Preferencias', intro: 'Ajusta la experiencia para tus entrenamientos. Las elecciones se guardan en este dispositivo.',
        language: 'Idioma', languageHelp: 'El nombre de los ejercicios iniciales sigue este idioma. Tus nombres propios se mantienen iguales.',
        sound: 'Señales de audio', soundHelp: 'Tonos breves al comenzar y terminar una serie o durante las transiciones.',
        tick: 'Tick durante el ejercicio', tickHelp: 'Una señal breve cada segundo de trabajo. No se reproduce durante los descansos.',
        awake: 'Mantener pantalla encendida', awakeHelp: 'Solicita esta capacidad mientras entrenas si el navegador la permite.',
        localTitle: 'Almacenamiento local', local: 'Las rutinas, ejercicios, imágenes y preferencias se guardan en este navegador. Borrar los datos del sitio o cambiar de dispositivo puede eliminarlos.',
        limited: 'El audio y la pantalla despierta dependen del navegador. Si el audio o el bloqueo no están disponibles, el entrenamiento visual continúa. Al bloquear la pantalla o dejar la app en segundo plano, el temporizador puede suspenderse; al volver se ajusta el tiempo, sin garantía de audio continuo.',
        installTitle: 'Instalar en este dispositivo', androidTitle: 'Android', android: 'En el menú del navegador, elige «Instalar aplicación» o «Añadir a pantalla de inicio». El nombre depende del navegador.',
        iosTitle: 'iPhone o iPad', ios: 'En Safari, abre Compartir y elige «Añadir a pantalla de inicio».',
        desktopTitle: 'Ordenador', desktop: 'En Chrome o Edge, selecciona el icono Instalar de la barra de direcciones o elige «Instalar VivoRank Training» en el menú.',
        saveError: 'No se pudo guardar la preferencia. El valor anterior sigue vigente.', saving: 'Guardando…', spanish: 'Español', english: 'English',
      }
    : {
        eyebrow: 'VIVORANK TRAINING', title: 'Preferences', intro: 'Adjust the experience for your workouts. Choices are saved on this device.',
        language: 'Language', languageHelp: 'Starting exercise names follow this language. Your own names stay unchanged.',
        sound: 'Audio cues', soundHelp: 'Short tones when a set starts or ends and during transitions.',
        tick: 'Tick during exercise', tickHelp: 'A brief cue each work second. No ticks play during rest.',
        awake: 'Keep screen awake', awakeHelp: 'Requests this capability during a workout when the browser allows it.',
        localTitle: 'Local storage', local: 'Routines, exercises, images, and preferences are stored in this browser. Clearing site data or changing devices may remove them.',
        limited: 'Audio and screen wake depend on browser support. The visual workout continues if sound or screen wake is unavailable. When the screen is locked or the app is in the background, the timer may be suspended; the time is reconciled on return, with no guarantee of continuous audio.',
        installTitle: 'Install on this device', androidTitle: 'Android', android: 'Open the browser menu and choose “Install app” or “Add to Home screen”. The wording depends on the browser.',
        iosTitle: 'iPhone or iPad', ios: 'In Safari, open Share and choose “Add to Home Screen”.',
        desktopTitle: 'Desktop', desktop: 'In Chrome or Edge, select the install icon in the address bar or choose “Install VivoRank Training” from the menu.',
        saveError: 'The preference could not be saved. The previous value is still active.', saving: 'Saving…', spanish: 'Español', english: 'English',
      }

  return (
    <section className="page-content preferences-page" aria-labelledby="page-title">
      <div className="page-heading"><p className="eyebrow">{text.eyebrow}</p><h1 id="page-title">{text.title}</h1><p className="page-description">{text.intro}</p></div>
      {error && <p className="inline-error" role="alert">{text.saveError}</p>}
      <div className="preference-list">
        <section className="preference-card">
          <div><h2>{text.language}</h2><p>{text.languageHelp}</p></div>
          <label className="select-wrap"><span className="visually-hidden">{text.language}</span><select value={preferences.locale} disabled={savingKey === 'locale'} onChange={(event) => void update('locale', event.currentTarget.value as Locale)}><option value="es">{text.spanish}</option><option value="en">{text.english}</option></select></label>
        </section>
        <PreferenceToggle locale={locale} title={text.sound} description={text.soundHelp} checked={preferences.soundEnabled} disabled={savingKey === 'soundEnabled'} onChange={(checked) => void update('soundEnabled', checked)} />
        <PreferenceToggle locale={locale} title={text.tick} description={text.tickHelp} checked={preferences.tickEnabled} disabled={savingKey === 'tickEnabled'} onChange={(checked) => void update('tickEnabled', checked)} />
        <PreferenceToggle locale={locale} title={text.awake} description={text.awakeHelp} checked={preferences.keepAwake} disabled={savingKey === 'keepAwake'} onChange={(checked) => void update('keepAwake', checked)} />
      </div>
      <aside className="storage-info"><p className="eyebrow">{text.localTitle}</p><p>{text.local}</p><p className="muted">{text.limited}</p></aside>
      <aside className="storage-info install-info" aria-labelledby="install-instructions-title">
        <p className="eyebrow" id="install-instructions-title">{text.installTitle}</p>
        <div className="install-instructions">
          <section><h2>{text.androidTitle}</h2><p>{text.android}</p></section>
          <section><h2>{text.iosTitle}</h2><p>{text.ios}</p></section>
          <section><h2>{text.desktopTitle}</h2><p>{text.desktop}</p></section>
        </div>
      </aside>
      {savingKey && <p className="visually-hidden" role="status">{text.saving}</p>}
    </section>
  )
}

function PreferenceToggle({ locale, title, description, checked, disabled, onChange }: {
  readonly locale: Locale; readonly title: string; readonly description: string; readonly checked: boolean; readonly disabled: boolean; readonly onChange: (checked: boolean) => void
}) {
  const id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return <label className="preference-card toggle-card" htmlFor={id}>
    <span className="preference-copy"><span className="preference-title">{title}</span><span className="preference-description">{description}</span></span>
    <span className="switch-wrap"><input id={id} type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(event) => onChange(event.currentTarget.checked)} /><span className="switch-track" aria-hidden="true" /></span>
    <span className="visually-hidden">{checked ? (locale === 'es' ? 'Activado' : 'On') : (locale === 'es' ? 'Desactivado' : 'Off')}</span>
  </label>
}
