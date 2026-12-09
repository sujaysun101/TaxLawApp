"use client";

import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Alert,
  Badge,
  Button,
  Card,
  FileInput,
  HelperText,
  Label,
  Select,
  TextInput,
} from "flowbite-react";
import {
  returnSnapshotSchema,
  TAX_YEAR,
  type ReturnSnapshot,
} from "@filex/tax-schemas";
import {
  computeWageOnlyFederal,
  isWageOnlyFilingStatus,
  WAGE_ONLY_LABEL,
  type WageOnlyFederalResult,
} from "@filex/calc-engine";
import type { EfileSubmissionResult } from "@filex/efile-adapters";
import { submitWageOnlyReturn } from "../actions";

const ssnLike = /\b\d{3}-?\d{2}-?\d{4}\b/;

const STEPS = [
  "Welcome",
  "Household",
  "W-2",
  "Document",
  "Review",
  "Submit",
] as const;

const householdSchema = z.object({
  filingStatus: z.enum(["single", "married_filing_jointly"]),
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

interface AttachedW2 {
  name: string;
  size: number;
}

function money(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function statusLabel(status: HouseholdForm["filingStatus"]): string {
  return status === "single" ? "Single" : "Married filing jointly";
}

function numberChange(value: string): number {
  if (value.trim() === "") return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function Disclaimer() {
  return (
    <Alert color="warning">
      <span className="font-semibold">{WAGE_ONLY_LABEL}</span> Not tax advice
      and not filed with the IRS. Tax year {TAX_YEAR}, federal wages only, for
      single or married filing jointly. No credits and no other income. Do not
      enter a Social Security number. Nothing on this page is transmitted.
    </Alert>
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
    wages: 50_000,
    federalWithholding: 5_000,
  });
  const [attachment, setAttachment] = useState<AttachedW2 | null>(null);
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

  const estimate: WageOnlyFederalResult | null =
    snapshot && isWageOnlyFilingStatus(snapshot.filingStatus)
      ? computeWageOnlyFederal(snapshot)
      : null;

  const goSubmit = async () => {
    if (!snapshot) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await submitWageOnlyReturn(snapshot);
      setSubmission(response.submission);
      setStep(5);
    } catch {
      setSubmitError(
        "The sample could not be checked. Nothing was transmitted."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-xl font-semibold text-gray-900">Filex</p>
          <p className="text-sm text-gray-500">Consumer filing sample</p>
        </div>
        <Badge color="gray" size="sm">
          TY{TAX_YEAR} · Federal
        </Badge>
      </header>

      <ol className="mb-6 grid grid-cols-6 gap-2 text-center text-xs">
        {STEPS.map((label, index) => (
          <li key={label} aria-current={index === step ? "step" : undefined}>
            <span
              className={`mb-1 block h-1 rounded-full ${
                index <= step ? "bg-blue-600" : "bg-gray-200"
              }`}
            />
            <span
              className={
                index === step ? "font-semibold text-gray-900" : "text-gray-500"
              }
            >
              {label}
            </span>
          </li>
        ))}
      </ol>

      <Card>
        <div className="flex flex-col gap-5">
          <Disclaimer />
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
          {step === 3 && (
            <DocumentStep
              attachment={attachment}
              onAttach={setAttachment}
              onBack={() => setStep(2)}
              onContinue={() => setStep(4)}
            />
          )}
          {step === 4 && estimate && snapshot && (
            <ReviewStep
              snapshot={snapshot}
              estimate={estimate}
              attachment={attachment}
              submitting={submitting}
              error={submitError}
              onBack={() => setStep(3)}
              onSubmit={goSubmit}
            />
          )}
          {step === 5 && submission && estimate && (
            <SubmitStep
              submission={submission}
              estimate={estimate}
              onBack={() => {
                setSubmission(null);
                setStep(4);
              }}
              onRestart={() => {
                setStep(0);
                setSubmission(null);
                setSubmitError(null);
                setAttachment(null);
              }}
            />
          )}
        </div>
      </Card>
    </main>
  );
}

function WelcomeStep({ onContinue }: { onContinue: () => void }) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          A sample federal return
        </h1>
        <p className="mt-2 text-gray-600">
          Walk through tax year {TAX_YEAR} with one W-2. The refund or balance
          due is a {WAGE_ONLY_LABEL} The submit step builds a Column Tax payload
          and does not file anything.
        </p>
      </div>
      <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
        <li>No account and no Social Security number.</li>
        <li>
          A W-2 file stays in this browser as a name and size only. Extraction
          is not connected.
        </li>
        <li>Federal only. States, schedules, and MeF come later.</li>
      </ul>
      <div className="flex justify-end">
        <Button color="blue" onClick={onContinue}>
          Start sample
        </Button>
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
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<HouseholdForm>({
    resolver: zodResolver(householdSchema),
    defaultValues: defaults,
  });

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onContinue)} noValidate>
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Household</h1>
        <p className="mt-2 text-sm text-gray-600">
          This estimate supports single and married filing jointly. Dependents
          are recorded and not used. No credits are applied.
        </p>
      </div>
      <div>
        <Label htmlFor="filing-status" value="Filing status" />
        <Controller
          name="filingStatus"
          control={control}
          render={({ field }) => (
            <Select
              id="filing-status"
              color={errors.filingStatus ? "failure" : "gray"}
              value={field.value}
              onChange={(event) => field.onChange(event.target.value)}
            >
              <option value="single">Single</option>
              <option value="married_filing_jointly">
                Married filing jointly
              </option>
            </Select>
          )}
        />
        {errors.filingStatus && (
          <HelperText color="failure">{errors.filingStatus.message}</HelperText>
        )}
      </div>
      <div>
        <Label htmlFor="dependents" value="Dependents" />
        <Controller
          name="dependentCount"
          control={control}
          render={({ field }) => (
            <TextInput
              id="dependents"
              type="number"
              min={0}
              max={15}
              step={1}
              color={errors.dependentCount ? "failure" : "gray"}
              value={field.value}
              onChange={(event) => field.onChange(numberChange(event.target.value))}
            />
          )}
        />
        <HelperText color={errors.dependentCount ? "failure" : "gray"}>
          {errors.dependentCount?.message ??
            "Not used in this wage-only estimate."}
        </HelperText>
      </div>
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
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<W2Form>({
    resolver: zodResolver(w2FormSchema),
    defaultValues: defaults,
  });

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onContinue)} noValidate>
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Sample W-2</h1>
        <p className="mt-2 text-sm text-gray-600">
          One wage statement, federal boxes only. Use a fictional employer name.
          Do not type a Social Security number.
        </p>
      </div>
      <div>
        <Label htmlFor="employer-name" value="Employer name" />
        <Controller
          name="employerName"
          control={control}
          render={({ field }) => (
            <TextInput
              id="employer-name"
              color={errors.employerName ? "failure" : "gray"}
              value={field.value}
              onChange={(event) => field.onChange(event.target.value)}
            />
          )}
        />
        {errors.employerName && (
          <HelperText color="failure">{errors.employerName.message}</HelperText>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="wages" value="Wages" />
          <Controller
            name="wages"
            control={control}
            render={({ field }) => (
              <TextInput
                id="wages"
                type="number"
                min={0}
                step={0.01}
                color={errors.wages ? "failure" : "gray"}
                value={field.value}
                onChange={(event) =>
                  field.onChange(numberChange(event.target.value))
                }
              />
            )}
          />
          {errors.wages && (
            <HelperText color="failure">{errors.wages.message}</HelperText>
          )}
        </div>
        <div>
          <Label htmlFor="withholding" value="Federal income tax withheld" />
          <Controller
            name="federalWithholding"
            control={control}
            render={({ field }) => (
              <TextInput
                id="withholding"
                type="number"
                min={0}
                step={0.01}
                color={errors.federalWithholding ? "failure" : "gray"}
                value={field.value}
                onChange={(event) =>
                  field.onChange(numberChange(event.target.value))
                }
              />
            )}
          />
          {errors.federalWithholding && (
            <HelperText color="failure">
              {errors.federalWithholding.message}
            </HelperText>
          )}
        </div>
      </div>
      <FormNav onBack={onBack} continueLabel="Continue to document" />
    </form>
  );
}

