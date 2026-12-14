import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Routine } from '../domain/model'

interface DraftContextValue {
  readonly drafts: Readonly<Record<string, Routine>>
  readonly originals: Readonly<Record<string, Routine>>
  readonly dirtyKeys: ReadonlySet<string>
  readonly otherDirtyKeys: ReadonlySet<string>
  setDraft(key: string, draft: Routine): void
  setOriginal(key: string, routine: Routine): void
  clearDraft(key: string): void
  markDirty(key: string, dirty: boolean): void
  markOtherDirty(key: string, dirty: boolean): void
  clearAll(): void
}

const DraftContext = createContext<DraftContextValue | null>(null)

export function RoutineDraftProvider({ children }: { readonly children: ReactNode }) {
  const [drafts, setDrafts] = useState<Record<string, Routine>>({})
  const [originals, setOriginals] = useState<Record<string, Routine>>({})
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(() => new Set())
  const [otherDirtyKeys, setOtherDirtyKeys] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    if (dirtyKeys.size === 0 && otherDirtyKeys.size === 0) return
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirtyKeys, otherDirtyKeys])

  const setDraft = useCallback((key: string, draft: Routine) => {
    setDrafts((current) => ({ ...current, [key]: draft }))
  }, [])

  const setOriginal = useCallback((key: string, routine: Routine) => {
    setOriginals((current) => ({ ...current, [key]: routine }))
  }, [])

  const clearDraft = useCallback((key: string) => {
    setDrafts((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
    setOriginals((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
    setDirtyKeys((current) => {
      const next = new Set(current)
      next.delete(key)
      return next
    })
  }, [])

  const markDirty = useCallback((key: string, dirty: boolean) => {
    setDirtyKeys((current) => {
      const next = new Set(current)
      if (dirty) next.add(key)
      else next.delete(key)
      return next
    })
  }, [])

  const markOtherDirty = useCallback((key: string, dirty: boolean) => {
    setOtherDirtyKeys((current) => {
      const next = new Set(current)
      if (dirty) next.add(key)
      else next.delete(key)
      return next
    })
  }, [])

  const clearAll = useCallback(() => {
    setDrafts({})
    setOriginals({})
    setDirtyKeys(new Set())
    setOtherDirtyKeys(new Set())
  }, [])

  const value = useMemo(() => ({ drafts, originals, dirtyKeys, otherDirtyKeys, setDraft, setOriginal, clearDraft, markDirty, markOtherDirty, clearAll }), [
    drafts, originals, dirtyKeys, otherDirtyKeys, setDraft, setOriginal, clearDraft, markDirty, markOtherDirty, clearAll,
  ])
  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>
}

export function useRoutineDrafts(): DraftContextValue {
  const context = useContext(DraftContext)
  if (!context) throw new Error('useRoutineDrafts must be used within RoutineDraftProvider')
  return context
}
