"use client";

import { useState } from "react";
import { Modal, NumberInput, Select, Textarea, TextInput } from "@mantine/core";
import clsx from "clsx";
import { Box1, CloseCircle, InfoCircle } from "iconsax-reactjs";

import { useCreateGradingCommodity } from "../../../hooks/grading/use-create-grading-commodity";
import {
  CreateGradingCommodityPayload,
  GRADING_LOGIC_LABELS,
  GradingCommodity,
  GradingLogic,
  UNIT_OF_MEASURE_LABELS,
  UnitOfMeasure,
} from "../../../api/types/grading";

type AddCommodityModalProps = {
  opened: boolean;
  onClose: () => void;
  onCreated?: (commodity: GradingCommodity) => void;
};

type FormState = {
  name: string;
  code: string;
  unitOfMeasure: UnitOfMeasure | "";
  gradingLogic: GradingLogic | "";
  numberOfGrades: number | "";
  standardBagWeightKg: number | "";
  description: string;
};

const INITIAL_STATE: FormState = {
  name: "",
  code: "",
  unitOfMeasure: "",
  gradingLogic: "",
  numberOfGrades: "",
  standardBagWeightKg: "",
  description: "",
};

const unitOptions = (
  Object.entries(UNIT_OF_MEASURE_LABELS) as [UnitOfMeasure, string][]
).map(([value, label]) => ({ value, label }));

const gradingOptions = (
  Object.entries(GRADING_LOGIC_LABELS) as [GradingLogic, string][]
).map(([value, label]) => ({ value, label }));

const FIELD_CLASS = "!h-11 !text-sm !rounded-lg !border-[#D0D5DD]";
const LABEL_CLASS = "!text-sm !font-medium !text-[#344054] !mb-1.5";

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-2 mt-1">
    <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.14em]">
      {children}
    </span>
    <span className="flex-1 h-px bg-gradient-to-r from-[#E4E7EC] to-transparent" />
  </div>
);

