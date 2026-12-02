"use client";

import clsx from "clsx";
import { Menu } from "@mantine/core";
import { CloseCircle, Eye, More, Timer1 } from "iconsax-reactjs";

import { ManagerListMeta } from "@/src/api/types/managers";
import { Column, DataTable } from "@/src/components/ui/data-table";
import { StatusBadge } from "@/src/components/ui/status-badge";
import { gray, semantic } from "@/src/components/ui/tokens";

interface WithdrawalRequest {
  id: string;
  receiptId: string;
  name: string;
  commodity: string;
  quantity: number | string;
  netWeight: string;
  grade: number | string;
  requestDate: string;
  /**
   * ISO timestamp the withdrawal was created. Used to compute the 30-min
   * PENDING_PAYMENT TTL hint — past that the BE's availability calcs ignore
   * the row, so flagging it as stale here matches reality.
   */
  requestedAtIso?: string | null;
  status?: string;
}

interface WithdrawalRequestsTableProps {
  requests: WithdrawalRequest[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  /** True when a search is narrowing the list. */
  filtered?: boolean;
  meta?: ManagerListMeta;
  page?: number;
  onPageChange?: (page: number) => void;
  onView?: (id: string) => void;
  /**
   * Cancel an unconfirmed PENDING_PAYMENT row. Only shown in the row menu
   * when status is PENDING_PAYMENT — post-confirm rows go through the TA
   * reject path because they have ledger work to release.
   */
  onCancel?: (id: string) => void;
}

const PENDING_PAYMENT_TTL_MIN = 30;

/**
 * Soft TTL hint for PENDING_PAYMENT rows. Returns null for any non-pending
 * status or when we don't have a timestamp. The BE's availability calc
 * ignores rows past the TTL, so surfacing this to the WM makes "why didn't
 * my second create see this?" answerable from the row itself.
 */
const computeTtlHint = (
  status?: string,
  requestedAtIso?: string | null
): { label: string; expired: boolean } | null => {
  if ((status ?? "").toUpperCase() !== "PENDING_PAYMENT") return null;
  if (!requestedAtIso) return null;
  const requested = new Date(requestedAtIso).getTime();
  if (Number.isNaN(requested)) return null;
  const elapsedMs = Date.now() - requested;
  const remainingMin = PENDING_PAYMENT_TTL_MIN - Math.floor(elapsedMs / 60_000);
  if (remainingMin <= 0) return { label: "Expired", expired: true };
  return { label: `Expires in ${remainingMin}m`, expired: false };
};

export const WithdrawalRequestsTable = ({
  requests,
  loading,
  error,
  onRetry,
  filtered,
  meta,
  page = 1,
  onPageChange,
  onView,
  onCancel,
}: WithdrawalRequestsTableProps) => {
  const columns: Column<WithdrawalRequest>[] = [
    {
      key: "receipt",
      header: "Receipt",
      cell: (r) => (
        <span className="whitespace-nowrap font-medium text-gray-900 tabular-nums">
          {r.receiptId}
        </span>
      ),
    },
    {
      key: "client",
      header: "Client",
      cell: (r) => <span className="whitespace-nowrap">{r.name}</span>,
    },
    {
      key: "commodity",
      header: "Commodity",
      hideOnMobile: true,
      cell: (r) => r.commodity,
    },
    {
      key: "quantity",
      header: "Quantity",
      align: "right",
      cell: (r) => <span className="whitespace-nowrap">{r.quantity}</span>,
    },
    {
      key: "netWeight",
      header: "Net weight",
      align: "right",
      hideOnMobile: true,
      cell: (r) => <span className="whitespace-nowrap">{r.netWeight}</span>,
    },
    {
      key: "grade",
      header: "Grade",
      hideOnMobile: true,
      cell: (r) => r.grade,
    },
    {
      key: "date",
      header: "Requested",
      hideOnMobile: true,
      cell: (r) => <span className="whitespace-nowrap">{r.requestDate}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => {
        if (!r.status) return <span className="text-gray-400">—</span>;
        // TTL hint sits under the pill for PENDING_PAYMENT rows so
        // abandoned flows read as transient, not "stuck forever". Expired
        // ones bias red — they're now ignored by availability calcs.
        const ttl = computeTtlHint(r.status, r.requestedAtIso);
        return (
          <div className="flex flex-col items-start gap-1">
            <StatusBadge status={r.status} />
            {ttl && (
              <span
                className={clsx(
                  "inline-flex items-center gap-1 text-xs",
                  ttl.expired ? "text-danger-700" : "text-warning-700"
                )}
              >
                <Timer1
                  size={12}
                  color={
                    ttl.expired
                      ? semantic.danger[700]
                      : semantic.warning[700]
                  }
                />
                {ttl.label}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "actions",
      header: (
        // `relative` keeps the absolutely-positioned sr-only label inside
        // the table's scroll box so it can't widen the page.
        <span className="relative">
          <span className="sr-only">Actions</span>
        </span>
      ),
      align: "right",
      className: "w-12",
      cell: (r) => (
        <Menu shadow="md" width={196} position="bottom-end">
          <Menu.Target>
            <button
              type="button"
              aria-label="Row actions"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-gray-100"
            >
              <More size={16} color={gray[500]} className="rotate-90" />
            </button>
          </Menu.Target>
          <Menu.Dropdown onClick={(e) => e.stopPropagation()}>
            <Menu.Item
              leftSection={<Eye size={16} color={gray[500]} />}
              onClick={() => onView?.(r.id)}
            >
              View details
            </Menu.Item>
            {/* Cancel is only safe for PENDING_PAYMENT — the BE reject path
                on this state is no-ledger-work, so we don't need admin
                gating. Post-confirm rows go through the TA reject flow. */}
            {onCancel && (r.status ?? "").toUpperCase() === "PENDING_PAYMENT" && (
              <>
                <Menu.Divider />
                <Menu.Item
                  color="red"
                  leftSection={
                    <CloseCircle size={16} color={semantic.danger[700]} />
                  }
                  onClick={() => onCancel(r.id)}
                >
                  Cancel request
                </Menu.Item>
              </>
            )}
          </Menu.Dropdown>
        </Menu>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={requests}
      getRowId={(r) => r.id}
      loading={loading}
      error={error}
      onRetry={onRetry}
      onRowClick={onView ? (r) => onView(r.id) : undefined}
      minWidth={600}
      empty={
        filtered
          ? {
              title: "No requests match this search",
              description: "Try a different receipt, client or commodity.",
            }
          : {
              title: "No withdrawal requests",
              description: "Requests from your clients will appear here.",
            }
      }
      pagination={
        onPageChange
          ? {
              page,
              totalPages: meta?.totalPages ?? 1,
              total: meta?.total,
              onChange: onPageChange,
            }
          : undefined
      }
    />
  );
};
