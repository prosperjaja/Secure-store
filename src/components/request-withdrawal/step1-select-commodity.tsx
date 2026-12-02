"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, yupResolver } from "@mantine/form";
import { Select, Skeleton, Textarea, TextInput } from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { ArrowDown2, Calendar } from "iconsax-reactjs";
import * as yup from "yup";

import { Button } from "../ui/mantine/button";
import { useEligibleReceipts } from "../../hooks/withdrawals/use-eligible-receipts";
import { useWithdrawalPrefill } from "../../hooks/withdrawals/use-withdrawal-prefill";
import { useCalculateWithdrawal } from "../../hooks/withdrawals/use-calculate-withdrawal";
import { useMeInventoryWarehouses } from "../../hooks/me/use-me-inventory-warehouses";
import { useMeInventoryCommodities } from "../../hooks/me/use-me-inventory-commodities";
import { useWithdrawal } from "./withdrawal-context";
import { EmptyState } from "../shared/empty-state";
import { formatPolicySummary, formatUnit } from "./fee-utils";
import { Notice, StepCard, StepFooter, StepHeading } from "./wizard-ui";
import { fieldClasses } from "../shared/collateral-ui";
import { gray } from "../ui/tokens";
import { API_ERR } from "../../api/types/common";
import { formatQty } from "../../lib/format";
import { errorCode, resolveErrorMessage } from "../../lib/notifications";
import { messageForCode, titleForCode } from "../../lib/error-copy";

/** Fee setup problems that block a withdrawal until a tenant admin fixes
 *  the storage fee policy (batch 2C §7). */
const FEE_SETUP_CODES = new Set<string>([
  API_ERR.STORAGE_FEE_POLICY_MISSING,
  API_ERR.FEE_POLICY_UNIT_MISMATCH,
]);
import { isWholeUnit, quantityPrecisionError } from "../../lib/quantity";

type FormValues = {
  warehouseId: string;
  commodityId: string;
  receiptId: string;
  reason: string;
  quantity: number | "";
  plannedDate: string | null;
};

const todayIsoDate = () => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const buildSchema = (requireWarehouse: boolean) =>
  yup.object({
    warehouseId: requireWarehouse
      ? yup.string().required("Pick a warehouse first")
      : yup.string().nullable().optional(),
    commodityId: requireWarehouse
      ? yup.string().required("Pick a commodity in this warehouse")
      : yup.string().nullable().optional(),
    receiptId: yup.string().required("Please select a receipt"),
    reason: yup
      .string()
      .trim()
      .min(3, "Tell us why you're withdrawing")
      .required("Reason is required"),
    quantity: yup
      .number()
      .typeError("Enter a numeric quantity")
      .positive("Quantity must be greater than zero")
      .required("Quantity is required"),
    plannedDate: yup
      .string()
      .required("Pick a planned withdrawal date")
      .test(
        "is-today-or-later",
        "Date must be today or later",
        (value) => !!value && value >= todayIsoDate()
      ),
  });

