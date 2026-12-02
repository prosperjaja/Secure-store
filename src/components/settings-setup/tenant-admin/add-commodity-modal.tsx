"use client";

import { useEffect, useState } from "react";
import { Modal, NumberInput, Select, Textarea, TextInput } from "@mantine/core";

import {
  FormSection,
  ModalFooter,
  ModalHeader,
  numberInputClassNames,
} from "./panel-parts";
import { Button } from "../../ui/mantine/button";
import { useCreateGradingCommodity } from "../../../hooks/grading/use-create-grading-commodity";
import { useUpdateGradingCommodity } from "../../../hooks/grading/use-update-grading-commodity";
import {
  COMMODITY_FIELD_MAX,
  CreateGradingCommodityPayload,
  GRADING_LOGIC_LABELS,
  GradingCommodity,
  GradingLogic,
  MAX_GRADES,
  MIN_BAG_WEIGHT_KG,
  UNIT_OF_MEASURE_LABELS,
  UnitOfMeasure,
  UpdateGradingCommodityPayload,
} from "../../../api/types/grading";
import {
  NumberInputValue,
  isBlankNumberInput,
  parseNumberInput,
} from "../../../lib/number-input";

type AddCommodityModalProps = {
  opened: boolean;
  onClose: () => void;
  onCreated?: (commodity: GradingCommodity) => void;
  /** Edit this commodity instead of adding one: e.g. to give an existing
   *  commodity the bag weight or density its storage fees need. */
  commodity?: GradingCommodity | null;
};

const fromCommodity = (c: GradingCommodity): FormState => ({
  name: c.name,
  code: c.code,
  unitOfMeasure: c.unitOfMeasure,
  gradingLogic: c.gradingLogic,
  numberOfGrades: c.numberOfGrades,
  standardBagWeightKg: c.standardBagWeightKg ?? "",
  standardDensityKgPerLitre: c.standardDensityKgPerLitre ?? "",
  description: c.description ?? "",
});

type FormState = {
  name: string;
  code: string;
  unitOfMeasure: UnitOfMeasure | "";
  gradingLogic: GradingLogic | "";
  numberOfGrades: number | "";
  standardBagWeightKg: NumberInputValue;
  standardDensityKgPerLitre: NumberInputValue;
  description: string;
};

const INITIAL_STATE: FormState = {
  name: "",
  code: "",
  unitOfMeasure: "",
  gradingLogic: "",
  numberOfGrades: "",
  standardBagWeightKg: "",
  standardDensityKgPerLitre: "",
  description: "",
};

const unitOptions = (
  Object.entries(UNIT_OF_MEASURE_LABELS) as [UnitOfMeasure, string][]
).map(([value, label]) => ({ value, label }));

const gradingOptions = (
  Object.entries(GRADING_LOGIC_LABELS) as [GradingLogic, string][]
).map(([value, label]) => ({ value, label }));

/**
 * One grade is a pass/fail commodity: the backend scores every logic the
 * same way (best grade whose thresholds a sample meets, else REJECTED), so a
 * single grade means pass or fail. It accepts 1–10 for any logic; the form
 * allows one grade for Pass / Fail and keeps percentage and score at 2+, so
 * a one-grade commodity says what it is.
 */
const minGradesFor = (logic: GradingLogic | "") =>
  logic === "PASS_FAIL" ? 1 : 2;