function DocumentStep({
  attachment,
  onAttach,
  onBack,
  onContinue,
}: {
  attachment: AttachedW2 | null;
  onAttach: (file: AttachedW2 | null) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">W-2 file</h1>
        <p className="mt-2 text-sm text-gray-600">
          Optional. Choosing a file keeps its name and size in this browser tab
          only. The bytes are not read, not parsed, and not uploaded.
        </p>
      </div>
      <Alert color="info">
        <span className="font-semibold">Extraction not connected.</span>
      </Alert>
      <div>
        <Label htmlFor="w2-file" value="Attach a sample W-2" />
        <FileInput
          id="w2-file"
          accept=".pdf,.png,.jpg,.jpeg,.webp"
          helperText="Only the file name and size are kept."
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) {
              onAttach(null);
              return;
            }
            onAttach({ name: file.name, size: file.size });
            event.target.value = "";
          }}
        />
      </div>
      {attachment && (
        <Alert color="gray">
          <span className="font-medium">{attachment.name}</span>
          {" · "}
          {formatBytes(attachment.size)}. Kept in memory only. Extraction not
          connected.
          <div className="mt-3">
            <Button color="light" size="xs" onClick={() => onAttach(null)}>
              Remove
            </Button>
          </div>
        </Alert>
      )}
      <div className="flex items-center justify-between gap-3">
        <Button color="light" onClick={onBack}>
          Back
        </Button>
        <Button color="blue" onClick={onContinue}>
          Review estimate
        </Button>
      </div>
    </section>
  );
}

