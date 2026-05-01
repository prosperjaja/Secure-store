"use client";

import { useEffect, useMemo } from "react";
import { useForm, yupResolver } from "@mantine/form";
import { Select, Skeleton, Textarea, TextInput } from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { ArrowDown2, Calendar, InfoCircle } from "iconsax-reactjs";
import * as yup from "yup";

import { Button } from "../ui/mantine/button";
import { useEligibleReceipts } from "../../hooks/withdrawals/use-eligible-receipts";
import { useWithdrawalPrefill } from "../../hooks/withdrawals/use-withdrawal-prefill";
import { useCalculateWithdrawal } from "../../hooks/withdrawals/use-calculate-withdrawal";
import { useWithdrawal } from "./withdrawal-context";
import { EmptyState } from "../shared/empty-state";
import { formatUnit } from "./fee-utils";

type FormValues = {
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

const schema = yup.object({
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
    form: saved,
    setForm,
    setPrefill,
    setSelectedReceipt,
    setCalculation,
    next,
  } = useWithdrawal();

  const eligible = useEligibleReceipts();
  const receipts = eligible.data ?? [];

  const form = useForm<FormValues>({
    initialValues: {
      receiptId: saved.receiptId ?? "",
      reason: saved.reason ?? "",
      quantity: saved.quantity,
      plannedDate: saved.plannedDate,
    },
    validate: yupResolver(schema),
    validateInputOnBlur: true,
  });

  const prefill = useWithdrawalPrefill(form.values.receiptId || null);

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
  const unit = pickedReceipt?.unit;
  const unitLabel = formatUnit(unit);

  const onSubmit = async (values: FormValues) => {
    if (values.quantity === "" || !values.plannedDate) return;

    const quantityNum = Number(values.quantity);
    const available = prefillData?.maxQuantity;
    if (typeof available === "number" && quantityNum > available) {
      form.setFieldError(
        "quantity",
        `Cannot withdraw more than available (${available}${
          unitLabel ? ` ${unitLabel}` : ""
        })`
      );
      return;
    }

    const calculation = await calculate.mutateAsync({
      receiptId: values.receiptId,
      quantity: quantityNum,
    });

    setCalculation(calculation);
    setForm({
      receiptId: values.receiptId,
      reason: values.reason,
      quantity: values.quantity,
      plannedDate: values.plannedDate,
    });
    next();
  };

  if (eligible.isLoading) {
    return (
      <div className="flex flex-col gap-4 max-w-[720px]">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} height={56} radius="md" />
        ))}
      </div>
    );
  }

  if (!eligible.isLoading && receipts.length === 0) {
    return (
      <EmptyState
        title="No receipts are eligible for withdrawal"
        description="Only active warehouse receipts with an available balance can be withdrawn. New deposits will show up here automatically."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-[720px]">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight text-[#101828]">
          Select commodity for withdrawal
        </h2>
        <p className="text-sm text-[#667085]">
          Tell us what you&apos;re withdrawing — we&apos;ll calculate the fees
          on the next step.
        </p>
      </div>

      <form
        onSubmit={form.onSubmit(onSubmit)}
        className="relative bg-white border border-gray-100 rounded-2xl p-5 flex flex-col gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
        />
        <Select
          data={receiptOptions}
          rightSection={<ArrowDown2 size={16} color="#667085" />}
          placeholder="Select a receipt for withdrawal"
          label="Select receipt"
          searchable
          classNames={{
            label: "!text-sm !font-medium !text-[#344054] !mb-1.5",
            input: "!h-11 !text-sm !border-[#D0D5DD]",
            dropdown: "!text-[#475467]",
          }}
          {...form.getInputProps("receiptId")}
        />

        <Textarea
          placeholder="E.g For onward sale to off-taker"
          label="Reason for withdrawal"
          autosize
          minRows={3}
          classNames={{
            label: "!text-sm !font-medium !text-[#344054] !mb-1.5",
            input: "!text-sm !border-[#D0D5DD]",
          }}
          {...form.getInputProps("reason")}
        />

        <div className="grid grid-cols-2 gap-4">
          <TextInput
            readOnly
            placeholder={prefill.isFetching ? "Loading…" : "E.g Maize"}
            label="Commodity"
            value={details?.commodity ?? pickedReceipt?.commodity ?? ""}
            classNames={{
              label: "!text-sm !font-medium !text-[#344054] !mb-1.5",
              input: "!h-11 !text-sm !border-[#D0D5DD] !bg-[#F9FAFB]",
            }}
          />
          <TextInput
            readOnly
            placeholder={prefill.isFetching ? "Loading…" : "E.g 500"}
            label={`Available quantity${unitLabel ? ` (${unitLabel})` : ""}`}
            value={
              prefillData
                ? `${prefillData.maxQuantity}${unitLabel ? ` ${unitLabel}` : ""}`
                : ""
            }
            classNames={{
              label: "!text-sm !font-medium !text-[#344054] !mb-1.5",
              input: "!h-11 !text-sm !border-[#D0D5DD] !bg-[#F9FAFB]",
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <TextInput
            type="number"
            min={0}
            step="any"
            placeholder="Enter withdrawal quantity"
            label={`Withdrawal quantity${unitLabel ? ` (${unitLabel})` : ""}`}
            classNames={{
              label: "!text-sm !font-medium !text-[#344054] !mb-1.5",
              input: "!h-11 !text-sm !border-[#D0D5DD]",
            }}
            {...form.getInputProps("quantity")}
            onChange={(e) => {
              const raw = e.currentTarget.value;
              form.setFieldValue(
                "quantity",
                raw === "" ? "" : (Number(raw) as number)
              );
            }}
          />
          <TextInput
            readOnly
            label="Warehouse"
            placeholder={prefill.isFetching ? "Loading…" : "—"}
            value={
              details?.warehouseLocation ?? pickedReceipt?.warehouse ?? ""
            }
            classNames={{
              label: "!text-sm !font-medium !text-[#344054] !mb-1.5",
              input: "!h-11 !text-sm !border-[#D0D5DD] !bg-[#F9FAFB]",
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <DateInput
            label="Planned withdrawal date"
            placeholder="DD/MM/YYYY"
            minDate={todayIsoDate()}
            valueFormat="DD/MM/YYYY"
            clearable
            firstDayOfWeek={1}
            size="md"
            popoverProps={{
              withinPortal: true,
              shadow: "lg",
              radius: "md",
              position: "bottom-start",
              offset: 6,
              transitionProps: { transition: "pop", duration: 120 },
            }}
            leftSection={<Calendar size={16} color="#667085" />}
            classNames={{
              label: "!text-sm !font-medium !text-[#344054] !mb-1.5",
              input: "!h-11 !text-sm !border-[#D0D5DD]",
              day: "!w-9 !h-9 !text-sm !text-[#101828] !rounded-md data-[weekend]:!text-[#101828] hover:!bg-[#F4F3FF] data-[selected]:!bg-[#4F46E5] data-[selected]:!text-white data-[selected]:!font-semibold data-[outside]:!text-[#D0D5DD] data-[disabled]:!text-[#D0D5DD]",
              weekday: "!text-[11px] !font-semibold !text-[#667085] !uppercase !tracking-wider",
              calendarHeader: "!mb-3 !max-w-none",
              calendarHeaderControl:
                "hover:!bg-[#F4F3FF] !rounded-md !text-[#344054]",
              calendarHeaderLevel:
                "!text-sm !font-semibold !text-[#101828] hover:!bg-[#F4F3FF] !rounded-md",
              monthsListCell: "!text-sm !text-[#101828]",
              yearsListCell: "!text-sm !text-[#101828]",
            }}
            styles={{
              calendarHeader: { maxWidth: "100%" },
              day: { fontWeight: 500 },
            }}
            {...form.getInputProps("plannedDate")}
          />
        </div>

        <div className="relative overflow-hidden bg-gradient-to-br from-[#FFF8E6] via-white to-[#FFFAEB] border border-[#FDB022]/40 rounded-xl p-4 flex items-start gap-3 mt-1">
          <div className="pointer-events-none absolute -top-8 -right-8 w-32 h-32 rounded-full bg-[#FDB022]/15 blur-3xl" />
          <span className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#FEDF89] flex-shrink-0 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <InfoCircle size={16} color="#B54708" variant="Bold" />
          </span>
          <div className="relative flex flex-col gap-1">
            <h4 className="text-sm font-bold tracking-tight text-[#B54708]">
              Storage fees keep accruing
            </h4>
            <p className="text-xs text-[#93370D] leading-relaxed">
              Fees are calculated based on the duration your commodities have
              been stored and will continue to accrue if withdrawal is not
              completed within 48 hours of approval.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end">
          <Button
            type="submit"
            variant="primary"
            loading={calculate.isPending}
            disabled={prefill.isFetching || !form.values.receiptId}
            classNames={{
              root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !px-6 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50 disabled:!shadow-none",
            }}
          >
            Continue
          </Button>
        </div>
      </form>
    </div>
  );
};
