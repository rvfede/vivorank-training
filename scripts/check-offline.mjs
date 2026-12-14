import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'

const baseUrl = process.env.VIVORANK_TEST_BASE_URL ?? 'http://127.0.0.1:4173/'
const browserPath = process.env.VIVORANK_TEST_BROWSER_PATH
const browser = await chromium.launch({
  headless: true,
  ...(browserPath ? { executablePath: browserPath } : {}),
  args: ['--disable-background-networking', '--no-first-run'],
})
const context = await browser.newContext({
  locale: 'es-AR',
  serviceWorkers: 'allow',
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
})
const page = await context.newPage()
const offlineRequests = []
const offlineFailures = []
let offline = false

page.on('request', (request) => {
  if (offline) offlineRequests.push({ url: request.url(), type: request.resourceType() })
})
page.on('requestfailed', (request) => {
  if (offline) offlineFailures.push({ url: request.url(), failure: request.failure()?.errorText })
})

try {
  await page.goto(baseUrl, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'Mis rutinas' }).waitFor()
  await page.getByRole('heading', { name: 'Tu primera rutina empieza aquí' }).waitFor()
  await page.getByRole('status').filter({ hasText: 'Disponible sin conexión' }).waitFor({ timeout: 30000 })
  await page.keyboard.press('Tab')
  const skipLinkFocused = await page.evaluate(() => document.activeElement?.classList.contains('skip-link') ?? false)
  assert.equal(skipLinkFocused, true, 'keyboard focus must reach the localized skip link first')
  await page.keyboard.press('Tab')
  const wordmarkFocused = await page.evaluate(() => document.activeElement?.classList.contains('wordmark') ?? false)
  const wordmarkFocusVisible = await page.evaluate(() => getComputedStyle(document.activeElement).boxShadow !== 'none')
  assert.equal(wordmarkFocused, true, 'the next keyboard stop must be the home link')
  assert.equal(wordmarkFocusVisible, true, 'keyboard focus must have a visible indicator')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.getByRole('heading', { name: 'Biblioteca de ejercicios' }).waitFor()
  await page.waitForFunction(() => document.activeElement?.id === 'main-content')
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, { timeout: 30000 })

  await page.goto(new URL('preferences', baseUrl).href, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'Preferencias' }).waitFor()
  await page.getByLabel('Idioma').selectOption('en')
  await page.getByRole('heading', { name: 'Preferences' }).waitFor()
  await page.getByRole('heading', { name: 'Android' }).waitFor()
  await page.getByRole('heading', { name: 'iPhone or iPad' }).waitFor()
  const mobileAudit = await page.evaluate(() => {
    const elements = [...document.querySelectorAll('.primary-nav a, .button, .icon-button, .text-input, .select-wrap select, .number-input-wrap input, .switch-wrap input')]
      .filter((element) => (element instanceof HTMLElement) && element.offsetWidth > 0 && element.offsetHeight > 0)
    const targets = elements.map((element) => {
      const bounds = element.getBoundingClientRect()
      const labelledBy = element.getAttribute('aria-labelledby')
        ?.split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
        .filter(Boolean)
        .join(' ')
      const labels = element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement
        ? [...(element.labels ?? [])].map((label) => label.innerText.trim()).filter(Boolean).join(' ')
        : ''
      const name = element.getAttribute('aria-label') || labelledBy || labels || element.textContent?.trim() || element.tagName.toLowerCase()
      return { name, width: bounds.width, height: bounds.height }
    })
    return { viewportWidth: window.innerWidth, documentWidth: document.documentElement.scrollWidth, targets }
  })
  assert.equal(mobileAudit.documentWidth <= mobileAudit.viewportWidth, true, 'the 390 px layout must not overflow horizontally')
  assert.ok(mobileAudit.targets.every(({ width, height }) => width >= 44 && height >= 44), 'primary controls must expose a 44 × 44 CSS px target')
  assert.ok(mobileAudit.targets.every(({ name }) => name.length > 0), 'primary controls must have localized accessible names')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const reducedMotionRespected = await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior === 'auto')
  assert.equal(reducedMotionRespected, true, 'the reduced-motion preference must disable smooth scrolling')
  await page.emulateMedia({ reducedMotion: 'no-preference' })

  const contrastAudit = await page.evaluate(() => {
    const colorChannels = (color) => {
      const channels = color.match(/[\d.]+/g)?.slice(0, 3).map(Number)
      if (!channels || channels.length !== 3) throw new Error(`Unsupported computed color: ${color}`)
      return channels
    }
    const luminance = (color) => colorChannels(color)
      .map((channel) => {
        const normalized = channel / 255
        return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4
      })
      .reduce((total, channel, index) => total + channel * [0.2126, 0.7152, 0.0722][index], 0)
    const contrast = (foreground, background) => {
      const first = luminance(foreground)
      const second = luminance(background)
      return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
    }
    const style = (selector) => {
      const element = document.querySelector(selector)
      if (!(element instanceof HTMLElement)) throw new Error(`Missing contrast sample: ${selector}`)
      return getComputedStyle(element)
    }
    const textPair = (name, foregroundSelector, backgroundSelector, minimum = 4.5) => {
      const foreground = style(foregroundSelector).color
      const background = style(backgroundSelector).backgroundColor
      return { name, foreground, background, minimum, ratio: contrast(foreground, background) }
    }
    const border = style('.select-wrap select')
    return [
      textPair('main text', 'body', 'body'),
      textPair('secondary text on base', '.preference-description', 'body'),
      textPair('primary skip link', '.skip-link', '.skip-link'),
      textPair('offline status', '.offline-banner', '.offline-banner'),
      {
        name: 'language selector boundary',
        foreground: border.borderTopColor,
        background: border.backgroundColor,
        minimum: 3,
        ratio: contrast(border.borderTopColor, border.backgroundColor),
      },
    ]
  })
  assert.ok(
    contrastAudit.every(({ ratio, minimum }) => ratio >= minimum),
    `the sampled WCAG contrast pairs must pass: ${JSON.stringify(contrastAudit)}`,
  )

  await page.getByRole('link', { name: 'Exercise library' }).click()
  await page.getByRole('heading', { name: 'Exercise library' }).waitFor()
  await page.waitForFunction(() => document.activeElement?.id === 'main-content')
  await page.getByRole('link', { name: 'Preferences' }).click()
  await page.getByRole('heading', { name: 'Preferences' }).waitFor()
  await page.waitForFunction(() => document.activeElement?.id === 'main-content')

  await page.getByRole('link', { name: 'Exercise library' }).click()
  await page.getByRole('link', { name: 'Create exercise' }).click()
  await page.getByLabel('Exercise name').fill('Offline image check')
  await page.getByLabel('Choose image').setInputFiles({
    name: 'pixel.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    ),
  })
  await page.getByRole('img', { name: 'Offline image check' }).waitFor()
  await page.getByRole('button', { name: 'Save exercise' }).click()
  await page.getByRole('heading', { name: 'Offline image check' }).waitFor()
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'Exercise library' }).waitFor()
  const persistedImage = page.getByRole('img', { name: 'Offline image check' })
  await persistedImage.waitFor()
  const persistedImageUrl = await persistedImage.getAttribute('src')
  assert.ok(persistedImageUrl?.startsWith('blob:'), 'the exercise image must reload from IndexedDB')

  await page.getByRole('link', { name: 'My routines' }).click()
  await page.getByRole('link', { name: 'Create routine' }).click()
  await page.getByLabel('Routine name').fill('Offline saved routine')
  await page.getByRole('link', { name: 'Add exercise' }).first().click()
  const customExercise = page.locator('.exercise-row').filter({ hasText: 'Offline image check' })
  await customExercise.getByRole('button', { name: 'Configure' }).click()
  await page.getByLabel('Set duration').fill('30')
  await page.getByLabel('Number of sets').fill('1')
  await page.getByLabel('Rest between sets').fill('0')
  await page.getByLabel('Rest after exercise').fill('0')
  await page.getByRole('button', { name: 'Add to routine' }).click()
  await page.getByRole('button', { name: 'Save routine' }).click()
  await page.getByRole('heading', { name: 'My routines' }).waitFor()
  await page.locator('.routine-card').filter({ hasText: 'Offline saved routine' }).waitFor()
  await page.reload({ waitUntil: 'networkidle' })
  await page.locator('.routine-card').filter({ hasText: 'Offline saved routine' }).waitFor()

  offline = true
  await context.setOffline(true)
  await page.goto(new URL('library', baseUrl).href, { waitUntil: 'domcontentloaded' })
  await page.getByRole('heading', { name: 'Exercise library' }).waitFor({ timeout: 20000 })
  await page.getByRole('heading', { name: 'Squats' }).waitFor()
  await page.getByRole('img', { name: 'Offline image check' }).waitFor()
  await page.getByRole('link', { name: 'My routines' }).click()
  const offlineRoutine = page.locator('.routine-card').filter({ hasText: 'Offline saved routine' })
  await offlineRoutine.getByRole('link', { name: 'Edit' }).click()
  await page.getByLabel('Set duration').fill('31')
  await page.getByRole('button', { name: 'Save routine' }).click()
  await page.getByRole('heading', { name: 'My routines' }).waitFor()
  const editedOfflineRoutine = page.locator('.routine-card').filter({ hasText: 'Offline saved routine' })
  assert.equal(await editedOfflineRoutine.locator('.routine-metadata dd').textContent(), '00:31')
  await editedOfflineRoutine.getByRole('button', { name: 'Start routine' }).click()
  await page.getByRole('heading', { name: 'Offline saved routine' }).waitFor()
  await page.getByRole('timer').waitFor()
  await page.getByRole('button', { name: 'Pause' }).click()
  const pausedTime = await page.getByRole('timer').textContent()
  await page.waitForTimeout(1100)
  assert.equal(await page.getByRole('timer').textContent(), pausedTime, 'the timer must remain frozen while paused')
  await page.getByRole('button', { name: 'Resume' }).click()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByRole('heading', { name: 'This session is no longer available' }).waitFor()
  await page.getByRole('link', { name: 'Back to my routines' }).click()
  await page.locator('.routine-card').filter({ hasText: 'Offline saved routine' }).waitFor()

  const audit = await page.evaluate(async () => {
    const cacheNames = await caches.keys()
    const precachedUrls = (await Promise.all(cacheNames.map(async (name) => {
      const cache = await caches.open(name)
      return (await cache.keys()).map((request) => new URL(request.url).pathname)
    }))).flat()
    const manifestUrl = document.querySelector('link[rel="manifest"]')?.href
    const manifestResponse = manifestUrl ? await fetch(manifestUrl) : undefined
    const manifest = manifestResponse?.ok ? await manifestResponse.json() : undefined
    return {
      controlled: navigator.serviceWorker.controller !== null,
      htmlLanguage: document.documentElement.lang,
      title: document.title,
      manifest,
      cacheNames,
      precachedUrls,
      databaseNames: (await indexedDB.databases()).map((database) => database.name),
      externalResourceEntries: performance.getEntriesByType('resource')
        .map((entry) => entry.name)
        .filter((url) => !url.startsWith(location.origin) && !url.startsWith('blob:') && !url.startsWith('data:')),
    }
  })
  const baseOrigin = new URL(baseUrl).origin
  const externalOfflineRequests = offlineRequests.filter((request) => new URL(request.url).origin !== baseOrigin)
  assert.equal(audit.controlled, true, 'offline page must be controlled by the service worker')
  assert.equal(audit.htmlLanguage, 'en', 'manual language preference must persist offline')
  assert.equal(audit.manifest?.name, 'VivoRank Training', 'the web manifest must expose the app name')
  assert.equal(audit.manifest?.start_url, '/', 'the web manifest must start at the app root')
  assert.equal(audit.manifest?.scope, '/', 'the web manifest must cover the app root')
  assert.equal(audit.manifest?.display, 'standalone', 'the web manifest must request standalone display')
  assert.ok(audit.manifest?.icons?.some(({ sizes }) => sizes === '192x192'), 'the 192 px install icon must be declared')
  assert.ok(audit.manifest?.icons?.some(({ sizes }) => sizes === '512x512'), 'the 512 px install icon must be declared')
  assert.ok(audit.cacheNames.length > 0, 'the static precache must exist')
  assert.ok(audit.cacheNames.every((name) => name.startsWith('workbox-precache-')), 'Cache Storage must contain only Workbox precache caches')
  assert.deepEqual(externalOfflineRequests, [], 'offline mode must not request external services')
  assert.deepEqual(offlineFailures, [], 'offline mode must not fail app or service worker requests')
  assert.deepEqual(audit.externalResourceEntries, [], 'the offline document must have no external resources')
  assert.ok(audit.databaseNames.includes('vivorank-training'), 'user data database must remain in IndexedDB')
  assert.ok(audit.precachedUrls.some((path) => path.includes('exercises-v1-') && path.endsWith('.json')), 'catalog seed JSON must be precached')
  assert.ok(audit.precachedUrls.some((path) => path.endsWith('/exercise-placeholder.svg')), 'neutral placeholder must be precached')
  assert.ok(audit.precachedUrls.some((path) => path.endsWith('/icon-192.png')), '192 px icon must be precached')
  assert.ok(audit.precachedUrls.some((path) => path.endsWith('/icon-512.png')), '512 px icon must be precached')
  assert.ok(audit.precachedUrls.some((path) => path.endsWith('.js')), 'local UI and generated audio code must be precached in JavaScript')
  assert.ok(audit.precachedUrls.some((path) => path.endsWith('.css')), 'styles must be precached')
  assert.ok(audit.precachedUrls.some((path) => path.endsWith('.webmanifest')), 'manifest must be precached')
  assert.equal(audit.precachedUrls.some((path) => /routine-record|preference-record|image-record/i.test(path)), false, 'user records must not be placed in Cache Storage')

  console.log(JSON.stringify({
    result: 'PASS', offlineRequests, offlineFailures,
    mobileAudit: { ...mobileAudit, skipLinkFocused, reducedMotionRespected, contrastAudit },
    persistedImage: { reloadUrlScheme: persistedImageUrl?.split(':')[0], availableOffline: true },
    offlineRoutine: {
      started: true,
      editedOffline: true,
      pausePreservedRemainingTime: pausedTime,
      reloadDiscardedSession: true,
      savedRoutineSurvivedReload: true,
    },
    audit,
  }, null, 2))
} finally {
  await context.close()
  await browser.close()
}
