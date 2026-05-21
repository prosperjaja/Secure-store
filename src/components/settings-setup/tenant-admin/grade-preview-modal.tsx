"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, NumberInput, Tooltip } from "@mantine/core";
import {
  ArrowRight,
  Calculator,
  CloseCircle,
  Flash,
  InfoCircle,
  Refresh2,
  TickCircle,
  Warning2,
} from "iconsax-reactjs";

import {
  GradingCommodity,
  GradingParameter,
  ScoreGradingResponse,
} from "../../../api/types/grading";
import { useScoreGrading } from "../../../hooks/grading/use-score-grading";
import {
  ParameterResolution,
  SampleResolution,
  resolveSample,
} from "../../../lib/grading-resolution";

type Props = {
  opened: boolean;
  onClose: () => void;
  commodity: GradingCommodity | null;
  parameters: GradingParameter[];
};

type Values = Record<string, number | "">;

export const GradePreviewModal = ({
  opened,
  onClose,
  commodity,
  parameters,
}: Props) => {
  const [values, setValues] = useState<Values>({});
  const [touched, setTouched] = useState(false);
  const [resolution, setResolution] = useState<SampleResolution | null>(null);

  const scoreMutation = useScoreGrading();

  // Seed values when opening or when the parameter set changes.
  useEffect(() => {
    if (!opened) return;
    const seed: Values = {};
    parameters.forEach((p) => {
      seed[p.name] = "";
    });
    setValues(seed);
    setTouched(false);
    setResolution(null);
    scoreMutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, parameters]);

  const isValid =
    parameters.length > 0 &&
    parameters.every((p) => typeof values[p.name] === "number");

  const handleClose = () => {
    if (scoreMutation.isPending) return;
    onClose();
  };

  const handleCompute = () => {
    setTouched(true);
    if (!commodity || !isValid) return;

    const numericMeasurements: Record<string, number> = {};
    parameters.forEach((p) => {
      numericMeasurements[p.name] = Number(values[p.name]);
    });

    // Compute the breakdown locally so we can explain WHY the grade is what it is.
    setResolution(
      resolveSample(parameters, numericMeasurements, commodity.numberOfGrades)
    );

    // Backend remains source of truth for the final grade.
    scoreMutation.mutate({
      commodityId: commodity.id,
      measurements: numericMeasurements,
    });
  };

  const handleReset = () => {
    const seed: Values = {};
    parameters.forEach((p) => {
      seed[p.name] = "";
    });
    setValues(seed);
    setTouched(false);
    setResolution(null);
    scoreMutation.reset();
  };

  const result = scoreMutation.data;
  const numberOfGrades = commodity?.numberOfGrades ?? 0;

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title=""
      withCloseButton={false}
      centered
      size="xl"
      radius="lg"
      padding={0}
      closeOnClickOutside={!scoreMutation.isPending}
      closeOnEscape={!scoreMutation.isPending}
    >
      <div className="flex flex-col">
        {/* Header band */}
        <div
          className="relative px-6 py-5 text-white overflow-hidden rounded-t-[12px]"
          style={{
            backgroundImage:
              "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#7a4cff]/30 blur-3xl" />
          <div className="relative flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
              <Calculator size={18} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2 py-0.5 rounded-full text-white/95">
                Sample preview
              </span>
              <h2 className="text-lg font-bold tracking-tight">
                Preview computed grade
              </h2>
              <p className="text-xs text-white/75">
                {commodity
                  ? `Enter sample readings to see how ${commodity.name} would be graded. Nothing is saved.`
                  : "Pick a commodity first."}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* Explainer banner */}
          {parameters.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E0DDFF] bg-[#F4F3FF] px-3.5 py-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-[#5925DC] flex-shrink-0">
                <InfoCircle size={14} color="currentColor" variant="Bold" />
              </span>
              <p className="text-xs text-[#3F1C99] leading-relaxed">
                <span className="font-semibold">How grading works:</span> each
                parameter qualifies for the lowest grade where its measurement
                stays within the threshold. The sample’s final grade is the{" "}
                <span className="font-semibold">worst-performing parameter</span>
                ’s grade — even one parameter outside Grade {numberOfGrades || 3}
                ’s limit fails the whole sample.
              </p>
            </div>
          )}

          {parameters.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#FECDCA] bg-[#FEF3F2] p-4 text-sm text-[#B42318]">
              This commodity has no parameters yet. Add at least one parameter
              before previewing a grade.
            </div>
          ) : (
            <>
              {/* Measurement inputs */}
              <div>
                <label className="text-sm font-medium text-[#344054] mb-2 block">
                  Sample measurements{" "}
                  <span className="text-xs text-[#667085] font-normal">
                    ({parameters.length} parameter
                    {parameters.length === 1 ? "" : "s"})
                  </span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[260px] overflow-y-auto pr-1">
                  {parameters.map((p) => {
                    const v = values[p.name];
                    const hasError = touched && typeof v !== "number";
                    return (
                      <div
                        key={p.id}
                        className="rounded-lg border border-[#E5E7EB] bg-white p-3 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#344054] truncate">
                            {p.name}
                          </span>
                          {p.isDefective && (
                            <Tooltip
                              label="Counts toward total defect %"
                              withArrow
                              color="dark"
                            >
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-[#FEF3F2] text-[#B42318] ring-1 ring-inset ring-[#FECDCA]">
                                Defective
                              </span>
                            </Tooltip>
                          )}
                          <span className="ml-auto text-[10px] font-semibold text-[#667085]">
                            {p.unit}
                          </span>
                        </div>
                        <NumberInput
                          placeholder="0"
                          value={v}
                          onChange={(value) =>
                            setValues((prev) => ({
                              ...prev,
                              [p.name]: typeof value === "number" ? value : "",
                            }))
                          }
                          error={hasError ? "Required" : undefined}
                          decimalScale={3}
                          step={0.1}
                          min={0}
                          hideControls
                          classNames={{
                            input: "!h-9 !rounded-lg border-[#D0D5DD]",
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Result */}
              <ResultPanel
                isPending={scoreMutation.isPending}
                isError={scoreMutation.isError}
                result={result}
                resolution={resolution}
                onRetry={handleCompute}
              />
            </>
          )}

          {/* Footer actions */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleReset}
              disabled={scoreMutation.isPending || parameters.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Refresh2 size={14} color="#344054" />
              Reset
            </button>
            <button
              type="button"
              onClick={handleClose}
              disabled={scoreMutation.isPending}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleCompute}
              disabled={
                !commodity ||
                parameters.length === 0 ||
                scoreMutation.isPending ||
                (touched && !isValid)
              }
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] rounded-lg hover:bg-[#4338CA] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {scoreMutation.isPending ? (
                <>
                  <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                  Computing…
                </>
              ) : (
                <>
                  <Flash size={14} color="#fff" variant="Bold" />
                  Compute grade
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

/* ───────────────────────── Result panel ───────────────────────── */

const ResultPanel = ({
  isPending,
  isError,
  result,
  resolution,
  onRetry,
}: {
  isPending: boolean;
  isError: boolean;
  result?: ScoreGradingResponse;
  resolution: SampleResolution | null;
  onRetry: () => void;
}) => {
  if (isPending) {
    return (
      <div className="rounded-xl border border-[#E0DDFF] bg-[#F4F3FF] p-5 flex items-center gap-3">
        <span className="inline-block w-5 h-5 rounded-full border-2 border-[#5925DC]/30 border-t-[#5925DC] animate-spin" />
        <span className="text-sm font-semibold text-[#5925DC]">
          Crunching the numbers…
        </span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#B42318]">
          <Warning2 size={16} color="currentColor" variant="Bold" />
        </span>
        <div className="flex-1 flex flex-col">
          <span className="text-sm font-semibold text-[#B42318]">
            Couldn’t compute grade
          </span>
          <span className="text-xs text-[#B42318]/80">
            Check the measurements and try again.
          </span>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#B42318] bg-white ring-1 ring-inset ring-[#FECDCA] hover:bg-[#FEF3F2] transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!resolution && !result) {
    return (
      <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F9FAFB] p-5 flex items-center gap-3">
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white text-[#667085]">
          <Calculator size={18} color="currentColor" />
        </span>
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-[#344054]">
            Awaiting measurements
          </span>
          <span className="text-xs text-[#667085]">
            Fill the parameters above and tap “Compute grade”.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <GradeSummary result={result} resolution={resolution} />
      {resolution && <BreakdownTable resolution={resolution} />}
    </div>
  );
};

/* ───────────────────────── Grade summary card ───────────────────────── */

const GradeSummary = ({
  result,
  resolution,
}: {
  result?: ScoreGradingResponse;
  resolution: SampleResolution | null;
}) => {
  // Prefer the backend's grade label when present, fall back to client resolution.
  const failed =
    result?.passed === false ||
    (resolution?.anyFailed ?? false);

  const gradeLabel = useMemo(() => {
    if (result?.gradeLabel) return result.gradeLabel;
    if (result?.grade) return result.grade;
    if (resolution?.finalGrade) return resolution.finalGrade;
    if (failed) return "Failed";
    if (typeof result?.score === "number") return `Score ${result.score}`;
    return "Computed";
  }, [result, resolution, failed]);

  const tone = failed
    ? {
        bg: "bg-[#FEF3F2]",
        border: "border-[#FECDCA]",
        text: "text-[#B42318]",
        ring: "ring-[#FECDCA]",
        iconBg: "bg-[#FEE4E2]",
        icon: <CloseCircle size={20} color="#B42318" variant="Bold" />,
        label: "Failed",
      }
    : {
        bg: "bg-[#ECFDF3]",
        border: "border-[#ABEFC6]",
        text: "text-[#067647]",
        ring: "ring-[#ABEFC6]",
        iconBg: "bg-[#D1FADF]",
        icon: <TickCircle size={20} color="#067647" variant="Bold" />,
        label: "Passed",
      };

  const limitingNames = resolution?.limitingParameters
    .map((r) => r.parameter.name)
    .filter(Boolean) ?? [];

  return (
    <div className={`rounded-xl border ${tone.border} ${tone.bg} p-5 flex flex-col gap-3`}>
      <div className="flex items-center gap-3">
        <span
          className={`inline-flex items-center justify-center w-12 h-12 rounded-2xl ${tone.iconBg}`}
        >
          {tone.icon}
        </span>
        <div className="flex flex-col">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#475467]">
            Computed grade
          </span>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className={`text-2xl font-bold tracking-tight ${tone.text}`}>
              {gradeLabel}
            </span>
            {typeof result?.score === "number" &&
              gradeLabel !== `Score ${result.score}` && (
                <span className="text-xs font-semibold text-[#475467]">
                  · score {result.score}
                </span>
              )}
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ring-1 ring-inset ${tone.bg} ${tone.text} ${tone.ring}`}
            >
              {tone.label}
            </span>
          </div>
        </div>
      </div>

      {/* Limiting parameters — drawn from client resolution (we know which row drove it). */}
      {limitingNames.length > 0 && (
        <div className="bg-white/70 backdrop-blur rounded-lg p-3 border border-white">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#475467]">
            {resolution?.anyFailed
              ? "Parameters that exceeded all grades"
              : "Limiting parameter" + (limitingNames.length > 1 ? "s" : "")}
          </span>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {limitingNames.map((n) => (
              <span
                key={n}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ring-1 ring-inset ${
                  resolution?.anyFailed
                    ? "bg-[#FEF3F2] text-[#B42318] ring-[#FECDCA]"
                    : "bg-[#FFFAEB] text-[#B54708] ring-[#FEDF89]"
                }`}
              >
                {resolution?.anyFailed && (
                  <CloseCircle size={10} color="#B42318" variant="Bold" />
                )}
                {n}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-[#475467] mt-1.5 leading-relaxed">
            {resolution?.anyFailed
              ? "These measurements exceeded the threshold for every grade — the sample fails."
              : "These parameters pulled the sample down to this grade. Improving them would unlock a higher grade."}
          </p>
        </div>
      )}

      {/* Backend-provided extras (reasons / recommendation) still rendered if present. */}
      {(result?.reasons?.length || result?.recommendation) && (
        <div className="flex flex-col gap-1.5 text-xs text-[#344054] bg-white/70 rounded-lg p-3 border border-white">
          {result?.reasons?.map((r, i) => (
            <div key={i} className="flex items-start gap-1.5">
              <ArrowRight
                size={12}
                color="#667085"
                className="mt-0.5 flex-shrink-0"
              />
              <span>{r}</span>
            </div>
          ))}
          {result?.recommendation && (
            <span className="italic text-[#475467]">{result.recommendation}</span>
          )}
        </div>
      )}
    </div>
  );
};

/* ───────────────────────── Breakdown table ───────────────────────── */

const BreakdownTable = ({ resolution }: { resolution: SampleResolution }) => (
  <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
    <div className="px-4 py-2.5 border-b border-[#E5E7EB] bg-[#F9FAFB]">
      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#475467]">
        Per-parameter breakdown
      </span>
    </div>
    <div className="w-full min-w-0 overflow-x-auto">
      <table className="w-full text-sm min-w-[900px]">
        <thead>
          <tr className="border-b border-[#E5E7EB] bg-[#FBFAFF]/50">
            <th className="py-2.5 px-3 text-left text-[11px] font-semibold text-[#667085]">
              Parameter
            </th>
            <th className="py-2.5 px-3 text-right text-[11px] font-semibold text-[#667085]">
              Measurement
            </th>
            {resolution.gradeKeys.map((g) => (
              <th
                key={g}
                className="py-2.5 px-3 text-center text-[11px] font-semibold text-[#667085]"
              >
                {g}
              </th>
            ))}
            <th className="py-2.5 px-3 text-right text-[11px] font-semibold text-[#667085]">
              Qualifies
            </th>
          </tr>
        </thead>
        <tbody>
          {resolution.perParameter.map((row) => (
            <BreakdownRow
              key={row.parameter.id}
              row={row}
              gradeKeys={resolution.gradeKeys}
              finalGradeIndex={resolution.finalGradeIndex}
              anyFailed={resolution.anyFailed}
            />
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

const BreakdownRow = ({
  row,
  gradeKeys,
  finalGradeIndex,
  anyFailed,
}: {
  row: ParameterResolution;
  gradeKeys: string[];
  finalGradeIndex: number | null;
  anyFailed: boolean;
}) => {
  const isLimiting =
    (anyFailed && row.qualifiedIndex === null) ||
    (!anyFailed &&
      finalGradeIndex !== null &&
      row.qualifiedIndex === finalGradeIndex);

  const qualifiesLabel =
    row.qualifiedGrade ?? (Number.isFinite(row.measurement) ? "Failed" : "—");

  const qualifiesTone =
    row.qualifiedIndex === null
      ? "bg-[#FEF3F2] text-[#B42318] ring-[#FECDCA]"
      : isLimiting
      ? "bg-[#FFFAEB] text-[#B54708] ring-[#FEDF89]"
      : "bg-[#ECFDF3] text-[#067647] ring-[#ABEFC6]";

  return (
    <tr
      className={`border-b last:border-b-0 border-[#F2F4F7] ${
        isLimiting ? "bg-[#FFFAEB]/30" : "hover:bg-[#FBFAFF]/40"
      } transition-colors`}
    >
      <td className="py-2.5 px-3">
        <div className="flex items-center gap-1.5">
          <span className="text-[13px] font-medium text-[#101828]">
            {row.parameter.name}
          </span>
          {row.parameter.isDefective && (
            <span className="inline-flex items-center px-1 py-0.5 rounded text-[9px] font-bold bg-[#FEF3F2] text-[#B42318] ring-1 ring-inset ring-[#FECDCA]">
              Defective
            </span>
          )}
        </div>
      </td>
      <td className="py-2.5 px-3 text-right text-[13px] text-[#101828] font-semibold tabular-nums">
        {Number.isFinite(row.measurement) ? row.measurement : "—"}
        <span className="ml-1 text-[10px] font-medium text-[#667085]">
          {row.parameter.unit}
        </span>
      </td>
      {gradeKeys.map((g, idx) => {
        const threshold = row.parameter.thresholds?.[g];
        const passes = row.passByGrade[idx];
        const undefinedThreshold = typeof threshold !== "number";
        return (
          <td key={g} className="py-2.5 px-3 text-center">
            <div className="inline-flex flex-col items-center gap-0.5">
              <span
                className={`inline-flex items-center justify-center w-5 h-5 rounded-full ${
                  undefinedThreshold
                    ? "bg-[#F2F4F7] text-[#98A2B3]"
                    : passes
                    ? "bg-[#D1FADF] text-[#067647]"
                    : "bg-[#FEE4E2] text-[#B42318]"
                }`}
              >
                {undefinedThreshold ? (
                  "—"
                ) : passes ? (
                  <TickCircle size={12} color="currentColor" variant="Bold" />
                ) : (
                  <CloseCircle size={12} color="currentColor" variant="Bold" />
                )}
              </span>
              <span className="text-[10px] text-[#667085] tabular-nums">
                ≤ {undefinedThreshold ? "—" : threshold}
              </span>
            </div>
          </td>
        );
      })}
      <td className="py-2.5 px-3 text-right">
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ring-1 ring-inset ${qualifiesTone}`}
        >
          {qualifiesLabel}
        </span>
      </td>
    </tr>
  );
};
