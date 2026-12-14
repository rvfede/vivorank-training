import { describe, expect, it } from 'vitest'
import { canOfferAppUpdate } from './update-safety'

describe('safe app update notice', () => {
  it('appears on a routine list when no session or draft is active', () => {
    expect(canOfferAppUpdate({ sessionActive: false, draftDirty: false, pathname: '/' })).toBe(true)
  })

  it('waits while a workout session is active', () => {
    expect(canOfferAppUpdate({ sessionActive: true, draftDirty: false, pathname: '/library' })).toBe(false)
  })

  it('waits while an editor draft is dirty', () => {
    expect(canOfferAppUpdate({ sessionActive: false, draftDirty: true, pathname: '/routines/one/edit' })).toBe(false)
  })

  it('waits until the workout and summary routes are left', () => {
    expect(canOfferAppUpdate({ sessionActive: false, draftDirty: false, pathname: '/workout/one' })).toBe(false)
    expect(canOfferAppUpdate({ sessionActive: false, draftDirty: false, pathname: '/workout/one/summary' })).toBe(false)
  })

  it('allows a clean route after a session or editor is left', () => {
    expect(canOfferAppUpdate({ sessionActive: false, draftDirty: false, pathname: '/preferences' })).toBe(true)
  })
})
