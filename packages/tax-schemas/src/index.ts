import { z } from "zod";

/**
 * Minimal TY2024 Form 1040 + W-2 snapshot for the consumer filing skeleton.
 * Sample fields only. There is no SSN, no bank account, and no document upload.
 */

export const TAX_YEAR = 2024 as const;

export const filingStatusSchema = z.enum([
  "single",
  "married_filing_jointly",
  "married_filing_separately",
  "head_of_household",
  "qualifying_surviving_spouse",
]);

export type FilingStatus = z.infer<typeof filingStatusSchema>;

export const FILING_STATUS_LABELS: Record<FilingStatus, string> = {
  single: "Single",
  married_filing_jointly: "Married filing jointly",
  married_filing_separately: "Married filing separately",
  head_of_household: "Head of household",
  qualifying_surviving_spouse: "Qualifying surviving spouse",
};

const ssnLike = /\b\d{3}-?\d{2}-?\d{4}\b/;

export const w2Schema = z.object({
  employerName: z
    .string()
    .trim()
    .min(1, "Enter a sample employer name.")
    .max(80, "Employer name is too long.")
    .refine((value) => !ssnLike.test(value), {
      message: "Do not enter a Social Security number. Use a sample employer name.",
    }),
  wages: z
    .number({ invalid_type_error: "Enter sample wages as a number." })
    .finite()
    .nonnegative("Wages cannot be negative.")
    .max(10_000_000, "Use a sample wage amount under $10,000,000."),
  federalWithholding: z
    .number({ invalid_type_error: "Enter sample withholding as a number." })
    .finite()
    .nonnegative("Withholding cannot be negative.")
    .max(10_000_000, "Use a sample withholding amount under $10,000,000."),
});

export const returnSnapshotSchema = z
  .object({
    taxYear: z.literal(TAX_YEAR),
    filingStatus: filingStatusSchema,
    dependentCount: z
      .number({ invalid_type_error: "Enter a whole number of dependents." })
      .int("Dependents must be a whole number.")
      .min(0, "Dependents cannot be negative.")
      .max(15, "This sample stops at 15 dependents."),
    w2s: z.array(w2Schema).min(1, "Add one sample W-2.").max(1),
  })
  .superRefine((snapshot, ctx) => {
    const wages = snapshot.w2s.reduce((sum, form) => sum + form.wages, 0);
    const withholding = snapshot.w2s.reduce(
      (sum, form) => sum + form.federalWithholding,
      0
    );
    if (withholding > wages) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["w2s", 0, "federalWithholding"],
        message: "Sample withholding cannot be higher than sample wages.",
      });
    }
  });

export type W2 = z.infer<typeof w2Schema>;
export type ReturnSnapshot = z.infer<typeof returnSnapshotSchema>;
