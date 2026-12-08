"use server";

import { computeIllustrativeFederal } from "@filex/calc-engine";
import { createColumnTaxProvider } from "@filex/efile-adapters";
import { returnSnapshotSchema, type ReturnSnapshot } from "@filex/tax-schemas";
import type { EfileSubmissionResult } from "@filex/efile-adapters";
import type { IllustrativeFederalResult } from "@filex/calc-engine";

export interface SubmitIllustrativeReturn {
  result: IllustrativeFederalResult;
  submission: EfileSubmissionResult;
}

export async function submitIllustrativeReturn(
  input: ReturnSnapshot
): Promise<SubmitIllustrativeReturn> {
  const snapshot = returnSnapshotSchema.parse(input);
  const result = computeIllustrativeFederal(snapshot);
  const provider = createColumnTaxProvider();
  const submission = await provider.submit({
    snapshot,
    illustrativeResult: result,
  });
  return { result, submission };
}
