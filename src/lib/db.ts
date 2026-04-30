import { Pool } from 'pg'
import { randomBytes } from 'crypto'

// Why raw pg instead of Prisma's runtime client:
// Prisma's runtime ships a NAPI native module per platform. Their "windows"
// binary is x86-64-only, and this dev machine is Windows ARM64, so the
// runtime client can't load. Switching to the new "prisma-client" generator
// did not help — it still references the same native binary. Raw `pg` is
// pure JavaScript, works on every architecture, and ships fine to Vercel.
// We keep prisma/schema.prisma (and `prisma db push`) as the migration
// surface, since the Prisma CLI binary works on every platform.

const globalForPg = global as unknown as { pgPool: Pool }

function makePool(): Pool {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. Configure it in .env.')
  }
  return new Pool({ connectionString })
}

export const pool = globalForPg.pgPool ?? makePool()
if (process.env.NODE_ENV !== 'production') globalForPg.pgPool = pool

export async function query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  const result = await pool.query(sql, params)
  return result.rows as T[]
}

export async function queryOne<T = any>(sql: string, params: any[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params)
  return rows[0] ?? null
}

// ID generator — Prisma-compatible TEXT id (existing rows keep their shape).
export function newId(): string {
  return 'c' + randomBytes(12).toString('hex')
}

// ---- Domain types ----
export type User = { id: string; name: string; email: string; createdAt: Date }
export type Document = {
  id: string
  title: string
  content: string
  ownerId: string
  createdAt: Date
  updatedAt: Date
}
export type DocumentWithOwner = Document & { ownerName: string }
export type DocumentWithShares = DocumentWithOwner & {
  shares: { id: string; userId: string; userName: string }[]
}

