"use client";

import { useState } from "react";
import { Tooltip } from "@mantine/core";
import { Add, Box1, CloseSquare } from "iconsax-reactjs";

import {
  AdminWarehouseDetail,
  WarehouseCommodityRef,
  WarehouseLinkedCommodity,
} from "../../api/types/admin-warehouses";
import {
  useUnlinkWarehouseCommodity,
  useWarehouseCommodities,
} from "../../hooks/admin-warehouses/use-warehouse-commodities";
import { ConfirmActionModal } from "../managers/confirm-action-modal";
import { LinkCommodityModal } from "./link-commodity-modal";

type Props = {
  warehouse?: AdminWarehouseDetail;
  isLoading: boolean;
};

export const WarehouseCommoditiesPanel = ({ warehouse, isLoading }: Props) => {
  const warehouseId = warehouse?.id ?? "";

  // Single source of truth — the dedicated single-purpose endpoint the BE
  // owner added for this card. The detail wrapper's
  // `warehouse.warehouseCommodities` legacy embed is no longer consulted:
  // the BE owner called it out as awkward and inconsistent with the
  // sibling `/:id/receipts` and `/:id/managers` patterns.
  const commodities = useWarehouseCommodities(warehouseId || null);
  const items: WarehouseLinkedCommodity[] = commodities.data ?? [];

  const dataLoading = isLoading || commodities.isLoading;

  const unlink = useUnlinkWarehouseCommodity(warehouseId);

  const [isLinkOpen, setIsLinkOpen] = useState(false);
  const [pendingUnlink, setPendingUnlink] =
    useState<WarehouseCommodityRef | null>(null);

  const handleConfirmUnlink = () => {
    if (!pendingUnlink) return;
    unlink.mutate(pendingUnlink.id, {
      onSuccess: () => setPendingUnlink(null),
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-[#FBFAFF] via-white to-[#FBFAFF] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#ECFDF3] text-[#067647] flex-shrink-0">
            <Box1 size={14} color="currentColor" variant="Bold" />
          </span>
          <h3 className="text-[13px] font-semibold text-[#101828] truncate">
            Commodities
          </h3>
          {!dataLoading && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#ABEFC6]">
              {items.length}
            </span>
          )}
        </div>
        <Tooltip label="Link commodity" withArrow color="dark">
          <button
            type="button"
            onClick={() => setIsLinkOpen(true)}
            disabled={!warehouseId}
            aria-label="Link commodity"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-gradient-to-br from-[#10B981] via-[#0B9D6F] to-[#067647] rounded-lg shadow-[0_2px_6px_-1px_rgba(6,118,71,0.4)] ring-1 ring-inset ring-white/15 hover:shadow-[0_4px_12px_-2px_rgba(6,118,71,0.55)] hover:-translate-y-[1px] active:translate-y-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-y-0 transition-all duration-150 flex-shrink-0"
          >
            <Add size={13} color="#fff" />
            Link
          </button>
        </Tooltip>
      </div>

      {dataLoading ? (
        <div className="p-4 flex flex-col gap-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex items-center gap-2.5 animate-pulse">
              <div className="w-7 h-7 rounded-lg bg-[#F2F4F7] flex-shrink-0" />
              <div className="flex-1 flex flex-col gap-1.5">
                <div className="h-3 w-2/5 bg-[#F2F4F7] rounded" />
                <div className="h-2 w-1/4 bg-[#F2F4F7] rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="p-7 flex flex-col items-center text-center gap-2">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#067647]">
            <Box1 size={16} color="currentColor" variant="Bold" />
          </span>
          <p className="text-sm font-semibold text-[#101828]">
            No commodities linked
          </p>
          <p className="text-xs text-[#667085] max-w-[240px]">
            Link the commodities this warehouse will accept for deposit.
          </p>
          <button
            type="button"
            onClick={() => setIsLinkOpen(true)}
            className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-br from-[#10B981] via-[#0B9D6F] to-[#067647] rounded-lg shadow-[0_4px_10px_-2px_rgba(6,118,71,0.45)] ring-1 ring-inset ring-white/15 hover:shadow-[0_6px_16px_-3px_rgba(6,118,71,0.6)] hover:-translate-y-[1px] active:translate-y-0 cursor-pointer transition-all duration-150"
          >
            <Add size={14} color="#fff" />
            Link commodity
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-[#F2F4F7]">
          {items.map((c) => {
            const isUnlinking =
              unlink.isPending && unlink.variables === c.id;
            return (
              <li
                key={c.id}
                className="group px-3 py-2.5 flex items-start gap-2.5 hover:bg-[#FBFAFF]/40 transition-colors"
              >
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#ECFDF3] text-[#067647] flex-shrink-0 mt-0.5">
                  <Box1 size={13} color="currentColor" variant="Bold" />
                </span>
                <div className="flex-1 min-w-0 flex flex-col leading-tight gap-0.5">
                  <span
                    className="text-[13px] font-semibold text-[#101828] truncate"
                    title={c.name}
                  >
                    {c.name}
                  </span>
                  <div className="flex items-center gap-1 flex-wrap">
                    {c.code && (
                      <span className="inline-flex items-center px-1 py-0 rounded text-[9px] font-bold font-mono bg-[#F2F4F7] text-[#475467] ring-1 ring-inset ring-[#E4E7EC]">
                        {c.code}
                      </span>
                    )}
                    {c.unitOfMeasure && (
                      <span className="text-[11px] text-[#667085]">
                        Unit: {c.unitOfMeasure}
                      </span>
                    )}
                  </div>
                </div>
                <Tooltip label="Unlink" withArrow color="dark">
                  <button
                    type="button"
                    onClick={() => setPendingUnlink(c)}
                    disabled={isUnlinking}
                    aria-label={`Unlink ${c.name}`}
                    className="inline-flex items-center justify-center w-6 h-6 rounded-md text-[#98A2B3] hover:text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0 opacity-0 group-hover:opacity-100 focus:opacity-100"
                  >
                    {isUnlinking ? (
                      <span className="inline-block w-3 h-3 rounded-full border-2 border-[#B42318]/30 border-t-[#B42318] animate-spin" />
                    ) : (
                      <CloseSquare size={13} color="currentColor" />
                    )}
                  </button>
                </Tooltip>
              </li>
            );
          })}
        </ul>
      )}

      <LinkCommodityModal
        opened={isLinkOpen}
        onClose={() => setIsLinkOpen(false)}
        warehouseId={warehouseId}
        alreadyLinkedIds={items.map((c) => c.id)}
      />

      <ConfirmActionModal
        opened={Boolean(pendingUnlink)}
        title="Unlink commodity?"
        description={
          pendingUnlink ? (
            <>
              Remove{" "}
              <span className="font-semibold text-[#101828]">
                {pendingUnlink.name}
              </span>{" "}
              from this warehouse. New receipts for this commodity won&apos;t be
              accepted until it&apos;s linked again. Existing receipts are not
              affected.
            </>
          ) : (
            "This will remove the commodity link from the warehouse."
          )
        }
        confirmLabel="Unlink"
        pendingLabel="Unlinking…"
        tone="danger"
        isPending={unlink.isPending}
        onCancel={() => {
          if (unlink.isPending) return;
          setPendingUnlink(null);
        }}
        onConfirm={handleConfirmUnlink}
      />
    </div>
  );
};
