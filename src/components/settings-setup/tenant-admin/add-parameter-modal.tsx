"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Modal,
  NumberInput,
  Select,
  Switch,
  TextInput,
} from "@mantine/core";
import clsx from "clsx";
import {
  Chart2,
  CloseCircle,
  Danger,
  Setting2,
} from "iconsax-reactjs";

import {
  GradingCommodity,
  GradingParameter,
} from "../../../api/types/grading";
import { useCreateGradingParameter } from "../../../hooks/grading/use-create-grading-parameter";
import { useUpdateGradingParameter } from "../../../hooks/grading/use-update-grading-parameter";

type ParameterModalProps = {
  opened: boolean;
  onClose: () => void;
  commodity: GradingCommodity | null;
  /** When provided, modal switches to edit mode and pre-fills from this parameter. */
  parameter?: GradingParameter | null;
};

const UNITS = ["%", "kg", "g", "MT", "ppm", "count", "score"];

const FIELD_CLASS = "!h-11 !text-sm !rounded-lg !border-[#D0D5DD]";

const gradeKey = (index: number) => `Grade ${index + 1}`;

const buildEmptyThresholds = (
  numberOfGrades: number
): Record<string, number | ""> => {
  const next: Record<string, number | ""> = {};
  for (let i = 0; i < numberOfGrades; i += 1) {
    next[gradeKey(i)] = "";
  }
  return next;
};

const seedThresholds = (
  numberOfGrades: number,
  source?: Record<string, number>
): Record<string, number | ""> => {
  if (!source) return buildEmptyThresholds(numberOfGrades);
  const next: Record<string, number | ""> = {};
  for (let i = 0; i < numberOfGrades; i += 1) {
    const k = gradeKey(i);
    const v = source[k];
    next[k] = typeof v === "number" ? v : "";
  }
  return next;
};

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-2 mt-1">
    <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.14em]">
      {children}
    </span>
    <span className="flex-1 h-px bg-gradient-to-r from-[#E4E7EC] to-transparent" />
  </div>
);

