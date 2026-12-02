"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, NumberInput, Skeleton, Tooltip } from "@mantine/core";
import clsx from "clsx";
import {
  Calculator,
  CloseCircle,
  InfoCircle,
  Refresh2,
  TickCircle,
  Warning2,
} from "iconsax-reactjs";

import {
  FormSection,
  ModalFooter,
  ModalHeader,
  numberInputClassNames,
} from "./panel-parts";
import { Button } from "../../ui/mantine/button";
import { StatusBadge } from "../../ui/status-badge";
import { gray, semantic } from "../../ui/tokens";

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
import {
  NumberInputValue,
  parseNumberInput,
} from "../../../lib/number-input";

type Props = {
  opened: boolean;
  onClose: () => void;
  commodity: GradingCommodity | null;
  parameters: GradingParameter[];
};

/** Raw NumberInput values, so "12." mid-typing isn't wiped. */
type Values = Record<string, NumberInputValue>;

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
    parameters.every((p) => parseNumberInput(values[p.name]) !== null);

  const handleClose = () => {
    if (scoreMutation.isPending) return;
    onClose();
  };

  const handleCompute = () => {
    setTouched(true);
    if (!commodity || !isValid) return;

    const numericMeasurements: Record<string, number> = {};
    parameters.forEach((p) => {
      numericMeasurements[p.name] = parseNumberInput(values[p.name]) ?? 0;
    });

    // Compute the breakdown locally so we can explain WHY the grade is what it is.
    setResolution(
      resolveSample(parameters, numericMeasurements, commodity.numberOfGrades),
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
      withCloseButton={false}
      centered
      size="xl"
      radius="lg"
      padding={0}
      closeOnClickOutside={!scoreMutation.isPending}
      closeOnEscape={!scoreMutation.isPending}
    >
      <ModalHeader
        title="Preview grade"
        description={
          commodity
            ? `Enter sample readings to see how ${commodity.name} would be graded. Nothing is saved.`
            : "Pick a commodity first."
        }
        onClose={handleClose}
        closeDisabled={scoreMutation.isPending}
      />

      <div className="flex flex-col gap-5 px-5 py-5 sm:px-6">
        {parameters.length === 0 ? (
          <div className="rounded-lg border border-danger-200 bg-danger-50 p-4 text-sm text-danger-700">
            This commodity has no parameters yet. Add at least one parameter
            before previewing a grade.
          </div>
        ) : (
          <>
            <div className="flex items-start gap-2.5 rounded-lg bg-gray-50 px-4 py-3">
              <InfoCircle
                size={16}
                color={gray[500]}
                className="mt-0.5 shrink-0"
              />
              <p className="text-sm text-gray-600">
                Each parameter qualifies for the best grade whose threshold its
                measurement stays within. The sample’s final grade is that of
                its worst-performing parameter, so one parameter outside Grade{" "}
                {numberOfGrades || 3}’s limit fails the whole sample.
              </p>
            </div>

            <FormSection
              title="Sample measurements"
              description={`${parameters.length} parameter${
                parameters.length === 1 ? "" : "s"
              }`}
            >
              <div className="grid max-h-[280px] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                {parameters.map((p) => {
                  const v = values[p.name];
                  const hasError = touched && parseNumberInput(v) === null;
                  return (
                    <NumberInput
                      key={p.id}
                      label={
                        <span className="inline-flex h-5 items-center gap-2">
                          {p.name}
                          {p.isDefective && (
                            <Tooltip
                              label="Counts toward total defect %"
                              withArrow
                            >
                              <span>
                                <StatusBadge
                                  tone="danger"
                                  label="Defective"
                                  className="py-0 leading-4"
                                />
                              </span>
                            </Tooltip>
                          )}
                        </span>
                      }
                      placeholder="0"
                      value={v}
                      onChange={(value) =>
                        setValues((prev) => ({ ...prev, [p.name]: value }))
                      }
                      error={hasError ? "Required" : undefined}
                      rightSection={
                        <span className="pr-2 text-xs text-gray-500">
                          {p.unit}
                        </span>
                      }
                      rightSectionPointerEvents="none"
                      decimalScale={3}
                      step={0.1}
                      min={0}
                      hideControls
                      classNames={numberInputClassNames}
                    />
                  );
                })}
              </div>
            </FormSection>

            <ResultPanel
              isPending={scoreMutation.isPending}
              isError={scoreMutation.isError}
              result={result}
              resolution={resolution}
              onRetry={handleCompute}
            />
          </>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="subtle"
          onClick={handleReset}
          disabled={scoreMutation.isPending || parameters.length === 0}
          leftSection={<Refresh2 size={16} color="currentColor" />}
          className="sm:mr-auto"
        >
          Reset
        </Button>
        <Button
          variant="default"
          onClick={handleClose}
          disabled={scoreMutation.isPending}
        >
          Close
        </Button>
        <Button
          variant="primary"
          onClick={handleCompute}
          loading={scoreMutation.isPending}
          disabled={
            !commodity || parameters.length === 0 || (touched && !isValid)
          }
        >
          Compute grade
        </Button>
      </ModalFooter>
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
      <div className="flex flex-col gap-2 rounded-xl border border-gray-200 p-4">
        <Skeleton height={12} width={120} />
        <Skeleton height={24} width={180} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 sm:flex-row sm:items-center">
        <Warning2
          size={18}
          color={semantic.danger[700]}
          variant="Bold"
          className="shrink-0"
        />
        <div className="flex flex-1 flex-col">
          <span className="text-sm font-medium text-danger-700">
            Couldn’t compute grade
          </span>
          <span className="text-sm text-danger-700">
            Check the measurements and try again.
          </span>
        </div>
        <Button variant="default" size="xs" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }

  if (!resolution && !result) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-gray-300 px-4 py-4">
        <Calculator size={18} color={gray[400]} className="shrink-0" />
        <div className="flex flex-col">
          <span className="text-sm font-medium text-gray-700">
            No grade computed yet
          </span>
          <span className="text-sm text-gray-500">
            Fill in the measurements above, then choose Compute grade.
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
  // The backend's `computedGrade` is the verdict (FE-12); the client
  // resolution only stands in when there's no result.
  const failed = result
    ? result.computedGrade === "REJECTED"
    : (resolution?.anyFailed ?? false);

  const gradeLabel = useMemo(() => {
    if (failed) return "Failed";
    if (result?.computedGrade) return result.computedGrade;
    if (resolution?.finalGrade) return resolution.finalGrade;
    return "Computed";
  }, [result, resolution, failed]);

  // At the top grade nothing is holding the sample back.
  const atTopGrade = !resolution?.anyFailed && resolution?.finalGradeIndex === 0;
  const limitingNames = atTopGrade
    ? []
    : (resolution?.limitingParameters
        .map((r) => r.parameter.name)
        .filter(Boolean) ?? []);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-start gap-3">
        {failed ? (
          <CloseCircle
            size={24}
            color={semantic.danger[700]}
            variant="Bold"
            className="mt-1 shrink-0"
          />
        ) : (
          <TickCircle
            size={24}
            color={semantic.success[700]}
            variant="Bold"
            className="mt-1 shrink-0"
          />
        )}
        <div className="flex flex-col gap-0.5">
          <span className="text-sm text-gray-500">Computed grade</span>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={clsx(
                "text-2xl font-semibold tracking-tight",
                failed ? "text-danger-700" : "text-gray-900",
              )}
            >
              {gradeLabel}
            </span>
            {!failed && <StatusBadge tone="success" label="Passed" />}
          </div>
        </div>
      </div>

      {/* Limiting parameters — drawn from client resolution (we know which row drove it). */}
      {limitingNames.length > 0 && (
        <div className="flex flex-col gap-1.5 border-t border-gray-100 pt-3">
          <span className="text-sm font-medium text-gray-700">
            {resolution?.anyFailed
              ? "Parameters that exceeded all grades"
              : "Limiting parameter" + (limitingNames.length > 1 ? "s" : "")}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {limitingNames.map((n) => (
              <StatusBadge
                key={n}
                tone={resolution?.anyFailed ? "danger" : "warning"}
                label={n}
              />
            ))}
          </div>
          <p className="text-sm text-gray-500">
            {resolution?.anyFailed
              ? "These measurements exceeded the threshold for every grade, so the sample fails."
              : "These parameters held the sample at this grade. Improving them would reach a higher grade."}
          </p>
        </div>
      )}
    </div>
  );
};

