"use client";

import { Danger, ReceiptItem, Chart2, TickCircle } from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { DepositDraft, GradingFailure } from "./index";
import {
  WmDepositPreviewGradingResponse,
  WmDepositPreviewParameterResult,
  WmGradingParameter,
} from "../../../api/types/wm";

const PANEL =
  "bg-white border border-gray-100 ring-1 ring-inset ring-black/[0.03] p-5 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]";

const SectionHeading = ({
  icon: Icon,
  title,
  subtitle,
  grad,
  right,
}: {
  icon: typeof ReceiptItem;
  title: string;
  subtitle?: string;
  grad: string;
  right?: React.ReactNode;
}) => (
  <div className="flex items-start justify-between gap-3 mb-4">
    <div className="flex items-center gap-3">
      <span
        className={`inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br ${grad} shadow-[0_8px_18px_-8px_rgba(56,80,217,0.6)] ring-1 ring-inset ring-white/30 shrink-0`}
      >
        <Icon size={18} color="#fff" variant="Bold" />
      </span>
      <div className="flex flex-col">
        <h3 className="text-base font-semibold text-[#101828]">{title}</h3>
        {subtitle && <p className="text-xs text-[#667085]">{subtitle}</p>}
      </div>
    </div>
    {right}
  </div>
);

interface Props {
  draft: DepositDraft;
  warehouseName?: string;
  commodityName: string;
  parameters: WmGradingParameter[];
  unitOfMeasure?: string;
  submitting: boolean;
  gradingError?: GradingFailure | null;
  failingParams?: WmGradingParameter[];
  /** Live grading preview — null while loading / disabled. */
  preview?: WmDepositPreviewGradingResponse | null;
  previewLoading?: boolean;
  previewError?: boolean;
  /** Driven by `preview.acceptable === false` upstream. */
  submitDisabled?: boolean;
  onBack: () => void;
  onGenerate: () => void;
}

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between">
    <span className="text-sm text-[#667085]">{label}</span>
    <span className="text-sm font-semibold text-[#101828]">{value}</span>
  </div>
);

/** Pill rendering the computed grade — green band when accepted, red for REJECTED. */
const GradeBadge = ({
  loading,
  error,
  preview,
}: {
  loading: boolean;
  error: boolean;
  preview: WmDepositPreviewGradingResponse | null | undefined;
}) => {
  if (loading) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#475467]">
        <span className="w-3 h-3 rounded-full border-2 border-[#5925DC]/30 border-t-[#5925DC] animate-spin" />
        Computing grade…
      </span>
    );
  }
  if (error || !preview) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFAEB] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#B54708] ring-1 ring-inset ring-[#FEDF89]">
        Grade preview unavailable
      </span>
    );
  }
  const rejected = preview.computedGrade?.toUpperCase() === "REJECTED";
  return (
    <span
      className={
        rejected
          ? "inline-flex items-center gap-1.5 rounded-full bg-[#FEF3F2] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#B42318] ring-1 ring-inset ring-[#FECDCA]"
          : "inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#067647] ring-1 ring-inset ring-[#ABEFC6]"
      }
    >
      {rejected ? (
        <Danger size={12} color="#B42318" variant="Bold" />
      ) : (
        <TickCircle size={12} color="#067647" variant="Bold" />
      )}
      {preview.computedGrade}
    </span>
  );
};

/** Per-parameter grade chip used next to each measurement row. */
const ParamGradeChip = ({
  result,
}: {
  result?: WmDepositPreviewParameterResult;
}) => {
  if (!result) return null;
  const isRejected =
    !result.withinThreshold ||
    result.grade?.toUpperCase() === "REJECTED";
  return (
    <span
      className={
        isRejected
          ? "inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#FEF3F2] text-[#B42318] ring-1 ring-inset ring-[#FECDCA]"
          : "inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#ABEFC6]"
      }
    >
      {result.grade}
    </span>
  );
};

