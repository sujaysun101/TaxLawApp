import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeWageOnlyFederal } from "@filex/calc-engine";
import { TAX_YEAR, type ReturnSnapshot } from "@filex/tax-schemas";
import {
  COLUMN_TAX_NOT_CONFIGURED_MESSAGE,
  createColumnTaxProvider,
} from "./index";

const snapshot: ReturnSnapshot = {
  taxYear: TAX_YEAR,
  filingStatus: "single",
  dependentCount: 0,
  w2s: [
    {
      employerName: "Northwind Sample Co.",
      wages: 50_000,
      federalWithholding: 5_000,
    },
  ],
};

describe("Column Tax stub", () => {
  it("builds a payload with no SSN field and transmits nothing", async () => {
    const estimate = computeWageOnlyFederal(snapshot);
    const result = await createColumnTaxProvider().submit({
      snapshot,
      estimate,
    });

    assert.equal(result.status, "not_configured");
    assert.equal(result.transmitted, false);
    assert.equal(result.message, COLUMN_TAX_NOT_CONFIGURED_MESSAGE);
    assert.ok(result.payload);
    assert.equal(result.payload.w2s[0].wages, 50_000);
    assert.equal(result.payload.wageOnlyEstimate.incomeTax, 4_016);
    assert.equal(result.payload.wageOnlyEstimate.refundOrAmountDue, 984);

    const serialized = JSON.stringify(result.payload).toLowerCase();
    assert.equal(serialized.includes("ssn"), false);
    assert.equal(serialized.includes("socialsecurity"), false);
    assert.equal("ssn" in result.payload, false);
    assert.equal("ssn" in result.payload.w2s[0], false);
  });
});
