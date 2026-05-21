"use client";

import { useMemo } from "react";
import { Skeleton } from "@mantine/core";
import { ArrowDown2, InfoCircle } from "iconsax-reactjs";

import { Select } from "../ui/mantine/select";
import { TextInput } from "../ui/mantine/TextInput";
import { Button } from "../ui/mantine/button";
import { useReceipts } from "../../hooks/receipts/use-receipts";
import { useEligibleReceipts } from "../../hooks/withdrawals/use-eligible-receipts";
import { useTrade } from "./trade-context";
import { EmptyState } from "../shared/empty-state";
import { formatUnit } from "../request-withdrawal/fee-utils";
import { ReceiptListItem } from "../../api/types/receipts";

export const Step2SelectReceipt = () => {
  const { receipt, setReceipt, next, back, onBehalfClientId } = useTrade();

  // Client-self goes through /receipts; WM-on-behalf reuses the eligible-
  // receipts endpoint (ACTIVE + APPROVED + leaf for the selected client).
  const self = useReceipts({ status: "ACTIVE", limit: 50 });
  const onBehalf = useEligibleReceipts(onBehalfClientId);

  const isLoading = onBehalfClientId ? onBehalf.isLoading : self.isLoading;
  const isError = onBehalfClientId ? onBehalf.isError : self.isError;

  const receipts = useMemo<ReceiptListItem[]>(() => {
    if (onBehalfClientId) {
      return (onBehalf.data ?? []).map(
        (r) =>
          ({
            id: r.id,
            receiptNumber: r.receiptNumber,
            commodity: r.commodity,
            quantity: r.availableQuantity,
            availableQuantity: r.availableQuantity,
            unit: r.unit,
            warehouse: r.warehouse,
            grade: r.grade,
            status: "ACTIVE",
          } as unknown as ReceiptListItem)
      );
    }
    return self.data?.items ?? [];
  }, [onBehalfClientId, onBehalf.data, self.data]);

  const options = useMemo(
    () =>
      receipts.map((r) => ({
        value: r.id,
        label: `${r.receiptNumber} — ${
          r.commodity ?? r.commodityName ?? "Unknown"
        }`,
      })),
    [receipts]
  );

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 max-w-[720px]">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} height={56} radius="md" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        tone="error"
        title="Couldn't load tradeable receipts"
        description="Something went wrong while fetching your receipts."
      />
    );
  }

  if (receipts.length === 0) {
    return (
      <EmptyState
        title="No tradeable receipts"
        description="Only active warehouse receipts can be listed for trade. New deposits will show up here automatically."
      />
    );
  }

  const handleReceiptChange = (value: string | null) => {
    if (!value) return;
    const picked = receipts.find((r) => r.id === value) ?? null;
    setReceipt(picked);
  };

  const unit = formatUnit(receipt?.unit);

  return (
    <div className="flex flex-col gap-6 w-full max-w-[720px]">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight text-[#101828]">
          Select a receipt to list
        </h2>
        <p className="text-sm text-[#667085]">
          The full available quantity on the selected receipt will be listed for
          trade.
        </p>
      </div>

      <div className="relative bg-white border border-gray-100 rounded-2xl p-5 flex flex-col gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
        />
        <div className="flex flex-col gap-2">
          <label className="text-sm font-semibold text-[#344054]">
            Select receipt
          </label>
          <Select
            placeholder="Pick a receipt to list"
            value={receipt?.id ?? null}
            onChange={handleReceiptChange}
            data={options}
            searchable
            rightSection={<ArrowDown2 size={16} color="#667085" />}
            classNames={{
              input: "!h-11 !text-sm !border-[#D0D5DD]",
              dropdown: "!text-[#475467]",
            }}
          />
        </div>

        {receipt && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-[#344054]">
                  Commodity
                </label>
                <TextInput
                  readOnly
                  value={receipt.commodity ?? receipt.commodityName ?? ""}
                  classNames={{
                    input: "!h-11 !text-sm !border-[#D0D5DD] !bg-[#F9FAFB]",
                  }}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-[#344054]">
                  Available quantity{unit ? ` (${unit})` : ""}
                </label>
                <TextInput
                  readOnly
                  value={`${receipt.quantity ?? 0}${unit ? ` ${unit}` : ""}`}
                  classNames={{
                    input: "!h-11 !text-sm !border-[#D0D5DD] !bg-[#F9FAFB]",
                  }}
                />
              </div>
            </div>

            {receipt.warehouse && (
              <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-[#344054]">
                  Warehouse
                </label>
                <TextInput
                  readOnly
                  value={receipt.warehouse}
                  classNames={{
                    input: "!h-11 !text-sm !border-[#D0D5DD] !bg-[#F9FAFB]",
                  }}
                />
              </div>
            )}
          </>
        )}

        <div className="relative overflow-hidden bg-gradient-to-br from-[#FFF8E6] via-white to-[#FFFAEB] border border-[#FDB022]/40 rounded-xl p-4 flex items-start gap-3">
          <div className="pointer-events-none absolute -top-8 -right-8 w-32 h-32 rounded-full bg-[#FDB022]/15 blur-3xl" />
          <span className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#FEDF89] flex-shrink-0 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <InfoCircle size={16} color="#B54708" variant="Bold" />
          </span>
          <p className="relative text-sm text-[#93370D] leading-relaxed">
            <span className="font-bold">Storage fee notice: </span>
            Storage fees keep accruing while your commodity is on the exchange.
            Fees are deducted from your trade proceeds after a successful sale.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Button
          variant="default"
          onClick={back}
          classNames={{ root: "!rounded-lg !border-[#D0D5DD] !h-11 !px-6" }}
        >
          Back
        </Button>
        <Button
          variant="primary"
          disabled={!receipt}
          onClick={() => next()}
          classNames={{
            root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !h-11 !px-6 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50 disabled:!shadow-none",
          }}
        >
          Review &amp; confirm
        </Button>
      </div>
    </div>
  );
};