function ReviewStep({
  snapshot,
  estimate,
  attachment,
  submitting,
  error,
  onBack,
  onSubmit,
}: {
  snapshot: ReturnSnapshot;
  estimate: WageOnlyFederalResult;
  attachment: AttachedW2 | null;
  submitting: boolean;
  error: string | null;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const owed = estimate.refundOrAmountDue < 0;
  const headline = owed ? "Amount due" : "Refund";
  const form = snapshot.w2s[0];

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Review</h1>
      </div>
      <Alert color="warning">
        <span className="font-semibold">{estimate.label}</span> Ordinary 2024
        brackets on wages after the standard deduction. No credits and no other
        income.
      </Alert>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Fact label="Filing status" value={statusLabel(estimate.filingStatus)} />
        <Fact
          label="Dependents (not used)"
          value={String(snapshot.dependentCount)}
        />
        <Fact label="Employer" value={form.employerName} />
        <Fact label="Wages" value={money(estimate.totalWages)} />
        <Fact label="Withholding" value={money(estimate.federalWithholding)} />
        <Fact
          label="Standard deduction"
          value={money(estimate.standardDeduction)}
        />
        <Fact label="Taxable income" value={money(estimate.taxableIncome)} />
        <Fact label="Income tax" value={money(estimate.incomeTax)} />
      </dl>
      <Alert color={owed ? "warning" : "success"}>
        <span className="font-semibold">{headline}</span>
        <p className="mt-1 text-3xl font-semibold">
          {money(Math.abs(estimate.refundOrAmountDue))}
        </p>
        <p className="mt-1 text-sm">
          Tax minus federal withholding. {WAGE_ONLY_LABEL}
        </p>
      </Alert>
      <p className="text-sm text-gray-600">
        {attachment
          ? `Attached file (name and size only): ${attachment.name}, ${formatBytes(attachment.size)}.`
          : "No W-2 file attached."}{" "}
        Extraction not connected.
      </p>
      {error && <Alert color="failure">{error}</Alert>}
      <div className="flex items-center justify-between gap-3">
        <Button color="light" onClick={onBack}>
          Back
        </Button>
        <Button color="blue" isProcessing={submitting} onClick={onSubmit}>
          Submit sample
        </Button>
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
  estimate: WageOnlyFederalResult;
  onBack: () => void;
  onRestart: () => void;
}) {
  const owed = estimate.refundOrAmountDue < 0;
  const payload = submission.payload;

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-gray-900">Not transmitted</h1>
      <Alert color="failure">
        <span className="font-semibold">{submission.message}</span>
        <p className="mt-1">
          A payload was built in memory from the sample snapshot. It has no
          Social Security number field. Column Tax is not connected, so it was
          not sent.
        </p>
      </Alert>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Fact label="Partner" value="Column Tax" />
        <Fact label="Status" value={submission.status} />
        <Fact
          label="Transmitted"
          value={submission.transmitted ? "Yes" : "No"}
        />
        <Fact
          label={owed ? "Amount due" : "Refund"}
          value={money(Math.abs(estimate.refundOrAmountDue))}
        />
        {payload && (
          <>
            <Fact label="Payload tax year" value={String(payload.taxYear)} />
            <Fact
              label="Payload wages"
              value={money(payload.w2s[0]?.wages ?? 0)}
            />
          </>
        )}
      </dl>
      <p className="text-sm text-gray-600">
        Direct IRS MeF filing, as an electronic return originator, is a later
        phase. {WAGE_ONLY_LABEL}
      </p>
      <div className="flex items-center justify-between gap-3">
        <Button color="light" onClick={onBack}>
          Back to review
        </Button>
        <Button color="blue" onClick={onRestart}>
          Start over
        </Button>
      </div>
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-gray-50 px-3 py-2">
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">
        {label}
      </dt>
      <dd className="font-semibold text-gray-900">{value}</dd>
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
      <Button color="light" type="button" onClick={onBack}>
        Back
      </Button>
      <Button color="blue" type="submit">
        {continueLabel}
      </Button>
    </div>
  );
}
