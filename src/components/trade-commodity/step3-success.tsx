"use client";

import { ArrowDown, TickCircle } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { semantic } from "../ui/tokens";
import { useTrade } from "./trade-context";
import { StepFooter } from "../request-withdrawal/wizard-ui";
import { useDrawerContext } from "../providers/drawer-provider";
import { formatQtyUnit } from "../../lib/format";
import {
  LISTING_DAYS,
  formatNaira,
  listingEnd,
  priceUnit,
  useNow,
} from "./trade-helpers";

const Row = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-start justify-between gap-4 border-b border-gray-100 py-3 last:border-0">
    <dt className="shrink-0 text-sm text-gray-500">{label}</dt>
    <dd className="min-w-0 text-right text-sm font-medium text-gray-900">
      {value}
    </dd>
  </div>
);

export const Step3Success = () => {
  const { trade, receipt, reset, onBehalfClientId } = useTrade();
  const isOnBehalf = Boolean(onBehalfClientId);
  // A no-op on the standalone page; closes the manager's drawer.
  const { closeDrawer } = useDrawerContext();
  const now = useNow();

  // The listing's own end date, from the create response.
  const end = trade?.expiresAt ? listingEnd(trade.expiresAt, now) : null;
  const unit = trade?.unit ?? receipt?.unit;

  const showMarketplace = () =>
    document
      .getElementById("marketplace")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });

  const done = () => {
    reset();
    closeDrawer();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 py-8 text-center shadow-xs">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-success-50">
          <TickCircle size={28} color={semantic.success[700]} variant="Bold" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold tracking-tight text-gray-900">
            Receipt listed for sale
          </h2>
          <p className="mx-auto max-w-md text-sm text-gray-500">
            {isOnBehalf
              ? "Buyers can see it now. The client's receipt is held until it sells, the client delists it, or the listing ends."
              : "Buyers in your organisation can see it now. Your receipt is held until it sells, you delist it, or the listing ends."}
          </p>
        </div>

        {trade && (
          <>
            <div className="mt-2 flex flex-col items-center gap-0.5">
              <span className="text-xs font-medium text-brand-800">
                Total asking price
              </span>
              <span className="break-all text-3xl font-semibold tracking-tight text-gray-900 tabular-nums">
                {formatNaira(trade.totalPrice)}
              </span>
            </div>

            <dl className="mt-1 flex w-full max-w-md flex-col text-left">
              <Row
                label="Reference"
                value={<span className="break-all tabular-nums">{trade.reference}</span>}
              />
              <Row
                label="Receipt"
                value={
                  <span className="flex flex-col items-end">
                    <span className="tabular-nums">{trade.listedReceipt}</span>
                    {receipt && receipt.receiptNumber !== trade.listedReceipt && (
                      <span className="text-xs font-normal text-gray-500 tabular-nums">
                        Held from {receipt.receiptNumber}
                      </span>
                    )}
                  </span>
                }
              />
              <Row
                label="Quantity"
                value={
                  <span className="tabular-nums">
                    {formatQtyUnit(trade.quantity, unit)}
                  </span>
                }
              />
              <Row
                label={`Price per ${priceUnit(unit)}`}
                value={
                  <span className="tabular-nums">
                    {formatNaira(trade.pricePerUnit)}
                  </span>
                }
              />
              <Row
                label="Total"
                value={
                  <span className="tabular-nums">
                    {formatNaira(trade.totalPrice)}
                  </span>
                }
              />
              <Row
                label="Listing ends"
                value={
                  end?.relative ? (
                    <span className="flex flex-col items-end">
                      <span className="tabular-nums">{end.full}</span>
                      <span className="text-xs font-normal text-gray-500">
                        if it hasn&apos;t sold
                      </span>
                    </span>
                  ) : (
                    `In ${LISTING_DAYS} days, if it hasn't sold`
                  )
                }
              />
              <Row
                label="Status"
                value={<StatusBadge status={trade.status || "LISTED"} />}
              />
            </dl>
          </>
        )}
      </div>

      <StepFooter
        back={
          <Button variant="default" size="md" onClick={reset}>
            List another receipt
          </Button>
        }
        primary={
          isOnBehalf ? (
            <Button variant="primary" size="md" onClick={done}>
              Done
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              onClick={showMarketplace}
              rightSection={<ArrowDown size={16} color="#fff" />}
            >
              See it on the marketplace
            </Button>
          )
        }
      />
    </div>
  );
};