export const Step2ReceiptSummary = ({
  draft,
  warehouseName,
  commodityName,
  parameters,
  unitOfMeasure,
  submitting,
  gradingError,
  failingParams = [],
  preview,
  previewLoading = false,
  previewError = false,
  submitDisabled = false,
  onBack,
  onGenerate,
}: Props) => {
  const isGradingFailure = (gradingError?.failingParamNames.length ?? 0) > 0;

  // Index per-parameter results by lowercased name so we can pair them with
  // the form-driven `parameters` list (which keys on UUID, not name).
  const perParamByName = new Map(
    (preview?.perParameter ?? []).map((r) => [r.name.trim().toLowerCase(), r])
  );

  // When the preview comes back rejected, also surface the failing
  // parameters in the rich rejection panel below — gives the WM the same
  // diagnostic info the post-submit error path already provides, pre-emptively.
  const previewFailingParams: WmGradingParameter[] =
    preview && preview.acceptable === false
      ? parameters.filter((p) => {
          const r = perParamByName.get(p.name.trim().toLowerCase());
          return r ? !r.withinThreshold : false;
        })
      : [];
  const mergedFailingParams =
    failingParams.length > 0 ? failingParams : previewFailingParams;

  const previewSaysRejected =
    !gradingError && preview && preview.acceptable === false;

  return (
    <div className="flex flex-col gap-6">
      {gradingError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-start gap-3">
            <Danger size={20} color="#B42318" className="mt-0.5 shrink-0" />
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-[#B42318]">
                {isGradingFailure
                  ? "Deposit rejected — failed grading"
                  : "Deposit could not be submitted"}
              </h4>
              <p className="mt-1 text-sm text-[#B42318]/90">
                {gradingError.message}
              </p>

              {isGradingFailure && (
                <p className="mt-2 text-xs text-[#B42318]/80">
                  {mergedFailingParams.length > 0
                    ? "The measurement(s) below fall outside every accepted grade band. Lower the value to within one of the bands and resubmit."
                    : `Adjust the failing measurement(s) (${gradingError.failingParamNames.join(
                        ", "
                      )}) and resubmit.`}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Preview-driven rejection panel — same diagnostic UI as the post-submit
          path but pre-emptive, so the WM never wastes a submit on a failure. */}
      {previewSaysRejected && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-start gap-3">
            <Danger size={20} color="#B42318" className="mt-0.5 shrink-0" />
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-[#B42318]">
                This deposit would be rejected
              </h4>
              <p className="mt-1 text-sm text-[#B42318]/90">
                {preview.failingParameters &&
                preview.failingParameters.length > 0
                  ? `${preview.failingParameters.join(
                      ", "
                    )} fall outside every accepted band.`
                  : "One or more measurements fall outside every accepted band."}{" "}
                Adjust the value(s) below and the badge will update.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Threshold tables for the failing parameters — shared between
          post-submit error path and preview-driven path. */}
      {(isGradingFailure || previewSaysRejected) &&
        mergedFailingParams.length > 0 && (
          <div className="flex flex-col gap-3">
            {mergedFailingParams.map((p) => {
              const entered = draft.measurements[p.id];
              const grades = Object.entries(p.thresholds ?? {});
              return (
                <div
                  key={p.id}
                  className="rounded-lg border border-red-200 bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-[#101828]">
                      {p.name}
                      {p.isDefective && (
                        <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#B42318]">
                          defective
                        </span>
                      )}
                    </span>
                    <span className="text-sm text-[#667085]">
                      You entered{" "}
                      <strong className="text-[#B42318]">
                        {entered !== undefined && entered !== ""
                          ? entered
                          : "—"}
                        {p.unit ? ` ${p.unit}` : ""}
                      </strong>
                    </span>
                  </div>

                  {grades.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {grades.map(([grade, value]) => (
                        <div
                          key={grade}
                          className="rounded-md bg-[#F9FAFB] px-3 py-2 text-center"
                        >
                          <div className="text-[11px] font-medium uppercase tracking-wide text-[#667085]">
                            {grade}
                          </div>
                          <div className="text-sm font-semibold text-[#101828]">
                            ≤ {value}
                            {p.unit ? ` ${p.unit}` : ""}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

      <div className={PANEL}>
        <SectionHeading
          icon={ReceiptItem}
          title="Deposit summary"
          subtitle="Review before submitting"
          grad="from-[#3850d9] to-[#7a4cff]"
          right={
            <GradeBadge
              loading={previewLoading}
              error={previewError}
              preview={preview}
            />
          }
        />
        <div className="flex flex-col gap-3.5">
          <Row label="Warehouse" value={warehouseName ?? "—"} />
          <Row label="Commodity" value={commodityName} />
          <Row
            label="Quantity"
            value={`${draft.quantity}${
              unitOfMeasure ? ` ${unitOfMeasure}` : ""
            }`}
          />
          {draft.dateOfDeposit && (
            <Row label="Date of deposit" value={draft.dateOfDeposit} />
          )}
          {typeof preview?.totalDefectivePct === "number" && (
            <Row
              label="Total defective"
              value={`${preview.totalDefectivePct}%`}
            />
          )}
        </div>
      </div>

      <div className={PANEL}>
        <SectionHeading
          icon={Chart2}
          title="Grading measurements"
          grad="from-[#12B76A] to-[#3CCB7F]"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {parameters.map((p) => {
            const result = perParamByName.get(p.name.trim().toLowerCase());
            return (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl bg-[#F9FAFB] px-3.5 py-2.5 gap-2"
              >
                <span className="text-sm text-[#475467] truncate">
                  {p.name}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-semibold text-[#101828] tabular-nums">
                    {draft.measurements[p.id] ?? "—"}
                    {p.unit ? ` ${p.unit}` : ""}
                  </span>
                  <ParamGradeChip result={result} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-[#667085]">
          The grade is computed by the system from these measurements. The
          receipt is created as <strong>pending approval</strong> until a
          tenant admin approves it.
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 pt-4 border-t border-gray-100">
        <Button
          variant="outline"
          onClick={onBack}
          disabled={submitting}
          classNames={{
            root: "!border-[#D0D5DD] !text-[#344054] hover:!bg-gray-50 !rounded-lg !h-11 !px-6",
          }}
        >
          Back
        </Button>
        <Button
          onClick={onGenerate}
          loading={submitting}
          disabled={submitDisabled || previewLoading}
          classNames={{
            root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !h-11 !px-6 !shadow-[0_8px_20px_-8px_rgba(74,58,255,0.6)] !border-0 disabled:!opacity-50 disabled:!shadow-none",
          }}
        >
          {submitDisabled ? "Fix measurements to submit" : "Submit deposit"}
        </Button>
      </div>
    </div>
  );
};
