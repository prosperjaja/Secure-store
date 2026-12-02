"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, NumberInput, Select, Switch, TextInput } from "@mantine/core";
import clsx from "clsx";
import { Danger } from "iconsax-reactjs";

import {
  FormSection,
  ModalFooter,
  ModalHeader,
  numberInputClassNames,
} from "./panel-parts";
import { Button } from "../../ui/mantine/button";
import { semantic } from "../../ui/tokens";

import { GradingCommodity, GradingParameter } from "../../../api/types/grading";
import { useCreateGradingParameter } from "../../../hooks/grading/use-create-grading-parameter";
import { useUpdateGradingParameter } from "../../../hooks/grading/use-update-grading-parameter";
import {
  NumberInputValue,
  parseNumberInput,
} from "../../../lib/number-input";

type ParameterModalProps = {
  opened: boolean;
  onClose: () => void;
  commodity: GradingCommodity | null;
  /** When provided, modal switches to edit mode and pre-fills from this parameter. */
  parameter?: GradingParameter | null;
};

const UNITS = ["%", "kg", "g", "MT", "ppm", "count", "score"];

const gradeKey = (index: number) => `Grade ${index + 1}`;

const buildEmptyThresholds = (
  numberOfGrades: number,
): Record<string, NumberInputValue> => {
  const next: Record<string, NumberInputValue> = {};
  for (let i = 0; i < numberOfGrades; i += 1) {
    next[gradeKey(i)] = "";
  }
  return next;
};

const seedThresholds = (
  numberOfGrades: number,
  source?: Record<string, number>,
): Record<string, NumberInputValue> => {
  if (!source) return buildEmptyThresholds(numberOfGrades);
  const next: Record<string, NumberInputValue> = {};
  for (let i = 0; i < numberOfGrades; i += 1) {
    const k = gradeKey(i);
    const v = source[k];
    next[k] = typeof v === "number" ? v : "";
  }
  return next;
};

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
  // Raw NumberInput values, so "0." mid-typing isn't wiped.
  const [thresholds, setThresholds] = useState<
    Record<string, NumberInputValue>
  >(() => buildEmptyThresholds(numberOfGrades));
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
    [numberOfGrades],
  );

  const isValid =
    name.trim().length > 0 &&
    unit.trim().length > 0 &&
    gradeKeys.every((k) => parseNumberInput(thresholds[k]) !== null);

  const handleClose = () => {
    if (isPending) return;
    onClose();
  };

  const handleSubmit = () => {
    setTouched(true);
    if (!commodity || !isValid) return;

    const numericThresholds: Record<string, number> = {};
    gradeKeys.forEach((k) => {
      numericThresholds[k] = parseNumberInput(thresholds[k]) ?? 0;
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
        (k) => parameter.thresholds?.[k] !== numericThresholds[k],
      );
      if (thresholdsChanged) set("thresholds", payload.thresholds);

      if (Object.keys(diff).length === 0) {
        onClose();
        return;
      }

      updateParameter.mutate(
        { parameterId: parameter.id, payload: diff },
        { onSuccess: () => onClose() },
      );
    } else {
      createParameter.mutate(payload, { onSuccess: () => onClose() });
    }
  };

  const description = isEdit
    ? `Update thresholds or flags for “${parameter?.name ?? "this parameter"}”.`
    : commodity
      ? numberOfGrades === 1
        ? `Add a grading metric and set the upper bound a ${commodity.name} sample must stay within to pass.`
        : `Add a grading metric and set the upper bound for each of ${commodity.name}’s ${numberOfGrades} grades.`
      : "Add a grading metric and set the upper bound for each grade.";

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      withCloseButton={false}
      centered
      size="lg"
      radius="lg"
      padding={0}
      closeOnClickOutside={!isPending}
      closeOnEscape={!isPending}
    >
      <ModalHeader
        title={isEdit ? "Edit parameter" : "Add parameter"}
        description={description}
        onClose={handleClose}
        closeDisabled={isPending}
      />

      {!commodity ? (
        <div className="px-5 py-5 sm:px-6">
          <div className="flex items-start gap-3 rounded-lg border border-danger-200 bg-danger-50 p-4">
            <Danger size={18} color={semantic.danger[700]} variant="Bold" />
            <div className="flex flex-col gap-0.5 text-sm">
              <span className="font-medium text-danger-700">
                Pick a commodity first
              </span>
              <span className="text-danger-700">
                Parameters are attached to a specific commodity. Select one to
                add or edit its parameters.
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6 px-5 py-5 sm:px-6">
          <FormSection title="Parameter">
            <TextInput
              label="Name"
              withAsterisk
              placeholder="e.g. Foreign matter"
              value={name}
              error={touched && !name.trim() ? "Required" : undefined}
              onChange={(e) => setName(e.target.value)}
            />

            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
              <Select
                label="Unit"
                withAsterisk
                placeholder="Select unit"
                value={unit || null}
                error={touched && !unit ? "Required" : undefined}
                onChange={(value) => setUnit(value ?? "")}
                data={UNITS}
                searchable
              />
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-gray-700">
                  Defect tracking
                </span>
                <label
                  className={clsx(
                    "flex h-10 cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 transition-colors",
                    isDefective
                      ? "border-danger-200 bg-danger-50"
                      : "border-gray-300 bg-white hover:bg-gray-50",
                  )}
                >
                  <span
                    className={clsx(
                      "text-sm",
                      isDefective ? "text-danger-700" : "text-gray-700",
                    )}
                  >
                    Counts toward total defect %
                  </span>
                  <Switch
                    checked={isDefective}
                    onChange={(e) => setIsDefective(e.currentTarget.checked)}
                    color="red"
                    size="sm"
                    aria-label="Defective"
                  />
                </label>
              </div>
            </div>
          </FormSection>

          <FormSection
            title="Grade thresholds"
            description={`Upper bound for this parameter at each grade. Anything beyond Grade ${gradeKeys.length} fails grading.`}
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {gradeKeys.map((key) => {
                const value = thresholds[key];
                const showErr = touched && parseNumberInput(value) === null;
                return (
                  <NumberInput
                    key={key}
                    label={key}
                    placeholder="0"
                    value={value}
                    onChange={(v) =>
                      setThresholds((prev) => ({ ...prev, [key]: v }))
                    }
                    error={showErr ? "Required" : undefined}
                    rightSection={
                      unit ? (
                        <span className="pr-2 text-xs text-gray-500">
                          {unit}
                        </span>
                      ) : undefined
                    }
                    rightSectionPointerEvents="none"
                    decimalScale={2}
                    step={0.1}
                    min={0}
                    hideControls
                    classNames={numberInputClassNames}
                  />
                );
              })}
            </div>
          </FormSection>
        </div>
      )}

      <ModalFooter>
        <Button variant="default" onClick={handleClose} disabled={isPending}>
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmit}
          loading={isPending}
          disabled={!commodity || (touched && !isValid)}
        >
          {isEdit ? "Save changes" : "Add parameter"}
        </Button>
      </ModalFooter>
    </Modal>
  );
};
