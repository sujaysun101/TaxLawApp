"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  FILING_STATUS_LABELS,
  filingStatusSchema,
  returnSnapshotSchema,
  TAX_YEAR,
  type FilingStatus,
  type ReturnSnapshot,
} from "@filex/tax-schemas";
import {
  computeIllustrativeFederal,
  type IllustrativeFederalResult,
} from "@filex/calc-engine";
import type { EfileSubmissionResult } from "@filex/efile-adapters";
import { ArrowLeft, ArrowRight, ShieldAlert } from "lucide-react";
import { submitIllustrativeReturn } from "../actions";

const ssnLike = /\b\d{3}-?\d{2}-?\d{4}\b/;

const STEPS = [
  "Welcome",
  "Household",
  "W-2",
  "Review",
  "Submit",
] as const;

const householdSchema = z.object({
  filingStatus: filingStatusSchema,
  dependentCount: z.coerce
    .number({ invalid_type_error: "Enter a whole number." })
    .int("Dependents must be a whole number.")
    .min(0, "Dependents cannot be negative.")
    .max(15, "This sample stops at 15 dependents."),
});

const w2FormSchema = z
  .object({
    employerName: z
      .string()
      .trim()
      .min(1, "Enter a sample employer name.")
      .max(80, "Employer name is too long.")
      .refine((value) => !ssnLike.test(value), {
        message:
          "Do not enter a Social Security number. Use a sample employer name.",
      }),
    wages: z.coerce
      .number({ invalid_type_error: "Enter sample wages." })
      .finite()
      .nonnegative("Wages cannot be negative.")
      .max(10_000_000, "Use a sample wage under $10,000,000."),
    federalWithholding: z.coerce
      .number({ invalid_type_error: "Enter sample withholding." })
      .finite()
      .nonnegative("Withholding cannot be negative.")
      .max(10_000_000, "Use a sample withholding under $10,000,000."),
  })
  .superRefine((value, ctx) => {
    if (value.federalWithholding > value.wages) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["federalWithholding"],
        message: "Sample withholding cannot be higher than sample wages.",
      });
    }
  });

type HouseholdForm = z.infer<typeof householdSchema>;
type W2Form = z.infer<typeof w2FormSchema>;

const STATUS_OPTIONS = (
  Object.keys(FILING_STATUS_LABELS) as FilingStatus[]
).map((id) => ({ id, label: FILING_STATUS_LABELS[id] }));

