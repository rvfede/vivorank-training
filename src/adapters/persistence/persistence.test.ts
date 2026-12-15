import { beforeEach, describe, expect, it } from 'vitest'
import seedManifest from '../../content/exercises-v1.json'
import type { CatalogExercise, Routine } from '../../domain/model'
import { createCustomExercise } from '../../application/exercises/create-custom-exercise'
import { deleteExercise } from '../../application/exercises/delete-exercise'
import { saveExerciseImage } from '../../application/exercises/save-exercise-image'
import { initializePreferenceDefaults } from '../../application/preferences/initialize-preferences'
import { StorageQuotaExceededError } from '../../application/errors'
import { DexieCatalogSeedRepository } from './dexie-catalog-seed-repository'
import { DexieExerciseRepository } from './dexie-exercise-repository'
import { DexieImageRepository } from './dexie-image-repository'
import { DexiePreferenceRepository } from './dexie-preference-repository'
import { DexieRoutineRepository } from './dexie-routine-repository'
import type { TrainingDatabase } from './database'

type RecordShape = object

class MemoryTable<T extends RecordShape> {
  readonly rows = new Map<string, T>()
  beforeWrite?: (value: T) => void

  constructor(private readonly keyPath: string) {}

  async get(key: string): Promise<T | undefined> {
    return this.rows.get(key)
  }

  async put(value: T): Promise<string> {
    this.beforeWrite?.(value)
    const key = this.readKey(value)
    this.rows.set(key, value)
    return key
  }

  async add(value: T): Promise<string> {
    this.beforeWrite?.(value)
    const key = this.readKey(value)
    if (this.rows.has(key)) throw new Error(`Duplicate key: ${key}`)
    this.rows.set(key, value)
    return key
  }

  async bulkGet(keys: readonly string[]): Promise<Array<T | undefined>> {
    return keys.map((key) => this.rows.get(key))
  }

  async bulkAdd(values: readonly T[]): Promise<void> {
    for (const value of values) await this.add(value)
  }

  async toArray(): Promise<T[]> {
    return [...this.rows.values()]
  }

  async delete(key: string): Promise<void> {
    this.rows.delete(key)
  }

  clear(): void {
    this.rows.clear()
  }

  where(index: string) {
    return {
      equals: (value: unknown) => ({
        first: async () => [...this.rows.values()].find((row) => this.readProperty(row, index) === value),
        delete: async () => {
          for (const [key, row] of this.rows) {
            if (this.readProperty(row, index) === value) this.rows.delete(key)
          }
        },
      }),
    }
  }

  private readKey(value: T): string {
    return String(this.readProperty(value, this.keyPath))
  }

  private readProperty(value: T, property: string): unknown {
    return (value as Record<string, unknown>)[property]
  }
}

class MemoryTrainingDatabase {
  readonly routines = new MemoryTable<{ id: string; name: { es: string; en: string }; entries: readonly unknown[]; createdAt: string; updatedAt: string }>('id')
  readonly exercises = new MemoryTable<Record<string, unknown>>('id')
  readonly images = new MemoryTable<{ id: string; exerciseId: string; blob: Blob; mimeType: string; byteLength: number; createdAt: string }>('id')
  readonly preferences = new MemoryTable<{ key: string; value: string | boolean }>('key')
  readonly meta = new MemoryTable<{ key: string; value: unknown }>('key')

  async transaction<T>(...args: unknown[]): Promise<T> {
    const work = args.at(-1) as () => Promise<T>
    const routineSnapshot = new Map(this.routines.rows)
    const exerciseSnapshot = new Map(this.exercises.rows)
    const imageSnapshot = new Map(this.images.rows)
    const preferenceSnapshot = new Map(this.preferences.rows)
    const metaSnapshot = new Map(this.meta.rows)
    try {
      return await work()
    } catch (error) {
      restore(this.routines, routineSnapshot)
      restore(this.exercises, exerciseSnapshot)
      restore(this.images, imageSnapshot)
      restore(this.preferences, preferenceSnapshot)
      restore(this.meta, metaSnapshot)
      throw error
    }
  }
}

