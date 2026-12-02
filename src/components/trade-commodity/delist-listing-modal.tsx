"use client";

import { Modal } from "@mantine/core";
import { AxiosError } from "axios";

import { TradeListing } from "../../api/types/trades";
import { useCancelTrade } from "../../hooks/trades/use-cancel-trade";
import { Button } from "../ui/mantine/button";
import { ModalFooter, ModalHeader, Notice } from "../shared/collateral-ui";
import { formatQtyUnit } from "../../lib/format";
import {
  formatNaira,
  listingEnd,
  priceUnit,
  useNow,
} from "./trade-helpers";

/**
 * Confirm taking a listing down. The seller delists their own; a tenant
 * admin can cancel anyone's. Either way the receipt becomes active again.
 */
export const DelistListingModal = ({
  opened,
  listing,
  mine,
  onClose,
}: {
  opened: boolean;
  /** Kept after closing, so the dialog doesn't empty while it fades out. */
  listing: TradeListing | null;
  /** The signed-in seller's own listing (vs an admin cancelling it). */
  mine: boolean;
  onClose: () => void;
}) => {
  const cancel = useCancelTrade();
  const now = useNow();
  const pending = cancel.isPending;

  const confirm = () => {
    if (!listing) return;
    cancel.mutate(
      { id: listing.id, mine },
      {
        onSuccess: onClose,
        // Sold, taken down or gone first: nothing left to confirm. A network
        // or server failure keeps the dialog open to try again.
        onError: (err) => {
          const status = err instanceof AxiosError ? err.response?.status : undefined;
          if (status && status < 500) onClose();
        },
      }
    );
  };

  const priced = (listing?.pricePerUnit ?? 0) > 0;
  const end = listing ? listingEnd(listing.expiresAt, now) : null;

  return (
    <Modal
      opened={opened && listing !== null}
      onClose={pending ? () => undefined : onClose}
      centered
      size="md"
      padding={0}
      withCloseButton={false}
    >
      {listing && (
        <>
          <ModalHeader
            title={mine ? "Delist this listing?" : "Cancel this listing?"}
            description={
              mine
                ? "Buyers will no longer see it."
                : "It comes off the marketplace for everyone."
            }
            onClose={onClose}
            closeDisabled={pending}
          />

          <div className="flex flex-col gap-4 p-5">
            <dl className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-200">
              {[
                { label: "Commodity", value: listing.commodityName },
                {
                  label: "Quantity",
                  value: formatQtyUnit(listing.quantity, listing.unit),
                },
                { label: "Receipt", value: listing.receiptNumber },
                ...(priced
                  ? [
                      {
                        label: `Price per ${priceUnit(listing.unit)}`,
                        value: formatNaira(listing.pricePerUnit),
                      },
                      { label: "Total", value: formatNaira(listing.totalPrice) },
                    ]
                  : []),
                ...(end && end.relative
                  ? [{ label: "Ends", value: end.full }]
                  : []),
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-4 px-4 py-2.5"
                >
                  <dt className="shrink-0 text-sm text-gray-500">{row.label}</dt>
                  <dd className="min-w-0 truncate text-right text-sm font-medium text-gray-900 tabular-nums">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <Notice tone="neutral">
              {mine
                ? `Your receipt ${listing.receiptNumber} becomes active again, so you can withdraw, pledge or list it again.`
                : `The seller's receipt ${listing.receiptNumber} becomes active again, and they're notified.`}
            </Notice>
          </div>

          <ModalFooter>
            <Button variant="default" onClick={onClose} disabled={pending}>
              {mine ? "Keep listing" : "Keep it listed"}
            </Button>
            <Button variant="danger" loading={pending} onClick={confirm}>
              {mine ? "Delist" : "Cancel listing"}
            </Button>
          </ModalFooter>
        </>
      )}
    </Modal>
  );
};
