// Pure permission helpers — no Prisma imports — so they are trivially unit-testable.
// Decision: in this MVP, anyone with access (owner or sharee) can read AND edit. The
// brief explicitly notes "this does not need to be enterprise-grade access control".
// Granular VIEW/EDIT roles are listed in ARCHITECTURE.md as a deferred stretch.

export type DocAccess = {
  ownerId: string
  shares: { userId: string }[]
}

export function isOwner(doc: DocAccess, userId: string | null | undefined): boolean {
  return !!userId && doc.ownerId === userId
}

export function canRead(doc: DocAccess, userId: string | null | undefined): boolean {
  if (!userId) return false
  if (doc.ownerId === userId) return true
  return doc.shares.some((s) => s.userId === userId)
}

export function canWrite(doc: DocAccess, userId: string | null | undefined): boolean {
  // MVP: identical to canRead. Easy to tighten later by checking a Share.permission field.
  return canRead(doc, userId)
}
