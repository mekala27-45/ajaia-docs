# Submission — Ajaia Docs

Candidate: **Ajay Mekala** (mekalaajayk@gmail.com)
Role: **Technical Program & Project Manager / AI Implementation Manager**

## Live deployment

- **Live URL:** <https://ajaia-docs-n9hwruqle-mekala27-45s-projects.vercel.app>
- **Walkthrough video:** <https://www.loom.com/share/fbdadd59e9ca477bbaa2123bf75e83df>
- **Source code (GitHub):** <https://github.com/mekala27-45/ajaia-docs>

> The live URL is hosted on Vercel free tier with the production database on Neon free tier. No credentials are required to test — the simulated user switcher in the top-right header lets reviewers walk the entire share flow in one browser tab.

## Test accounts (no login required)

The app uses a top-right user-switcher dropdown. Three users are pre-seeded:

| Name | Email |
| --- | --- |
| Alice Chen | alice@ajaia.test |
| Bob Patel | bob@ajaia.test |
| Charlie Rodriguez | charlie@ajaia.test |

Alice owns the seeded "Welcome to Ajaia Docs" document. To demonstrate sharing end-to-end, log in as Alice → click **Share** → grant access to Bob → switch to Bob → see the doc under **Shared with you** → edit it → switch back to Alice → see Bob's edits.

## What's included

| File | Purpose |
| --- | --- |
| `README.md` | What the app does, how to set up locally, how to deploy |
| `ARCHITECTURE.md` | High-level architecture, data model, deliberate scope cuts, what to build next |
| `AI_WORKFLOW.md` | Real log of where AI sped me up, where I rejected/changed AI output, and how correctness was verified |
| `SUBMISSION.md` | This file — checklist + URLs |
| `package.json` | Dependencies and scripts |
| `prisma/schema.prisma` | Schema (used by `prisma db push` only — runtime uses raw `pg`) |
| `prisma/seed.ts` | Idempotent seed script (also bootstraps schema if needed) |
| `src/` | Application source (Next.js App Router, components, API routes, data layer) |
| `tests/permissions.test.ts` | Unit test for the permission helpers (5 cases, all passing) |

## How to evaluate (3-minute path)

1. Open the **Live URL** above.
2. You're auto-acting as the first seeded user (Alice). Click "Welcome to Ajaia Docs" to open the editor.
3. Try the toolbar — bold, italic, underline, headings, lists. Notice the "Saving… / Saved" indicator.
4. Click **Share** → grant access to Bob → click Done.
5. Top-right dropdown → switch to **Bob Patel**. Reload.
6. Click home, see the doc under **"Shared with you"**, click in, edit it.
7. Switch back to Alice. Refresh the doc — Bob's edits are there.
8. From the home page (as any user), try **Upload .txt / .md** with a small Markdown file.

## Constraints honored

- ✅ Fully scoped — all five core capabilities work end to end
- ✅ Deployed and reviewable via the live URL
- ✅ No required paid services (Neon free tier, Vercel free tier)
- ✅ One meaningful unit test (`tests/permissions.test.ts`, 5 cases)
- ✅ Architecture note explaining what was prioritized and why
- ✅ AI workflow note explaining tools, leverage, and rejected suggestions
- ✅ Local setup and run instructions in `README.md`

## Known limitations / partial features

- **Document deletion** — API supports DELETE; UI button not added. ~15 min to wire.
- **Real-time collaboration** — autosave is debounced 800 ms; two users editing at once is last-write-wins. Listed as stretch in the brief.
- **Granular share roles** — single share level (read+edit). Type system shaped for VIEW vs EDIT extension. Listed as stretch.

These were intentional cuts to ship a focused, working slice. See `ARCHITECTURE.md` for the full list and the "what I'd build next" priorities.