function money(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function DisclaimerBanner() {
  return (
    <div
      role="note"
      className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
    >
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p>
        <strong className="font-semibold">Illustrative demo. Not filed. Not tax advice.</strong>{" "}
        Tax year {TAX_YEAR}, Form 1040 and one sample W-2, federal only. Do not
        enter a Social Security number or upload a real document. Nothing on
        this page is transmitted to the IRS.
      </p>
    </div>
  );
}

export function FilingWizard() {
  const [step, setStep] = useState(0);
  const [household, setHousehold] = useState<HouseholdForm>({
    filingStatus: "single",
    dependentCount: 0,
  });
  const [w2, setW2] = useState<W2Form>({
    employerName: "Northwind Sample Co.",
    wages: 52000,
    federalWithholding: 4800,
  });
  const [submission, setSubmission] = useState<EfileSubmissionResult | null>(
    null
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const snapshot: ReturnSnapshot | null = useMemo(() => {
    const parsed = returnSnapshotSchema.safeParse({
      taxYear: TAX_YEAR,
      filingStatus: household.filingStatus,
      dependentCount: household.dependentCount,
      w2s: [w2],
    });
    return parsed.success ? parsed.data : null;
  }, [household, w2]);

  const estimate: IllustrativeFederalResult | null = snapshot
    ? computeIllustrativeFederal(snapshot)
    : null;

  const goSubmit = async () => {
    if (!snapshot) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await submitIllustrativeReturn(snapshot);
      setSubmission(response.submission);
      setStep(4);
    } catch {
      setSubmitError(
        "The sample could not be checked. Nothing was transmitted."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-[#fbf8f3]">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <p className="font-serif text-xl tracking-tight text-stone-900">
              Filex
            </p>
            <p className="text-sm text-stone-500">Consumer filing sample</p>
          </div>
          <p className="rounded-full bg-stone-900 px-3 py-1 text-xs font-medium uppercase tracking-wide text-stone-50">
            TY{TAX_YEAR} · Federal
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <ol className="mb-6 grid grid-cols-5 gap-2 text-center text-xs text-stone-500">
          {STEPS.map((label, index) => (
            <li key={label} aria-current={index === step ? "step" : undefined}>
              <span
                className={`mb-1 block h-1 rounded-full ${
                  index <= step ? "bg-stone-900" : "bg-stone-300"
                }`}
              />
              <span className={index === step ? "font-semibold text-stone-900" : ""}>
                {label}
              </span>
            </li>
          ))}
        </ol>

        <div className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8">
          <DisclaimerBanner />
          {step === 0 && <WelcomeStep onContinue={() => setStep(1)} />}
          {step === 1 && (
            <HouseholdStep
              defaults={household}
              onBack={() => setStep(0)}
              onContinue={(values) => {
                setHousehold(values);
                setSubmission(null);
                setStep(2);
              }}
            />
          )}
          {step === 2 && (
            <W2Step
              defaults={w2}
              onBack={() => setStep(1)}
              onContinue={(values) => {
                setW2(values);
                setSubmission(null);
                setStep(3);
              }}
            />
          )}
          {step === 3 && estimate && snapshot && (
            <ReviewStep
              snapshot={snapshot}
              estimate={estimate}
              submitting={submitting}
              error={submitError}
              onBack={() => setStep(2)}
              onSubmit={goSubmit}
            />
          )}
          {step === 4 && submission && estimate && (
            <SubmitStep
              submission={submission}
              estimate={estimate}
              onBack={() => {
                setSubmission(null);
                setStep(3);
              }}
              onRestart={() => {
                setStep(0);
                setSubmission(null);
                setSubmitError(null);
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}

function WelcomeStep({ onContinue }: { onContinue: () => void }) {
  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-serif text-3xl text-stone-900">
          A sample federal return
        </h1>
        <p className="mt-2 text-stone-600">
          Walk through a toy tax year {TAX_YEAR} Form 1040 with one W-2. The
          refund or balance due is an illustration from the calc engine. The
          submit step calls a Column Tax stub and does not file anything.
        </p>
      </div>
      <ul className="space-y-2 text-sm text-stone-700">
        <li>No account and no Social Security number.</li>
        <li>No document upload. Type sample wage figures only.</li>
        <li>Federal only. States, schedules, and MeF come later.</li>
      </ul>
      <div className="flex justify-end">
        <button type="button" onClick={onContinue} className="btn-primary">
          Start sample <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </section>
  );
}

function HouseholdStep({
  defaults,
  onBack,
  onContinue,
}: {
  defaults: HouseholdForm;
  onBack: () => void;
  onContinue: (values: HouseholdForm) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<HouseholdForm>({
    resolver: zodResolver(householdSchema),
    defaultValues: defaults,
  });

  return (
    <form className="space-y-5" onSubmit={handleSubmit(onContinue)} noValidate>
      <div>
        <h1 className="font-serif text-3xl text-stone-900">Household</h1>
        <p className="mt-2 text-stone-600">
          Sample filing status and a dependent count. These feed the toy
          deduction and a flat demo credit. They are not a real interview.
        </p>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-stone-800">
          Filing status
        </legend>
        {STATUS_OPTIONS.map((option) => (
          <label
            key={option.id}
            className="flex cursor-pointer items-center gap-3 rounded-lg border border-stone-200 px-3 py-2 text-sm hover:border-stone-400"
          >
            <input
              type="radio"
              value={option.id}
              {...register("filingStatus")}
            />
            {option.label}
          </label>
        ))}
        {errors.filingStatus && (
          <p className="text-sm text-red-700">{errors.filingStatus.message}</p>
        )}
      </fieldset>
      <label className="block text-sm">
        <span className="font-semibold text-stone-800">Dependents</span>
        <input
          type="number"
          min={0}
          max={15}
          inputMode="numeric"
          className="field mt-1"
          {...register("dependentCount")}
        />
        {errors.dependentCount && (
          <p className="mt-1 text-red-700">{errors.dependentCount.message}</p>
        )}
      </label>
      <FormNav onBack={onBack} continueLabel="Continue to W-2" />
    </form>
  );
}

function W2Step({
  defaults,
  onBack,
  onContinue,
}: {
  defaults: W2Form;
  onBack: () => void;
  onContinue: (values: W2Form) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<W2Form>({
    resolver: zodResolver(w2FormSchema),
    defaultValues: defaults,
  });

  return (
    <form className="space-y-5" onSubmit={handleSubmit(onContinue)} noValidate>
      <div>
        <h1 className="font-serif text-3xl text-stone-900">Sample W-2</h1>
        <p className="mt-2 text-stone-600">
          One wage statement, federal box only. Leave the sample employer or
          replace it with a fictional name. Do not type a Social Security
          number.
        </p>
      </div>
      <label className="block text-sm">
        <span className="font-semibold text-stone-800">Employer name</span>
        <input className="field mt-1" {...register("employerName")} />
        {errors.employerName && (
          <p className="mt-1 text-red-700">{errors.employerName.message}</p>
        )}
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-semibold text-stone-800">Wages (sample)</span>
          <input
            type="number"
            min={0}
            step="0.01"
            className="field mt-1"
            {...register("wages")}
          />
          {errors.wages && (
            <p className="mt-1 text-red-700">{errors.wages.message}</p>
          )}
        </label>
        <label className="block text-sm">
          <span className="font-semibold text-stone-800">
            Federal income tax withheld
          </span>
          <input
            type="number"
            min={0}
            step="0.01"
            className="field mt-1"
            {...register("federalWithholding")}
          />
          {errors.federalWithholding && (
            <p className="mt-1 text-red-700">
              {errors.federalWithholding.message}
            </p>
          )}
        </label>
      </div>
      <FormNav onBack={onBack} continueLabel="Review illustration" />
    </form>
  );
}

function ReviewStep({
  snapshot,
  estimate,
  submitting,
  error,
  onBack,
  onSubmit,
}: {
  snapshot: ReturnSnapshot;
  estimate: IllustrativeFederalResult;
  submitting: boolean;
  error: string | null;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const owed = estimate.refundOrAmountDue < 0;
  const headline = owed ? "Illustrative amount due" : "Illustrative refund";
  const amount = Math.abs(estimate.refundOrAmountDue);
  const w2 = snapshot.w2s[0];

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-serif text-3xl text-stone-900">Review</h1>
        <p className="mt-2 text-stone-600">{estimate.disclaimer}</p>
      </div>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <Fact label="Filing status" value={FILING_STATUS_LABELS[snapshot.filingStatus]} />
        <Fact label="Dependents" value={String(snapshot.dependentCount)} />
        <Fact label="Employer" value={w2.employerName} />
        <Fact label="Sample wages" value={money(estimate.totalWages)} />
        <Fact label="Withholding" value={money(estimate.federalWithholding)} />
        <Fact
          label="Toy standard deduction"
          value={money(estimate.toyStandardDeduction)}
        />
        <Fact label="Taxable income (toy)" value={money(estimate.taxableIncome)} />
        <Fact label="Illustrative tax" value={money(estimate.illustrativeTax)} />
      </dl>
      <div className="rounded-xl bg-stone-900 px-5 py-4 text-stone-50">
        <p className="text-xs uppercase tracking-wide text-stone-300">{headline}</p>
        <p className="font-serif text-4xl">{money(amount)}</p>
        <p className="mt-1 text-sm text-stone-300">
          Toy brackets only: 10% of the first $10,000 of taxable income and 20%
          above that, minus $200 per dependent. Not an IRS calculation.
        </p>
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="btn-secondary">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={submitting}
          className="btn-primary"
        >
          {submitting ? "Checking stub…" : "Submit sample"}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </section>
  );
}

function SubmitStep({
  submission,
  estimate,
  onBack,
  onRestart,
}: {
  submission: EfileSubmissionResult;
  estimate: IllustrativeFederalResult;
  onBack: () => void;
  onRestart: () => void;
}) {
  const owed = estimate.refundOrAmountDue < 0;

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-serif text-3xl text-stone-900">Not transmitted</h1>
        <p className="mt-2 text-lg text-stone-800">{submission.message}</p>
      </div>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <Fact label="Partner" value="Column Tax" />
        <Fact label="Status" value={submission.status} />
        <Fact
          label="Transmitted"
          value={submission.transmitted ? "Yes" : "No"}
        />
        <Fact
          label={owed ? "Illustrative amount due" : "Illustrative refund"}
          value={money(Math.abs(estimate.refundOrAmountDue))}
        />
      </dl>
      <p className="text-sm text-stone-600">
        Direct IRS MeF filing, as an electronic return originator, is a later
        phase. This skeleton only proves the adapter returns not configured.
      </p>
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="btn-secondary">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to review
        </button>
        <button type="button" onClick={onRestart} className="btn-primary">
          Start over
        </button>
      </div>
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-stone-50 px-3 py-2">
      <dt className="text-xs uppercase tracking-wide text-stone-500">{label}</dt>
      <dd className="font-medium text-stone-900">{value}</dd>
    </div>
  );
}

function FormNav({
  onBack,
  continueLabel,
}: {
  onBack: () => void;
  continueLabel: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <button type="button" onClick={onBack} className="btn-secondary">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back
      </button>
      <button type="submit" className="btn-primary">
        {continueLabel} <ArrowRight className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
