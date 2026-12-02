"use client";

import clsx from "clsx";
import { Skeleton } from "@mantine/core";
import { AxiosError } from "axios";

import { TradeListing } from "../../api/types/trades";
import { MeTransactionDetail, MeTransactionRecord } from "../../api/types/me";
import { useMeTransactionDetail } from "../../hooks/me/use-me-transaction-detail";
import { useAuth } from "../../contexts/auth-context";
import { EmptyState } from "../shared/empty-state";
import { DrawerShell } from "../shared/collateral-ui";
import { useDrawerContext } from "../providers/drawer-provider";
import { useDetailDrawer } from "../../hooks/use-detail-drawer";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { formatDateTime, formatQtyUnit } from "../../lib/format";
import {
  formatNaira,
  listingEnd,
  perUnit,
  personName,
  useNow,
} from "./trade-helpers";

type Side = "seller" | "buyer" | "other";
type Party = { firstName?: string | null; lastName?: string | null };

/** One shape for a marketplace row and for a trade of the viewer's own. */
interface TradeView {
  reference: string;
  status: string;
  commodity: string;
  unit: string | null;
  warehouse: string | null;
  quantity: number;
  pricePerUnit: number;
  totalPrice: number;
  seller: Party | null;
  buyer: Party | null;
  createdAt: string | null;
  updatedAt: string | null;
  settledAt: string | null;
  expiresAt: string | null;
  side: Side;
  /** The receipt that matters to this viewer (see `fromOwnTrade`). */
  receiptNumber: string | null;
  receiptStatus: string | null;
}

/** The trade inside `GET /me/transactions/TRADE/:id`: the Trade row with
 *  its receipt, seller and buyer. */
type TradeRecord = MeTransactionRecord & {
  sellerId?: string;
  buyerId?: string | null;
  pricePerUnit?: number | string | null;
  totalPrice?: number | string | null;
  settledAt?: string | null;
  expiresAt?: string | null;
  seller?: Party | null;
  buyer?: Party | null;
};

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

const fromListing = (l: TradeListing, mine: boolean): TradeView => ({
  reference: l.reference,
  status: l.status,
  commodity: l.commodityName,
  unit: l.unit,
  warehouse: l.warehouse?.name ?? null,
  quantity: l.quantity,
  pricePerUnit: l.pricePerUnit,
  totalPrice: l.totalPrice,
  seller: l.seller,
  buyer: null,
  createdAt: l.createdAt,
  updatedAt: null,
  settledAt: null,
  expiresAt: l.expiresAt,
  side: mine ? "seller" : "other",
  receiptNumber: l.receiptNumber,
  receiptStatus: null,
});

/**
 * Each party sees their own side (EXP-06): `receiptLineage` is the seller's
 * listed lot, or the new receipt the trade gave the buyer. The record's own
 * `receipt` is always the seller's, so the buyer never gets it.
 */
const fromOwnTrade = (
  d: MeTransactionDetail,
  userId: string | undefined
): TradeView | null => {
  const r = d.record as TradeRecord | null | undefined;
  if (!r) return null;
  const side: Side =
    userId && r.sellerId === userId
      ? "seller"
      : userId && r.buyerId === userId
        ? "buyer"
        : "other";
  const own = d.receiptLineage ?? null;
  return {
    reference: r.reference ?? "—",
    status: r.status ?? "",
    commodity: r.receipt?.commodity?.name ?? own?.commodity ?? "—",
    unit: r.receipt?.commodity?.unitOfMeasure ?? own?.unit ?? null,
    warehouse: r.receipt?.warehouse?.name ?? own?.warehouse?.name ?? null,
    quantity: num(r.quantity),
    pricePerUnit: num(r.pricePerUnit),
    totalPrice: num(r.totalPrice),
    seller: r.seller ?? null,
    buyer: r.buyer ?? null,
    createdAt: r.createdAt ?? null,
    updatedAt: r.updatedAt ?? null,
    settledAt: r.settledAt ?? null,
    expiresAt: r.expiresAt ?? null,
    side,
    receiptNumber:
      side === "buyer"
        ? (own?.receiptNumber ?? null)
        : (own?.receiptNumber ?? r.receipt?.receiptNumber ?? null),
    receiptStatus: own?.status ?? null,
  };
};

