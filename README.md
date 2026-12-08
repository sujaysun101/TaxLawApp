# Filex

Turborepo for two apps:

- **Study** (`apps/study`) — the existing Filex tax-law reference and exam-prep UI. No filing and no taxpayer data.
- **Filing** (`apps/filing`) — a consumer self-filing skeleton for tax year 2024, Form 1040 plus one W-2, federal only.

Shared packages:

- `packages/tax-schemas` — Zod snapshot for that minimal return. No Social Security number field.
- `packages/calc-engine` — a pure function that returns an **illustrative** federal result from sample wages. Not tax advice and not a real Form 1040.
- `packages/efile-adapters` — an `EfileProvider` interface and a Column Tax stub that returns “not configured” and transmits nothing.

## Run

Install once from the repo root:

```bash
npm install
```

Study app (Filex reference and exam prep) at http://localhost:3000:

```bash
npm run dev:study
```

Filing wizard at http://localhost:3001:

```bash
npm run dev:filing
```

Both apps:

```bash
npm run dev
```

Build and typecheck every workspace:

```bash
npm run build
npm run lint
```

The filing wizard is a demo. It does not create an account, accept uploads, store returns, or contact a tax partner. Do not enter real taxpayer information.

## End-to-end filing journey

The product is for people filing their own federal return. This repo is the first slice of that path. Later steps are named here so the skeleton stays pointed at them.

1. **Interview.** The taxpayer answers filing status, household, and income questions. The wizard’s household step is a sample of that interview.
2. **Documents later.** W-2 and other statements will be uploaded, read, and confirmed. This skeleton has no uploads. It asks for sample wage and withholding numbers only.
3. **Calc.** A deterministic engine turns the confirmed snapshot into line items. Today `packages/calc-engine` does a labeled toy calculation (round deductions and two fake brackets). It is not the IRS rate schedule and it is not something to file.
4. **Review.** The taxpayer sees the illustrative refund or balance due, with a banner that the figure is not filed and is not tax advice.
5. **Column Tax transmit.** Submission goes through `EfileProvider`. The Column Tax adapter is a stub: no API key, no network call, and the screen says the e-file partner is not connected and nothing was transmitted.
6. **Status.** A later build polls the partner and shows accepted, rejected, or pending. The stub status is `not_configured`.

**MeF / ERO is later.** Becoming an electronic return originator and transmitting Modernized e-File XML directly to the IRS is a follow-on phase. It does not block this skeleton. The partner adapter is the transmit path until that work exists.
