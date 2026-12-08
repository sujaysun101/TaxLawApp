"use client";

import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Button,
  Callout,
  Card,
  Elevation,
  FileInput,
  FormGroup,
  H1,
  HTMLSelect,
  InputGroup,
  Intent,
  NumericInput,
} from "@blueprintjs/core";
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

const STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married_filing_jointly", label: "Married filing jointly" },
];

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

function Disclaimer() {
  return (
    <Callout intent={Intent.WARNING} icon="warning-sign" title={WAGE_ONLY_LABEL}>
      Not tax advice and not filed with the IRS. Tax year {TAX_YEAR}, federal
      wages only, for single or married filing jointly. No credits and no other
      income. Do not enter a Social Security number. Nothing on this page is
      transmitted.
    </Callout>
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
    <div className="filing-page">
      <header className="filing-header">
        <div>
          <strong>Filex</strong>
          <div className="bp6-text-muted">Consumer filing sample</div>
        </div>
        <span className="bp6-tag bp6-large">TY{TAX_YEAR} · Federal</span>
      </header>

      <ol className="filing-steps">
        {STEPS.map((label, index) => (
          <li key={label} aria-current={index === step ? "step" : undefined}>
            <span
              className={`filing-step-bar${index <= step ? " is-reached" : ""}`}
            />
            <span className={index === step ? undefined : "bp6-text-muted"}>
              <strong>{label}</strong>
            </span>
          </li>
        ))}
      </ol>

      <Card elevation={Elevation.ONE}>
        <div style={{ display: "grid", gap: 16 }}>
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
    </div>
  );
}

