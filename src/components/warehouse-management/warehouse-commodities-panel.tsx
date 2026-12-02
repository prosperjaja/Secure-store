"use client";

import { useState } from "react";
import { Loader, Skeleton, Tooltip } from "@mantine/core";
import { Add, CloseCircle } from "iconsax-reactjs";

import {
  AdminWarehouseDetail,
  WarehouseCommodityRef,
  WarehouseLinkedCommodity,
} from "../../api/types/admin-warehouses";
import {
  useUnlinkWarehouseCommodity,
  useWarehouseCommodities,
} from "../../hooks/admin-warehouses/use-warehouse-commodities";
import { formatUnit } from "../../lib/format";
import { ConfirmActionModal } from "../managers/confirm-action-modal";
import { EmptyState } from "../shared/empty-state";
import { Button } from "../ui/mantine/button";
import { Card } from "../ui/page";
import { gray } from "../ui/tokens";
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
    <Card
      flush
      title={
        <span className="inline-flex items-baseline gap-2">
          Commodities
          {!dataLoading && (
            <span className="text-sm font-normal text-gray-500 tabular-nums">
              {items.length}
            </span>
          )}
        </span>
      }
      actions={
        <Button
          variant="default"
          size="sm"
          onClick={() => setIsLinkOpen(true)}
          disabled={!warehouseId}
          leftSection={<Add size={14} color={gray[600]} />}
        >
          Link
        </Button>
      }
    >
      {dataLoading ? (
        <div className="flex flex-col gap-3 p-5">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <Skeleton height={12} width="40%" />
              <Skeleton height={9} width="25%" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          compact
          title="No commodities linked"
          description="Link the commodities this warehouse accepts for deposit."
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsLinkOpen(true)}
            >
              Link commodity
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-gray-100">
          {items.map((c) => {
            const isUnlinking = unlink.isPending && unlink.variables === c.id;
            const facts = [
              c.code,
              c.unitOfMeasure ? `Unit: ${formatUnit(c.unitOfMeasure)}` : null,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <li
                key={c.id}
                className="flex items-center justify-between gap-3 px-5 py-3"
              >
                <div className="flex min-w-0 flex-col">
                  <span
                    className="truncate text-sm font-medium text-gray-900"
                    title={c.name}
                  >
                    {c.name}
                  </span>
                  {facts && (
                    <span className="truncate text-xs text-gray-500">
                      {facts}
                    </span>
                  )}
                </div>
                <Tooltip label="Unlink" withArrow>
                  <button
                    type="button"
                    onClick={() => setPendingUnlink(c)}
                    disabled={isUnlinking}
                    aria-label={`Unlink ${c.name}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-danger-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isUnlinking ? (
                      <Loader size={14} color="red" />
                    ) : (
                      <CloseCircle size={16} color={gray[400]} />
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
              <span className="font-medium text-gray-900">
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
    </Card>
  );
};
