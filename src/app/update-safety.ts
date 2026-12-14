export type AppUpdateContext = {
  readonly sessionActive: boolean
  readonly draftDirty: boolean
  readonly pathname: string
}

export function canOfferAppUpdate({ sessionActive, draftDirty, pathname }: AppUpdateContext): boolean {
  return !sessionActive && !draftDirty && !pathname.startsWith('/workout/')
}
