"use client";

import { useEffect, useState } from "react";
import { Modal, NumberInput, Select } from "@mantine/core";

import {
  BILLING_FREQUENCY_LABELS,
  BillingFrequency,
  CURRENCY_LABELS,
  Currency,
  CreateStorageFeePolicyPayload,
  STORAGE_FEE_TYPE_LABELS,
  StorageFeePolicy,
  StorageFeeType,
  UpdateStorageFeePolicyPayload,
} from "../../../api/types/storage-fees";
import { useAdminWarehouses } from "../../../hooks/admin-warehouses/use-admin-warehouses";
import { useGradingCommodities } from "../../../hooks/grading/use-grading-commodities";
import { useCreateStorageFeePolicy } from "../../../hooks/storage-fees/use-create-storage-fee-policy";
import { useUpdateStorageFeePolicy } from "../../../hooks/storage-fees/use-update-storage-fee-policy";

type Props = {
  opened: boolean;
  onClose: () => void;
  /** When provided, switches to edit mode. */
  policy?: StorageFeePolicy | null;
};

type FormState = {
  feeType: StorageFeeType | "";
  warehouseId: string | null;
  commodityId: string | null;
  rate: number | "";
  billingFrequency: BillingFrequency | "";
  gracePeriodDays: number | "";
  latePenaltyPct: number | "";
  currency: Currency;
};

const INITIAL_STATE: FormState = {
  feeType: "",
  warehouseId: null,
  commodityId: null,
  rate: "",
  billingFrequency: "",
  gracePeriodDays: "",
  latePenaltyPct: "",
  currency: "NGN",
};

const feeTypeOptions = (Object.entries(STORAGE_FEE_TYPE_LABELS) as [
  StorageFeeType,
  string,
][]).map(([value, label]) => ({ value, label }));

const billingFrequencyOptions = (Object.entries(BILLING_FREQUENCY_LABELS) as [
  BillingFrequency,
  string,
][]).map(([value, label]) => ({ value, label }));

const currencyOptions = (Object.entries(CURRENCY_LABELS) as [
  Currency,
  string,
][]).map(([value, label]) => ({ value, label }));

