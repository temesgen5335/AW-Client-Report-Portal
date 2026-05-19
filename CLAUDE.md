# CLAUDE.md — AW Client Report Portal

Project rules. Read before any non-trivial change. Authoritative when it conflicts with general knowledge.

> ⚠️ **Next.js 16.2** is installed. APIs and conventions have breaking changes from Next 14/15. See [AGENTS.md](AGENTS.md) and consult `node_modules/next/dist/docs/` when in doubt. Heed deprecation notices.

---

## 0. Mission

Build a 2-hour deployable demo of a portal that replaces a 3-person financial planning firm's manual quarterly report workflow with structured data entry + automated math + branded PDF generation (SACS cashflow + TCC net worth).

Source documents:
- [docs/initial-prompt.md](docs/initial-prompt.md) — assessment context and evaluation criteria
- [docs/PRD AI Engineer Test.pdf](docs/PRD%20AI%20Engineer%20Test.pdf) — full PRD v1.0

---

## 1. Hard constraints (do not violate)

- **Time cap:** 2 hours of build time. Quality of demo > completeness of feature set.
- **No AI in V1.** PRD explicitly excludes it. Do not add LLM features as "stretch."
- **No live external integrations.** Schwab, Plaid, RightCapital, Zillow, Pinnacle, Dropbox, Canva API are all V2+. Manual entry only.
- **No auth.** 3-user internal tool, demo only. Note as V1.1.
- **All financial math is deterministic.** No estimation, no AI rounding. Pure arithmetic.

---

## 2. Calculation rules — must be EXACT

Direct quotes from Rebecca and the PRD acceptance criteria. Any deviation is a defect.

### SACS (cashflow)
- `Excess = Inflow − Outflow`
- `Private Reserve Target = (6 × Outflow) + Σ insurance deductibles`
- Inflow = client's monthly take-home pay (post-tax)
- Outflow = agreed monthly expense budget (rounded UP from actuals to create a buffer)
- `Floor = $1,000` — always, never edit. Bank account minimum buffer.

### TCC (net worth)
- `Client1 Retirement Total = Σ balances of accounts where owner=client1 AND type=retirement`
- `Client2 Retirement Total = Σ balances of accounts where owner=client2 AND type=retirement`
- `Non-Retirement Total = Σ balances where type=non-retirement` — **does NOT include trust**
- `Grand Total Net Worth = Client1 Retirement + Client2 Retirement + Non-Retirement + Trust`
- `Liabilities Total = Σ liability balances` — **displayed separately, NEVER subtracted from net worth**

Rebecca, 26:15: *"we do not subtract liabilities from their net worth, they're just a separate box"*
Rebecca, 24:28: *"we do not add the trust in... the non-retirement total is only the accounts, not the trust"*

Math lives in [lib/calculations.ts](lib/calculations.ts) as pure functions. No math in components or PDF templates.

---

## 3. Data model rules

- A `Client` is a household (single or married). Married households have `client1` + `client2`.
- Every `Account` belongs to one client (household) with `owner ∈ {client1, client2, joint}` and `type ∈ {retirement, non_retirement, liability}`.
- Joint accounts are non-retirement only.
- A `Report` is a snapshot tied to a quarter. Balances are stored per-report (immutable history) so "previous quarter value" autofill works.
- Trust is modeled on `Client` (single primary residence per household), not as an `Account` — avoids confusion with the non-retirement total rule.
- Static client data (salary, budget, account structure) lives on `Client`, NOT duplicated into `Report`.

---

## 4. UI rules

- **Cannot generate report with missing required fields.** Disable the generate button until every dynamic balance is filled.
- **Live totals.** Every calculation updates in real time as the user types. No "Calculate" button.
- **Last quarter's values shown as reference next to each field.** Plus a "use last value" affordance.
- **Manual override allowed on every field**, including computed ones (user types over the calc).
- **No re-entering static info per quarter.** Pre-fill everything from the client profile.
- **Currency format:** `$1,234,567` — comma separators, no cents, rounded to whole dollars.
- **Non-technical user target.** Maryann is an executive assistant; UI must be obvious without a tutorial.

---

## 5. PDF rules

- **Fixed layout. Nothing shifts.** Rebecca, 13:57: *"We want the form set so nothing can move."*
- **Two outputs per report:** SACS and TCC. Generated as separate PDFs.
- **SACS structure:**
  - Page 1: cashflow bubble diagram — green Inflow → red Outflow (red arrow with X) → blue arrow → blue Private Reserve. Monthly dollar amounts on each.
  - Page 2: Private Reserve balance, investment account balance (sum of non-retirement balances), target savings number.
  - Header: client name + report date.