/** Taken down at or after its end date: it lapsed rather than being delisted. */
const lapsed = (v: TradeView) =>
  v.status === "CANCELLED" &&
  !!v.expiresAt &&
  !!v.updatedAt &&
  new Date(v.updatedAt).getTime() >= new Date(v.expiresAt).getTime();

/** What this status means for the person looking at it. */
const explain = (v: TradeView, now: number, onBehalf: boolean): string => {
  const end = listingEnd(v.expiresAt, now);
  const endNote = end.relative
    ? ` The listing ends ${end.relative} if it hasn't sold.`
    : "";
  switch (v.status) {
    case "LISTED":
      if (v.side === "seller") {
        return onBehalf
          ? `The client's receipt is held while it's listed. Only the client can delist it, from their own account.${endNote}`
          : `Your receipt is held while it's listed. You can delist it any time before it sells.${endNote}`;
      }
      return onBehalf
        ? `Your organisation's admin settles it when a buyer is found.${endNote}`
        : `To buy it, contact your warehouse operator: they settle trades with buyers.${endNote}`;
    case "PENDING_SETTLEMENT":
      return "This trade is being settled with a buyer.";
    case "SETTLED":
      if (v.side === "buyer") {
        return `You bought this from ${personName(v.seller)}. The goods are on a new receipt of your own.`;
      }
      if (v.side === "seller") {
        return `Sold to ${personName(v.buyer)}. Your receipt closed as traded out.`;
      }
      return "This trade has settled.";
    case "CANCELLED": {
      const what = lapsed(v)
        ? "The listing ended before it sold, so it was taken down."
        : "This listing was taken down before it sold.";
      return v.side === "seller" ? `${what} Your receipt is active again.` : what;
    }
    default:
      return "";
  }
};

const Field = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex min-w-0 flex-col gap-1">
    <dt className="text-xs text-gray-500">{label}</dt>
    <dd className="break-words text-sm font-medium text-gray-900">{value}</dd>
  </div>
);

const Body = ({
  v,
  now,
  onBehalf,
}: {
  v: TradeView;
  now: number;
  onBehalf: boolean;
}) => {
  const priced = v.pricePerUnit > 0;
  const end = listingEnd(v.expiresAt, now);
  const you = onBehalf ? "The client" : "You";
  const receiptLabel =
    v.side === "buyer"
      ? "Your new receipt"
      : v.side === "seller"
        ? onBehalf
          ? "Client's receipt"
          : "Your receipt"
        : "Receipt";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3.5">
        <p className="flex-1 text-sm text-gray-600">{explain(v, now, onBehalf)}</p>
        <StatusBadge
          status={v.status}
          label={lapsed(v) ? "Expired" : undefined}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-4">
        <span className="text-xs font-medium text-brand-800">
          {v.status === "SETTLED" ? "Sold for" : "Asking price"}
        </span>
        <span
          className={clsx(
            "break-all text-2xl font-semibold tracking-tight tabular-nums",
            priced ? "text-gray-900" : "text-gray-400"
          )}
        >
          {priced ? formatNaira(v.totalPrice) : "Not priced"}
        </span>
        <span className="text-sm text-gray-500 tabular-nums">
          {formatQtyUnit(v.quantity, v.unit)}
          {priced
            ? ` × ${formatNaira(v.pricePerUnit)} ${perUnit(v.unit)}`
            : ""}
        </span>
      </div>

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label={receiptLabel}
          value={
            <span className="inline-flex flex-wrap items-center gap-1.5">
              <span className="tabular-nums">
                {v.receiptNumber ??
                  (v.side === "buyer" ? "In your receipts" : "—")}
              </span>
              {v.receiptStatus && <StatusBadge status={v.receiptStatus} />}
            </span>
          }
        />
        <Field label="Warehouse" value={v.warehouse ?? "—"} />
        <Field
          label="Seller"
          value={v.side === "seller" ? you : personName(v.seller)}
        />
        {(v.buyer || v.status === "SETTLED") && (
          <Field
            label="Buyer"
            value={v.side === "buyer" ? "You" : personName(v.buyer)}
          />
        )}
        <Field label="Listed" value={formatDateTime(v.createdAt)} />
        {v.status === "LISTED" && (
          <Field
            label="Ends"
            value={
              <span className="flex flex-col">
                <span className="tabular-nums">{end.full}</span>
                {end.relative && (
                  <span
                    className={clsx(
                      "text-xs font-normal",
                      end.soon ? "text-warning-700" : "text-gray-500"
                    )}
                  >
                    {end.relative}
                  </span>
                )}
              </span>
            }
          />
        )}
        {v.settledAt && (
          <Field label="Sold" value={formatDateTime(v.settledAt)} />
        )}
      </dl>
    </div>
  );
};