export const AddParameterModal = ({
  opened,
  onClose,
  commodity,
  parameter,
}: ParameterModalProps) => {
  const isEdit = Boolean(parameter);
  const numberOfGrades = commodity?.numberOfGrades ?? 3;

  const [name, setName] = useState("");
  const [unit, setUnit] = useState<string>("");
  const [isDefective, setIsDefective] = useState(false);
  const [thresholds, setThresholds] = useState<Record<string, number | "">>(
    () => buildEmptyThresholds(numberOfGrades)
  );
  const [touched, setTouched] = useState(false);

  const createParameter = useCreateGradingParameter(commodity?.id);
  const updateParameter = useUpdateGradingParameter(commodity?.id);
  const isPending = createParameter.isPending || updateParameter.isPending;

  // Re-seed values whenever the modal opens or the source changes.
  useEffect(() => {
    if (!opened) return;
    if (parameter) {
      setName(parameter.name);
      setUnit(parameter.unit);
      setIsDefective(parameter.isDefective);
      setThresholds(seedThresholds(numberOfGrades, parameter.thresholds));
    } else {
      setName("");
      setUnit("");
      setIsDefective(false);
      setThresholds(buildEmptyThresholds(numberOfGrades));
    }
    setTouched(false);
  }, [opened, parameter, numberOfGrades]);

  const gradeKeys = useMemo(
    () => Array.from({ length: numberOfGrades }, (_, i) => gradeKey(i)),
    [numberOfGrades]
  );

  const isValid =
    name.trim().length > 0 &&
    unit.trim().length > 0 &&
    gradeKeys.every((k) => typeof thresholds[k] === "number");

  const handleClose = () => {
    if (isPending) return;
    onClose();
  };

  const handleSubmit = () => {
    setTouched(true);
    if (!commodity || !isValid) return;

    const numericThresholds: Record<string, number> = {};
    gradeKeys.forEach((k) => {
      numericThresholds[k] = Number(thresholds[k]);
    });

    const payload = {
      name: name.trim(),
      unit: unit.trim(),
      isDefective,
      thresholds: numericThresholds,
    };

    if (isEdit && parameter) {
      // Only send fields that actually changed — keeps the PATCH payload tight.
      const diff: typeof payload extends infer P ? Partial<P> : never = {};
      type Key = keyof typeof payload;
      const set = <K extends Key>(k: K, v: (typeof payload)[K]) => {
        (diff as Record<string, unknown>)[k] = v;
      };
      if (payload.name !== parameter.name) set("name", payload.name);
      if (payload.unit !== parameter.unit) set("unit", payload.unit);
      if (payload.isDefective !== parameter.isDefective)
        set("isDefective", payload.isDefective);
      const thresholdsChanged = gradeKeys.some(
        (k) => parameter.thresholds?.[k] !== numericThresholds[k]
      );
      if (thresholdsChanged) set("thresholds", payload.thresholds);

      if (Object.keys(diff).length === 0) {
        onClose();
        return;
      }

      updateParameter.mutate(
        { parameterId: parameter.id, payload: diff },
        { onSuccess: () => onClose() }
      );
    } else {
      createParameter.mutate(payload, { onSuccess: () => onClose() });
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title=""
      withCloseButton={false}
      centered
      size="lg"
      radius="lg"
      padding={0}
      closeOnClickOutside={!isPending}
      closeOnEscape={!isPending}
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      classNames={{
        content: "!shadow-[0_24px_60px_-20px_rgba(16,24,40,0.25)]",
      }}
    >
      {/* Gradient hero header */}
      <div
        className="relative overflow-hidden p-5 text-white"
        style={{
          backgroundImage:
            "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        <div className="pointer-events-none absolute -top-12 -right-10 w-48 h-48 rounded-full bg-[#7a4cff]/30 blur-3xl" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <button
          type="button"
          onClick={handleClose}
          disabled={isPending}
          aria-label="Close"
          className="absolute top-4 right-4 inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 backdrop-blur cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <CloseCircle size={16} color="#fff" variant="Linear" />
        </button>

        <div className="relative flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur shrink-0">
            <Setting2 size={20} color="#fff" variant="Bold" />
          </span>
          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
              Grading parameter
            </span>
            <h2 className="text-xl font-bold tracking-tight">
              {isEdit ? "Edit parameter" : "Add new parameter"}
            </h2>
            <p className="text-xs text-white/75 max-w-md">
              {isEdit
                ? `Update thresholds or flags for "${
                    parameter?.name ?? "this parameter"
                  }".`
                : commodity
                ? `Add a grading metric and set the upper bound for each of ${commodity.name}'s grades.`
                : "Add a grading metric and set the upper bound for each grade."}
            </p>
            {commodity && (
              <div className="flex items-center gap-2 mt-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-white/15 border border-white/20 backdrop-blur px-2 py-0.5 rounded-md">
                  <Chart2 size={11} color="#fff" variant="Bold" />
                  {commodity.numberOfGrades ?? numberOfGrades} grades
                </span>
                {commodity.code && (
                  <span className="inline-flex items-center text-[10px] font-mono tracking-wider bg-white/10 border border-white/15 backdrop-blur px-2 py-0.5 rounded-md text-white/85">
                    {commodity.code}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      {!commodity ? (
        <div className="p-6">
          <div className="rounded-xl border border-dashed border-[#FECDCA] bg-[#FEF3F2] p-4 flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#FECDCA] flex-shrink-0">
              <Danger size={16} color="#B42318" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5 text-sm">
              <span className="font-semibold text-[#B42318]">
                Pick a commodity first
              </span>
              <span className="text-xs text-[#B42318]/85">
                Parameters are attached to a specific commodity. Select one in
                the table to add or edit its parameters.
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-6 flex flex-col gap-5">
          <SectionTitle>Parameter</SectionTitle>
          <div>
            <label className="text-sm font-medium text-[#344054] mb-1.5 block">
              Name <span className="text-[#B42318]">*</span>
            </label>
            <TextInput
              placeholder="e.g. Foreign matter"
              value={name}
              error={touched && !name.trim() ? "Required" : undefined}
              onChange={(e) => setName(e.target.value)}
              classNames={{ input: FIELD_CLASS }}
            />
          </div>

          {/* Unit + Defective toggle */}
          <div className="grid grid-cols-2 gap-4 items-end">
            <div>
              <label className="text-sm font-medium text-[#344054] mb-1.5 block">
                Unit <span className="text-[#B42318]">*</span>
              </label>
              <Select
                placeholder="Select unit"
                value={unit || null}
                error={touched && !unit ? "Required" : undefined}
                onChange={(value) => setUnit(value ?? "")}
                data={UNITS}
                searchable
                classNames={{ input: FIELD_CLASS }}
              />
            </div>
            <label
              className={clsx(
                "flex items-center justify-between rounded-lg border bg-white px-3 h-11 cursor-pointer transition-colors",
                isDefective
                  ? "border-[#FECDCA] ring-1 ring-inset ring-[#FECDCA]/60 bg-[#FEF3F2]"
                  : "border-[#E5E7EB] hover:bg-gray-50"
              )}
            >
              <div className="flex flex-col leading-tight">
                <span
                  className={clsx(
                    "text-xs font-semibold",
                    isDefective ? "text-[#B42318]" : "text-[#344054]"
                  )}
                >
                  Defective
                </span>
                <span
                  className={clsx(
                    "text-[10px]",
                    isDefective ? "text-[#B42318]/80" : "text-[#667085]"
                  )}
                >
                  Counts toward total defect %
                </span>
              </div>
              <Switch
                checked={isDefective}
                onChange={(e) => setIsDefective(e.currentTarget.checked)}
                color="red"
                size="sm"
              />
            </label>
          </div>

          <SectionTitle>Grade thresholds</SectionTitle>
          <p className="text-xs text-[#667085] -mt-3">
            Acceptable upper bound for this parameter at each grade level —
            anything beyond Grade {gradeKeys.length} fails grading.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {gradeKeys.map((key, i) => {
              const value = thresholds[key];
              const filled = typeof value === "number";
              const showErr = touched && !filled;
              return (
                <div
                  key={key}
                  className={clsx(
                    "relative rounded-xl border bg-white p-3 flex flex-col gap-1.5 transition-colors",
                    showErr
                      ? "border-[#FECDCA] bg-[#FEF3F2]"
                      : filled
                      ? "border-[#E0DDFF] bg-[#FBFAFF]"
                      : "border-gray-100"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={clsx(
                        "inline-flex items-center justify-center w-6 h-6 rounded-md text-[11px] font-bold tabular-nums",
                        filled
                          ? "bg-gradient-to-br from-[#3850d9] to-[#7a4cff] text-white"
                          : "bg-gray-100 text-[#475467]"
                      )}
                    >
                      G{i + 1}
                    </span>
                    {unit && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#98A2B3]">
                        {unit}
                      </span>
                    )}
                  </div>
                  <NumberInput
                    placeholder="0"
                    value={value}
                    onChange={(v) =>
                      setThresholds((prev) => ({
                        ...prev,
                        [key]: typeof v === "number" ? v : "",
                      }))
                    }
                    decimalScale={2}
                    step={0.1}
                    min={0}
                    hideControls
                    classNames={{
                      input:
                        "!h-9 !text-sm !rounded-md !border-[#D0D5DD] tabular-nums",
                    }}
                  />
                  {showErr && (
                    <span className="text-[10px] font-semibold text-[#B42318]">
                      Required
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="px-6 py-4 border-t border-gray-100 bg-[#FAFAFC] flex items-center gap-3">
        <button
          type="button"
          onClick={handleClose}
          disabled={isPending}
          className="flex-1 px-4 h-11 text-sm font-medium text-[#344054] border border-[#D0D5DD] bg-white rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!commodity || isPending || (touched && !isValid)}
          className="flex-1 inline-flex items-center justify-center gap-2 px-4 h-11 text-sm font-semibold text-white bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] hover:opacity-95 rounded-lg shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none transition-opacity"
        >
          {isPending && (
            <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
          )}
          {isPending
            ? isEdit
              ? "Saving…"
              : "Adding…"
            : isEdit
            ? "Save changes"
            : "Add parameter"}
        </button>
      </div>
    </Modal>
  );
};
