"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, Skeleton, TextInput } from "@mantine/core";
import {
  Box1,
  Refresh,
  SearchNormal1,
  TickCircle,
  Warning2,
} from "iconsax-reactjs";

import { GradingCommodity } from "../../api/types/grading";
import { useGradingCommodities } from "../../hooks/grading/use-grading-commodities";
import { useLinkWarehouseCommodity } from "../../hooks/admin-warehouses/use-warehouse-commodities";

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
      <div className="flex flex-col">
        <div
          className="relative px-6 py-5 text-white overflow-hidden rounded-t-[12px]"
          style={{
            backgroundImage:
              "radial-gradient(at 12% 28%, rgba(74,222,128,0.55) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.6) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#22c55e]/30 blur-3xl" />
          <div className="relative flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
              <Box1 size={18} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2 py-0.5 rounded-full text-white/95">
                Link commodity
              </span>
              <h2 className="text-lg font-bold tracking-tight">
                Add a commodity to this warehouse
              </h2>
              <p className="text-xs text-white/75">
                Pick a commodity to link. Already-linked commodities are hidden.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 flex flex-col gap-4">
          <TextInput
            placeholder="Search commodities by name or code"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftSection={<SearchNormal1 size={14} color="#667085" />}
            classNames={{
              input: "!h-10 !rounded-lg border-[#D0D5DD]",
            }}
          />

          <div className="border border-[#E5E7EB] rounded-xl overflow-hidden bg-white max-h-[320px] overflow-y-auto">
            {commodities.isLoading ? (
              <ListSkeleton />
            ) : commodities.isError ? (
              <div className="p-5">
                <ErrorPanel
                  title="Couldn't load commodities"
                  onRetry={() => commodities.refetch()}
                  isRetrying={commodities.isFetching}
                />
              </div>
            ) : items.length === 0 ? (
              <EmptyState
                title={
                  (commodities.data ?? []).length > 0 &&
                  alreadyLinkedIds.length > 0
                    ? "Every available commodity is already linked"
                    : "No commodities found"
                }
                body={
                  search.trim()
                    ? "Try a different search term."
                    : "Create commodities first in Settings → Grading."
                }
              />
            ) : (
              <ul className="divide-y divide-[#F2F4F7]">
                {items.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => handleLink(c)}
                      disabled={link.isPending}
                      className="group w-full flex items-center gap-3 px-4 py-3 text-left transition-colors cursor-pointer hover:bg-[#FBFAFF]/70 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#ECFDF3] text-[#067647] flex-shrink-0">
                        <Box1 size={16} color="currentColor" variant="Bold" />
                      </span>
                      <div className="flex-1 min-w-0 flex flex-col leading-tight">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#101828] truncate">
                            {c.name}
                          </span>
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#F2F4F7] text-[#475467] ring-1 ring-inset ring-[#E4E7EC] font-mono">
                            {c.code}
                          </span>
                        </div>
                        <span className="text-xs text-[#667085]">
                          {c.numberOfGrades} grade
                          {c.numberOfGrades === 1 ? "" : "s"}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5925DC]">
                        {pendingId === c.id && link.isPending ? (
                          <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-[#5925DC]/30 border-t-[#5925DC] animate-spin" />
                        ) : (
                          <TickCircle
                            size={14}
                            color="#5925DC"
                            variant="Bold"
                          />
                        )}
                        {pendingId === c.id && link.isPending ? "Linking…" : "Link"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={link.isPending}
              className="w-full px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

const ListSkeleton = () => (
  <ul className="divide-y divide-[#F2F4F7]">
    {Array.from({ length: 4 }).map((_, i) => (
      <li key={i} className="px-4 py-3 flex items-center gap-3">
        <Skeleton height={36} width={36} radius="md" />
        <div className="flex-1 flex flex-col gap-1.5">
          <Skeleton height={12} width="50%" />
          <Skeleton height={10} width="35%" />
        </div>
        <Skeleton height={20} width={50} radius="md" />
      </li>
    ))}
  </ul>
);

const EmptyState = ({ title, body }: { title: string; body: string }) => (
  <div className="p-8 flex flex-col items-center text-center gap-2">
    <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#067647]">
      <Box1 size={16} color="currentColor" variant="Bold" />
    </span>
    <span className="text-sm font-semibold text-[#101828]">{title}</span>
    <span className="text-xs text-[#667085] max-w-xs">{body}</span>
  </div>
);

const ErrorPanel = ({
  title,
  onRetry,
  isRetrying,
}: {
  title: string;
  onRetry: () => void;
  isRetrying: boolean;
}) => (
  <div className="flex items-center gap-3 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3">
    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#B42318]">
      <Warning2 size={16} color="currentColor" variant="Bold" />
    </span>
    <div className="flex-1 flex flex-col">
      <span className="text-sm font-semibold text-[#B42318]">{title}</span>
      <span className="text-xs text-[#B42318]/80">Please retry.</span>
    </div>
    <button
      type="button"
      onClick={onRetry}
      disabled={isRetrying}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#B42318] bg-white ring-1 ring-inset ring-[#FECDCA] hover:bg-[#FEF3F2] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
    >
      <Refresh
        size={12}
        color="currentColor"
        className={isRetrying ? "animate-spin" : undefined}
      />
      {isRetrying ? "Retrying…" : "Retry"}
    </button>
  </div>
);
