// This file used to instantiate Prisma's runtime client. We replaced it with
// raw `pg` queries (see ./db.ts) because Prisma's runtime requires a native
// NAPI binary that does not ship for Windows ARM64. All data access lives in
// ./db.ts now. Re-exports below are for safety in case any stale import slips
// through during the refactor — new code should import from '@/lib/db'.
export * from './db'
