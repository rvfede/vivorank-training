export class StorageQuotaExceededError extends Error {
  constructor(cause?: unknown) {
    super('Local storage quota was exceeded', { cause })
    this.name = 'StorageQuotaExceededError'
  }
}

export type ImageValidationCode = 'unsupported-type' | 'too-large' | 'empty' | 'invalid-content'

export class ImageValidationError extends Error {
  constructor(readonly code: ImageValidationCode) {
    super(`Image upload rejected: ${code}`)
    this.name = 'ImageValidationError'
  }
}
