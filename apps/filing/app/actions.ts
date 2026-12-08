"use server";

import { computeWageOnlyFederal } from "@filex/calc-engine";
import type { WageOnlyFederalResult } from "@filex/calc-engine";
import {
  createColumnTaxProvider,
  type EfileSubmissionResult,
} from "@filex/efile-adapters";
import { returnSnapshotSchema, type ReturnSnapshot } from "@filex/tax-schemas";

export interface SubmitWageOnlyReturn {
  result: WageOnlyFederalResult;
  submission: EfileSubmissionResult;
}

export async function submitWageOnlyReturn(
  input: ReturnSnapshot
): Promise<SubmitWageOnlyReturn> {
  const snapshot = returnSnapshotSchema.parse(input);
  const result = computeWageOnlyFederal(snapshot);
  const provider = createColumnTaxProvider();
  const submission = await provider.submit({ snapshot, estimate: result });
  return { result, submission };
}
