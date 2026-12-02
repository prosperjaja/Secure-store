"use client";

import { useEffect, useState } from "react";
import { Modal, NumberInput, Select } from "@mantine/core";
import { Warning2 } from "iconsax-reactjs";

import {
  FormSection,
  ModalFooter,
  ModalHeader,
  numberInputClassNames,
} from "./panel-parts";
import { Button } from "../../ui/mantine/button";
import {
  BILLING_FREQUENCY_LABELS,
  BillingFrequency,
  CURRENCY_LABELS,
  Currency,
  CreateStorageFeePolicyPayload,
  FEE_POLICY_LIMITS,
  STORAGE_FEE_TYPE_LABELS,
  StorageFeePolicy,
  StorageFeeType,
  UpdateStorageFeePolicyPayload,
} from "../../../api/types/storage-fees";
import { API_ERR, MAX_PAGE_SIZE } from "../../../api/types/common";
import { titleForCode } from "../../../lib/error-copy";
import { feePricingProblem } from "../../../lib/fee-pricing";
import { semantic } from "../../ui/tokens";
import { useAdminWarehouses } from "../../../hooks/admin-warehouses/use-admin-warehouses";
import { useGradingCommodities } from "../../../hooks/grading/use-grading-commodities";
import { useCreateStorageFeePolicy } from "../../../hooks/storage-fees/use-create-storage-fee-policy";
import { useUpdateStorageFeePolicy } from "../../../hooks/storage-fees/use-update-storage-fee-policy";
import {
  NumberInputValue,
  isBlankNumberInput,
  parseNumberInput,
} from "../../../lib/number-input";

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
  rate: NumberInputValue;
  billingFrequency: BillingFrequency | "";
  gracePeriodDays: NumberInputValue;
  latePenaltyPct: NumberInputValue;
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

const feeTypeOptions = (
  Object.entries(STORAGE_FEE_TYPE_LABELS) as [StorageFeeType, string][]
).map(([value, label]) => ({ value, label }));

const billingFrequencyOptions = (
  Object.entries(BILLING_FREQUENCY_LABELS) as [BillingFrequency, string][]
).map(([value, label]) => ({ value, label }));

const currencyOptions = (
  Object.entries(CURRENCY_LABELS) as [Currency, string][]
).map(([value, label]) => ({ value, label }));