export const AddCommodityModal = ({
  opened,
  onClose,
  onCreated,
  commodity,
}: AddCommodityModalProps) => {
  const [formData, setFormData] = useState<FormState>(INITIAL_STATE);
  const [touched, setTouched] = useState(false);
  const createCommodity = useCreateGradingCommodity();
  const updateCommodity = useUpdateGradingCommodity();
  const isEdit = Boolean(commodity);
  const pending = createCommodity.isPending || updateCommodity.isPending;
  // The backend refuses a new grading logic or grade count once the
  // commodity has parameters (COMMODITY_GRADES_LOCKED).
  const gradesLocked = isEdit && (commodity?.parameterCount ?? 0) > 0;

  useEffect(() => {
    if (!opened) return;
    setFormData(commodity ? fromCommodity(commodity) : INITIAL_STATE);
    setTouched(false);
  }, [opened, commodity]);

  const bagWeight = parseNumberInput(formData.standardBagWeightKg);
  const bagWeightBlank = isBlankNumberInput(formData.standardBagWeightKg);
  const bagWeightValid =
    bagWeightBlank || (bagWeight !== null && bagWeight >= MIN_BAG_WEIGHT_KG);
  // Only litres use a density.
  const isLitre = formData.unitOfMeasure === "LITRE";
  const density = isLitre
    ? parseNumberInput(formData.standardDensityKgPerLitre)
    : null;
  const densityValid =
    !isLitre ||
    isBlankNumberInput(formData.standardDensityKgPerLitre) ||
    (density !== null && density >= MIN_BAG_WEIGHT_KG);

  const isValid =
    formData.name.trim().length > 0 &&
    formData.code.trim().length > 0 &&
    formData.unitOfMeasure !== "" &&
    formData.gradingLogic !== "" &&
    typeof formData.numberOfGrades === "number" &&
    Number.isInteger(formData.numberOfGrades) &&
    formData.numberOfGrades >= minGradesFor(formData.gradingLogic) &&
    formData.numberOfGrades <= MAX_GRADES &&
    bagWeightValid &&
    densityValid;

  const reset = () => {
    setFormData(INITIAL_STATE);
    setTouched(false);
  };

  const handleClose = () => {
    if (pending) return;
    reset();
    onClose();
  };

  /** Edit: only the fields that changed. */
  const editDiff = (): UpdateGradingCommodityPayload => {
    if (!commodity) return {};
    const out: UpdateGradingCommodityPayload = {};
    if (formData.name.trim() !== commodity.name) out.name = formData.name.trim();
    if (formData.code.trim() !== commodity.code) out.code = formData.code.trim();
    if (formData.unitOfMeasure && formData.unitOfMeasure !== commodity.unitOfMeasure)
      out.unitOfMeasure = formData.unitOfMeasure;
    if (formData.gradingLogic && formData.gradingLogic !== commodity.gradingLogic)
      out.gradingLogic = formData.gradingLogic;
    if (
      typeof formData.numberOfGrades === "number" &&
      formData.numberOfGrades !== commodity.numberOfGrades
    )
      out.numberOfGrades = formData.numberOfGrades;
    if (bagWeight !== null && bagWeight !== (commodity.standardBagWeightKg ?? null))
      out.standardBagWeightKg = bagWeight;
    if (density !== null && density !== (commodity.standardDensityKgPerLitre ?? null))
      out.standardDensityKgPerLitre = density;
    if (formData.description.trim() !== (commodity.description ?? "").trim())
      out.description = formData.description.trim();
    return out;
  };

  const handleSubmit = () => {
    setTouched(true);
    if (!isValid) return;

    if (commodity) {
      const payload = editDiff();
      if (Object.keys(payload).length === 0) {
        handleClose();
        return;
      }
      updateCommodity.mutate(
        { id: commodity.id, payload },
        {
          onSuccess: () => {
            reset();
            onClose();
          },
        }
      );
      return;
    }

    const payload: CreateGradingCommodityPayload = {
      name: formData.name.trim(),
      code: formData.code.trim(),
      unitOfMeasure: formData.unitOfMeasure as UnitOfMeasure,
      gradingLogic: formData.gradingLogic as GradingLogic,
      numberOfGrades: Number(formData.numberOfGrades),
      ...(bagWeight !== null ? { standardBagWeightKg: bagWeight } : {}),
      ...(density !== null ? { standardDensityKgPerLitre: density } : {}),
      ...(formData.description.trim()
        ? { description: formData.description.trim() }
        : {}),
    };

    createCommodity.mutate(payload, {
      onSuccess: (data) => {
        onCreated?.(data.responseData);
        reset();
        onClose();
      },
    });
  };

  const errorOf = (field: keyof FormState) => {
    if (!touched) return undefined;
    if (field === "name" && !formData.name.trim()) return "Required";
    if (field === "code" && !formData.code.trim()) return "Required";
    if (field === "unitOfMeasure" && !formData.unitOfMeasure) return "Required";
    if (field === "gradingLogic" && !formData.gradingLogic) return "Required";
    if (field === "numberOfGrades") {
      if (typeof formData.numberOfGrades !== "number") return "Required";
      if (!Number.isInteger(formData.numberOfGrades)) {
        return "Use a whole number";
      }
      if (formData.numberOfGrades < minGradesFor(formData.gradingLogic)) {
        return formData.gradingLogic === "PASS_FAIL"
          ? "Must be at least 1"
          : "Must be at least 2. For a single grade, use Pass / Fail.";
      }
      if (formData.numberOfGrades > MAX_GRADES) {
        return `At most ${MAX_GRADES}`;
      }
    }
    if (field === "standardBagWeightKg" && !bagWeightValid) {
      return "Enter a weight above 0, or leave it blank";
    }
    if (field === "standardDensityKgPerLitre" && !densityValid) {
      return "Enter a density above 0, or leave it blank";
    }
    return undefined;
  };

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      withCloseButton={false}
      centered
      size="lg"
      radius="lg"
      padding={0}
      closeOnClickOutside={!pending}
      closeOnEscape={!pending}
    >
      <ModalHeader
        title={isEdit ? `Edit ${commodity?.name ?? "commodity"}` : "Add commodity"}
        description={
          isEdit
            ? "The unit can't change once the commodity has receipts, nor the grading once it has parameters."
            : "Set the commodity’s storage unit, grading approach and number of grades. You add its parameters afterwards."
        }
        onClose={handleClose}
        closeDisabled={pending}
      />

      <div className="flex flex-col gap-6 px-5 py-5 sm:px-6">
        <FormSection title="Identity">
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <TextInput
              label="Commodity name"
              withAsterisk
              placeholder="e.g. Maize"
              value={formData.name}
              maxLength={COMMODITY_FIELD_MAX.name}
              error={errorOf("name")}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
            />
            <TextInput
              label="Commodity code"
              withAsterisk
              placeholder="MAIZE-001"
              value={formData.code}
              maxLength={COMMODITY_FIELD_MAX.code}
              error={errorOf("code")}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  code: e.target.value.toUpperCase(),
                })
              }
              classNames={{ input: "font-mono tracking-wider" }}
            />
          </div>
        </FormSection>

        <FormSection title="Storage">
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <Select
              label="Unit of measurement"
              withAsterisk
              placeholder="Select unit"
              value={formData.unitOfMeasure || null}
              error={errorOf("unitOfMeasure")}
              onChange={(value) =>
                setFormData({
                  ...formData,
                  unitOfMeasure: (value ?? "") as UnitOfMeasure | "",
                })
              }
              data={unitOptions}
            />
            <NumberInput
              label="Standard bag weight (kg)"
              description="Optional. Needed to price storage per bag, or per tonne for goods counted in bags."
              inputWrapperOrder={["label", "input", "description", "error"]}
              placeholder="e.g. 50"
              value={formData.standardBagWeightKg}
              error={errorOf("standardBagWeightKg")}
              onChange={(value) =>
                setFormData({ ...formData, standardBagWeightKg: value })
              }
              min={0}
              decimalScale={3}
              allowNegative={false}
              hideControls
              classNames={numberInputClassNames}
            />
            {isLitre && (
              <NumberInput
                label="Standard density (kg per litre)"
                description="Optional. Needed to price storage per tonne, e.g. 0.92 for vegetable oil."
                inputWrapperOrder={["label", "input", "description", "error"]}
                placeholder="e.g. 0.92"
                value={formData.standardDensityKgPerLitre}
                error={errorOf("standardDensityKgPerLitre")}
                onChange={(value) =>
                  setFormData({ ...formData, standardDensityKgPerLitre: value })
                }
                min={0}
                decimalScale={3}
                allowNegative={false}
                hideControls
                classNames={numberInputClassNames}
              />
            )}
          </div>
        </FormSection>

        <FormSection title="Grading">
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <Select
              label="Grading logic"
              withAsterisk
              placeholder="Select logic"
              value={formData.gradingLogic || null}
              error={errorOf("gradingLogic")}
              disabled={gradesLocked}
              onChange={(value) => {
                const gradingLogic = (value ?? "") as GradingLogic | "";
                setFormData({
                  ...formData,
                  gradingLogic,
                  // Pass / Fail is usually one grade: pre-fill it when empty.
                  numberOfGrades:
                    gradingLogic === "PASS_FAIL" &&
                    formData.numberOfGrades === ""
                      ? 1
                      : formData.numberOfGrades,
                });
              }}
              data={gradingOptions}
            />
            <NumberInput
              label="Number of grades"
              withAsterisk
              disabled={gradesLocked}
              description={
                gradesLocked
                  ? "Locked: this commodity has grading parameters."
                  : formData.gradingLogic === "PASS_FAIL"
                  ? `A whole number from 1 to ${MAX_GRADES}. One grade means pass or fail. You set thresholds per parameter next.`
                  : `A whole number from 2 to ${MAX_GRADES}. For a single grade, choose Pass / Fail.`
              }
              inputWrapperOrder={["label", "input", "description", "error"]}
              placeholder="3"
              value={formData.numberOfGrades}
              error={errorOf("numberOfGrades")}
              onChange={(value) =>
                setFormData({
                  ...formData,
                  numberOfGrades: typeof value === "number" ? value : "",
                })
              }
              min={minGradesFor(formData.gradingLogic)}
              max={MAX_GRADES}
              // Say what's wrong instead of silently turning 1 into 2.
              clampBehavior="none"
              step={1}
              allowDecimal={false}
              allowNegative={false}
              hideControls
              classNames={numberInputClassNames}
            />
          </div>
        </FormSection>

        <Textarea
          label="Description"
          placeholder="Short note about this commodity (optional)"
          value={formData.description}
          maxLength={COMMODITY_FIELD_MAX.description}
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
          }
          autosize
          minRows={2}
          maxRows={4}
        />
      </div>

      <ModalFooter>
        <Button variant="default" onClick={handleClose} disabled={pending}>
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmit}
          loading={pending}
          disabled={touched && !isValid}
        >
          {isEdit ? "Save changes" : "Add commodity"}
        </Button>
      </ModalFooter>
    </Modal>
  );
};
