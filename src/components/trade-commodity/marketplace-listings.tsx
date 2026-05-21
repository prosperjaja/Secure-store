"use client";

import { useState } from "react";
import { Skeleton, Tooltip } from "@mantine/core";
import { CloseCircle, Eye, ReceiptItem } from "iconsax-reactjs";
import { motion } from "framer-motion";

import { useTradeListings } from "../../hooks/trades/use-trade-listings";
import { useCancelTrade } from "../../hooks/trades/use-cancel-trade";
import { useAuth } from "../../contexts/auth-context";
import { EmptyState } from "../shared/empty-state";
import { TradeListing } from "../../api/types/trades";
import { UserRole } from "../../types/auth";
import { TradeDetailModal } from "./trade-detail-modal";
import { formatMoney, formatPersonName, personId } from "./trade-helpers";

const ListingCard = ({
  listing,
  isMine,
  canCancel,
  onView,
  onCancel,
  cancelling,
}: {
  listing: TradeListing;
  isMine: boolean;
  canCancel: boolean;
  onView: (id: string) => void;
  onCancel: (id: string) => void;
  cancelling: boolean;
}) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 8 },
      show: { opacity: 1, y: 0 },
    }}
    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    whileHover={{ y: -3 }}
    className="relative bg-white border border-gray-100 rounded-2xl p-4 flex flex-col gap-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] hover:shadow-[0_18px_40px_-18px_rgba(56,80,217,0.25)] transition-shadow duration-300 overflow-hidden group"
  >
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${
        isMine
          ? "from-[#5925DC] via-[#7a4cff] to-[#5925DC]"
          : "from-[#3850d9] via-[#7a4cff] to-[#3850d9]"
      } opacity-60 group-hover:opacity-100 transition-opacity`}
    />

    <div className="flex items-start justify-between gap-2">
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF] flex-shrink-0">
          <ReceiptItem size={18} color="#3850d9" variant="Bold" />
        </span>
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
            {listing.reference}
          </span>
          <span className="text-base font-bold text-[#101828] tracking-tight truncate">
            {listing.commodityName}
          </span>
          <span className="text-xs text-[#667085]">
            Receipt {listing.receiptNumber}
          </span>
        </div>
      </div>
      {isMine && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-br from-[#F4F3FF] to-[#EEF2FF] text-[#5925DC] ring-1 ring-inset ring-[#5925DC]/15">
          <span className="w-1 h-1 rounded-full bg-[#5925DC]" />
          Yours
        </span>
      )}
    </div>

    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-dashed border-gray-200">
      <div className="flex flex-col gap-0.5">
        <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
          Quantity
        </span>
        <span className="text-sm font-semibold text-[#101828] tabular-nums">
          {listing.quantity.toLocaleString()}
        </span>
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
          Price / unit
        </span>
        <span className="text-sm font-semibold text-[#101828] tabular-nums">
          {formatMoney(listing.pricePerUnit)}
        </span>
      </div>
      <div className="flex flex-col gap-0.5 col-span-2">
        <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
          Total list price
        </span>
        <span className="text-lg font-bold tabular-nums bg-gradient-to-r from-[#3850d9] to-[#7a4cff] bg-clip-text text-transparent">
          {formatMoney(listing.totalPrice)}
        </span>
      </div>
    </div>

    <div className="flex items-center justify-between pt-3 border-t border-dashed border-gray-200">
      <span className="text-xs text-[#667085]">
        Seller:{" "}
        <span className="font-semibold text-[#475467]">
          {formatPersonName(listing.seller)}
        </span>
      </span>
      <div className="flex items-center gap-1">
        <Tooltip label="View details">
          <button
            type="button"
            onClick={() => onView(listing.id)}
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#475467] hover:bg-[#F4F3FF] hover:text-[#5925DC] transition-colors duration-150 cursor-pointer"
          >
            <Eye size={16} color="currentColor" />
          </button>
        </Tooltip>
        {canCancel && (
          <Tooltip label="Cancel listing">
            <button
              type="button"
              disabled={cancelling}
              onClick={() => onCancel(listing.id)}
              className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#D92D20] hover:bg-[#FEF3F2] transition-colors duration-150 cursor-pointer disabled:opacity-50"
            >
              <CloseCircle size={16} color="currentColor" />
            </button>
          </Tooltip>
        )}
      </div>
    </div>
  </motion.div>
);

export const MarketplaceListings = () => {
  const { user } = useAuth();
  const { data, isLoading, isError } = useTradeListings();
  const cancel = useCancelTrade();

  const [detailId, setDetailId] = useState<string | null>(null);

  // Backend now restricts POST /trades/:id/cancel to tenant/global admins.
  // Surfacing the cancel button to clients would just trigger a 403.
  const isAdmin =
    user?.role === UserRole.TENANT_ADMIN ||
    user?.role === UserRole.GLOBAL_ADMIN ||
    user?.roles?.some(
      (r) => r === UserRole.TENANT_ADMIN || r === UserRole.GLOBAL_ADMIN
    ) === true;

  const listings = data ?? [];
  const isMine = (l: TradeListing) => {
    const sellerKey = personId(l.seller);
    if (sellerKey && user?.id && sellerKey === user.id) return true;
    const name = formatPersonName(l.seller);
    if (!name || !user) return false;
    const candidates = [
      user.email,
      user.email?.split("@")[0],
      `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim(),
    ].filter(Boolean) as string[];
    return candidates.some((c) =>
      name.toLowerCase().includes(c.toLowerCase())
    );
  };

  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5 flex flex-col gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-base font-semibold tracking-tight text-[#101828]">
            Marketplace listings
          </h3>
          <p className="text-xs text-[#667085]">
            Active trades on the exchange right now.
          </p>
        </div>
        {!isLoading && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-gradient-to-br from-[#F4F3FF] to-[#EEF2FF] text-[#3850d9] ring-1 ring-inset ring-[#E0DDFF] tabular-nums">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#3850d9] opacity-50" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#3850d9]" />
            </span>
            {listings.length} active
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} height={200} radius="md" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          tone="error"
          compact
          title="Couldn't load listings"
          description="Something went wrong while fetching marketplace listings."
        />
      ) : listings.length === 0 ? (
        <EmptyState
          compact
          title="No active listings"
          description="Listings published to the exchange will show up here."
        />
      ) : (
        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.05 } },
          }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              isMine={isMine(listing)}
              canCancel={isAdmin}
              onView={setDetailId}
              onCancel={(id) => cancel.mutate(id)}
              cancelling={cancel.isPending}
            />
          ))}
        </motion.div>
      )}

      <TradeDetailModal
        tradeId={detailId}
        onClose={() => setDetailId(null)}
      />
    </div>
  );
};
