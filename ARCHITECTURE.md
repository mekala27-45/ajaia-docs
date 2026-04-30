# Architecture Note — Ajaia Docs

A short tour of what got built, why, and what was left out on purpose. The brief explicitly rewards "deliberate scope cuts and explain[ing] them clearly," so this document leans into that.

## Operating goal

Ship the strongest *working, deployed, demonstrable* slice of a Google Docs–like editor in ~4 hours, with full-stack code that's easy to read and extend. **Depth over breadth.** Five core capabilities done well beat fifteen done shallowly.

## High-level architecture

```
   Browser (TipTap rich-text editor, React client components)
     │
     │ fetch / next.js server actions
     ▼
   Next.js (App Router, Node runtime, Vercel)
     ├─ Server Components (read-side: doc list, doc page)
     ├─ API Routes (write-side: docs CRUD, share, upload)
     └─ Server Action (set current-user cookie)
     │
     │ pg (node-postgres) over TLS
     ▼
   Neon Postgres
     ├─ User
     ├─ Document
     └─ Share
```

Three-layer separation:

1. **UI** (React, TipTap) — pure presentation + autosave debouncing.
2. **API/Server Component** — request handling, auth (current-user cookie), authorization (permission checks), validation.
3. **Data** (`src/lib/db.ts`) — typed query helpers, all SQL in one file.

`src/lib/permissions.ts` is intentionally a pure module with zero IO. That's the piece I unit-test, because it's where the security-relevant logic lives.

## Data model

```sql
User      (id, name, email UNIQUE, createdAt)
Document  (id, title, content TEXT, ownerId FK→User, createdAt, updatedAt)
Share     (id, documentId FK→Document, userId FK→User, createdAt, UNIQUE(documentId, userId))
```

- Document `content` is HTML emitted by TipTap's `getHTML()`. Round-trips cleanly because the editor re-hydrates from the same HTML on next open.
- `ON DELETE CASCADE` everywhere so deleting a user or doc cleans up shares automatically.
- `Share` is a join table with a uniqueness constraint, which lets the API use `INSERT ... ON CONFLICT DO NOTHING` for idempotent share grants.

## Permission model (MVP)

Three pure helpers, fully unit-tested:

| Helper | Logic |
| --- | --- |
| `isOwner(doc, userId)` | `doc.ownerId === userId` |
| `canRead(doc, userId)` | owner OR has a share row |
| `canWrite(doc, userId)` | currently identical to `canRead` |

In MVP, anyone with access can edit. The brief explicitly notes "this does not need to be enterprise-grade access control." The function shape (separate `canRead` and `canWrite`) makes adding a `Share.permission` column straightforward later — that's the listed stretch.

## The most interesting tradeoff: Prisma → raw `pg`

I started with Prisma + adapter-pg because it's the fastest scaffolding for Next.js + Postgres. But the dev machine here is **Windows ARM64**, and Prisma's runtime ships an x86-64-only `query_engine-windows.dll.node`. Three escalations were tried:

1. **Upgrade Prisma to v7** — required a `prisma.config.ts` refactor and dropping `url = env(...)` from schema. Rejected: 30-min detour, not worth it.
2. **Driver adapter (`@prisma/adapter-pg`)** with the legacy generator — the adapter routes execution through `pg` but Prisma's library engine still loads its native module for query planning. Same crash.
3. **New `prisma-client` generator** — produced an updated client at `src/generated/prisma`, but it *also* dropped the same `query_engine-windows.dll.node` and tried to load it. Same crash.

I then audited the failing binary:

```
$ file query_engine-windows.dll.node
PE32+ executable (DLL) (GUI) x86-64, for MS Windows
```

Confirmed it's x64. Confirmed Prisma's GitHub doesn't ship a Windows ARM64 binary as of this date. Time to stop fighting the framework.

**Decision: drop Prisma's runtime, use raw `pg` directly. Keep Prisma's CLI for migrations** (`prisma db push` works because the CLI is a separate Rust binary that does have an ARM64 build).

The result, in `src/lib/db.ts`, is ~200 lines of clean typed SQL helpers. Every query is auditable. The architecture is *simpler* than the Prisma version it replaced.

This call also makes the app more portable: it runs on x64 Linux (Vercel), x64 Windows, ARM64 macOS, ARM64 Linux — anywhere `pg` runs, which is everywhere Node runs. That's a real bonus, not just a workaround.

## What I deliberately did NOT build

| Cut | Why |
| --- | --- |
| Real auth (NextAuth, OAuth) | Brief explicitly permits simulated users; real auth is ~90 min of yak-shaving with no judgment signal |
| `.docx` upload | Adds `mammoth` or similar dep; .txt/.md covers the "import content" intent; the brief says it's fine to limit types if stated clearly |
| Granular share roles (VIEW vs EDIT) | Listed as stretch in brief; not required for MVP demo. Schema/types shaped to accept it later |
| Real-time collaboration (CRDT, Yjs) | Listed as stretch; correctly implementing this is a multi-day project, not an MVP slice |
| Document deletion UI | API supports DELETE; UI button is one of the first cuts to add post-submission |
| Comment / suggestion mode | Stretch. Adds significant data model and UI surface |
| Version history | Stretch. Worth doing, but the brief says explicitly not to sacrifice core for stretch |
| Export to PDF / Markdown | Stretch. TipTap's HTML can be round-tripped; export is a thin wrapper, but not for MVP |

Each of these is shaped to be addable in 1–4 hours apiece, in the order listed.

## What I'd build next, with 2-4 more hours

In priority order:

1. **Document deletion** (15 min). API exists — just wire a "Delete" button on the doc list with a confirm dialog. Surprisingly absent for an MVP and easy to add.
2. **Granular share permissions** (45 min). Add `Share.permission ENUM('VIEW', 'EDIT')` column, surface a select in `ShareModal`, branch `canWrite`. Tests should grow accordingly.
3. **Real-time collaboration indicators** (60 min). Show "Bob is viewing" via a tiny presence channel using Server-Sent Events. Doesn't require a CRDT — just a heartbeat.
4. **Export to Markdown** (30 min). Reverse the TipTap-HTML→Markdown trip; expose a "Download" button in the editor.
5. **CI** (45 min). GitHub Action: install, build, test on PR. Lock down deployment to green CI only via Vercel.

## Things I would NOT do, even with more time

- Replace simulated auth with NextAuth before there's a real production use case. It's a yak-shave that doesn't change the demonstrable behavior.
- Add a UI design system (shadcn, Mantine) for an MVP this small. Tailwind utilities are the right call for ~4 components.
- Replace `pg` with Drizzle or Knex. The current SQL is direct, typed, and auditable; introducing an ORM is added complexity without a payoff at this size.

## Files worth a closer reviewer read

- `src/lib/db.ts` — the entire data layer in one file
- `src/lib/permissions.ts` — pure security logic, fully tested
- `src/app/doc/[id]/EditorClient.tsx` — TipTap wiring, debounced autosave, permission-gated Share button
- `prisma/seed.ts` — idempotent seed that also bootstraps schema if needed