export const AddFeePolicyModal = ({ opened, onClose, policy }: Props) => {
  const isEdit = Boolean(policy);
  const [formData, setFormData] = useState<FormState>(INITIAL_STATE);
  const [touched, setTouched] = useState(false);

  const warehouses = useAdminWarehouses({ limit: 200 }, { enabled: opened });
  const commodities = useGradingCommodities();
  const createPolicy = useCreateStorageFeePolicy();
  const updatePolicy = useUpdateStorageFeePolicy();
  const isPending = createPolicy.isPending || updatePolicy.isPending;

  // Re-seed when modal opens or the source policy changes.
  useEffect(() => {
    if (!opened) return;
    if (policy) {
      setFormData({
        feeType: policy.feeType,
        warehouseId: policy.warehouseId ?? null,
        commodityId: policy.commodityId ?? null,
        rate: policy.rate,
        billingFrequency: policy.billingFrequency,
        gracePeriodDays:
          typeof policy.gracePeriodDays === "number" ? policy.gracePeriodDays : "",
        latePenaltyPct:
          typeof policy.latePenaltyPct === "number" ? policy.latePenaltyPct : "",
        currency: policy.currency ?? "NGN",
      });
    } else {
      setFormData(INITIAL_STATE);
    }
    setTouched(false);
  }, [opened, policy]);

  const warehouseOptions =
    warehouses.data?.items.map((w) => ({ value: w.id, label: w.name })) ?? [];
  const commodityOptions =
    commodities.data?.map((c) => ({ value: c.id, label: c.name })) ?? [];

  const isValid =
    formData.feeType !== "" &&
    typeof formData.rate === "number" &&
    formData.rate >= 0 &&
    formData.billingFrequency !== "" &&
    Boolean(formData.currency);

  const handleClose = () => {
    if (isPending) return;
    onClose();
  };

  const buildBasePayload = (): CreateStorageFeePolicyPayload => ({
    feeType: formData.feeType as StorageFeeType,
    rate: Number(formData.rate),
    billingFrequency: formData.billingFrequency as BillingFrequency,
    currency: formData.currency,
    ...(formData.warehouseId ? { warehouseId: formData.warehouseId } : {}),
    ...(formData.commodityId ? { commodityId: formData.commodityId } : {}),
    ...(typeof formData.gracePeriodDays === "number"
      ? { gracePeriodDays: formData.gracePeriodDays }
      : {}),
    ...(typeof formData.latePenaltyPct === "number"
      ? { latePenaltyPct: formData.latePenaltyPct }
      : {}),
  });

  const handleSubmit = () => {
    setTouched(true);
    if (!isValid) return;

    if (isEdit && policy) {
      const next = buildBasePayload();
      const diff: UpdateStorageFeePolicyPayload = {};
      const maybeSet = <K extends keyof UpdateStorageFeePolicyPayload>(
        key: K,
        nextVal: UpdateStorageFeePolicyPayload[K],
        prevVal: unknown
      ) => {
        if (nextVal !== prevVal) diff[key] = nextVal;
      };
      maybeSet("feeType", next.feeType, policy.feeType);
      maybeSet("warehouseId", next.warehouseId, policy.warehouseId ?? undefined);
      maybeSet("commodityId", next.commodityId, policy.commodityId ?? undefined);
      maybeSet("rate", next.rate, policy.rate);
      maybeSet(
        "billingFrequency",
        next.billingFrequency,
        policy.billingFrequency
      );
      maybeSet(
        "gracePeriodDays",
        next.gracePeriodDays,
        policy.gracePeriodDays ?? undefined
      );
      maybeSet(
        "latePenaltyPct",
        next.latePenaltyPct,
        policy.latePenaltyPct ?? undefined
      );
      maybeSet("currency", next.currency, policy.currency);

      if (Object.keys(diff).length === 0) {
        onClose();
        return;
      }
      updatePolicy.mutate(
        { id: policy.id, payload: diff },
        { onSuccess: () => onClose() }
      );
    } else {
      createPolicy.mutate(buildBasePayload(), {
        onSuccess: () => onClose(),
      });
    }
  };

  const errorOf = (field: keyof FormState) => {
    if (!touched) return undefined;
    if (field === "feeType" && !formData.feeType) return "Required";
    if (field === "rate") {
      if (typeof formData.rate !== "number") return "Required";
      if (formData.rate < 0) return "Must be ≥ 0";
    }
    if (field === "billingFrequency" && !formData.billingFrequency)
      return "Required";
    return undefined;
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
    >
      <div className="p-6">
        {/* Header */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-[#101828]">
            {isEdit ? "Edit Fee Policy" : "Add New Fee Policy"}
          </h2>
          <p className="text-sm text-[#667085]">
            {isEdit
              ? "Update the rate, billing rules, or scope for this storage fee policy."
              : "Define a new storage fee policy. Leave warehouse or commodity empty to apply broadly."}
          </p>
        </div>

        {/* Form */}
        <div className="flex flex-col gap-4">
          {/* Fee type + Rate */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-[#344054] mb-1.5 block">
                Fee Type <span className="text-[#B42318]">*</span>
              </label>
              <Select
                placeholder="Select fee type"
                value={formData.feeType || null}
                error={errorOf("feeType")}
                onChange={(value) =>
                  setFormData({
                    ...formData,
                    feeType: (value ?? "") as StorageFeeType | "",
                  })
                }
                data={feeTypeOptions}
                classNames={{ input: "!h-11 !rounded-lg border-[#D0D5DD]" }}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#344054] mb-1.5 block">
                Rate <span className="text-[#B42318]">*</span>
              </label>
              <NumberInput
                placeholder="0"
                value={formData.rate}
                error={errorOf("rate")}
                onChange={(value) =>
                  setFormData({
                    ...formData,
                    rate: typeof value === "number" ? value : "",
                  })
                }
                min={0}
                step={1}
                decimalScale={2}
                hideControls
                classNames={{ input: "!h-11 !rounded-lg border-[#D0D5DD]" }}
              />
            </div>
          </div>

          {/* Scope: warehouse + commodity */}
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
            <span className="text-xs font-semibold text-[#475467] block mb-2">
              Scope <span className="font-normal text-[#667085]">(optional — leave blank for all)</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[#344054] mb-1 block">
                  Warehouse
                </label>
                <Select
                  placeholder={
                    warehouses.isLoading ? "Loading warehouses…" : "All warehouses"
                  }
                  value={formData.warehouseId}
                  onChange={(value) =>
                    setFormData({ ...formData, warehouseId: value })
                  }
                  data={warehouseOptions}
                  disabled={warehouses.isLoading}
                  clearable
                  searchable
                  nothingFoundMessage="No warehouses"
                  classNames={{
                    input: "!h-10 !rounded-lg border-[#D0D5DD] bg-white",
                  }}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#344054] mb-1 block">
                  Commodity
                </label>
                <Select
                  placeholder={
                    commodities.isLoading
                      ? "Loading commodities…"
                      : "All commodities"
                  }
                  value={formData.commodityId}
                  onChange={(value) =>
                    setFormData({ ...formData, commodityId: value })
                  }
                  data={commodityOptions}
                  disabled={commodities.isLoading}
                  clearable
                  searchable
                  nothingFoundMessage="No commodities"
                  classNames={{
                    input: "!h-10 !rounded-lg border-[#D0D5DD] bg-white",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Billing frequency + Currency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-[#344054] mb-1.5 block">
                Billing Frequency <span className="text-[#B42318]">*</span>
              </label>
              <Select
                placeholder="Select frequency"
                value={formData.billingFrequency || null}
                error={errorOf("billingFrequency")}
                onChange={(value) =>
                  setFormData({
                    ...formData,
                    billingFrequency: (value ?? "") as BillingFrequency | "",
                  })
                }
                data={billingFrequencyOptions}
                classNames={{ input: "!h-11 !rounded-lg border-[#D0D5DD]" }}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#344054] mb-1.5 block">
                Currency <span className="text-[#B42318]">*</span>
              </label>
              <Select
                placeholder="Select currency"
                value={formData.currency}
                onChange={(value) =>
                  setFormData({
                    ...formData,
                    currency: (value ?? "NGN") as Currency,
                  })
                }
                data={currencyOptions}
                classNames={{ input: "!h-11 !rounded-lg border-[#D0D5DD]" }}
              />
            </div>
          </div>

          {/* Grace period + late penalty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-[#344054] mb-1.5 block">
                Grace Period (days)
              </label>
              <NumberInput
                placeholder="0"
                value={formData.gracePeriodDays}
                onChange={(value) =>
                  setFormData({
                    ...formData,
                    gracePeriodDays: typeof value === "number" ? value : "",
                  })
                }
                min={0}
                step={1}
                hideControls
                classNames={{ input: "!h-11 !rounded-lg border-[#D0D5DD]" }}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[#344054] mb-1.5 block">
                Late Penalty (%)
              </label>
              <NumberInput
                placeholder="0"
                value={formData.latePenaltyPct}
                onChange={(value) =>
                  setFormData({
                    ...formData,
                    latePenaltyPct: typeof value === "number" ? value : "",
                  })
                }
                min={0}
                max={100}
                step={0.5}
                decimalScale={2}
                hideControls
                classNames={{ input: "!h-11 !rounded-lg border-[#D0D5DD]" }}
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 mt-6">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="flex-1 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending || (touched && !isValid)}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] rounded-lg hover:bg-[#4338CA] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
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
              : "Add Fee Policy"}
          </button>
        </div>
      </div>
    </Modal>
  );
};