- **TCC structure:**
  - Header: green client info bubbles (names, ages, DOB, last4 SSN).
  - Top: retirement accounts grouped by Client1 / Client2 (variable count, 1–6 per spouse).
  - Bottom: non-retirement accounts (variable count, 1–6, joint or per-spouse).
  - Center: trust (property address + Zillow value).
  - Side: liabilities section — type, interest rate, balance (1–3 typical).
  - Gray summary boxes: Client1 Retirement Total, Client2 Retirement Total, Non-Retirement Total, Grand Total.
- **Branding color:** blue (firm's primary).
- **Library:** [`@react-pdf/renderer`](https://react-pdf.org/) — no Python subprocess, no server binaries.
- PDF components live in [components/pdfs/](components/pdfs/). Each is a pure function of `{client, report, calculations}`.

---

## 6. Scope cuts — do NOT build in V1

- Canva API export
- Dropbox auto-save
- Monthly email distribution
- RightCapital, Schwab, Plaid, Zillow, Pinnacle integrations
- Client-facing expense worksheet
- Onboarding automation agent
- Authentication / multi-tenancy

If a "wouldn't it be cool if…" idea isn't on the MUST/NICE list in §7, the answer is no.

---

## 7. Scope — what IS in V1

### MUST HAVE
1. Project scaffold + DB schema + seeded sample client
2. Client list page + add/edit client form
3. Report data-entry form with live-computed totals
4. SACS PDF (2-page, fixed-layout)
5. TCC PDF (variable bubble layout)
6. Download buttons + minimal report list

### NICE TO HAVE
- "Use last value" autofill from previous quarter
- Report history page per client
- Polish: empty states, loading skeletons, toasts
- Vercel deploy

---

## 8. Assumptions (documented for the Loom)

| ID | Gap | Assumption |
|---|---|---|
| A1 | No reference images attached for SACS/TCC layout | Reconstruct from PRD prose; not pixel-matching a file unseen |
| A2 | "Data Point List" doc not provided | Field inventory derived from User Stories 1–3 |
| A3 | Insurance deductible entry mechanism unspecified | Editable list of `{label, amount}` on client profile |
| A4 | "Investment account balance (Schwab)" on SACS Page 2 is singular but clients have multiple Schwab accounts | Use sum of non-retirement balances; show breakdown line items |
| A5 | Married/joint account modeling not explicit | `owner ∈ {client1, client2, joint}`; joint counts toward non-retirement total only |
| A6 | Quarter selection | Auto-suggest current quarter; allow override |
| A7 | Currency formatting | `$1,234,567` — comma-separated, no cents |
| A8 | Auth | Out of scope for demo |

---

## 9. Tech stack — locked

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **UI:** Tailwind v4 + shadcn/ui
- **DB:** Prisma + SQLite locally, Vercel Postgres in production
- **PDF:** `@react-pdf/renderer`
- **Deploy:** Vercel
- **Validation:** Zod on every API route + every form
- **No FastAPI, no Python** — single-runtime deploy wins in a 2-hour window

---

## 10. Coding rules

- **No comments unless explaining a non-obvious WHY.** Well-named identifiers are the documentation.
- **No defensive code for impossible states.** Trust internal invariants; validate only at boundaries.
- **No abstractions until there are 3 concrete callers.** Inline duplication beats premature `utils.ts`.
- **No `any`.** Type everything. Prefer `unknown` + narrow when truly dynamic.
- **Server Components by default.** Mark `'use client'` only when you need state/effects/handlers.
- **Calculations are pure functions** in [lib/calculations.ts](lib/calculations.ts). UI and PDF code import them, never duplicate them.
- **File references in chat use markdown links.**

---

## 11. Definition of done (for the demo)

- All 6 MUST-HAVE items work end-to-end with the seeded client
- One click from client list → generated SACS PDF download
- One click from client list → generated TCC PDF download
- No console errors during the happy path
- Deployed link works in incognito
- README has: setup, env vars, one-line "what this is", live link

---

## 12. Domain glossary

| Term | Meaning |
|---|---|
| SACS | Simple Automated Cash Flow — one-page cashflow diagram |
| TCC | Total Client Chart — one-page net worth overview |
| Inflow | Client's monthly take-home pay (post-tax) |
| Outflow | Agreed monthly expense budget (rounded up from actuals) |
| Private Reserve | High-yield savings account where excess accumulates |
| Trust | Usually the client's primary residence; Zillow Zestimate value |
| Floor | $1,000 minimum bank balance — never changes |
| PreciseFP | Firm's onboarding questionnaire tool — closest thing to a CRM |

---

## 13. When in doubt

1. Re-read §2 (calculation rules) — defects here are the most expensive.
2. Re-read §1 (hard constraints) — adding scope kills the demo.
3. Ship the seeded happy path first. Polish second. Nice-to-haves never.
