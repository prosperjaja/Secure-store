"use client";

import { useEffect, useMemo, useState } from "react";
import { NumberInput, Skeleton } from "@mantine/core";
import { ArrowDown2 } from "iconsax-reactjs";

import { Select } from "../ui/mantine/select";
import { Button } from "../ui/mantine/button";
import { useEligibleReceipts } from "../../hooks/withdrawals/use-eligible-receipts";
import { useReceiptValuation } from "../../hooks/collateral/use-receipt-valuation";
import { TradeableReceipt, useTrade } from "./trade-context";
import { EmptyState } from "../shared/empty-state";
import { formatQtyUnit } from "../../lib/format";
import { gray } from "../ui/tokens";
import {
  Notice,
  StepCard,
  StepFooter,
  StepHeading,
} from "../request-withdrawal/wizard-ui";
import {
  LISTING_DAYS,
  PRICE_DECIMALS,
  formatNaira,
  listingTotal,
  parsePrice,
  perUnit,
  priceError,
  priceUnit,
} from "./trade-helpers";

const sameUnit = (a?: string | null, b?: string | null) =>
  (a ?? "").toUpperCase() === (b ?? "").toUpperCase();

export const Step1SelectReceipt = () => {
  const { receipt, setReceipt, price, setPrice, next, onBehalfClientId } =
    useTrade();
  const isOnBehalf = Boolean(onBehalfClientId);
  const [priceTouched, setPriceTouched] = useState(false);

  // Active, approved receipts that haven't been split: what a listing can
  // hold. The client's own, or those of the client a manager acts for.
  const eligible = useEligibleReceipts(onBehalfClientId);
  const receipts = useMemo<TradeableReceipt[]>(
    () =>
      (eligible.data ?? []).map((r) => ({
        id: r.id,
        receiptNumber: r.receiptNumber,
        commodity: r.commodity,
        quantity: r.availableQuantity,
        unit: r.unit,
        warehouse: r.warehouse,
      })),
    [eligible.data]
  );

  // A receipt that was listed, withdrawn or pledged meanwhile drops out of
  // the list; don't keep offering it.
  useEffect(() => {
    if (
      receipt &&
      eligible.isSuccess &&
      !eligible.isFetching &&
      !receipts.some((r) => r.id === receipt.id)
    ) {
      setReceipt(null);
    }
  }, [receipt, receipts, eligible.isSuccess, eligible.isFetching, setReceipt]);

  // The organisation's reference price, as a guide. Client only: the
  // valuation route is under /me.
  const valuation = useReceiptValuation(isOnBehalf ? null : receipt?.id);
  const referencePrice = Number(valuation.data?.pricePerUnit ?? NaN);
  const showReference =
    Boolean(receipt) &&
    Number.isFinite(referencePrice) &&
    referencePrice > 0 &&
    sameUnit(valuation.data?.unit, receipt?.unit);

  const options = useMemo(
    () =>
      receipts.map((r) => ({
        value: r.id,
        label: `${r.receiptNumber} · ${r.commodity} · ${formatQtyUnit(r.quantity, r.unit)}`,
      })),
    [receipts]
  );

  if (eligible.isLoading) {
    return (
      <StepCard>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} height={40} radius="md" />
        ))}
      </StepCard>
    );
  }

  if (eligible.isError) {
    return (
      <StepCard>
        <EmptyState
          tone="error"
          title="Couldn't load receipts"
          description="Something went wrong loading the receipts that can be listed."
          action={
            <Button variant="default" size="sm" onClick={() => eligible.refetch()}>
              Try again
            </Button>
          }
        />
      </StepCard>
    );
  }

  if (receipts.length === 0) {
    return (
      <StepCard>
        <EmptyState
          title="No receipts to list"
          description={
            isOnBehalf
              ? "This client has no active, approved receipts. Receipts held for a withdrawal, pledge or another listing don't show here."
              : "Only active, approved receipts can be listed. Receipts held for a withdrawal, pledge or another listing don't show here."
          }
        />
      </StepCard>
    );
  }

  const handleReceiptChange = (value: string | null) => {
    const picked = receipts.find((r) => r.id === value) ?? null;
    // A price is per unit of one commodity: don't carry it to another.
    if (
      !picked ||
      !receipt ||
      picked.commodity !== receipt.commodity ||
      !sameUnit(picked.unit, receipt.unit)
    ) {
      setPrice("");
      setPriceTouched(false);
    }
    setReceipt(picked);
  };

  const priceValue = parsePrice(price);
  const total =
    receipt && priceValue !== null
      ? listingTotal(receipt.quantity, priceValue)
      : null;
  const fieldError = priceTouched ? priceError(price) : null;

  return (
    <div className="flex flex-col gap-6">
      <StepHeading
        title="Choose a receipt and set a price"
        description="The whole receipt goes on sale. Buyers see your price per unit and the total."
      />

      <StepCard>
        <Select
          label="Receipt"
          placeholder="Pick a receipt to list"
          value={receipt?.id ?? null}
          onChange={handleReceiptChange}
          data={options}
          searchable
          nothingFoundMessage="No receipt matches"
          rightSection={<ArrowDown2 size={16} color={gray[500]} />}
        />

        {receipt && (
          <>
            <dl className="grid grid-cols-1 divide-y divide-gray-100 rounded-lg border border-gray-200 bg-gray-50 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {[
                { label: "Commodity", value: receipt.commodity || "—" },
                {
                  label: "Quantity",
                  value: formatQtyUnit(receipt.quantity, receipt.unit),
                },
                { label: "Warehouse", value: receipt.warehouse || "—" },
              ].map((f) => (
                <div
                  key={f.label}
                  className="flex min-w-0 flex-col gap-0.5 px-4 py-3"
                >
                  <dt className="text-xs text-gray-500">{f.label}</dt>
                  <dd className="truncate text-sm font-medium text-gray-900 tabular-nums">
                    {f.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
              <NumberInput
                label={`Price per ${priceUnit(receipt.unit)}`}
                withAsterisk
                placeholder="0.00"
                value={price}
                onChange={setPrice}
                onBlur={() => setPriceTouched(true)}
                decimalScale={PRICE_DECIMALS}
                allowNegative={false}
                thousandSeparator=","
                hideControls
                inputMode="decimal"
                leftSection={
                  <span className="text-sm font-medium text-gray-500">₦</span>
                }
                error={fieldError}
                description={
                  showReference ? (
                    <span>
                      Reference price {formatNaira(referencePrice)}{" "}
                      {perUnit(receipt.unit)}.{" "}
                      {priceValue !== referencePrice && (
                        <button
                          type="button"
                          onClick={() => {
                            setPrice(referencePrice);
                            setPriceTouched(true);
                          }}
                          className="cursor-pointer font-medium text-brand-700 hover:underline"
                        >
                          Use it
                        </button>
                      )}
                    </span>
                  ) : (
                    "In naira, up to 2 decimal places."
                  )
                }
              />

              <div
                aria-live="polite"
                className="flex min-w-0 flex-col gap-1 rounded-xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white px-4 py-3"
              >
                <span className="text-xs font-medium text-brand-800">
                  Total asking price
                </span>
                <span
                  className={`break-all text-2xl font-semibold tracking-tight tabular-nums ${
                    total === null ? "text-gray-400" : "text-gray-900"
                  }`}
                >
                  {total === null ? "₦ —" : formatNaira(total)}
                </span>
                <span className="text-xs text-gray-500 tabular-nums">
                  {priceValue === null
                    ? "Enter a price to see the total."
                    : `${formatQtyUnit(receipt.quantity, receipt.unit)} × ${formatNaira(priceValue)}`}
                </span>
              </div>
            </div>
          </>
        )}

        <Notice tone="warning" title="Storage fees keep accruing">
          Fees continue while the receipt is listed. If it doesn&apos;t sell
          within {LISTING_DAYS} days, the listing ends and the receipt is
          active again.
        </Notice>
      </StepCard>

      <StepFooter
        primary={
          <Button
            variant="primary"
            size="md"
            disabled={!receipt || priceValue === null}
            onClick={() => next()}
          >
            Review listing
          </Button>
        }
      />
    </div>
  );
};
