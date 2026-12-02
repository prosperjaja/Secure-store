"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { Skeleton } from "@mantine/core";
import { Box } from "iconsax-reactjs";

import { useTradeListings } from "../../hooks/trades/use-trade-listings";
import { useAuth } from "../../contexts/auth-context";
import { TradeListing } from "../../api/types/trades";
import { UserRole } from "../../types/auth";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { PillTabs } from "../shared/collateral-ui";
import { EmptyState } from "../shared/empty-state";
import { PersonAvatar } from "../shared/person-avatar";
import { formatQtyUnit } from "../../lib/format";
import { TradeDetailDrawer } from "./trade-detail-modal";
import { DelistListingModal } from "./delist-listing-modal";
import { EndChip } from "./end-chip";
import {
  LISTING_DAYS,
  formatNaira,
  listingEnd,
  perUnit,
  personName,
  useNow,
} from "./trade-helpers";

type Filter = "all" | "mine" | "soon";

/** Opens a trade from a notification link (`/trade-commodity?id=…`). */
const DeepLink = ({ onOpen }: { onOpen: (id: string) => void }) => {
  const id = useSearchParams()?.get("id");
  useEffect(() => {
    if (id) onOpen(id);
  }, [id, onOpen]);
  return null;
};

const ListingCard = ({
  listing,
  now,
  index,
  mineLabel,
  isMine,
  isNew,
  cancelLabel,
  onOpen,
  onCancel,
}: {
  listing: TradeListing;
  now: number;
  index: number;
  mineLabel: string;
  isMine: boolean;
  isNew: boolean;
  /** Set when the viewer may take this listing down. */
  cancelLabel: string | null;
  onOpen: () => void;
  onCancel: () => void;
}) => {
  const end = listingEnd(listing.expiresAt, now);
  const priced = listing.pricePerUnit > 0;
  const seller = personName(listing.seller);

  return (
    <article
      className={clsx(
        "group relative flex min-w-0 animate-fade-up flex-col gap-4 overflow-hidden rounded-2xl border bg-white p-4 shadow-xs transition-[box-shadow,border-color,transform] duration-200 focus-within:ring-2 focus-within:ring-brand-600/30 hover:-translate-y-0.5 hover:shadow-md sm:p-5",
        isMine ? "border-brand-200" : "border-gray-200/80 hover:border-gray-300",
        isNew && "ring-2 ring-brand-400/50"
      )}
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      {isMine && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-400 to-brand-600"
        />
      )}

      <div className="flex min-w-0 items-start gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-[0_6px_16px_-6px_rgba(23,112,90,0.55)]">
          <Box size={18} color="#fff" variant="Bold" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-w-0 items-start justify-between gap-2">
            <h3 className="truncate text-base font-semibold tracking-tight text-gray-900">
              {/* The title is the card's one link: its ::after covers the card. */}
              <button
                type="button"
                onClick={onOpen}
                className="cursor-pointer text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
              >
                {listing.commodityName}
              </button>
            </h3>
            <EndChip end={end} />
          </div>
          <p className="truncate text-sm text-gray-500 tabular-nums">
            {formatQtyUnit(listing.quantity, listing.unit)}
            {listing.warehouse?.name ? ` · ${listing.warehouse.name}` : ""}
          </p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-0.5">
        <span
          className={clsx(
            "truncate text-2xl font-semibold tracking-tight tabular-nums",
            priced ? "text-gray-900" : "text-gray-400"
          )}
        >
          {priced ? formatNaira(listing.totalPrice) : "Not priced"}
        </span>
        <span className="truncate text-sm text-gray-500 tabular-nums">
          {priced
            ? `${formatNaira(listing.pricePerUnit)} ${perUnit(listing.unit)}`
            : "Listed before sellers set prices"}
        </span>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <PersonAvatar name={seller} size={30} />
          <div className="flex min-w-0 flex-col">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-sm font-medium text-gray-800">
                {seller}
              </span>
              {isMine && <StatusBadge tone="brand" label={mineLabel} />}
            </span>
            <span className="truncate text-xs text-gray-500 tabular-nums">
              {listing.receiptNumber}
            </span>
          </div>
        </div>
        {cancelLabel && (
          <Button
            variant="default"
            size="xs"
            className="relative z-10 shrink-0"
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
        )}
      </div>
    </article>
  );
};

const CardSkeleton = () => (
  <div className="flex flex-col gap-4 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-xs">
    <div className="flex items-center gap-3">
      <Skeleton height={40} width={40} radius="md" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton height={12} width="45%" radius="sm" />
        <Skeleton height={10} width="65%" radius="sm" />
      </div>
    </div>
    <Skeleton height={24} width="55%" radius="sm" />
    <Skeleton height={10} width="35%" radius="sm" />
    <div className="flex items-center gap-2 border-t border-gray-100 pt-3">
      <Skeleton height={30} circle />
      <Skeleton height={10} width="40%" radius="sm" />
    </div>
  </div>
);

/**
 * The marketplace: open listings in the organisation (a manager: their
 * warehouses'). Sellers see when each listing ends and can delist their
 * own; with `onBehalfClientId` the manager's view marks that client's
 * listings, which only the client can delist.
 */