export const AddFeePolicyModal = ({ opened, onClose, policy }: Props) => {
  const isEdit = Boolean(policy);
  const [formData, setFormData] = useState<FormState>(INITIAL_STATE);
  const [touched, setTouched] = useState(false);

  const warehouses = useAdminWarehouses(
    { limit: MAX_PAGE_SIZE },
    { enabled: opened }
  );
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
          typeof policy.gracePeriodDays === "number"
            ? policy.gracePeriodDays
            : "",
        latePenaltyPct:
          typeof policy.latePenaltyPct === "number"
            ? policy.latePenaltyPct
            : "",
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

  const rate = parseNumberInput(formData.rate);
  const grace = parseNumberInput(formData.gracePeriodDays);
  const penalty = parseNumberInput(formData.latePenaltyPct);

  const rateError =
    rate === null
      ? "Required"
      : rate < 0 || rate > FEE_POLICY_LIMITS.maxRate
        ? `Enter an amount from 0 to ${FEE_POLICY_LIMITS.maxRate.toLocaleString()}`
        : null;
  const graceError = isBlankNumberInput(formData.gracePeriodDays)
    ? null
    : grace === null ||
        !Number.isInteger(grace) ||
        grace < 0 ||
        grace > FEE_POLICY_LIMITS.maxGracePeriodDays
      ? `Enter whole days from 0 to ${FEE_POLICY_LIMITS.maxGracePeriodDays}`
      : null;
  const penaltyError = isBlankNumberInput(formData.latePenaltyPct)
    ? null
    : penalty === null ||
        penalty < 0 ||
        penalty > FEE_POLICY_LIMITS.maxLatePenaltyPct
      ? "Enter a percentage from 0 to 100"
      : null;

  // A commodity-scoped policy the backend can't price is refused with
  // FEE_POLICY_UNIT_MISMATCH; say why before submitting (batch 2C §7).
  const scopedCommodity = formData.commodityId
    ? (commodities.data ?? []).find((c) => c.id === formData.commodityId)
    : null;
  const pricingProblem = feePricingProblem(formData.feeType, scopedCommodity);

  const isValid =
    formData.feeType !== "" &&
    !pricingProblem &&
    !rateError &&
    !graceError &&
    !penaltyError &&
    formData.billingFrequency !== "" &&
    Boolean(formData.currency);

  const handleClose = () => {
    if (isPending) return;
    onClose();
  };

  // Create: leave a field out for "all" / none.
  const buildBasePayload = (): CreateStorageFeePolicyPayload => ({
    feeType: formData.feeType as StorageFeeType,
    rate: rate ?? 0,
    billingFrequency: formData.billingFrequency as BillingFrequency,
    currency: formData.currency,
    ...(formData.warehouseId ? { warehouseId: formData.warehouseId } : {}),
    ...(formData.commodityId ? { commodityId: formData.commodityId } : {}),
    ...(grace !== null ? { gracePeriodDays: grace } : {}),
    ...(penalty !== null ? { latePenaltyPct: penalty } : {}),
  });

  /** Edit: only what changed, since a missing key leaves a field as it is.
   *  A cleared scope goes as `null` ("all"). A cleared grace period or
   *  penalty goes as 0, which is what the backend stores for `null` too,
   *  and which backends before phase 0 (no null handling) accept as well. */
  const buildEditDiff = (
    current: StorageFeePolicy
  ): UpdateStorageFeePolicyPayload => {
    const diff: UpdateStorageFeePolicyPayload = {};
    if (formData.feeType !== current.feeType) {
      diff.feeType = formData.feeType as StorageFeeType;
    }
    if ((formData.warehouseId ?? null) !== (current.warehouseId ?? null)) {
      diff.warehouseId = formData.warehouseId ?? null;
    }
    if ((formData.commodityId ?? null) !== (current.commodityId ?? null)) {
      diff.commodityId = formData.commodityId ?? null;
    }
    if (rate !== null && rate !== current.rate) diff.rate = rate;
    if (formData.billingFrequency !== current.billingFrequency) {
      diff.billingFrequency = formData.billingFrequency as BillingFrequency;
    }
    // Blank and 0 both mean none.
    if ((grace ?? 0) !== (current.gracePeriodDays ?? 0)) {
      diff.gracePeriodDays = grace ?? 0;
    }
    if ((penalty ?? 0) !== (current.latePenaltyPct ?? 0)) {
      diff.latePenaltyPct = penalty ?? 0;
    }
    if (formData.currency !== current.currency) {
      diff.currency = formData.currency;
    }
    return diff;
  };

  const handleSubmit = () => {
    setTouched(true);
    if (!isValid) return;

    if (isEdit && policy) {
      const diff = buildEditDiff(policy);
      // Nothing to save: close without claiming an update.
      if (Object.keys(diff).length === 0) {
        onClose();
        return;
      }
      updatePolicy.mutate(
        { id: policy.id, payload: diff },
        { onSuccess: () => onClose() },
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
    if (field === "rate") return rateError ?? undefined;
    if (field === "gracePeriodDays") return graceError ?? undefined;
    if (field === "latePenaltyPct") return penaltyError ?? undefined;
    if (field === "billingFrequency" && !formData.billingFrequency)
      return "Required";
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
      closeOnClickOutside={!isPending}
      closeOnEscape={!isPending}
    >
      <ModalHeader
        title={isEdit ? "Edit fee policy" : "Add fee policy"}
        description={
          isEdit
            ? "Update the rate, billing rules or scope of this storage fee policy."
            : "Set a storage fee policy. Leave warehouse or commodity empty to apply it to all of them."
        }
        onClose={handleClose}
        closeDisabled={isPending}
      />

      <div className="flex flex-col gap-6 px-5 py-5 sm:px-6">
        <FormSection title="Fee">
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <Select
              label="Fee type"
              withAsterisk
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
            />
            <NumberInput
              label="Rate"
              withAsterisk
              placeholder="0"
              value={formData.rate}
              error={errorOf("rate")}
              onChange={(value) => setFormData({ ...formData, rate: value })}
              min={0}
              max={FEE_POLICY_LIMITS.maxRate}
              step={1}
              decimalScale={2}
              allowNegative={false}
              thousandSeparator=","
              hideControls
              classNames={numberInputClassNames}
            />
            <Select
              label="Billing frequency"
              withAsterisk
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
            />
            <Select
              label="Currency"
              withAsterisk
              placeholder="Select currency"
              value={formData.currency}
              onChange={(value) =>
                setFormData({
                  ...formData,
                  currency: (value ?? "NGN") as Currency,
                })
              }
              data={currencyOptions}
            />
          </div>
        </FormSection>

        <FormSection
          title="Scope"
          description="Optional. Leave blank to apply to all warehouses or commodities."
        >
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <Select
              label="Warehouse"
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
            />
            <Select
              label="Commodity"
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
            />
          </div>
        </FormSection>

        {pricingProblem && (
          <div
            role="alert"
            className="-mt-2 flex items-start gap-2.5 rounded-lg border border-warning-200 bg-warning-50 px-3.5 py-3 text-sm text-warning-800"
          >
            <Warning2
              size={18}
              color={semantic.warning[700]}
              variant="Bold"
              className="mt-px shrink-0"
            />
            <div className="flex flex-col gap-0.5">
              <span className="font-medium">
                {titleForCode(API_ERR.FEE_POLICY_UNIT_MISMATCH)}
              </span>
              <span>{pricingProblem}</span>
            </div>
          </div>
        )}

        <FormSection title="Late payment">
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <NumberInput
              label="Grace period (days)"
              placeholder="0"
              value={formData.gracePeriodDays}
              error={errorOf("gracePeriodDays")}
              onChange={(value) =>
                setFormData({ ...formData, gracePeriodDays: value })
              }
              min={0}
              max={FEE_POLICY_LIMITS.maxGracePeriodDays}
              step={1}
              allowDecimal={false}
              allowNegative={false}
              hideControls
              classNames={numberInputClassNames}
            />
            <NumberInput
              label="Late penalty (%)"
              placeholder="0"
              value={formData.latePenaltyPct}
              error={errorOf("latePenaltyPct")}
              onChange={(value) =>
                setFormData({ ...formData, latePenaltyPct: value })
              }
              min={0}
              max={FEE_POLICY_LIMITS.maxLatePenaltyPct}
              step={0.5}
              decimalScale={2}
              allowNegative={false}
              hideControls
              classNames={numberInputClassNames}
            />
          </div>
        </FormSection>
      </div>

      <ModalFooter>
        <Button variant="default" onClick={handleClose} disabled={isPending}>
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmit}
          loading={isPending}
          disabled={touched && !isValid}
        >
          {isEdit ? "Save changes" : "Add fee policy"}
        </Button>
      </ModalFooter>
    </Modal>
  );
};