/**
 * A listing or trade. A marketplace row (`listing`) renders as is: the
 * listing carries everything, and `GET /trades/:id` answers only its seller
 * and buyer. A trade opened from a notification (`tradeId`) is one of the
 * viewer's own, fetched with their side of it.
 */
type TradeDetailProps = {
  listing: TradeListing | null;
  tradeId: string | null;
  isOnBehalf?: boolean;
  /** The listing is the viewer's (or, on behalf, the client's). */
  isMine?: boolean;
  /** Set when the viewer may take the listing down. */
  cancelLabel?: string | null;
  onCancel?: (listing: TradeListing) => void;
};

/** A listing or trade, as the shared drawer shows it. */
const TradeDetailPanel = ({
  listing,
  tradeId,
  isOnBehalf = false,
  isMine = false,
  cancelLabel,
  onCancel,
}: TradeDetailProps) => {
  const { closeDrawer } = useDrawerContext();
  const { user } = useAuth();
  const now = useNow();
  const own = useMeTransactionDetail(
    !listing && tradeId ? "TRADE" : null,
    !listing ? tradeId : null
  );

  const view: TradeView | null = listing
    ? fromListing(listing, isMine)
    : own.data
      ? fromOwnTrade(own.data, user?.id)
      : null;
  const notFound =
    own.error instanceof AxiosError && own.error.response?.status === 404;

  return (
    <DrawerShell
      eyebrow={view?.status === "LISTED" ? "Listing" : "Trade"}
      title={view?.commodity ?? "Trade details"}
      subtitle={view?.reference ?? ""}
      icon={null}
      onClose={closeDrawer}
      footer={
        <>
          <Button variant="default" onClick={closeDrawer}>
            Close
          </Button>
          {listing && cancelLabel && onCancel && (
            <Button variant="danger" onClick={() => onCancel(listing)}>
              {cancelLabel}
            </Button>
          )}
        </>
      }
    >
      {view ? (
        <Body v={view} now={now} onBehalf={isOnBehalf} />
      ) : own.isError ? (
        <EmptyState
          tone={notFound ? "neutral" : "error"}
          compact
          title={notFound ? "This trade isn't available" : "Couldn't load this trade"}
          description={
            notFound
              ? "It may have been removed, or it isn't one of yours."
              : "Something went wrong. Try again in a moment."
          }
        />
      ) : !tradeId ? (
        // Its listing left the marketplace (sold, taken down or ended).
        <EmptyState
          compact
          title="This listing is no longer open"
          description="It sold, was taken down or ended."
        />
      ) : (
        <div className="flex flex-col gap-3">
          <Skeleton height={52} radius="md" />
          <Skeleton height={84} radius="md" />
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} height={36} radius="sm" />
            ))}
          </div>
        </div>
      )}

    </DrawerShell>
  );
};

/**
 * Shows a listing or trade in the shared drawer while `opened`; closing it
 * calls `onClose`.
 */
export const TradeDetailDrawer = ({
  opened,
  onClose,
  ...props
}: TradeDetailProps & { opened: boolean; onClose: () => void }) => {
  const key = opened
    ? (props.listing?.id ?? props.tradeId ?? "listing-gone")
    : null;
  useDetailDrawer(
    key,
    () => ({
      title: "Trade details",
      size: "md",
      component: <TradeDetailPanel key={key ?? undefined} {...props} />,
    }),
    onClose,
  );
  return null;
};