export const MarketplaceListings = ({
  onBehalfClientId,
  highlightId,
}: {
  onBehalfClientId?: string;
  /** A listing just placed from the wizard above. */
  highlightId?: string | null;
} = {}) => {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { data, isLoading, isError, refetch } = useTradeListings();
  const now = useNow();
  const isOnBehalf = Boolean(onBehalfClientId);

  const [filter, setFilter] = useState<Filter>("all");
  // Each dialog keeps its record after closing, so it doesn't change while
  // it fades out; the flag alone opens and closes it.
  const [openId, setOpenId] = useState<string | null>(null);
  const [openFromLink, setOpenFromLink] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<TradeListing | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  const openDetail = useCallback((id: string, fromLink = false) => {
    setOpenId(id);
    setOpenFromLink(fromLink);
    setDetailOpen(true);
  }, []);
  const openFromNotification = useCallback(
    (id: string) => openDetail(id, true),
    [openDetail]
  );
  const askCancel = (l: TradeListing) => {
    setCancelTarget(l);
    setCancelOpen(true);
  };

  // `POST /trades/:id/cancel` takes the seller, or a tenant admin acting as
  // one (the active persona decides). Managers can't take listings down.
  const canCancelAny = user?.role === UserRole.TENANT_ADMIN;
  const ownerId = isOnBehalf ? onBehalfClientId : user?.id;
  const mineLabel = isOnBehalf ? "This client" : "You";

  const listings = useMemo(() => data ?? [], [data]);
  const isMine = (l: TradeListing) => Boolean(ownerId) && l.seller?.id === ownerId;
  const cancelLabelFor = (l: TradeListing): string | null => {
    if (isOnBehalf) return null;
    if (isMine(l)) return "Delist";
    return canCancelAny ? "Cancel" : null;
  };

  const mine = listings.filter(isMine);
  const soon = listings.filter((l) => listingEnd(l.expiresAt, now).soon);
  const shown = filter === "mine" ? mine : filter === "soon" ? soon : listings;

  // The detail view renders a marketplace row as is (GET /trades/:id only
  // answers the seller and the buyer). A trade opened from a notification
  // that isn't listed any more is fetched as the viewer's own.
  const openListing = openId
    ? (listings.find((l) => l.id === openId) ?? null)
    : null;

  const closeDetail = () => {
    setDetailOpen(false);
    if (!isOnBehalf && new URLSearchParams(window.location.search).has("id")) {
      router.replace(pathname, { scroll: false });
    }
  };

  const empty = {
    all: {
      title: "No open listings",
      description: isOnBehalf
        ? "Listings at your warehouses show here until they sell, are taken down or end."
        : "Receipts listed for sale show here until they sell, are taken down or end.",
    },
    mine: isOnBehalf
      ? {
          title: "No open listings for this client",
          description: "List one of their receipts above to put it on the marketplace.",
        }
      : {
          title: "You have no open listings",
          description: "List a receipt above to put it on the marketplace.",
        },
    soon: {
      title: "Nothing ending soon",
      description: "Listings due to end within 3 days show here.",
    },
  }[filter];

  return (
    <section
      id="marketplace"
      className="@container flex min-w-0 scroll-mt-6 flex-col gap-4"
    >
      {!isOnBehalf && (
        <Suspense fallback={null}>
          <DeepLink onOpen={openFromNotification} />
        </Suspense>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-lg font-semibold tracking-tight text-gray-900">
            Marketplace
          </h2>
          <p className="max-w-xl text-sm text-gray-500">
            {isOnBehalf
              ? "Open listings at your warehouses, newest first."
              : "Open listings in your organisation, newest first."}{" "}
            Each listing ends {LISTING_DAYS} days after it&apos;s placed.
          </p>
        </div>
        {!isLoading && !isError && (
          <PillTabs<Filter>
            layoutId={isOnBehalf ? "marketplace-filter-wm" : "marketplace-filter"}
            active={filter}
            onChange={setFilter}
            tabs={[
              { key: "all", label: "All", count: listings.length },
              { key: "mine", label: isOnBehalf ? "This client" : "Yours", count: mine.length },
              { key: "soon", label: "Ending soon", count: soon.length },
            ]}
          />
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2 @5xl:grid-cols-3 sm:gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-gray-200/80 bg-white shadow-xs">
          <EmptyState
            tone="error"
            title="Couldn't load the marketplace"
            description="Something went wrong loading the listings."
            action={
              <Button variant="default" size="sm" onClick={() => refetch()}>
                Try again
              </Button>
            }
          />
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white/70">
          <EmptyState
            title={empty.title}
            description={empty.description}
            action={
              filter !== "all" && listings.length > 0 ? (
                <Button variant="default" size="sm" onClick={() => setFilter("all")}>
                  Show all listings
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2 @5xl:grid-cols-3 sm:gap-4">
          {shown.map((l, i) => {
            const cancelLabel = cancelLabelFor(l);
            return (
              <ListingCard
                key={l.id}
                listing={l}
                now={now}
                index={i}
                mineLabel={mineLabel}
                isMine={isMine(l)}
                isNew={l.id === highlightId}
                cancelLabel={cancelLabel}
                onOpen={() => openDetail(l.id)}
                onCancel={() => askCancel(l)}
              />
            );
          })}
        </div>
      )}

      <TradeDetailDrawer
        opened={detailOpen}
        listing={openListing}
        tradeId={openFromLink && !openListing ? openId : null}
        isOnBehalf={isOnBehalf}
        isMine={openListing ? isMine(openListing) : false}
        cancelLabel={openListing ? cancelLabelFor(openListing) : null}
        onCancel={(l) => {
          closeDetail();
          askCancel(l);
        }}
        onClose={closeDetail}
      />

      <DelistListingModal
        opened={cancelOpen}
        listing={cancelTarget}
        mine={cancelTarget ? isMine(cancelTarget) : false}
        onClose={() => setCancelOpen(false)}
      />
    </section>
  );
};
