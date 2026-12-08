import type { FilingStatus, ReturnSnapshot } from "@filex/tax-schemas";

/**
 * Wage-only federal income tax for tax year 2024.
 *
 * Ordinary rate schedule and standard deduction from Rev. Proc. 2023-34
 * §§ 3.01 and 3.15 (single and married filing jointly only).
 * Wages minus the standard deduction, then the ordinary brackets.
 * No credits, no other income, and no extra standard deduction for age or blindness.
 *
 * The result is a wage-only estimate, not a filed return and not tax advice.
 * Tax is rounded to the nearest dollar (half up), the same whole-dollar
 * convention as Form 1040. This is the rate schedule, not the under-$100,000 tax table.
 */

export const WAGE_ONLY_LABEL = "wage-only estimate, not a filed return.";

export const STANDARD_DEDUCTION_2024 = {
  single: 14_600,
  married_filing_jointly: 29_200,
} as const;

export type WageOnlyFilingStatus = keyof typeof STANDARD_DEDUCTION_2024;

/** IRS base tax at the bracket floor, in cents, including the half-dollar amounts. */
interface Bracket {
  /** Taxable income in cents must be greater than this to use the bracket. */
  overCents: number;
  baseTaxCents: number;
  ratePercent: number;
}

const SINGLE_BRACKETS: readonly Bracket[] = [
  { overCents: 0, baseTaxCents: 0, ratePercent: 10 },
  { overCents: 1_160_000, baseTaxCents: 116_000, ratePercent: 12 },
  { overCents: 4_715_000, baseTaxCents: 542_600, ratePercent: 22 },
  { overCents: 10_052_500, baseTaxCents: 1_716_850, ratePercent: 24 },
  { overCents: 19_195_000, baseTaxCents: 3_911_050, ratePercent: 32 },
  { overCents: 24_372_500, baseTaxCents: 5_567_850, ratePercent: 35 },
  { overCents: 60_935_000, baseTaxCents: 18_364_725, ratePercent: 37 },
];

const MARRIED_FILING_JOINTLY_BRACKETS: readonly Bracket[] = [
  { overCents: 0, baseTaxCents: 0, ratePercent: 10 },
  { overCents: 2_320_000, baseTaxCents: 232_000, ratePercent: 12 },
  { overCents: 9_430_000, baseTaxCents: 1_085_200, ratePercent: 22 },
  { overCents: 20_105_000, baseTaxCents: 3_433_700, ratePercent: 24 },
  { overCents: 38_390_000, baseTaxCents: 7_822_100, ratePercent: 32 },
  { overCents: 48_745_000, baseTaxCents: 11_135_700, ratePercent: 35 },
  { overCents: 73_120_000, baseTaxCents: 19_666_950, ratePercent: 37 },
];

const BRACKETS: Record<WageOnlyFilingStatus, readonly Bracket[]> = {
  single: SINGLE_BRACKETS,
  married_filing_jointly: MARRIED_FILING_JOINTLY_BRACKETS,
};

export interface WageOnlyFederalResult {
  wageOnly: true;
  label: typeof WAGE_ONLY_LABEL;
  taxYear: 2024;
  filingStatus: WageOnlyFilingStatus;
  totalWages: number;
  federalWithholding: number;
  standardDeduction: number;
  taxableIncome: number;
  /** Ordinary income tax in whole dollars. No credits are applied. */
  incomeTax: number;
  /** Positive: refund. Negative: amount due. */
  refundOrAmountDue: number;
}

export function isWageOnlyFilingStatus(
  status: FilingStatus
): status is WageOnlyFilingStatus {
  return status === "single" || status === "married_filing_jointly";
}

function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

function fromCents(cents: number): number {
  return cents / 100;
}

function applicableBracket(
  taxableCents: number,
  brackets: readonly Bracket[]
): Bracket {
  let chosen = brackets[0];
  for (const bracket of brackets) {
    if (taxableCents > bracket.overCents) chosen = bracket;
  }
  return chosen;
}

/** Nearest dollar, half up, from an exact hundredths-of-a-cent total. */
function roundHalfUpToDollar(hundredthsOfACent: number): number {
  if (hundredthsOfACent <= 0) return 0;
  return Math.floor((hundredthsOfACent + 5_000) / 10_000);
}

function incomeTaxDollars(taxableCents: number, bracket: Bracket): number {
  const excessCents = taxableCents - bracket.overCents;
  const hundredths =
    bracket.baseTaxCents * 100 + excessCents * bracket.ratePercent;
  return roundHalfUpToDollar(hundredths);
}

export function computeWageOnlyFederal(
  snapshot: ReturnSnapshot
): WageOnlyFederalResult {
  if (!isWageOnlyFilingStatus(snapshot.filingStatus)) {
    throw new Error(
      "Wage-only estimate supports single and married filing jointly only."
    );
  }

  const wagesCents = snapshot.w2s.reduce(
    (sum, form) => sum + toCents(form.wages),
    0
  );
  const withholdingCents = snapshot.w2s.reduce(
    (sum, form) => sum + toCents(form.federalWithholding),
    0
  );
  const standardDeductionCents = toCents(
    STANDARD_DEDUCTION_2024[snapshot.filingStatus]
  );
  const taxableCents = Math.max(0, wagesCents - standardDeductionCents);
  const bracket = applicableBracket(
    taxableCents,
    BRACKETS[snapshot.filingStatus]
  );
  const incomeTax = incomeTaxDollars(taxableCents, bracket);
  const refundCents = withholdingCents - incomeTax * 100;

  return {
    wageOnly: true,
    label: WAGE_ONLY_LABEL,
    taxYear: snapshot.taxYear,
    filingStatus: snapshot.filingStatus,
    totalWages: fromCents(wagesCents),
    federalWithholding: fromCents(withholdingCents),
    standardDeduction: fromCents(standardDeductionCents),
    taxableIncome: fromCents(taxableCents),
    incomeTax,
    refundOrAmountDue: fromCents(refundCents),
  };
}