// ---- Schema bootstrap (idempotent) ----
// Lets a fresh reviewer skip `prisma db push` if they want and just run db:seed.
export async function ensureSchema(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "User" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL,
      "email" TEXT NOT NULL UNIQUE,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "Document" (
      "id" TEXT PRIMARY KEY,
      "title" TEXT NOT NULL DEFAULT 'Untitled document',
      "content" TEXT NOT NULL DEFAULT '',
      "ownerId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `)
  await pool.query(`CREATE INDEX IF NOT EXISTS "Document_ownerId_idx" ON "Document"("ownerId")`)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "Share" (
      "id" TEXT PRIMARY KEY,
      "documentId" TEXT NOT NULL REFERENCES "Document"("id") ON DELETE CASCADE,
      "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
      "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
      UNIQUE("documentId", "userId")
    )
  `)
  await pool.query(`CREATE INDEX IF NOT EXISTS "Share_userId_idx" ON "Share"("userId")`)
}

// ---- User queries ----
export async function getAllUsers(): Promise<User[]> {
  return query<User>('SELECT id, name, email, "createdAt" FROM "User" ORDER BY name ASC')
}

export async function getUserById(id: string): Promise<User | null> {
  return queryOne<User>('SELECT id, name, email, "createdAt" FROM "User" WHERE id = $1', [id])
}

export async function getFirstUser(): Promise<User | null> {
  return queryOne<User>(
    'SELECT id, name, email, "createdAt" FROM "User" ORDER BY "createdAt" ASC LIMIT 1'
  )
}

export async function upsertUser(data: { name: string; email: string }): Promise<User> {
  const id = newId()
  const result = await queryOne<User>(
    `INSERT INTO "User" (id, name, email)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
     RETURNING id, name, email, "createdAt"`,
    [id, data.name, data.email]
  )
  if (!result) throw new Error('upsertUser failed')
  return result
}

// ---- Document queries ----
export async function getDocumentsOwnedBy(userId: string): Promise<Document[]> {
  return query<Document>(
    `SELECT id, title, content, "ownerId", "createdAt", "updatedAt"
     FROM "Document" WHERE "ownerId" = $1 ORDER BY "updatedAt" DESC`,
    [userId]
  )
}

export async function getDocumentsSharedWith(userId: string): Promise<DocumentWithOwner[]> {
  return query<DocumentWithOwner>(
    `SELECT d.id, d.title, d.content, d."ownerId", d."createdAt", d."updatedAt", u.name AS "ownerName"
     FROM "Document" d
     JOIN "Share" s ON s."documentId" = d.id
     JOIN "User"  u ON u.id = d."ownerId"
     WHERE s."userId" = $1
     ORDER BY d."updatedAt" DESC`,
    [userId]
  )
}

export async function getDocumentForPermissionCheck(
  id: string
): Promise<{ ownerId: string; shares: { userId: string }[] } | null> {
  const doc = await queryOne<{ ownerId: string }>(
    'SELECT "ownerId" FROM "Document" WHERE id = $1',
    [id]
  )
  if (!doc) return null
  const shares = await query<{ userId: string }>(
    'SELECT "userId" FROM "Share" WHERE "documentId" = $1',
    [id]
  )
  return { ownerId: doc.ownerId, shares }
}

export async function getDocumentWithShares(id: string): Promise<DocumentWithShares | null> {
  const doc = await queryOne<DocumentWithOwner>(
    `SELECT d.id, d.title, d.content, d."ownerId", d."createdAt", d."updatedAt", u.name AS "ownerName"
     FROM "Document" d JOIN "User" u ON u.id = d."ownerId"
     WHERE d.id = $1`,
    [id]
  )
  if (!doc) return null
  const shares = await query<{ id: string; userId: string; userName: string }>(
    `SELECT s.id, s."userId", u.name AS "userName"
     FROM "Share" s JOIN "User" u ON u.id = s."userId"
     WHERE s."documentId" = $1`,
    [id]
  )
  return { ...doc, shares }
}

export async function findDocumentByTitleAndOwner(
  ownerId: string,
  title: string
): Promise<Document | null> {
  return queryOne<Document>(
    `SELECT id, title, content, "ownerId", "createdAt", "updatedAt"
     FROM "Document" WHERE "ownerId" = $1 AND title = $2 LIMIT 1`,
    [ownerId, title]
  )
}

export async function createDocument(data: {
  ownerId: string
  title?: string
  content?: string
}): Promise<Document> {
  const id = newId()
  const title = data.title ?? 'Untitled document'
  const content = data.content ?? '<p></p>'
  const result = await queryOne<Document>(
    `INSERT INTO "Document" (id, title, content, "ownerId", "updatedAt")
     VALUES ($1, $2, $3, $4, NOW())
     RETURNING id, title, content, "ownerId", "createdAt", "updatedAt"`,
    [id, title, content, data.ownerId]
  )
  if (!result) throw new Error('createDocument failed')
  return result
}

export async function updateDocument(
  id: string,
  data: { title?: string; content?: string }
): Promise<Document | null> {
  const sets: string[] = []
  const params: any[] = []
  if (data.title !== undefined) {
    params.push(data.title)
    sets.push(`title = $${params.length}`)
  }
  if (data.content !== undefined) {
    params.push(data.content)
    sets.push(`content = $${params.length}`)
  }
  sets.push(`"updatedAt" = NOW()`)
  params.push(id)
  const sql = `UPDATE "Document" SET ${sets.join(
    ', '
  )} WHERE id = $${params.length} RETURNING id, title, content, "ownerId", "createdAt", "updatedAt"`
  return queryOne<Document>(sql, params)
}

export async function deleteDocument(id: string): Promise<void> {
  await pool.query('DELETE FROM "Document" WHERE id = $1', [id])
}

// ---- Share queries ----
export async function addShare(
  documentId: string,
  userId: string
): Promise<{ id: string; userId: string; userName: string } | null> {
  await pool.query(
    `INSERT INTO "Share" (id, "documentId", "userId")
     VALUES ($1, $2, $3)
     ON CONFLICT ("documentId", "userId") DO NOTHING`,
    [newId(), documentId, userId]
  )
  return queryOne<{ id: string; userId: string; userName: string }>(
    `SELECT s.id, s."userId", u.name AS "userName"
     FROM "Share" s JOIN "User" u ON u.id = s."userId"
     WHERE s."documentId" = $1 AND s."userId" = $2`,
    [documentId, userId]
  )
}

export async function removeShare(shareId: string): Promise<void> {
  await pool.query('DELETE FROM "Share" WHERE id = $1', [shareId])
}
