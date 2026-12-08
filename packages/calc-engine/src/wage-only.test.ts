import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { TAX_YEAR, type ReturnSnapshot } from "@filex/tax-schemas";
import {
  STANDARD_DEDUCTION_2024,
  computeWageOnlyFederal,
  type WageOnlyFilingStatus,
} from "./index";

function snapshot(
  filingStatus: WageOnlyFilingStatus,
  wages: number,
  federalWithholding: number,
  dependentCount = 0
): ReturnSnapshot {
  return {
    taxYear: TAX_YEAR,
    filingStatus,
    dependentCount,
    w2s: [
      {
        employerName: "Northwind Sample Co.",
        wages,
        federalWithholding,
      },
    ],
  };
}

function taxAt(
  filingStatus: WageOnlyFilingStatus,
  taxableIncome: number
): number {
  const wages = taxableIncome + STANDARD_DEDUCTION_2024[filingStatus];
  return computeWageOnlyFederal(snapshot(filingStatus, wages, 0)).incomeTax;
}

describe("TY2024 wage-only ordinary tax", () => {
  it("taxes nothing when wages do not exceed the standard deduction", () => {
    const single = computeWageOnlyFederal(snapshot("single", 14_600, 400));
    assert.equal(single.taxableIncome, 0);
    assert.equal(single.incomeTax, 0);
    assert.equal(single.refundOrAmountDue, 400);

    const joint = computeWageOnlyFederal(
      snapshot("married_filing_jointly", 29_200, 0)
    );
    assert.equal(joint.taxableIncome, 0);
    assert.equal(joint.incomeTax, 0);
  });

  it("hits the single 10% and 12% boundaries", () => {
    assert.equal(taxAt("single", 11_600), 1_160);
    assert.equal(taxAt("single", 11_601), 1_160);
    assert.equal(taxAt("single", 11_605), 1_161);
  });

  it("hits the single 22% boundary", () => {
    assert.equal(taxAt("single", 47_150), 5_426);
    assert.equal(taxAt("single", 47_153), 5_427);
  });

  it("rounds the single 24% bracket base from $17,168.50", () => {
    assert.equal(taxAt("single", 100_525), 17_169);
    assert.equal(taxAt("single", 100_526), 17_169);
    assert.equal(taxAt("single", 100_530), 17_170);
  });

  it("hits the single 32%, 35%, and 37% boundaries", () => {
    assert.equal(taxAt("single", 191_950), 39_111);
    assert.equal(taxAt("single", 243_725), 55_679);
    assert.equal(taxAt("single", 609_350), 183_647);
    assert.equal(taxAt("single", 609_351), 183_648);
  });

  it("hits married-filing-jointly bracket boundaries", () => {
    assert.equal(taxAt("married_filing_jointly", 23_200), 2_320);
    assert.equal(taxAt("married_filing_jointly", 23_201), 2_320);
    assert.equal(taxAt("married_filing_jointly", 94_300), 10_852);
    assert.equal(taxAt("married_filing_jointly", 201_050), 34_337);
    assert.equal(taxAt("married_filing_jointly", 731_200), 196_670);
    assert.equal(taxAt("married_filing_jointly", 731_201), 196_670);
  });

  it("does not apply credits for dependents", () => {
    const none = computeWageOnlyFederal(snapshot("single", 50_000, 5_000, 0));
    const three = computeWageOnlyFederal(snapshot("single", 50_000, 5_000, 3));
    assert.equal(none.incomeTax, three.incomeTax);
    assert.equal(none.refundOrAmountDue, three.refundOrAmountDue);
  });

  it("computes a single filer refund from wages of $50,000 and withholding of $5,000", () => {
    const result = computeWageOnlyFederal(snapshot("single", 50_000, 5_000));
    assert.equal(result.label, "wage-only estimate, not a filed return.");
    assert.equal(result.standardDeduction, 14_600);
    assert.equal(result.taxableIncome, 35_400);
    assert.equal(result.incomeTax, 4_016);
    assert.equal(result.refundOrAmountDue, 984);
  });

  it("reports an amount due when withholding is below the tax", () => {
    const result = computeWageOnlyFederal(snapshot("single", 50_000, 1_000));
    assert.equal(result.incomeTax, 4_016);
    assert.equal(result.refundOrAmountDue, -3_016);
  });

  it("rejects filing statuses outside single and married filing jointly", () => {
    assert.throws(
      () =>
        computeWageOnlyFederal({
          taxYear: TAX_YEAR,
          filingStatus: "head_of_household",
          dependentCount: 0,
          w2s: [
            {
              employerName: "Northwind Sample Co.",
              wages: 50_000,
              federalWithholding: 1_000,
            },
          ],
        }),
      /single and married filing jointly/
    );
  });
});
