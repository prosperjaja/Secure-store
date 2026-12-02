"use client";

import { Loader } from "@mantine/core";
import { Danger, ReceiptItem, Chart2 } from "iconsax-reactjs";

import { StatusBadge } from "../../ui/status-badge";
import { semantic } from "../../ui/tokens";
import {
  FORM_CARD,
  SectionHeading as BaseHeading,
} from "../../warehouse-manager-dashboard/register-client-form/ui";
import { DepositDraft, GradingFailure } from "./index";
import {
  WmDepositPreviewGradingResponse,
  WmDepositPreviewParameterResult,
  WmGradingParameter,
} from "../../../api/types/wm";
import { formatDate, formatQtyUnit } from "../../../lib/format";

const PANEL = FORM_CARD;

const SectionHeading = ({
  icon: Icon,
  title,
  subtitle,
  right,
}: {
  icon: typeof ReceiptItem;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) => (
  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
    <BaseHeading icon={Icon} title={title} subtitle={subtitle} />
    {right}
  </div>
);

interface Props {
  draft: DepositDraft;
  warehouseName?: string;
  commodityName: string;
  parameters: WmGradingParameter[];
  unitOfMeasure?: string;
  submitting?: boolean;
  gradingError?: GradingFailure | null;
  failingParams?: WmGradingParameter[];
  /** Live grading preview — null while loading / disabled. */
  preview?: WmDepositPreviewGradingResponse | null;
  previewLoading?: boolean;
  previewError?: boolean;
  /** Driven by `preview.acceptable === false` upstream. */
  submitDisabled?: boolean;
}

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between">
    <span className="text-sm text-gray-500">{label}</span>
    <span className="text-sm font-medium text-gray-900 tabular-nums">{value}</span>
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
      <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
        <Loader size={12} color={semantic.info[500]} />
        Computing grade…
      </span>
    );
  }
  if (error || !preview) {
    return <StatusBadge tone="warning" label="Grade preview unavailable" />;
  }
  const rejected = preview.computedGrade?.toUpperCase() === "REJECTED";
  return (
    <StatusBadge
      tone={rejected ? "danger" : "success"}
      // The scorer already says "Grade 2".
      label={rejected ? "Rejected" : (preview.computedGrade ?? "—")}
    />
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
    !result.withinThreshold || result.grade?.toUpperCase() === "REJECTED";
  return (
    <StatusBadge tone={isRejected ? "danger" : "success"} label={result.grade} />
  );
};

export const Step2ReceiptSummary = ({
  draft,
  warehouseName,
  commodityName,
  parameters,
  unitOfMeasure,
  gradingError,
  failingParams = [],
  preview,
  previewLoading = false,
  previewError = false,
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
        <div className="rounded-xl border border-danger-200 bg-danger-50 p-4">
          <div className="flex items-start gap-3">
            <Danger size={18} color={semantic.danger[700]} className="mt-0.5 shrink-0" />
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-danger-700">
                {gradingError.title ??
                  (isGradingFailure
                    ? "Deposit rejected — failed grading"
                    : "Deposit could not be submitted")}
              </h4>
              <p className="mt-1 text-sm text-danger-700">
                {gradingError.message}
              </p>

              {isGradingFailure && (
                <p className="mt-2 text-xs text-danger-700">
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
        <div className="rounded-xl border border-danger-200 bg-danger-50 p-4">
          <div className="flex items-start gap-3">
            <Danger size={18} color={semantic.danger[700]} className="mt-0.5 shrink-0" />
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-danger-700">
                This deposit would be rejected
              </h4>
              <p className="mt-1 text-sm text-danger-700">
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
                  className="rounded-lg border border-danger-200 bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-gray-900">
                      {p.name}
                      {p.isDefective && (
                        <StatusBadge
                          tone="danger"
                          label="Defective"
                          className="ml-2"
                        />
                      )}
                    </span>
                    <span className="text-sm text-gray-500">
                      You entered{" "}
                      <strong className="text-danger-700">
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
                          className="rounded-md bg-gray-50 px-3 py-2 text-center"
                        >
                          <div className="text-xs text-gray-500">
                            {grade}
                          </div>
                          <div className="text-sm font-semibold text-gray-900">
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
            value={formatQtyUnit(draft.quantity, unitOfMeasure)}
          />
          {draft.dateOfDeposit && (
            <Row
              label="Date of deposit"
              value={formatDate(draft.dateOfDeposit)}
            />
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
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {parameters.map((p) => {
            const result = perParamByName.get(p.name.trim().toLowerCase());
            return (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-3.5 py-2.5"
              >
                <span className="text-sm text-gray-600 truncate">
                  {p.name}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-semibold text-gray-900 tabular-nums">
                    {draft.measurements[p.id] ?? "—"}
                    {p.unit ? ` ${p.unit}` : ""}
                  </span>
                  <ParamGradeChip result={result} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-gray-500">
          The grade is computed by the system from these measurements. The
          receipt is created as <strong>pending approval</strong> until a
          tenant admin approves it.
        </p>
      </div>

    </div>
  );
};
