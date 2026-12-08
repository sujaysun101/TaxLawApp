import type { FilingStatus, ReturnSnapshot } from "@filex/tax-schemas";

/**
 * ILLUSTRATIVE ONLY. Not tax advice, not a Form 1040, and not a number anyone
 * should file. Round toy constants stand in for a real year-versioned rule pack.
 */

export const ILLUSTRATIVE_DISCLAIMER =
  "Illustrative estimate only. This is not tax advice, not a completed Form 1040, and it has not been filed with the IRS.";

/** Toy standard deductions. These are demo round numbers, not IRS amounts. */
const TOY_STANDARD_DEDUCTION: Record<FilingStatus, number> = {
  single: 14_000,
  married_filing_jointly: 28_000,
  married_filing_separately: 14_000,
  head_of_household: 21_000,
  qualifying_surviving_spouse: 28_000,
};

/** Toy dollars removed from tax per dependent. Not the Child Tax Credit. */
const TOY_DEPENDENT_CREDIT = 200;

export interface IllustrativeFederalResult {
  illustrative: true;
  disclaimer: string;
  taxYear: 2024;
  filingStatus: FilingStatus;
  totalWages: number;
  federalWithholding: number;
  toyStandardDeduction: number;
  toyDependentCredit: number;
  taxableIncome: number;
  illustrativeTax: number;
  /** Positive: toy refund. Negative: toy balance due. */
  refundOrAmountDue: number;
}

function roundDollars(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/**
 * Two toy brackets: 10% of the first $10,000 of taxable income, 20% above that.
 * Not the Internal Revenue Code rate schedule.
 */
function toyBracketTax(taxableIncome: number): number {
  const firstBand = Math.min(taxableIncome, 10_000);
  const remainder = Math.max(0, taxableIncome - 10_000);
  return firstBand * 0.1 + remainder * 0.2;
}

export function computeIllustrativeFederal(
  snapshot: ReturnSnapshot
): IllustrativeFederalResult {
  const totalWages = snapshot.w2s.reduce((sum, form) => sum + form.wages, 0);
  const federalWithholding = snapshot.w2s.reduce(
    (sum, form) => sum + form.federalWithholding,
    0
  );
  const toyStandardDeduction = TOY_STANDARD_DEDUCTION[snapshot.filingStatus];
  const taxableIncome = Math.max(0, totalWages - toyStandardDeduction);
  const toyDependentCredit = snapshot.dependentCount * TOY_DEPENDENT_CREDIT;
  const illustrativeTax = Math.max(
    0,
    toyBracketTax(taxableIncome) - toyDependentCredit
  );
  const refundOrAmountDue = federalWithholding - illustrativeTax;

  return {
    illustrative: true,
    disclaimer: ILLUSTRATIVE_DISCLAIMER,
    taxYear: snapshot.taxYear,
    filingStatus: snapshot.filingStatus,
    totalWages: roundDollars(totalWages),
    federalWithholding: roundDollars(federalWithholding),
    toyStandardDeduction,
    toyDependentCredit,
    taxableIncome: roundDollars(taxableIncome),
    illustrativeTax: roundDollars(illustrativeTax),
    refundOrAmountDue: roundDollars(refundOrAmountDue),
  };
}