function WelcomeStep({ onContinue }: { onContinue: () => void }) {
  return (
    <section>
      <H1>A sample federal return</H1>
      <p className="bp6-running-text">
        Walk through tax year {TAX_YEAR} with one W-2. The refund or balance
        due is a {WAGE_ONLY_LABEL} The submit step builds a Column Tax payload
        and does not file anything.
      </p>
      <ul className="bp6-running-text">
        <li>No account and no Social Security number.</li>
        <li>
          A W-2 file stays in this browser as a name and size only. Extraction
          is not connected.
        </li>
        <li>Federal only. States, schedules, and MeF come later.</li>
      </ul>
      <div className="filing-actions">
        <span />
        <Button intent={Intent.PRIMARY} rightIcon="arrow-right" onClick={onContinue}>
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
    <form onSubmit={handleSubmit(onContinue)} noValidate>
      <H1>Household</H1>
      <p className="bp6-text-muted">
        This estimate supports single and married filing jointly. Dependents
        are recorded and not used. No credits are applied.
      </p>
      <FormGroup
        label="Filing status"
        intent={errors.filingStatus ? Intent.DANGER : Intent.NONE}
        helperText={errors.filingStatus?.message}
      >
        <Controller
          name="filingStatus"
          control={control}
          render={({ field }) => (
            <HTMLSelect
              fill
              value={field.value}
              options={STATUS_OPTIONS}
              onChange={(event) => field.onChange(event.target.value)}
            />
          )}
        />
      </FormGroup>
      <FormGroup
        label="Dependents"
        helperText={
          errors.dependentCount?.message ??
          "Not used in this wage-only estimate."
        }
        intent={errors.dependentCount ? Intent.DANGER : Intent.NONE}
      >
        <Controller
          name="dependentCount"
          control={control}
          render={({ field }) => (
            <NumericInput
              fill
              min={0}
              max={15}
              minorStepSize={1}
              majorStepSize={1}
              value={field.value}
              onValueChange={(value) =>
                field.onChange(Number.isFinite(value) ? value : 0)
              }
              buttonPosition="right"
            />
          )}
        />
      </FormGroup>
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
    <form onSubmit={handleSubmit(onContinue)} noValidate>
      <H1>Sample W-2</H1>
      <p className="bp6-text-muted">
        One wage statement, federal boxes only. Use a fictional employer name.
        Do not type a Social Security number.
      </p>
      <FormGroup
        label="Employer name"
        labelFor="employer-name"
        intent={errors.employerName ? Intent.DANGER : Intent.NONE}
        helperText={errors.employerName?.message}
      >
        <Controller
          name="employerName"
          control={control}
          render={({ field }) => (
            <InputGroup
              id="employer-name"
              fill
              value={field.value}
              onChange={(event) => field.onChange(event.target.value)}
              intent={errors.employerName ? Intent.DANGER : Intent.NONE}
            />
          )}
        />
      </FormGroup>
      <FormGroup
        label="Wages"
        intent={errors.wages ? Intent.DANGER : Intent.NONE}
        helperText={errors.wages?.message}
      >
        <Controller
          name="wages"
          control={control}
          render={({ field }) => (
            <NumericInput
              fill
              min={0}
              minorStepSize={0.01}
              majorStepSize={1000}
              value={field.value}
              onValueChange={(value) =>
                field.onChange(Number.isFinite(value) ? value : 0)
              }
              buttonPosition="right"
            />
          )}
        />
      </FormGroup>
      <FormGroup
        label="Federal income tax withheld"
        intent={errors.federalWithholding ? Intent.DANGER : Intent.NONE}
        helperText={errors.federalWithholding?.message}
      >
        <Controller
          name="federalWithholding"
          control={control}
          render={({ field }) => (
            <NumericInput
              fill
              min={0}
              minorStepSize={0.01}
              majorStepSize={100}
              value={field.value}
              onValueChange={(value) =>
                field.onChange(Number.isFinite(value) ? value : 0)
              }
              buttonPosition="right"
            />
          )}
        />
      </FormGroup>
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
    <section>
      <H1>W-2 file</H1>
      <p className="bp6-text-muted">
        Optional. Choosing a file keeps its name and size in this browser tab
        only. The bytes are not read, not parsed, and not uploaded.
      </p>
      <Callout intent={Intent.PRIMARY} icon="info-sign">
        Extraction not connected.
      </Callout>
      <FormGroup label="Attach a sample W-2" style={{ marginTop: 12 }}>
        <FileInput
          text={attachment ? attachment.name : "Choose a file…"}
          buttonText="Browse"
          hasSelection={attachment !== null}
          fill
          inputProps={{
            accept: ".pdf,.png,.jpg,.jpeg,.webp",
            onChange: (event) => {
              const file = event.currentTarget.files?.[0];
              if (!file) {
                onAttach(null);
                return;
              }
              onAttach({ name: file.name, size: file.size });
              event.currentTarget.value = "";
            },
          }}
        />
      </FormGroup>
      {attachment && (
        <Callout icon="document">
          {attachment.name} · {formatBytes(attachment.size)}. Kept in memory
          only. Extraction not connected.
          <div style={{ marginTop: 8 }}>
            <Button small onClick={() => onAttach(null)}>
              Remove
            </Button>
          </div>
        </Callout>
      )}
      <div className="filing-actions">
        <Button icon="arrow-left" onClick={onBack}>
          Back
        </Button>
        <Button intent={Intent.PRIMARY} rightIcon="arrow-right" onClick={onContinue}>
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
  const w2 = snapshot.w2s[0];

  return (
    <section>
      <H1>Review</H1>
      <Callout intent={Intent.WARNING} icon="warning-sign">
        {estimate.label} Ordinary 2024 brackets on wages after the standard
        deduction. No credits and no other income.
      </Callout>
      <dl className="filing-facts" style={{ marginTop: 12 }}>
        <Fact
          label="Filing status"
          value={statusLabel(estimate.filingStatus)}
        />
        <Fact
          label="Dependents (not used)"
          value={String(snapshot.dependentCount)}
        />
        <Fact label="Employer" value={w2.employerName} />
        <Fact label="Wages" value={money(estimate.totalWages)} />
        <Fact label="Withholding" value={money(estimate.federalWithholding)} />
        <Fact
          label="Standard deduction"
          value={money(estimate.standardDeduction)}
        />
        <Fact label="Taxable income" value={money(estimate.taxableIncome)} />
        <Fact label="Income tax" value={money(estimate.incomeTax)} />
      </dl>
      <Callout
        intent={owed ? Intent.WARNING : Intent.SUCCESS}
        icon={owed ? "dollar" : "tick-circle"}
        title={headline}
        style={{ marginTop: 12 }}
      >
        <div className="filing-amount">
          {money(Math.abs(estimate.refundOrAmountDue))}
        </div>
        Tax minus federal withholding. {WAGE_ONLY_LABEL}
      </Callout>
      <p className="bp6-text-muted">
        {attachment
          ? `Attached file (name and size only): ${attachment.name}, ${formatBytes(attachment.size)}.`
          : "No W-2 file attached."}{" "}
        Extraction not connected.
      </p>
      {error && (
        <Callout intent={Intent.DANGER} icon="error">
          {error}
        </Callout>
      )}
      <div className="filing-actions">
        <Button icon="arrow-left" onClick={onBack}>
          Back
        </Button>
        <Button
          intent={Intent.PRIMARY}
          rightIcon="arrow-right"
          loading={submitting}
          onClick={onSubmit}
        >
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
    <section>
      <H1>Not transmitted</H1>
      <Callout intent={Intent.DANGER} icon="offline" title={submission.message}>
        A payload was built in memory from the sample snapshot. It has no
        Social Security number field. Column Tax is not connected, so it was
        not sent.
      </Callout>
      <dl className="filing-facts" style={{ marginTop: 12 }}>
        <Fact label="Partner" value="Column Tax" />
        <Fact label="Status" value={submission.status} />
        <Fact label="Transmitted" value={submission.transmitted ? "Yes" : "No"} />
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
      <p className="bp6-text-muted">
        Direct IRS MeF filing, as an electronic return originator, is a later
        phase. {WAGE_ONLY_LABEL}
      </p>
      <div className="filing-actions">
        <Button icon="arrow-left" onClick={onBack}>
          Back to review
        </Button>
        <Button intent={Intent.PRIMARY} onClick={onRestart}>
          Start over
        </Button>
      </div>
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="filing-fact">
      <dt>{label}</dt>
      <dd>{value}</dd>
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
    <div className="filing-actions">
      <Button icon="arrow-left" type="button" onClick={onBack}>
        Back
      </Button>
      <Button intent={Intent.PRIMARY} rightIcon="arrow-right" type="submit">
        {continueLabel}
      </Button>
    </div>
  );
}