export const Step1SelectCommodity = () => {
  const {
    onBehalfClientId,
    form: saved,
    setForm,
    setPrefill,
    setSelectedReceipt,
    setCalculation,
    next,
  } = useWithdrawal();
  const isClientSelf = !onBehalfClientId;

  // Cascading lookups — only for client-self. WM-on-behalf reuses the existing
  // manager-scoped eligible-receipt endpoint (no cascading available yet).
  const warehouses = useMeInventoryWarehouses();

  const form = useForm<FormValues>({
    initialValues: {
      warehouseId: saved.warehouseId ?? "",
      commodityId: saved.commodityId ?? "",
      receiptId: saved.receiptId ?? "",
      reason: saved.reason ?? "",
      quantity: saved.quantity,
      plannedDate: saved.plannedDate,
    },
    validate: yupResolver(buildSchema(isClientSelf)),
    validateInputOnBlur: true,
  });

  const commodities = useMeInventoryCommodities(
    isClientSelf ? form.values.warehouseId || null : null
  );

  // When the cascading selectors change, narrow the receipts list accordingly.
  const eligible = useEligibleReceipts(
    onBehalfClientId,
    isClientSelf
      ? {
          warehouseId: form.values.warehouseId || undefined,
          commodityId: form.values.commodityId || undefined,
        }
      : undefined
  );
  const receipts = useMemo(() => eligible.data ?? [], [eligible.data]);

  // Clear the downstream selection if a higher level changes.
  useEffect(() => {
    if (!isClientSelf) return;
    if (form.values.commodityId) form.setFieldValue("commodityId", "");
    if (form.values.receiptId) form.setFieldValue("receiptId", "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.values.warehouseId]);

  useEffect(() => {
    if (!isClientSelf) return;
    if (form.values.receiptId) form.setFieldValue("receiptId", "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.values.commodityId]);

  const prefill = useWithdrawalPrefill(
    form.values.receiptId || null,
    onBehalfClientId
  );

  // Push prefill up to context so other steps can read it without refetching.
  useEffect(() => {
    setPrefill(prefill.data ?? null);
  }, [prefill.data, setPrefill]);

  // Keep the full eligible-receipt record alongside the prefill so later steps
  // can read the unit (prefill doesn't include it).
  useEffect(() => {
    const picked =
      receipts.find((r) => r.id === form.values.receiptId) ?? null;
    setSelectedReceipt(picked);
  }, [form.values.receiptId, receipts, setSelectedReceipt]);

  const calculate = useCalculateWithdrawal();
  // Set when the quote came back with a fee setup code; shown inline, since
  // nothing on this form can fix it.
  const [feeBlock, setFeeBlock] = useState<string | null>(null);
  useEffect(() => {
    setFeeBlock(null);
  }, [form.values.receiptId]);

  const warehouseOptions = useMemo(
    () =>
      (warehouses.data ?? []).map((w) => ({
        value: w.id,
        label: `${w.name}${
          typeof w.eligibleReceiptCount === "number"
            ? ` · ${w.eligibleReceiptCount} eligible`
            : ""
        }`,
      })),
    [warehouses.data]
  );

  const commodityOptions = useMemo(
    () =>
      (commodities.data ?? []).map((c) => {
        const unit = formatUnit(c.unit ?? undefined);
        const qty =
          typeof c.eligibleQuantity === "number"
            ? `${c.eligibleQuantity.toLocaleString()}${unit ? ` ${unit}` : ""}`
            : null;
        return {
          value: c.id,
          label: qty ? `${c.name} · ${qty} available` : c.name,
        };
      }),
    [commodities.data]
  );

  const receiptOptions = useMemo(
    () =>
      receipts.map((r) => ({
        value: r.id,
        label: `${r.receiptNumber} — ${r.commodity ?? "Unknown commodity"}`,
      })),
    [receipts]
  );

  const prefillData = prefill.data;
  const details = prefillData?.receiptDetails;
  const pickedReceipt =
    receipts.find((r) => r.id === form.values.receiptId) ?? null;
  // Prefer the prefill's unit — it's the canonical receipt unit, while the
  // EligibleReceipt unit can be missing on older shapes.
  const unit = details?.unit ?? pickedReceipt?.unit;
  const unitLabel = formatUnit(unit);

  const policy = prefillData?.policy ?? null;
  const policySummary = formatPolicySummary(policy);
  // Soft hint only after the user has actually picked a receipt — there's
  // nothing to say while the receipt selector is empty and the prefill
  // hasn't run yet.
  const showPolicyMissingHint =
    !prefill.isFetching &&
    Boolean(form.values.receiptId) &&
    prefillData != null &&
    !policy;

  const onSubmit = async (values: FormValues) => {
    if (values.quantity === "" || !values.plannedDate) return;

    const quantityNum = Number(values.quantity);
    // Same fallback chain as the read-only field — prefer prefill, but
    // fall back to the EligibleReceipt row so WM-on-behalf submissions
    // catch over-requests inline instead of hitting the calculate 400.
    const available =
      prefillData?.maxQuantity ?? pickedReceipt?.availableQuantity ?? null;
    if (typeof available === "number" && quantityNum > available) {
      form.setFieldError(
        "quantity",
        `Cannot withdraw more than available (${available}${
          unitLabel ? ` ${unitLabel}` : ""
        })`
      );
      return;
    }
    // At most 3 decimal places; bags and units whole (400 otherwise).
    const precision = quantityPrecisionError(quantityNum, unit);
    if (precision) {
      form.setFieldError("quantity", precision);
      return;
    }

    setForm({
      warehouseId: values.warehouseId || null,
      commodityId: values.commodityId || null,
      receiptId: values.receiptId,
      reason: values.reason,
      quantity: values.quantity,
      plannedDate: values.plannedDate,
    });

    // Both flows now preview the fees on step 2 before committing. The WM
    // on-behalf flow used to POST /manager/clients/:id/withdrawals right
    // here, which left steps 2 + 3 unrenderable (the request already
    // existed). createWithdrawalRequest is identical between flows on the
    // backend, so deferring create to step 2 keeps the stepper coherent.
    let calculation;
    try {
      // The fee covers storage through the planned day, so quote to it:
      // the quote then matches what the withdrawal will charge.
      calculation = await calculate.mutateAsync({
        receiptId: values.receiptId,
        quantity: quantityNum,
        plannedDate: values.plannedDate,
      });
    } catch (err) {
      // useCalculateWithdrawal toasts; a precision refusal also goes on the
      // field it's about, and a fee setup problem stays on the form.
      const code = errorCode(err);
      if (code === API_ERR.QUANTITY_PRECISION) {
        form.setFieldError("quantity", resolveErrorMessage(err));
      }
      if (code && FEE_SETUP_CODES.has(code)) setFeeBlock(code);
      return;
    }
    setCalculation(calculation);
    next();
  };

  // Loading states for the cascading selectors (client-self only).
  if (isClientSelf && warehouses.isLoading) {
    return (
      <StepCard>
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} height={40} radius="md" />
        ))}
      </StepCard>
    );
  }

  if (isClientSelf && (warehouses.data ?? []).length === 0) {
    return (
      <StepCard>
        <EmptyState
          title="Nothing to withdraw yet"
          description="Once you have approved receipts with available stock in a warehouse, you can withdraw from it here."
        />
      </StepCard>
    );
  }

  // For the WM on-behalf flow, fall back to the "no eligible receipts" state
  // when the manager-scoped endpoint comes back empty.
  if (!isClientSelf && !eligible.isLoading && receipts.length === 0) {
    return (
      <StepCard>
        <EmptyState
          title="No receipts are eligible for withdrawal"
          description="Only active receipts with an available balance can be withdrawn. New deposits appear here automatically."
        />
      </StepCard>
    );
  }

  const warehousePicked = Boolean(form.values.warehouseId);
  const commodityPicked = Boolean(form.values.commodityId);
  const availableQty =
    prefillData?.maxQuantity ?? pickedReceipt?.availableQuantity ?? null;

  return (
    <form onSubmit={form.onSubmit(onSubmit)} className="flex flex-col gap-6">
      <StepHeading
        title="What are you withdrawing?"
        description={
          isClientSelf
            ? "Pick the warehouse, then the commodity, then the receipt to withdraw against."
            : "Choose the receipt and quantity. Fees are calculated on the next step."
        }
      />

      <StepCard>
        {isClientSelf && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              data={warehouseOptions}
              rightSection={<ArrowDown2 size={16} color={gray[500]} />}
              placeholder="Pick a warehouse"
              label="Warehouse"
              searchable
              {...form.getInputProps("warehouseId")}
            />
            <Select
              data={commodityOptions}
              rightSection={<ArrowDown2 size={16} color={gray[500]} />}
              placeholder={
                !warehousePicked
                  ? "Pick a warehouse first"
                  : commodities.isLoading
                    ? "Loading…"
                    : "Pick a commodity"
              }
              label="Commodity"
              searchable
              disabled={!warehousePicked || commodities.isLoading}
              {...form.getInputProps("commodityId")}
            />
          </div>
        )}

        <Select
          data={receiptOptions}
          rightSection={<ArrowDown2 size={16} color={gray[500]} />}
          placeholder={
            isClientSelf && !commodityPicked
              ? "Pick a commodity first"
              : eligible.isLoading
                ? "Loading receipts…"
                : "Select a receipt"
          }
          label="Receipt"
          searchable
          disabled={isClientSelf && (!commodityPicked || eligible.isLoading)}
          {...form.getInputProps("receiptId")}
        />

        {form.values.receiptId && (
          <dl className="grid grid-cols-1 divide-y divide-gray-100 rounded-lg border border-gray-200 bg-gray-50 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {[
              {
                label: "Commodity",
                value: details?.commodity ?? pickedReceipt?.commodity,
              },
              {
                label: "Available",
                value:
                  availableQty == null
                    ? null
                    : `${formatQty(availableQty)}${unitLabel ? ` ${unitLabel}` : ""}`,
              },
              {
                label: "Warehouse",
                value: details?.warehouseLocation ?? pickedReceipt?.warehouse,
              },
            ].map((f) => (
              <div key={f.label} className="flex min-w-0 flex-col gap-0.5 px-4 py-3">
                <dt className="text-xs text-gray-500">{f.label}</dt>
                <dd className="truncate text-sm font-medium text-gray-900 tabular-nums">
                  {f.value ?? (prefill.isFetching ? "Loading…" : "—")}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextInput
            type="number"
            min={0}
            step={isWholeUnit(unit) ? 1 : 0.001}
            inputMode={isWholeUnit(unit) ? "numeric" : "decimal"}
            placeholder="0"
            label={`Quantity to withdraw${unitLabel ? ` (${unitLabel})` : ""}`}
            {...form.getInputProps("quantity")}
            onChange={(e) => {
              const raw = e.currentTarget.value;
              form.setFieldValue(
                "quantity",
                raw === "" ? "" : (Number(raw) as number)
              );
            }}
            // Precision is flagged as you type, not only on Continue.
            error={
              form.errors.quantity ??
              quantityPrecisionError(form.values.quantity, unit) ??
              undefined
            }
          />
          <DateInput
            label="Planned withdrawal date"
            placeholder="DD/MM/YYYY"
            minDate={todayIsoDate()}
            valueFormat="DD/MM/YYYY"
            clearable
            firstDayOfWeek={1}
            popoverProps={{
              withinPortal: true,
              shadow: "md",
              radius: "md",
              position: "bottom-start",
            }}
            leftSection={<Calendar size={16} color={gray[500]} />}
            classNames={{
              label: fieldClasses.label,
              input: `${fieldClasses.input} !pl-9`,
              error: "!text-xs",
            }}
            {...form.getInputProps("plannedDate")}
          />
        </div>

        <Textarea
          placeholder="For example, onward sale to an off-taker"
          label="Reason for withdrawal"
          autosize
          minRows={3}
          {...form.getInputProps("reason")}
        />

        {/* Fee context: policy summary when one resolves, soft hint when
            not. Hidden until a receipt is selected. */}
        {policy && policySummary && (
          <Notice tone="info" title="Storage fee for this commodity">
            {policySummary}.
          </Notice>
        )}

        {/* No policy can price this receipt, so the withdrawal would be
            refused (STORAGE_FEE_POLICY_MISSING). Say so before they fill
            in the rest. */}
        {(showPolicyMissingHint || feeBlock) && (
          <Notice
            tone="warning"
            title={
              titleForCode(feeBlock ?? API_ERR.STORAGE_FEE_POLICY_MISSING) ??
              "Storage fees not set up"
            }
          >
            {messageForCode(feeBlock ?? API_ERR.STORAGE_FEE_POLICY_MISSING)}
          </Notice>
        )}

        <Notice tone="warning" title="Pick a date you can keep">
          The fee covers storage up to the planned date. Collecting later
          adds a late fee.
        </Notice>
      </StepCard>

      <StepFooter
        primary={
          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={calculate.isPending}
            disabled={
              prefill.isFetching ||
              !form.values.receiptId ||
              showPolicyMissingHint
            }
          >
            Continue
          </Button>
        }
      />
    </form>
  );
};
