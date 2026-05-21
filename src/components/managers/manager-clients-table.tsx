"use client";

import { Skeleton } from "@mantine/core";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  People,
  Refresh,
  Warning2,
} from "iconsax-reactjs";

import { ManagerClient, ManagerListMeta } from "../../api/types/managers";

type Props = {
  clients: ManagerClient[];
  meta?: ManagerListMeta;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
  page: number;
  onPageChange: (page: number) => void;
  managerId: string;
};

const STATUS_TONES: Record<
  string,
  { color: string; dot: string; bg: string; ring: string }
> = {
  ACTIVE: {
    color: "text-[#067647]",
    dot: "bg-[#12B76A]",
    bg: "bg-[#ECFDF3]",
    ring: "ring-[#ABEFC6]",
  },
  INACTIVE: {
    color: "text-[#475467]",
    dot: "bg-[#98A2B3]",
    bg: "bg-[#F2F4F7]",
    ring: "ring-[#E4E7EC]",
  },
  SUSPENDED: {
    color: "text-[#B54708]",
    dot: "bg-[#F79009]",
    bg: "bg-[#FFFAEB]",
    ring: "ring-[#FEDF89]",
  },
};

const fullName = (c: ManagerClient) =>
  c.name ||
  [c.firstName, c.lastName].filter(Boolean).join(" ").trim() ||
  "—";

const formatDate = (d?: string) => {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return d;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatNumber = (n?: number) =>
  typeof n === "number" ? n.toLocaleString() : "—";

export const ManagerClientsTable = ({
  clients,
  meta,
  isLoading,
  isError,
  isFetching,
  onRetry,
  page,
  onPageChange,
  managerId,
}: Props) => {
  const router = useRouter();
  const totalPages = meta?.totalPages ?? 1;

  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
      {isLoading ? (
        <div className="p-4 flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton height={14} width={90} />
              <Skeleton height={14} width={120} />
              <Skeleton height={14} width={60} />
              <Skeleton height={14} width={50} />
              <Skeleton height={14} width={70} />
              <Skeleton height={14} width={80} />
              <Skeleton height={14} width={70} />
              <Skeleton height={18} width={70} radius="xl" />
              <Skeleton height={24} width={48} radius="md" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="p-6">
          <ErrorPanel
            title="Couldn't load clients"
            onRetry={onRetry}
            isRetrying={isFetching}
          />
        </div>
      ) : clients.length === 0 ? (
        <div className="p-10 flex flex-col items-center text-center gap-2">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#F4F3FF] text-[#5925DC]">
            <People size={18} color="currentColor" variant="Bold" />
          </span>
          <p className="text-sm font-semibold text-[#101828]">No clients yet</p>
          <p className="text-xs text-[#667085] max-w-sm">
            Clients will appear here once their receipts are stored in
            warehouses this manager oversees.
          </p>
        </div>
      ) : (
        <>
          <div className="w-full min-w-0 overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                  <Th>Client ID</Th>
                  <Th>Name</Th>
                  <Th>Type</Th>
                  <Th align="right">Receipts</Th>
                  <Th align="right">Weight (MT)</Th>
                  <Th>Last deposit</Th>
                  <Th align="right">Outstanding fee</Th>
                  <Th>Status</Th>
                  <Th align="right">Action</Th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => {
                  const statusKey =
                    typeof c.status === "string"
                      ? c.status.toUpperCase()
                      : "INACTIVE";
                  const tone = STATUS_TONES[statusKey] ?? STATUS_TONES.INACTIVE;
                  return (
                    <tr
                      key={c.id}
                      className="border-b last:border-b-0 border-[#E5E7EB] hover:bg-[#FBFAFF]/50 transition-colors"
                    >
                      <td className="py-3 px-4 text-sm font-medium text-[#101828] font-mono">
                        {c.clientId ?? "—"}
                      </td>
                      <td className="py-3 px-4 text-sm text-[#101828]">
                        {fullName(c)}
                      </td>
                      <td className="py-3 px-4 text-sm text-[#475467]">
                        {c.type ?? "—"}
                      </td>
                      <td className="py-3 px-4 text-sm text-[#475467] text-right tabular-nums">
                        {formatNumber(c.receiptsCount)}
                      </td>
                      <td className="py-3 px-4 text-sm text-[#475467] text-right tabular-nums">
                        {formatNumber(c.totalWeightMt)}
                      </td>
                      <td className="py-3 px-4 text-sm text-[#475467]">
                        {formatDate(c.lastDepositAt)}
                      </td>
                      <td className="py-3 px-4 text-sm text-[#475467] text-right tabular-nums">
                        {formatNumber(c.outstandingFee)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${tone.bg} ${tone.color} ${tone.ring}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${tone.dot}`}
                          />
                          {statusKey.charAt(0) +
                            statusKey.slice(1).toLowerCase()}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            router.push(
                              `/clients/${c.id}?managerId=${managerId}`
                            )
                          }
                          className="text-sm font-semibold text-[#4F46E5] py-1 px-3 rounded-md hover:bg-[#F4F3FF] cursor-pointer transition-colors"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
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
              <span className="text-xs text-[#667085]">
                Page {page} of {totalPages}
                {typeof meta?.total === "number" ? ` · ${meta.total} clients` : ""}
              </span>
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
          )}
        </>
      )}
    </div>
  );
};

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