function restore<T extends RecordShape>(table: MemoryTable<T>, snapshot: Map<string, T>): void {
  table.rows.clear()
  for (const [key, value] of snapshot) table.rows.set(key, value)
}

const seedExercises = seedManifest.exercises.map(({ id, name }) => ({ id, seedNames: name }))

describe('repositorios Dexie y siembra transaccional', () => {
  let memory: MemoryTrainingDatabase
  let db: TrainingDatabase

  beforeEach(() => {
    memory = new MemoryTrainingDatabase()
    db = memory as unknown as TrainingDatabase
  })

  it('inicializa una sola vez los 43 ejercicios y guarda marcador y revisión', async () => {
    const seeds = new DexieCatalogSeedRepository(db)
    const result = await seeds.initializeCatalogIfNeeded(seedExercises, seedManifest.catalogVersion)

    expect(result).toEqual({ initialized: true, insertedCount: 43, revision: '1.1' })
    expect(memory.exercises.rows.size).toBe(43)
    expect(await memory.meta.get('catalogSeeded')).toEqual({ key: 'catalogSeeded', value: true })
    expect(await memory.meta.get('catalogSeedRevision')).toEqual({ key: 'catalogSeedRevision', value: '1.1' })
  })

  it('repetir la inicialización no reescribe el catálogo ni cambia su revisión', async () => {
    const seeds = new DexieCatalogSeedRepository(db)
    await seeds.initializeCatalogIfNeeded(seedExercises, '1.0')
    const original = await memory.exercises.get('seed-squat')

    const result = await seeds.initializeCatalogIfNeeded(seedExercises, '2.0')

    expect(result).toEqual({ initialized: false, insertedCount: 0, revision: '1.0' })
    expect(await memory.exercises.get('seed-squat')).toBe(original)
    expect(await memory.meta.get('catalogSeedRevision')).toEqual({ key: 'catalogSeedRevision', value: '1.0' })
  })

  it('no restaura el catálogo vacío después de guardar el marcador', async () => {
    const seeds = new DexieCatalogSeedRepository(db)
    await seeds.initializeCatalogIfNeeded(seedExercises, '1.0')
    memory.exercises.clear()

    const result = await seeds.initializeCatalogIfNeeded(seedExercises, '1.0')

    expect(result.initialized).toBe(false)
    expect(memory.exercises.rows.size).toBe(0)
  })

  it('inserta solo IDs ausentes y conserva nombre e imagen existentes', async () => {
    const firstSeed = seedExercises[0]!
    const existing: CatalogExercise & { createdAt: string; updatedAt: string } = {
      id: firstSeed.id,
      source: 'seed',
      seedNames: firstSeed.seedNames,
      customNames: { es: 'Sentadilla propia', en: 'Personal squat' },
      imageId: 'image-personal',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    }
    await memory.exercises.put(existing as unknown as Record<string, unknown>)
    const existingImage = {
      id: 'image-personal',
      exerciseId: firstSeed.id,
      blob: new Blob(['personal'], { type: 'image/png' }),
      mimeType: 'image/png',
      byteLength: 8,
      createdAt: existing.createdAt,
    }
    await memory.images.put(existingImage)

    const result = await new DexieCatalogSeedRepository(db).initializeCatalogIfNeeded(seedExercises, '1.0')
    const stored = await new DexieExerciseRepository(db).get(firstSeed.id)

    expect(result.insertedCount).toBe(42)
    expect(stored).toMatchObject({ customNames: { es: 'Sentadilla propia', en: 'Personal squat' }, imageId: 'image-personal' })
    expect(await new DexieImageRepository(db).getForExercise(firstSeed.id)).toMatchObject({
      id: 'image-personal',
      byteLength: 8,
    })
  })

  it('conserva nombres e imágenes personalizados al reabrir y pasar a otra revisión', async () => {
    const seeds = new DexieCatalogSeedRepository(db)
    await seeds.initializeCatalogIfNeeded(seedExercises, '1.0')
    const exercises = new DexieExerciseRepository(db)
    await exercises.save({
      id: 'seed-squat',
      source: 'seed',
      seedNames: seedExercises[0]!.seedNames,
      customNames: { es: 'Sentadilla de la usuaria', en: 'User squat' },
      imageId: 'image-custom',
    })
    await memory.images.put({
      id: 'image-custom',
      exerciseId: 'seed-squat',
      blob: new Blob(['custom image'], { type: 'image/webp' }),
      mimeType: 'image/webp',
      byteLength: 12,
      createdAt: '2026-12-01T00:00:00.000Z',
    })

    const reopenedSeedRepository = new DexieCatalogSeedRepository(db)
    const result = await reopenedSeedRepository.initializeCatalogIfNeeded(
      seedExercises.map((exercise) => ({
        ...exercise,
        seedNames: { es: 'Nuevo editorial', en: 'New editorial' },
      })),
      '2.0',
    )

    expect(result).toMatchObject({ initialized: false, insertedCount: 0, revision: '1.0' })
    expect(await exercises.get('seed-squat')).toMatchObject({
      customNames: { es: 'Sentadilla de la usuaria', en: 'User squat' },
      imageId: 'image-custom',
    })
    expect(await new DexieImageRepository(db).getForExercise('seed-squat')).toMatchObject({
      id: 'image-custom',
      byteLength: 12,
    })
  })

  it('revierte todos los ejercicios y el marcador si falla a mitad del seed', async () => {
    let attemptedWrites = 0
    memory.exercises.beforeWrite = () => {
      attemptedWrites += 1
      if (attemptedWrites === 13) throw new Error('simulated write failure')
    }
    const seeds = new DexieCatalogSeedRepository(db)

    await expect(seeds.initializeCatalogIfNeeded(seedExercises, '1.0')).rejects.toThrow('simulated write failure')
    expect(memory.exercises.rows.size).toBe(0)
    expect(await memory.meta.get('catalogSeeded')).toBeUndefined()
    expect(await memory.meta.get('catalogSeedRevision')).toBeUndefined()

    memory.exercises.beforeWrite = undefined
    expect((await seeds.initializeCatalogIfNeeded(seedExercises, '1.1')).insertedCount).toBe(43)
  })

  it('persiste actualizaciones y bloquea el borrado de ejercicios referenciados', async () => {
    const exercise: CatalogExercise = {
      id: 'custom-1',
      source: 'custom',
      customNames: { es: 'Mi ejercicio', en: 'My exercise' },
    }
    const exercises = new DexieExerciseRepository(db)
    await exercises.save(exercise)
    await exercises.save({ ...exercise, customNames: { es: 'Nombre actualizado', en: 'Updated name' } })
    const routines = new DexieRoutineRepository(db)
    const routine: Routine = {
      id: 'routine-1',
      name: { es: 'Rutina', en: 'Routine' },
      entries: [{
        id: 'entry-1',
        exerciseId: exercise.id,
        position: 0,
        workSeconds: 30,
        setCount: 1,
        restBetweenSetsSeconds: 0,
        restAfterSeconds: 0,
      }],
    }
    await routines.save(routine)

    expect(await new DexieExerciseRepository(db).get(exercise.id)).toMatchObject({
      customNames: { es: 'Nombre actualizado', en: 'Updated name' },
    })
    await expect(deleteExercise(exercises, exercise.id)).resolves.toEqual({
      deleted: false,
      referencingRoutineIds: ['routine-1'],
    })

    await routines.delete(routine.id)
    await expect(deleteExercise(exercises, exercise.id)).resolves.toEqual({
      deleted: true,
      referencingRoutineIds: [],
    })
  })

  it('inicializa las preferencias V1 sin sustituir las elecciones guardadas', async () => {
    const preferences = new DexiePreferenceRepository(db)
    await preferences.save('soundEnabled', false)

    await initializePreferenceDefaults(preferences, 'en')

    expect(await preferences.list()).toEqual({
      locale: 'en',
      soundEnabled: false,
      tickEnabled: true,
      keepAwake: true,
    })
    await initializePreferenceDefaults(preferences, 'es')
    expect(await preferences.get('locale')).toBe('en')
  })

  it('crea ejercicios propios con el ID UUID entregado por el puerto de aplicación', async () => {
    const exercise = await createCustomExercise(
      new DexieExerciseRepository(db),
      { createId: () => 'c383e575-faa8-48fb-8249-f65acf96de95' },
      { es: 'Peso muerto', en: 'Deadlift' },
    )

    expect(exercise).toEqual({
      id: 'c383e575-faa8-48fb-8249-f65acf96de95',
      source: 'custom',
      customNames: { es: 'Peso muerto', en: 'Deadlift' },
    })
    expect(await new DexieExerciseRepository(db).get(exercise.id)).toEqual(exercise)
  })

  it('reemplaza imagen y referencia en conjunto, y conserva la anterior si IndexedDB agota cuota', async () => {
    const exercises = new DexieExerciseRepository(db)
    const images = new DexieImageRepository(db, () => 'new-image')
    await exercises.save({ id: 'seed-squat', source: 'seed', seedNames: { es: 'Sentadillas', en: 'Squats' } })
    const firstJpeg = jpegBlob()
    const originalImageId = await saveExerciseImage(images, 'seed-squat', firstJpeg)
    const secondJpeg = jpegBlob()
    memory.images.beforeWrite = () => {
      throw new DOMException('quota exceeded', 'QuotaExceededError')
    }

    await expect(saveExerciseImage(images, 'seed-squat', secondJpeg)).rejects.toBeInstanceOf(StorageQuotaExceededError)
    expect(await exercises.get('seed-squat')).toMatchObject({ imageId: originalImageId })
    expect(await images.getForExercise('seed-squat')).toMatchObject({ id: originalImageId })

    memory.images.beforeWrite = undefined
    await saveExerciseImage(images, 'seed-squat', secondJpeg)
    expect(await exercises.get('seed-squat')).toMatchObject({ imageId: 'new-image' })
    expect(await images.getForExercise('seed-squat')).toMatchObject({ id: 'new-image' })
    expect(memory.images.rows.size).toBe(1)
  })

  it('acepta PNG y WebP, rechaza SVG y limita cada imagen a 10 MiB', async () => {
    const images = new DexieImageRepository(db, (() => {
      let id = 0
      return () => `image-${++id}`
    })())
    const exercises = new DexieExerciseRepository(db)
    await exercises.save({ id: 'png-exercise', source: 'custom', customNames: { es: 'PNG', en: 'PNG' } })
    await exercises.save({ id: 'webp-exercise', source: 'custom', customNames: { es: 'WebP', en: 'WebP' } })
    await exercises.save({ id: 'svg-exercise', source: 'custom', customNames: { es: 'SVG', en: 'SVG' } })
    await exercises.save({ id: 'large-exercise', source: 'custom', customNames: { es: 'Grande', en: 'Large' } })
    const png = new Blob([
      new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).buffer,
    ], { type: 'image/png' })
    const webp = new Blob([
      new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]).buffer,
    ], { type: 'image/webp' })
    await expect(saveExerciseImage(images, 'png-exercise', png)).resolves.toBe('image-1')
    await expect(saveExerciseImage(images, 'webp-exercise', webp)).resolves.toBe('image-2')

    const svg = new Blob(['<svg></svg>'], { type: 'image/svg+xml' })
    await expect(saveExerciseImage(images, 'svg-exercise', svg)).rejects.toMatchObject({
      name: 'ImageValidationError',
      code: 'unsupported-type',
    })
    const tooLarge = new Blob([new Uint8Array(10 * 1024 * 1024 + 1)], { type: 'image/jpeg' })
    await expect(saveExerciseImage(images, 'large-exercise', tooLarge)).rejects.toMatchObject({
      name: 'ImageValidationError',
      code: 'too-large',
    })
  })
})

function jpegBlob(): Blob {
  return new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x01]).buffer], { type: 'image/jpeg' })
}
