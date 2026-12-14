import type {
  CatalogSeedExercise,
  CatalogSeedMigration,
  CatalogSeedRepository,
  CatalogSeedResult,
} from '../ports/repositories'

export async function initializeCatalogIfNeeded(
  repository: CatalogSeedRepository,
  exercises: readonly CatalogSeedExercise[],
  revision: string,
  migrations: readonly CatalogSeedMigration[] = [],
): Promise<CatalogSeedResult> {
  return repository.initializeCatalogIfNeeded(exercises, revision, migrations)
}
