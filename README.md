# Ajaia Docs

A lightweight, Google Docs–style collaborative editor built for the Ajaia Technical Program & Project Manager / AI Implementation Manager assessment. Built in roughly four hours with deliberate, called-out scope cuts.

**Live URL:** <https://ajaia-docs-n9hwruqle-mekala27-45s-projects.vercel.app>
**Walkthrough video:** <https://www.loom.com/share/fbdadd59e9ca477bbaa2123bf75e83df>
**Source code:** <https://github.com/mekala27-45/ajaia-docs>

## What works end to end

- Create, rename, edit, save, and reopen documents (autosave on edit, debounced 800 ms)
- Rich-text formatting: bold, italic, underline, H1 / H2 / H3, paragraphs, bulleted and numbered lists, undo / redo
- File upload: `.txt` and `.md` files become new editable documents (`.md` rendered with an in-house parser aligned to the editor's supported nodes)
- Sharing model: document owner grants and revokes access via an in-app modal; the home page splits **Owned by you** vs **Shared with you**
- Persistence in Postgres (Neon) via raw `pg` queries
- Simulated multi-user auth via top-right user switcher (Alice, Bob, Charlie are seeded)
- One Vitest unit test covering permission logic (5 cases, including null and empty-shares edge cases)
- Clear error states for: missing DB, missing user, forbidden access, oversized uploads, unsupported file types

## What was deliberately deprioritized

See `ARCHITECTURE.md`. Headlines:

- Real auth (NextAuth, OAuth, magic links) — replaced with a transparent simulated user switcher (the brief explicitly permits this)
- `.docx` upload — limited to `.txt` and `.md` to keep the parser dependency-free and predictable
- Granular share roles (VIEW vs EDIT) — single share level for MVP; the type system is shaped to accept the field when added
- Real-time collaboration — every change is autosaved, but two users editing simultaneously will last-write-wins
- Document deletion UI — the API supports DELETE; UI affordance is the first thing to ship next

## Local setup

Prerequisites: Node 18+, npm, a free [Neon](https://neon.tech) Postgres instance.

```powershell
npm install
copy .env.example .env
# paste your Neon pooled connection string into .env
npm run db:push    # creates User, Document, Share tables
npm run db:seed    # seeds Alice, Bob, Charlie + a sample doc
npm run dev
```

Open <http://localhost:3000>.

> If `npm run db:push` is unavailable on your machine for any reason (e.g. Prisma CLI on rare platforms), `npm run db:seed` will create the schema itself via `CREATE TABLE IF NOT EXISTS` — the seed script is fully self-bootstrapping.

## Run the test

```powershell
npm test
```

Should print `Tests 5 passed (5)`.

## Seeded test accounts

| Name | Email |
| --- | --- |
| Alice Chen | alice@ajaia.test |
| Bob Patel | bob@ajaia.test |
| Charlie Rodriguez | charlie@ajaia.test |

Switch between them using the dropdown in the top-right header. The current user is stored in a cookie (`currentUserId`) and read on every request.

## Deployment (Vercel)

1. Push this folder to a GitHub repo.
2. In <https://vercel.com>, click **Add New… → Project**, import the repo.
3. In the project's **Settings → Environment Variables**, add:
   - `DATABASE_URL` — your Neon pooled connection string (the same one in `.env`)
4. Click **Deploy**. The build runs `prisma generate && next build`; both succeed on Vercel's Linux x64 runtime.
5. After the first deploy, the schema is already live (you ran `npm run db:push` and `npm run db:seed` against the same Neon DB locally).

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 14 (App Router) | Single-language full-stack, fast deploy on Vercel |
| Editor | TipTap (StarterKit + Underline) | Drop-in rich-text with bold/italic/underline/headings/lists |
| Styling | Tailwind CSS | Utility-first, no design-system overhead for an MVP |
| Database | Postgres (Neon free tier) | Serverless, zero-config, generous free tier |
| Data access | Raw `pg` (`node-postgres`) | Pure-JS driver — works on every CPU architecture (see `ARCHITECTURE.md`) |
| Migrations | Prisma CLI (`prisma db push`) only | Schema-first migrations without depending on Prisma's runtime |
| Auth | Cookie-based simulated user picker | Brief explicitly permits this; saves ~1.5 hr vs real auth |
| Tests | Vitest | Native ESM, fast, zero-config |
| Deploy | Vercel | Git-connected, free tier, auto-deploys on push |

## Project structure

```
ajaia-docs/
├─ prisma/
│  ├─ schema.prisma          # tables (used by `prisma db push` only)
│  └─ seed.ts                # idempotent seed script using raw pg
├─ src/
│  ├─ lib/
│  │  ├─ db.ts               # pg pool + typed query helpers (the real data layer)
│  │  ├─ currentUser.ts      # cookie-based simulated auth
│  │  ├─ permissions.ts      # pure functions — fully unit tested
│  │  └─ actions.ts          # server actions for setting current user cookie
│  ├─ components/            # UserSwitcher, ShareModal, NewDocButton, FileUploadButton
│  └─ app/
│     ├─ layout.tsx          # header + user switcher
│     ├─ page.tsx            # doc list (owned vs shared)
│     ├─ doc/[id]/           # editor view (TipTap)
│     └─ api/                # documents, share, upload, users routes
└─ tests/
   └─ permissions.test.ts    # 5 cases, edge cases included
```

## Notes for reviewers

- The simulated user switcher is the most efficient way to demo the share flow. You can run the entire end-to-end test (Alice creates → shares with Bob → Bob edits) without leaving one browser window.
- The architecture note (`ARCHITECTURE.md`) explains the most interesting tradeoff in this build: replacing Prisma's native runtime with raw `pg`. That's a real engineering decision made under time pressure and worth a read.
- The AI usage note (`AI_WORKFLOW.md`) shows where AI sped me up and — more importantly — three places where I overrode AI suggestions and why.
