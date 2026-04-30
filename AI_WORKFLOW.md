# AI Workflow Note — Ajaia Docs

The brief asks for "practical AI usage, not volume of AI usage." This document is a real, honest log of where AI sped me up, where AI suggestions got rejected, and how correctness was verified.

## Tools used

- **Anthropic Claude (Sonnet 4.6)** — primary thinking partner. Used for stack selection, scaffolding the entire codebase, error diagnosis, and writing this documentation. Driven through a desktop client with file-write capability so generated code lands directly in the project.
- **PowerShell + Node 24 ARM64 toolchain** — the actual execution environment. AI generated commands; I ran them.
- **`file` command (Linux/MSYS)** — used to inspect a binary that Prisma was trying to load, to confirm an architecture mismatch (see "Featured story" below).
- **TipTap docs** (read manually) — to confirm StarterKit included the formatting nodes I needed before committing to it.

I did **not** use a code-completion tool inline (Cursor/Copilot) for this build. The whole project was AI-generated up front, then I ran/tested/iterated. That separation is deliberate — it forces explicit judgment moments instead of accept-the-suggestion drift.

## Where AI materially sped up the work

- **Stack selection (~3 min, saved ~30 min).** Asked AI to evaluate Next.js 14 + TipTap + Prisma + Vercel + Neon vs. Flask + Quill.js + SQLite + Render. AI laid out trade-offs (deploy speed, AI-tool generation reliability, single language); I picked the Next.js path consciously.
- **Project scaffolding (~5 min, saved ~2 hours).** AI generated all 30 initial files (config, schema, lib, components, API routes, tests) in one parallel batch, ready to `npm install` against. Hand-typing this from scratch would have eaten most of the time budget.
- **TipTap toolbar wiring.** AI knew the `editor.chain().focus().toggleBold().run()` pattern and the `editor.isActive('bold')` highlight check. Saved 20 min of doc-reading.
- **`ON CONFLICT DO NOTHING` upserts.** When refactoring to raw `pg`, AI volunteered the idiomatic upsert form for our share-grant flow, which is exactly what we'd want.
- **Documentation (this file, README, ARCHITECTURE).** AI drafted; I edited for tone, accuracy of the real engineering decisions, and to remove unnecessary verbosity.

## Where I changed or rejected AI-generated output

These are the moments I think reflect the rubric's "without sacrificing engineering standards" line.

### 1. Rejected: upgrading Prisma to v7 to fix the ARM64 issue

When the first Prisma binary error hit, AI initially offered "upgrade to `prisma@latest`" as a one-line fix. I read the v7 migration guide before running it and saw that v7 removes `url = env(...)` from `schema.prisma` (replaced by `prisma.config.ts`), changes the runtime client structure, and requires a database adapter. **That's not a fix, that's a refactor.** I rejected v7, asked AI to pin to `prisma@^6` instead (proven, Node 24-compatible), and saved ~30 min on a dead-end migration.

### 2. Rejected: AI's first adapter-pg version pin

After installing `@prisma/adapter-pg` with `npm install @prisma/adapter-pg pg dotenv`, npm pulled `7.8.0` (the latest) — but our Prisma client was 6.19. AI didn't catch the version mismatch initially. I caught it by reading the `package.json` diff and recognized the major-version-skew pattern. We pinned `@prisma/adapter-pg@^6.19.3` to match the client. The original install would have silently fallen back to the native engine, which is exactly what was happening.

### 3. Rejected: trying the new `prisma-client` generator as the ARM64 fix

AI was confident the new generator would skip the native binary because it uses a WASM runtime. I let it try (3 min cost). When it produced *the same crash*, I didn't escalate to "fix the WASM toggle" — I stopped, checked `node_modules/.prisma/client/`, ran `file query_engine-windows.dll.node` to confirm the binary architecture, and made the call to abandon Prisma's runtime entirely. That's the moment "show your process" became most useful — the failure path was diagnostic, not just an error.

### 4. Tightened: error handling and validation

AI's first cut of the API routes had loose validation (e.g., title was just `body.title.trim()` with no length cap). I tightened to 200-char title limit, 1MB content limit, 2MB upload limit, explicit content-type checks, and explicit 400/403/404 status codes. These are small things; they're also where the rubric's "code quality" signal hides.

### 5. Added: edge-case tests

AI proposed three test cases (owner, sharee, unrelated). I added two more: null/undefined user (security regression risk) and a doc with no shares (boundary case for the `.some()` check). Five cases is still tiny — but it covers every branch of `permissions.ts`.

## How correctness was verified

| Aspect | Verification method |
| --- | --- |
| Editor formatting | Manual click-through of every toolbar button — bold, italic, underline, H1/H2/H3, lists, undo/redo |
| Save / persistence | Edit → wait 1s → reload → verify content reappears |
| Share flow | Alice creates doc → shares with Bob → switch user dropdown → Bob sees doc under "Shared with you" → Bob edits → switch back → Alice sees Bob's change |
| File upload | Imported `test.md` with all five formatting types, confirmed editor showed them correctly |
| Permission edge cases | 5-case Vitest unit test, all green |
| Architecture mismatch hypothesis | Used `file` on the failing `.dll.node` to confirm `PE32+ x86-64`. Empirical, not vibes |
| Build | `npm run build` succeeds locally and on Vercel deploy |

## What this AI workflow changed about how I'd work day 1 at Ajaia

- I treat AI as a **strong intern with a perfect memory and zero ego**. Great at scaffolding, fast research, and pattern-matching. Needs supervision on version pinning, migration guides, and "is this fix actually a fix or a refactor in disguise."
- The "show your process" rule is the right rule. Every AI suggestion that I rejected here was rejected because I read the actual artifact (migration guide, package.json diff, binary architecture) before acting on the AI summary. That's the workflow I'd push for on the team.
- AI is great at **narrowing options**, not picking. The Neon-driver-adapter vs. pg-driver-adapter call was mine — pg is more portable, simpler, and equally fast for this scale. AI laid out both equally; the choice was a judgment call.

## What I'd do differently next time

- Run `file` (or the Node equivalent) on the Prisma binary as the **second** debug step, not the seventh. I knew Windows ARM64 was unusual; I should have suspected the binary architecture mismatch sooner.
- Pin all versions explicitly in `package.json` from the start. The `@prisma/adapter-pg` major-version-skew issue would have been caught at install time, not at runtime.
