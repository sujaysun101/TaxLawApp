import type { IllustrativeFederalResult } from "@filex/calc-engine";
import type { ReturnSnapshot } from "@filex/tax-schemas";

export const COLUMN_TAX_NOT_CONFIGURED_MESSAGE =
  "e-file partner not connected — nothing was transmitted.";

export interface EfileSubmissionRequest {
  snapshot: ReturnSnapshot;
  illustrativeResult: IllustrativeFederalResult;
}

export interface EfileSubmissionResult {
  provider: string;
  /** "not_configured" means no partner credentials and no transmission. */
  status: "not_configured" | "pending" | "accepted" | "rejected";
  transmitted: boolean;
  message: string;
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

/**
 * Column Tax stub. No API key, no network call, no payload is sent.
 */
export function createColumnTaxProvider(): EfileProvider {
  return {
    id: "column-tax",
    displayName: "Column Tax",
    async submit(): Promise<EfileSubmissionResult> {
      return {
        provider: "column-tax",
        status: "not_configured",
        transmitted: false,
        message: COLUMN_TAX_NOT_CONFIGURED_MESSAGE,
      };
    },
  };
}
