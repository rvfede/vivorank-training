import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Locale } from './locale'
import type { PreferenceKey, PreferenceValues } from '../application/ports/repositories'
import { detectLocale } from './locale'
import { loadPreferences, persistPreference } from './services'

interface SettingsContextValue {
  readonly preferences: PreferenceValues
  readonly storageError: boolean
  save<K extends PreferenceKey>(key: K, value: PreferenceValues[K]): Promise<void>
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export function SettingsProvider({ children }: { readonly children: ReactNode }) {
  const [preferences, setPreferences] = useState<PreferenceValues>(() => ({
    locale: detectLocale(navigator.languages),
    soundEnabled: true,
    tickEnabled: true,
    keepAwake: true,
  }))
  const [storageError, setStorageError] = useState(false)

  useEffect(() => {
    let active = true
    void loadPreferences().then((stored) => {
      if (!active) return
      setPreferences((current) => ({ ...current, ...stored }))
    }).catch(() => {
      if (active) setStorageError(true)
    })
    return () => { active = false }
  }, [])

  const save = useCallback(async <K extends PreferenceKey>(key: K, value: PreferenceValues[K]) => {
    await persistPreference(key, value)
    setPreferences((current) => ({ ...current, [key]: value }))
    setStorageError(false)
  }, [])

  const value = useMemo(() => ({ preferences, storageError, save }), [preferences, storageError, save])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext)
  if (!context) throw new Error('useSettings must be used within SettingsProvider')
  return context
}

export function useLocale(): Locale {
  return useSettings().preferences.locale
}