/* ───────────────────────── Breakdown table ───────────────────────── */

const BreakdownTable = ({ resolution }: { resolution: SampleResolution }) => (
  <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
    <div className="border-b border-gray-100 px-4 py-3">
      <h3 className="text-sm font-semibold text-gray-900">
        Breakdown by parameter
      </h3>
    </div>
    <div className="w-full min-w-0 overflow-x-auto">
      <table
        className="w-full text-sm"
        style={{ minWidth: 360 + resolution.gradeKeys.length * 88 }}
      >
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            <th className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-medium text-gray-500">
              Parameter
            </th>
            <th className="whitespace-nowrap px-4 py-2.5 text-right text-xs font-medium text-gray-500">
              Measurement
            </th>
            {resolution.gradeKeys.map((g) => (
              <th
                key={g}
                className="whitespace-nowrap px-4 py-2.5 text-center text-xs font-medium text-gray-500"
              >
                {g}
              </th>
            ))}
            <th className="whitespace-nowrap px-4 py-2.5 text-right text-xs font-medium text-gray-500">
              Qualifies for
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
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
    row.qualifiedIndex === null ? "danger" : isLimiting ? "warning" : "success";

  return (
    <tr
      className={clsx(
        "transition-colors",
        isLimiting ? "bg-warning-50/40" : "hover:bg-gray-50",
      )}
    >
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-900">
            {row.parameter.name}
          </span>
          {row.parameter.isDefective && (
            <StatusBadge tone="danger" label="Defective" />
          )}
        </div>
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-gray-900">
        {Number.isFinite(row.measurement) ? row.measurement : "—"}
        <span className="ml-1 text-xs text-gray-500">{row.parameter.unit}</span>
      </td>
      {gradeKeys.map((g, idx) => {
        const threshold = row.parameter.thresholds?.[g];
        const passes = row.passByGrade[idx];
        const undefinedThreshold = typeof threshold !== "number";
        return (
          <td key={g} className="px-4 py-3 text-center">
            <div className="inline-flex flex-col items-center gap-0.5">
              {undefinedThreshold ? (
                <span className="text-gray-400">—</span>
              ) : passes ? (
                <TickCircle
                  size={16}
                  color={semantic.success[500]}
                  variant="Bold"
                  aria-label="Within threshold"
                />
              ) : (
                <CloseCircle
                  size={16}
                  color={semantic.danger[500]}
                  variant="Bold"
                  aria-label="Exceeds threshold"
                />
              )}
              <span className="text-xs text-gray-500 tabular-nums">
                ≤ {undefinedThreshold ? "—" : threshold}
              </span>
            </div>
          </td>
        );
      })}
      <td className="px-4 py-3 text-right">
        <StatusBadge tone={qualifiesTone} label={qualifiesLabel} />
      </td>
    </tr>
  );
};
