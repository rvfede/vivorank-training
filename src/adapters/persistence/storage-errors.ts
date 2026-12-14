import { StorageQuotaExceededError } from '../../application/errors'

export async function withStorageErrorHandling<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    if (isQuotaExceeded(error)) throw new StorageQuotaExceededError(error)
    throw error
  }
}

function isQuotaExceeded(error: unknown, visited = new Set<unknown>()): boolean {
  if (error === null || typeof error !== 'object' || visited.has(error)) return false
  visited.add(error)

  const candidate = error as { name?: unknown; inner?: unknown; cause?: unknown; failures?: unknown }
  if (candidate.name === 'QuotaExceededError') return true
  if (isQuotaExceeded(candidate.cause, visited) || isQuotaExceeded(candidate.inner, visited)) return true
  if (Array.isArray(candidate.failures)) {
    return candidate.failures.some((failure) => isQuotaExceeded(failure, visited))
  }
  return false
}