export const AddCommodityModal = ({
  opened,
  onClose,
  onCreated,
}: AddCommodityModalProps) => {
  const [formData, setFormData] = useState<FormState>(INITIAL_STATE);
  const [touched, setTouched] = useState(false);
  const createCommodity = useCreateGradingCommodity();

  const isValid =
    formData.name.trim().length > 0 &&
    formData.code.trim().length > 0 &&
    formData.unitOfMeasure !== "" &&
    formData.gradingLogic !== "" &&
    typeof formData.numberOfGrades === "number" &&
    formData.numberOfGrades >= 2;

  const reset = () => {
    setFormData(INITIAL_STATE);
    setTouched(false);
  };

  const handleClose = () => {
    if (createCommodity.isPending) return;
    reset();
    onClose();
  };

  const handleSubmit = () => {
    setTouched(true);
    if (!isValid) return;

    const payload: CreateGradingCommodityPayload = {
      name: formData.name.trim(),
      code: formData.code.trim(),
      unitOfMeasure: formData.unitOfMeasure as UnitOfMeasure,
      gradingLogic: formData.gradingLogic as GradingLogic,
      numberOfGrades: Number(formData.numberOfGrades),
      ...(typeof formData.standardBagWeightKg === "number"
        ? { standardBagWeightKg: formData.standardBagWeightKg }
        : {}),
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
      if (formData.numberOfGrades < 2) return "Must be at least 2";
    }
    return undefined;
  };

  const unitShort =
    formData.unitOfMeasure && UNIT_OF_MEASURE_LABELS[formData.unitOfMeasure];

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
      closeOnClickOutside={!createCommodity.isPending}
      closeOnEscape={!createCommodity.isPending}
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
          disabled={createCommodity.isPending}
          aria-label="Close"
          className="absolute top-4 right-4 inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 backdrop-blur cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <CloseCircle size={16} color="#fff" variant="Linear" />
        </button>

        <div className="relative flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur shrink-0">
            <Box1 size={20} color="#fff" variant="Bold" />
          </span>
          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
              Grading setup
            </span>
            <h2 className="text-xl font-bold tracking-tight">
              Add new commodity
            </h2>
            <p className="text-xs text-white/75 max-w-md">
              Define a commodity&apos;s storage unit, grading approach and grade
              count. Parameters are attached afterwards.
            </p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-6 flex flex-col gap-5">
        <SectionTitle>Identity</SectionTitle>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS.replace(/^!/g, "")}>
              Commodity name <span className="text-[#B42318]">*</span>
            </label>
            <TextInput
              placeholder="e.g. Maize"
              value={formData.name}
              error={errorOf("name")}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              classNames={{ input: FIELD_CLASS }}
            />
          </div>
          <div>
            <label className={LABEL_CLASS.replace(/^!/g, "")}>
              Commodity code <span className="text-[#B42318]">*</span>
            </label>
            <TextInput
              placeholder="MAIZE-001"
              value={formData.code}
              error={errorOf("code")}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  code: e.target.value.toUpperCase(),
                })
              }
              classNames={{
                input: clsx(FIELD_CLASS, "!font-mono !tracking-wider"),
              }}
            />
          </div>
        </div>

        <SectionTitle>Storage</SectionTitle>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS.replace(/^!/g, "")}>
              Unit of measurement <span className="text-[#B42318]">*</span>
            </label>
            <Select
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
              classNames={{ input: FIELD_CLASS }}
            />
          </div>
          <div>
            <label className={LABEL_CLASS.replace(/^!/g, "")}>
              Standard bag weight{" "}
              <span className="text-[11px] font-normal text-[#98A2B3]">
                (kg, optional)
              </span>
            </label>
            <NumberInput
              placeholder="e.g. 50"
              value={formData.standardBagWeightKg}
              onChange={(value) =>
                setFormData({
                  ...formData,
                  standardBagWeightKg: typeof value === "number" ? value : "",
                })
              }
              min={0}
              step={1}
              hideControls
              classNames={{ input: FIELD_CLASS }}
            />
          </div>
        </div>

        <SectionTitle>Grading</SectionTitle>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS.replace(/^!/g, "")}>
              Grading logic <span className="text-[#B42318]">*</span>
            </label>
            <Select
              placeholder="Select logic"
              value={formData.gradingLogic || null}
              error={errorOf("gradingLogic")}
              onChange={(value) =>
                setFormData({
                  ...formData,
                  gradingLogic: (value ?? "") as GradingLogic | "",
                })
              }
              data={gradingOptions}
              classNames={{ input: FIELD_CLASS }}
            />
          </div>
          <div>
            <label className={LABEL_CLASS.replace(/^!/g, "")}>
              Number of grades <span className="text-[#B42318]">*</span>
            </label>
            <NumberInput
              placeholder="3"
              value={formData.numberOfGrades}
              error={errorOf("numberOfGrades")}
              onChange={(value) =>
                setFormData({
                  ...formData,
                  numberOfGrades: typeof value === "number" ? value : "",
                })
              }
              min={2}
              max={10}
              step={1}
              hideControls
              classNames={{ input: FIELD_CLASS }}
            />
            <p className="text-[11px] text-[#667085] mt-1">
              2 – 10 grades. You&apos;ll set thresholds per parameter next.
            </p>
          </div>
        </div>

        <SectionTitle>Description</SectionTitle>
        <Textarea
          placeholder="Short note about this commodity (optional)"
          value={formData.description}
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
          }
          autosize
          minRows={2}
          maxRows={4}
          classNames={{
            input: "!text-sm !rounded-lg !border-[#D0D5DD]",
          }}
        />

        {/* Preview pill — gives confidence on what's about to be created */}
        {(formData.name || formData.code || formData.unitOfMeasure) && (
          <div className="relative overflow-hidden rounded-xl border border-[#E0DDFF] bg-gradient-to-br from-[#F4F3FF] via-white to-[#FBFAFF] p-3 flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#E0DDFF] flex-shrink-0">
              <InfoCircle size={16} color="#5925DC" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5 text-xs">
              <span className="font-semibold text-[#101828]">
                {formData.name || "Untitled commodity"}
              </span>
              <span className="text-[#475467] flex items-center gap-1.5 flex-wrap">
                {formData.code && (
                  <span className="font-mono tracking-wider text-[#5925DC]">
                    {formData.code}
                  </span>
                )}
                {unitShort && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-white ring-1 ring-inset ring-[#E0DDFF] text-[#5925DC]">
                    {unitShort}
                  </span>
                )}
                {typeof formData.numberOfGrades === "number" && (
                  <span className="text-[11px] text-[#667085]">
                    · {formData.numberOfGrades} grades
                  </span>
                )}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-gray-100 bg-[#FAFAFC] flex items-center gap-3">
        <button
          type="button"
          onClick={handleClose}
          disabled={createCommodity.isPending}
          className="flex-1 px-4 h-11 text-sm font-medium text-[#344054] border border-[#D0D5DD] bg-white rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={createCommodity.isPending || (touched && !isValid)}
          className="flex-1 inline-flex items-center justify-center gap-2 px-4 h-11 text-sm font-semibold text-white bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] hover:opacity-95 rounded-lg shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none transition-opacity"
        >
          {createCommodity.isPending && (
            <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
          )}
          {createCommodity.isPending ? "Adding…" : "Add commodity"}
        </button>
      </div>
    </Modal>
  );
};
