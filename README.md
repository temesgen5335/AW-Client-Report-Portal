# AW Client Report Portal

A working demo of a portal for a 3-person financial planning firm that replaces a manual full-day quarterly workflow with structured data entry + automated math + branded PDF reports (SACS cashflow and TCC net worth).

Built as a Sagan Recruitment AI Automation Engineer technical assessment. See [docs/](docs/) for the PRD, original brief, and sample generated PDFs.

## What it does

1. **Client profile** — enter household details once: names, DOB, SSN last 4, monthly salary, expense budget, insurance deductibles, account structure, trust property.
2. **Quarterly report** — click "Generate report" on a client. The portal shows a structured form pre-filled with static data and last quarter's values, with blanks for the new balances. Math updates live as you type. The Generate button stays disabled until every required balance is entered.
3. **Polished PDFs** — one click downloads pixel-stable SACS (cashflow diagram, 2 pages) and TCC (net worth overview with variable account bubbles) PDFs.

## Live demo

> Deployed link: _to be added after Vercel deploy_

Seeded with one sample household (James & Sarah Whitman) and one prior-quarter report. Click them on `/clients` to see the flow.

## Stack

- **Next.js 16** (App Router) · TypeScript · Tailwind v4
- **Prisma 7** + SQLite (driver-adapter pattern)
- **`@react-pdf/renderer`** for PDF generation — no Python subprocess
- **Zod** validation at every API boundary
- Single-runtime deploy on Vercel

## Local setup

```bash
npm install
npx prisma migrate dev          # creates dev.db
npm run db:seed                 # adds sample client + prior report
npm run dev                     # http://localhost:3000
```

`DATABASE_URL` is set in `.env` (created by `prisma init`). Default is `file:./dev.db`.

## Project layout

```
app/
  clients/                            # list, detail, edit
    [id]/reports/                     # report entry + view
  api/
    clients/                          # POST, PATCH
    reports/                          # POST + per-report GET sacs/tcc PDFs
components/
  client-form.tsx                     # shared create/edit form
  report-entry-form.tsx               # live-totaling balance entry
  pdfs/sacs.tsx                       # cashflow diagram PDF
  pdfs/tcc.tsx                        # net worth bubble PDF
lib/
  calculations.ts                     # pure math — the single source of truth
  format.ts                           # $ + date formatting, age calc
  types.ts                            # Zod schemas + TS types
  db.ts                               # Prisma client (driver adapter)
prisma/
  schema.prisma                       # Client, Account, Report, Balance
  seed.ts                             # sample household
docs/
  PRD AI Engineer Test.pdf            # source PRD
  initial-prompt.md                   # build brief
  sacs.pdf · tcc.pdf                  # sample generated outputs
CLAUDE.md                             # build governance (rules + scope cuts)
```

## Calculation rules (must be exact)

All math lives in [lib/calculations.ts](lib/calculations.ts) and is used by both the UI live-totals panel and the PDF generators. Single source of truth.

| Rule | Formula |
|---|---|
| SACS excess | `Inflow − Outflow` |
| Private Reserve target | `6 × outflow + Σ insurance deductibles` |
| Client retirement total | `Σ retirement balances filtered by owner` |
| Non-retirement total | `Σ non-retirement balances` (excludes trust) |
| Grand total net worth | `Client1 retirement + Client2 retirement + non-retirement + trust` |
| Liabilities | tracked separately — **never subtracted** from net worth |

## Decisions and trade-offs

Documented in [CLAUDE.md](CLAUDE.md) §1–§8. Highlights:

- **No AI** — PRD explicitly excludes it for V1. Followed strictly.
- **No external integrations** — Schwab, Plaid, RightCapital, Zillow, Pinnacle, Canva API, Dropbox are all V2+. Manual entry only.
- **No auth** — 3-user internal tool, demo only. V1.1 work.
- **`@react-pdf/renderer` over Python ReportLab** — keeps a single Node runtime on Vercel, no subprocess fragility.
- **SQLite locally, Postgres on Vercel** — Prisma driver-adapter pattern; one line change in `prisma/schema.prisma`.

## What's in / what's out

**Shipped (V1 must-have):**

- Client CRUD with married/joint household support
- Variable account structure (1–6 retirement accounts per spouse, 1–6 non-retirement, 0–3 liabilities)
- Quarterly report data entry with live-computed totals, "use last value" prefill, required-field gating
- SACS PDF (2-page: cashflow diagram + reserve detail)
- TCC PDF (variable bubble layout, gray summary boxes, grand-total highlight)
- Seeded sample household for immediate demo

**Deferred (documented in CLAUDE.md):** auth, Canva export, Dropbox sync, email distribution, Schwab/Plaid/RightCapital/Zillow/Pinnacle integrations, client-facing expense worksheet, onboarding automation.

## Deploy to Vercel

Local dev uses SQLite via Prisma's `better-sqlite3` driver adapter. Vercel's serverless runtime has no persistent filesystem, so production needs Postgres. Two-step swap:

### 1. Push to GitHub
```bash
gh repo create aw-client-report-portal --public --source=. --remote=origin --push
# or: create the repo via the web UI, then `git remote add origin … && git push -u origin main`
```

### 2. Import to Vercel + provision Postgres
1. In the Vercel dashboard: **Add New → Project → Import** the GitHub repo.
2. On the project's **Storage** tab: **Create Database → Postgres** (Neon-backed). Vercel auto-injects `DATABASE_URL` into all environments.
3. In the project root, swap two things before the first deploy:

   **`prisma/schema.prisma`** — change the datasource:
   ```prisma
   datasource db {
     provider = "postgresql"
   }
   ```

   **`lib/db.ts`** — swap the adapter:
   ```ts
   import { PrismaPg } from "@prisma/adapter-pg";
   // ...
   function createClient(): PrismaClient {
     const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
     return new PrismaClient({ adapter });
   }
   ```

4. Install the Postgres adapter:
   ```bash
   npm install @prisma/adapter-pg pg
   npm install -D @types/pg
   ```

5. Commit and push. Vercel rebuilds and deploys.

### 3. Run migrations + seed against production
After the first successful deploy, from your local machine with the Vercel Postgres `DATABASE_URL` exported:
```bash
npx prisma db push    # creates the schema in Postgres (no migration history needed for a demo)
npm run db:seed       # populates the sample household
```

The deployed URL now serves the seeded demo client.

> **Tradeoff documented:** I kept SQLite for local dev because it makes `npm install && npm run dev` work with zero external services. The provider swap is two files. If I were optimizing for one-click deploy instead of one-command local dev, I'd have started on Postgres.

## Time budget

Build cap: 2 hours. Actual spend tracked in [CLAUDE.md](CLAUDE.md) §1 hard constraints.
