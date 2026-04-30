import { describe, it, expect } from 'vitest'
import { canRead, canWrite, isOwner } from '../src/lib/permissions'

describe('permissions', () => {
  const doc = { ownerId: 'alice', shares: [{ userId: 'bob' }] }

  it('owner can read and write', () => {
    expect(canRead(doc, 'alice')).toBe(true)
    expect(canWrite(doc, 'alice')).toBe(true)
    expect(isOwner(doc, 'alice')).toBe(true)
  })

  it('shared user can read and write but is not owner', () => {
    expect(canRead(doc, 'bob')).toBe(true)
    expect(canWrite(doc, 'bob')).toBe(true)
    expect(isOwner(doc, 'bob')).toBe(false)
  })

  it('unrelated user has no access', () => {
    expect(canRead(doc, 'charlie')).toBe(false)
    expect(canWrite(doc, 'charlie')).toBe(false)
    expect(isOwner(doc, 'charlie')).toBe(false)
  })

  it('null/undefined user has no access', () => {
    expect(canRead(doc, null)).toBe(false)
    expect(canRead(doc, undefined)).toBe(false)
    expect(canWrite(doc, null)).toBe(false)
    expect(isOwner(doc, null)).toBe(false)
  })

  it('document with no shares only allows owner', () => {
    const isolated = { ownerId: 'alice', shares: [] as { userId: string }[] }
    expect(canRead(isolated, 'bob')).toBe(false)
    expect(canRead(isolated, 'alice')).toBe(true)
  })
})
