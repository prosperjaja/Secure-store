"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, Skeleton } from "@mantine/core";

import { GradingCommodity } from "../../api/types/grading";
import { useGradingCommodities } from "../../hooks/grading/use-grading-commodities";
import { useLinkWarehouseCommodity } from "../../hooks/admin-warehouses/use-warehouse-commodities";
import { EmptyState } from "../shared/empty-state";
import { SearchField } from "../ui/filters";
import { Button } from "../ui/mantine/button";

type Props = {
  opened: boolean;
  onClose: () => void;
  warehouseId: string;
  /** Commodities already linked — hidden from the picker. */
  alreadyLinkedIds: string[];
};

export const LinkCommodityModal = ({
  opened,
  onClose,
  warehouseId,
  alreadyLinkedIds,
}: Props) => {
  const [search, setSearch] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);

  const commodities = useGradingCommodities();
  const link = useLinkWarehouseCommodity(warehouseId);

  useEffect(() => {
    if (!opened) return;
    setSearch("");
    setPendingId(null);
  }, [opened]);

  const linkedSet = useMemo(
    () => new Set(alreadyLinkedIds),
    [alreadyLinkedIds]
  );
  const items = useMemo(() => {
    const all = (commodities.data ?? []).filter((c) => !linkedSet.has(c.id));
    const q = search.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [commodities.data, linkedSet, search]);

  const handleClose = () => {
    if (link.isPending) return;
    onClose();
  };

  const handleLink = (commodity: GradingCommodity) => {
    setPendingId(commodity.id);
    link.mutate(
      { commodityId: commodity.id },
      {
        onSuccess: () => onClose(),
        onSettled: () => setPendingId(null),
      }
    );
  };

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title=""
      withCloseButton={false}
      centered
      size="md"
      radius="lg"
      padding={0}
      closeOnClickOutside={!link.isPending}
      closeOnEscape={!link.isPending}
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-gray-900">
            Link a commodity
          </h2>
          <p className="text-sm text-gray-500">
            Pick a commodity this warehouse accepts. Commodities already linked
            are hidden.
          </p>
        </div>

        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Search by name or code"
          className="sm:w-full"
        />

        <div className="max-h-[320px] overflow-y-auto rounded-lg border border-gray-200">
          {commodities.isLoading ? (
            <ListSkeleton />
          ) : commodities.isError ? (
            <EmptyState
              compact
              tone="error"
              title="Couldn't load commodities"
              action={
                <button
                  type="button"
                  onClick={() => commodities.refetch()}
                  className="text-sm font-medium text-brand-700 hover:underline"
                >
                  Try again
                </button>
              }
            />
          ) : items.length === 0 ? (
            <EmptyState
              compact
              title={
                (commodities.data ?? []).length > 0 &&
                alreadyLinkedIds.length > 0
                  ? "Every available commodity is already linked"
                  : "No commodities found"
              }
              description={
                search.trim()
                  ? "Try a different search term."
                  : "Create commodities first in Settings → Grading."
              }
            />
          ) : (
            <ul className="divide-y divide-gray-100">
              {items.map((c) => {
                const isLinking = pendingId === c.id && link.isPending;
                return (
                  <li
                    key={c.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium text-gray-900">
                        {c.name}
                      </span>
                      <span className="text-xs text-gray-500">
                        {c.code} · {c.numberOfGrades} grade
                        {c.numberOfGrades === 1 ? "" : "s"}
                      </span>
                    </div>
                    <Button
                      variant="default"
                      size="xs"
                      onClick={() => handleLink(c)}
                      loading={isLinking}
                      disabled={link.isPending && !isLinking}
                      aria-label={`Link ${c.name}`}
                    >
                      Link
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex justify-end">
          <Button
            variant="default"
            onClick={handleClose}
            disabled={link.isPending}
          >
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};

const ListSkeleton = () => (
  <ul className="divide-y divide-gray-100">
    {Array.from({ length: 4 }).map((_, i) => (
      <li key={i} className="flex items-center gap-3 px-4 py-3">
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton height={12} width="50%" />
          <Skeleton height={10} width="35%" />
        </div>
        <Skeleton height={28} width={56} radius="md" />
      </li>
    ))}
  </ul>
);
