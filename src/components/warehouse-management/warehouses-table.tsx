"use client";

import { Skeleton, Tooltip } from "@mantine/core";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building,
  InfoCircle,
  Refresh,
  Warning2,
} from "iconsax-reactjs";

import {
  AdminWarehouse,
  ADMIN_WAREHOUSE_STATUS_LABELS,
  AdminWarehouseStatus,
} from "../../api/types/admin-warehouses";

type Props = {
  warehouses: AdminWarehouse[];
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
  page: number;
  totalPages: number;
  total?: number;
  onPageChange: (page: number) => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onAdd: () => void;
  /** When true, drops the table's own card chrome — assumes it's nested in an outer card. */
  flush?: boolean;
};

const STATUS_TONES: Record<
  AdminWarehouseStatus,
  { bg: string; text: string; ring: string; dot: string }
> = {
  ACTIVE: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#ABEFC6]",
    dot: "bg-[#12B76A]",
  },
  INACTIVE: {
    bg: "bg-[#F2F4F7]",
    text: "text-[#475467]",
    ring: "ring-[#E4E7EC]",
    dot: "bg-[#98A2B3]",
  },
  MAINTENANCE: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#FEDF89]",
    dot: "bg-[#F79009]",
  },
};

const formatDate = (d?: string | null) => {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatCapacity = (w: AdminWarehouse) =>
  typeof w.capacityMt === "number" && w.capacityMt > 0
    ? `${w.capacityMt.toLocaleString()} MT`
    : "—";

export const WarehousesTable = ({
  warehouses,
  isLoading,
  isError,
  isFetching,
  onRetry,
  page,
  totalPages,
  total,
  onPageChange,
  hasActiveFilters,
  onClearFilters,
  onAdd,
  flush = false,
}: Props) => {
  const router = useRouter();
  const handleView = (id: string) => router.push(`/warehouse-management/${id}`);

  const wrapperClass = flush
    ? "overflow-hidden"
    : "bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] overflow-hidden";

  return (
    <div className={wrapperClass}>
      {isLoading ? (
        <TableSkeleton />
      ) : isError ? (
        <div className="p-6">
          <ErrorPanel
            title="Couldn't load warehouses"
            onRetry={onRetry}
            isRetrying={isFetching}
          />
        </div>
      ) : warehouses.length === 0 ? (
        <Empty
          hasActiveFilters={hasActiveFilters}
          onClearFilters={onClearFilters}
          onAdd={onAdd}
        />
      ) : (
        <>
          <div className="w-full min-w-0 overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="bg-[#FBFAFF]/60 border-b border-gray-100">
                  <Th>Code</Th>
                  <Th>Name</Th>
                  <Th>Location</Th>
                  <Th align="right">Capacity</Th>
                  <Th align="right">Receipts</Th>
                  <Th>Registered</Th>
                  <Th>Status</Th>
                  <Th align="right">Action</Th>
                </tr>
              </thead>
              <tbody>
                {warehouses.map((w) => {
                  const tone =
                    STATUS_TONES[w.status] ?? STATUS_TONES.INACTIVE;
                  return (
                    <tr
                      key={w.id}
                      className="group border-b last:border-b-0 border-gray-100 hover:bg-gradient-to-r hover:from-[#F4F3FF]/60 hover:via-white hover:to-transparent transition-colors"
                    >
                      <td className="py-2.5 px-4 text-[13px] font-semibold text-[#101828] font-mono tracking-tight">
                        {w.code ?? "—"}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-[#EFF8FF] to-[#F4F3FF] text-[#175CD3] ring-1 ring-inset ring-[#B2DDFF] flex-shrink-0">
                            <Building
                              size={13}
                              color="currentColor"
                              variant="Bold"
                            />
                          </span>
                          <span className="text-[13px] font-medium text-[#101828] truncate">
                            {w.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-[13px] text-[#475467]">
                        {w.location || w.state || w.address || "—"}
                      </td>
                      <td className="py-2.5 px-4 text-[13px] text-[#475467] text-right tabular-nums">
                        {formatCapacity(w)}
                      </td>
                      <td className="py-2.5 px-4 text-[13px] text-[#475467] text-right tabular-nums">
                        {typeof w._count?.receipts === "number"
                          ? w._count.receipts.toLocaleString()
                          : "—"}
                      </td>
                      <td className="py-2.5 px-4 text-[13px] text-[#475467]">
                        {formatDate(w.createdAt)}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${tone.bg} ${tone.text} ${tone.ring}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${tone.dot}`}
                          />
                          {ADMIN_WAREHOUSE_STATUS_LABELS[w.status] ?? w.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <Tooltip label="View warehouse" withArrow color="dark">
                          <button
                            type="button"
                            onClick={() => handleView(w.id)}
                            className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold text-[#5925DC] bg-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF] hover:bg-[#EAE7FF] cursor-pointer transition-colors"
                          >
                            View
                          </button>
                        </Tooltip>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={onPageChange}
            isFetching={isFetching}
          />
        </>
      )}
    </div>
  );
};

/* ───────────────────────── Sub-components ───────────────────────── */

const Th = ({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
}) => (
  <th
    className={`py-3 px-4 text-${align} text-xs font-medium text-[#667085] whitespace-nowrap`}
  >
    {children}
  </th>
);

const TableSkeleton = () => (
  <div className="p-4 flex flex-col gap-3">
    {Array.from({ length: 6 }).map((_, i) => (
      <div key={i} className="flex items-center gap-3">
        <Skeleton height={14} width={90} />
        <Skeleton height={32} width={32} radius="md" />
        <div className="flex-1 flex flex-col gap-1">
          <Skeleton height={12} width="40%" />
        </div>
        <Skeleton height={14} width={120} />
        <Skeleton height={14} width={70} />
        <Skeleton height={14} width={50} />
        <Skeleton height={14} width={80} />
        <Skeleton height={18} width={70} radius="xl" />
        <Skeleton height={24} width={48} radius="md" />
      </div>
    ))}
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
      <span className="text-xs text-[#B42318]/80">
        Please retry — if the problem persists, contact support.
      </span>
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

const Empty = ({
  hasActiveFilters,
  onClearFilters,
  onAdd,
}: {
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onAdd: () => void;
}) => (
  <div className="p-10 flex flex-col items-center text-center gap-3">
    <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#F4F3FF] text-[#5925DC]">
      <Building size={22} color="currentColor" variant="Bold" />
    </span>
    <div>
      <h3 className="text-base font-semibold text-[#101828]">
        {hasActiveFilters
          ? "No warehouses match your filters"
          : "No warehouses yet"}
      </h3>
      <p className="text-sm text-[#667085] max-w-sm">
        {hasActiveFilters
          ? "Adjust the search or status filter above."
          : "Create your first warehouse to start storing receipts and assigning managers."}
      </p>
    </div>
    <div className="flex items-center gap-2">
      {hasActiveFilters && (
        <button
          onClick={onClearFilters}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
        >
          Clear filters
        </button>
      )}
      <button
        onClick={onAdd}
        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] rounded-lg hover:bg-[#4338CA] cursor-pointer transition-colors"
      >
        <InfoCircle size={16} color="#fff" variant="Bold" />
        Add warehouse
      </button>
    </div>
  </div>
);

const Pagination = ({
  page,
  totalPages,
  total,
  onPageChange,
  isFetching,
}: {
  page: number;
  totalPages: number;
  total?: number;
  onPageChange: (page: number) => void;
  isFetching: boolean;
}) => {
  const pages: (number | "…")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i += 1) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push("…");
    for (
      let i = Math.max(2, page - 1);
      i <= Math.min(totalPages - 1, page + 1);
      i += 1
    ) {
      pages.push(i);
    }
    if (page < totalPages - 2) pages.push("…");
    pages.push(totalPages);
  }

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-[#E5E7EB]">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page <= 1 || isFetching}
        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <ArrowLeft size={16} color="#344054" />
        Previous
      </button>
      <div className="flex items-center gap-1">
        {pages.map((p, i) =>
          p === "…" ? (
            <span key={`${p}-${i}`} className="text-sm text-[#667085] px-1">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              disabled={isFetching}
              className={`w-8 h-8 flex items-center justify-center text-sm font-medium rounded-lg cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                p === page
                  ? "text-white bg-[#4F46E5]"
                  : "text-[#344054] hover:bg-gray-50"
              }`}
            >
              {p}
            </button>
          )
        )}
      </div>
      <div className="flex items-center gap-3">
        {typeof total === "number" && (
          <span className="text-xs text-[#667085]">
            {total} warehouse{total === 1 ? "" : "s"}
          </span>
        )}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages || isFetching}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
          <ArrowRight size={16} color="#344054" />
        </button>
      </div>
    </div>
  );
};
