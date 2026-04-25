"use client";

import { useState } from "react";
import { Skeleton, Tooltip } from "@mantine/core";
import { CloseCircle, Eye } from "iconsax-reactjs";

import { useTradeListings } from "../../hooks/trades/use-trade-listings";
import { useCancelTrade } from "../../hooks/trades/use-cancel-trade";
import { useAuth } from "../../contexts/auth-context";
import { EmptyState } from "../shared/empty-state";
import { TradeListing } from "../../api/types/trades";
import { TradeDetailModal } from "./trade-detail-modal";
import { formatMoney, formatPersonName, personId } from "./trade-helpers";

const ListingCard = ({
  listing,
  isMine,
  onView,
  onCancel,
  cancelling,
}: {
  listing: TradeListing;
  isMine: boolean;
  onView: (id: string) => void;
  onCancel: (id: string) => void;
  cancelling: boolean;
}) => (
  <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col gap-3 hover:shadow-sm transition-shadow">
    <div className="flex items-start justify-between gap-2">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-mono text-[#667085]">
          {listing.reference}
        </span>
        <span className="text-base font-semibold text-[#101828]">
          {listing.commodityName}
        </span>
        <span className="text-xs text-[#667085]">
          Receipt {listing.receiptNumber}
        </span>
      </div>
      {isMine && (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#F4F3FF] text-[#5925DC]">
          Yours
        </span>
      )}
    </div>

    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-dashed border-[#E5E7EB]">
      <div className="flex flex-col gap-1">
        <span className="text-xs text-[#667085]">Quantity</span>
        <span className="text-sm font-medium text-[#101828]">
          {listing.quantity.toLocaleString()}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-xs text-[#667085]">Price / unit</span>
        <span className="text-sm font-medium text-[#101828]">
          {formatMoney(listing.pricePerUnit)}
        </span>
      </div>
      <div className="flex flex-col gap-1 col-span-2">
        <span className="text-xs text-[#667085]">Total list price</span>
        <span className="text-base font-semibold text-[#12B76A]">
          {formatMoney(listing.totalPrice)}
        </span>
      </div>
    </div>

    <div className="flex items-center justify-between pt-3 border-t border-[#E5E7EB]">
      <span className="text-xs text-[#667085]">
        Seller: {formatPersonName(listing.seller)}
      </span>
      <div className="flex items-center gap-1">
        <Tooltip label="View details">
          <button
            type="button"
            onClick={() => onView(listing.id)}
            className="p-1.5 hover:bg-[#F3F4F6] rounded transition-colors cursor-pointer"
          >
            <Eye size={16} color="#667085" />
          </button>
        </Tooltip>
        {isMine && (
          <Tooltip label="Cancel listing">
            <button
              type="button"
              disabled={cancelling}
              onClick={() => onCancel(listing.id)}
              className="p-1.5 hover:bg-[#FEF3F2] rounded transition-colors cursor-pointer disabled:opacity-50"
            >
              <CloseCircle size={16} color="#D92D20" />
            </button>
          </Tooltip>
        )}
      </div>
    </div>
  </div>
);

export const MarketplaceListings = () => {
  const { user } = useAuth();
  const { data, isLoading, isError } = useTradeListings();
  const cancel = useCancelTrade();

  const [detailId, setDetailId] = useState<string | null>(null);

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
    <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-semibold text-[#101828]">
            Marketplace listings
          </h3>
          <p className="text-xs text-[#667085]">
            Active trades on the exchange right now.
          </p>
        </div>
        {!isLoading && (
          <span className="text-xs font-medium text-[#4F46E5] bg-[#F4F3FF] rounded-full px-2 py-0.5">
            {listings.length} active
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} height={180} radius="md" />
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              isMine={isMine(listing)}
              onView={setDetailId}
              onCancel={(id) => cancel.mutate(id)}
              cancelling={cancel.isPending}
            />
          ))}
        </div>
      )}

      <TradeDetailModal
        tradeId={detailId}
        onClose={() => setDetailId(null)}
      />
    </div>
  );
};
