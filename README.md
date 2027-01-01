# Cato *(formerly `TaxLawApp` / Filex)*

> **Practitioner-support notice:** Cato supports tax research and deterministic TY2024 wage-only estimates (no SSN fields stored). It does not replace licensed CPA, EA, or legal tax advice, and does not file returns.

Turborepo for two apps:

- **Study** (`apps/study`) — the existing Filex tax-law reference and exam-prep UI. No filing and no taxpayer data.
- **Filing** (`apps/filing`) — a consumer self-filing skeleton for tax year 2024, Form 1040 plus one W-2, federal only.

Shared packages:

- `packages/tax-schemas` — Zod snapshot for that minimal return. No Social Security number field.
- `packages/calc-engine` — a deterministic TY2024 wage-only federal estimate for single and married filing jointly: 2024 standard deduction and ordinary brackets, tax minus withholding. No credits and no other income. Labeled a wage-only estimate, not a filed return.
- `packages/efile-adapters` — an `EfileProvider` interface and a Column Tax stub. Submit builds a local payload with no Social Security number field and returns “not configured.” Nothing is transmitted.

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
npm test
```

The filing wizard is a demo. It does not create an account, store returns, or contact a tax partner. A W-2 file, if chosen, stays in memory as a name and size only. Do not enter real taxpayer information.

## End-to-end filing journey

The product is for people filing their own federal return. This repo is the first slice of that path. Later steps are named here so the skeleton stays pointed at them.

1. **Interview.** The taxpayer answers filing status, household, and income questions. The wizard’s household step is a sample of that interview.
2. **Documents.** The wizard can attach one W-2 file. Only the file name and size are kept in memory. The file is not read, not parsed, and not uploaded. The screen says extraction is not connected.
3. **Calc.** `packages/calc-engine` computes a wage-only federal estimate for tax year 2024: wages, filing status (single or married filing jointly), the 2024 standard deduction ($14,600 single, $29,200 married filing jointly), and the 2024 ordinary rate schedule. Tax minus withholding is the refund or amount due. No credits and no other income. It is labeled a wage-only estimate, not a filed return.
4. **Review.** The taxpayer sees that estimate, with a banner that it is not filed and is not tax advice.
5. **Column Tax transmit.** Submission goes through `EfileProvider`. The Column Tax adapter builds a payload from the snapshot (no Social Security number field), then returns not configured. There is no API key and no network call, and the screen says nothing was transmitted.
6. **Status.** A later build polls the partner and shows accepted, rejected, or pending. The stub status is `not_configured`.

**MeF / ERO is later.** Becoming an electronic return originator and transmitting Modernized e-File XML directly to the IRS is a follow-on phase. It does not block this skeleton. The partner adapter is the transmit path until that work exists.
