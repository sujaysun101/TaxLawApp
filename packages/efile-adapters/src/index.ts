import type { WageOnlyFederalResult } from "@filex/calc-engine";
import type { ReturnSnapshot } from "@filex/tax-schemas";

export const COLUMN_TAX_NOT_CONFIGURED_MESSAGE =
  "e-file partner not connected — nothing was transmitted.";

/**
 * Local Column Tax payload. Fields are copied explicitly so a Social
 * Security number cannot ride along. Nothing here is sent.
 */
export interface ColumnTaxWageOnlyPayload {
  provider: "column-tax";
  taxYear: 2024;
  filingStatus: ReturnSnapshot["filingStatus"];
  dependentCount: number;
  w2s: Array<{
    employerName: string;
    wages: number;
    federalWithholding: number;
  }>;
  wageOnlyEstimate: {
    label: string;
    standardDeduction: number;
    taxableIncome: number;
    incomeTax: number;
    federalWithholding: number;
    refundOrAmountDue: number;
  };
}

export interface EfileSubmissionRequest {
  snapshot: ReturnSnapshot;
  estimate: WageOnlyFederalResult;
}

export interface EfileSubmissionResult {
  provider: string;
  /** "not_configured" means no partner credentials and no transmission. */
  status: "not_configured" | "pending" | "accepted" | "rejected";
  transmitted: boolean;
  message: string;
  /** Built locally and not sent when status is not_configured. */
  payload: ColumnTaxWageOnlyPayload | null;
}

/**
 * Transmit port. Column Tax is the MVP adapter. A later MeF implementation
 * can sit behind the same interface once ERO and ATS work exists.
 */
export interface EfileProvider {
  readonly id: string;
  readonly displayName: string;
  submit(request: EfileSubmissionRequest): Promise<EfileSubmissionResult>;
}

export function buildColumnTaxPayload(
  snapshot: ReturnSnapshot,
  estimate: WageOnlyFederalResult
): ColumnTaxWageOnlyPayload {
  return {
    provider: "column-tax",
    taxYear: snapshot.taxYear,
    filingStatus: snapshot.filingStatus,
    dependentCount: snapshot.dependentCount,
    w2s: snapshot.w2s.map((form) => ({
      employerName: form.employerName,
      wages: form.wages,
      federalWithholding: form.federalWithholding,
    })),
    wageOnlyEstimate: {
      label: estimate.label,
      standardDeduction: estimate.standardDeduction,
      taxableIncome: estimate.taxableIncome,
      incomeTax: estimate.incomeTax,
      federalWithholding: estimate.federalWithholding,
      refundOrAmountDue: estimate.refundOrAmountDue,
    },
  };
}

/**
 * Column Tax stub. Builds a payload from the snapshot, then stops.
 * No API key, no network call, no payload is sent.
 */
export function createColumnTaxProvider(): EfileProvider {
  return {
    id: "column-tax",
    displayName: "Column Tax",
    async submit(request): Promise<EfileSubmissionResult> {
      const payload = buildColumnTaxPayload(request.snapshot, request.estimate);
      return {
        provider: "column-tax",
        status: "not_configured",
        transmitted: false,
        message: COLUMN_TAX_NOT_CONFIGURED_MESSAGE,
        payload,
      };
    },
  };
}
