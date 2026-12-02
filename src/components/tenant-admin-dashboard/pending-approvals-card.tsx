"use client";

import { ArrowRight2 } from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import {
  AdminReceipt,
  receiptClientName,
  receiptCommodityName,
  receiptWarehouseName,
} from "../../api/types/admin-receipts";
import { usePendingApprovals } from "../../hooks/admin-receipts/use-pending-approvals";
import { formatDate, formatQtyUnit } from "../../lib/format";
import { Column, DataTable } from "../ui/data-table";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { AnotherAdminBadge } from "../receipt-management/tenant-admin/receipt-approval-drawer";
import { brand } from "../ui/tokens";

const PREVIEW = 5;

/** Deposit, or the in-flight request holding the receipt (withdrawal / loan). */
const requestLabel = (r: AdminReceipt) => {
  const kind = String(r.request?.kind ?? "").toUpperCase();
  if (kind === "WITHDRAWAL") return "Withdrawal";
  if (kind === "LOAN") return "Loan";
  if (kind === "TRADE") return "Trade";
  return "Deposit";
};

const filedAt = (r: AdminReceipt) =>
  r.request?.requestedAt ?? r.createdAt ?? r.depositDate ?? r.dateIssued;

/**
 * The approvals queue — deposits, withdrawals and loans waiting on the
 * tenant admin. Shows the oldest-first preview; the full queue (and the
 * approve / reject drawer) lives on Receipt management.
 */
export const PendingApprovalsCard = () => {
  const router = useRouter();
  // The oldest few, as the server orders them; the count is the whole
  // queue's (B-19).
  const approvals = usePendingApprovals({ page: 1, limit: PREVIEW });
  const rows = approvals.data?.items ?? [];
  const total = approvals.data?.meta?.total ?? 0;

  const openQueue = () => router.push("/receipt-management");

  const columns: Column<AdminReceipt>[] = [
    {
      key: "receipt",
      header: "Receipt",
      cell: (r) => (
        <div className="flex min-w-0 flex-col">
          <span className="font-medium text-gray-900 tabular-nums">
            {r.receiptNumber ?? "—"}
          </span>
          <span className="text-xs text-gray-500">{requestLabel(r)}</span>
        </div>
      ),
    },
    {
      key: "client",
      header: "Client",
      cell: (r) => receiptClientName(r),
    },
    {
      key: "commodity",
      header: "Commodity",
      cell: (r) => receiptCommodityName(r),
    },
    {
      key: "warehouse",
      header: "Warehouse",
      hideOnMobile: true,
      cell: (r) => receiptWarehouseName(r),
    },
    {
      key: "quantity",
      header: "Quantity",
      align: "right",
      cell: (r) => (
        <span className="font-medium text-gray-900">
          {formatQtyUnit(
            r.request?.quantity ?? r.quantity,
            r.quantityUnit ?? r.commodity?.unitOfMeasure
          )}
        </span>
      ),
    },
    {
      key: "filed",
      header: "Filed",
      hideOnMobile: true,
      cell: (r) => formatDate(filedAt(r)),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) =>
        r.selfApprovalBlocked ? (
          <span className="flex flex-col items-start gap-1">
            <StatusBadge status={r.request?.status ?? r.status ?? "PENDING"} />
            <AnotherAdminBadge />
          </span>
        ) : (
          <StatusBadge status={r.request?.status ?? r.status ?? "PENDING"} />
        ),
    },
  ];

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-baseline gap-2">
            <h2 className="text-base font-semibold tracking-tight text-gray-900">
              Pending approvals
            </h2>
            {!approvals.isLoading && (
              <span
                className={
                  total > 0
                    ? "rounded-full bg-warning-50 px-2 py-0.5 text-xs font-medium text-warning-700 tabular-nums"
                    : "text-sm text-gray-500 tabular-nums"
                }
              >
                {total.toLocaleString()}
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500">
            Deposits, withdrawals and loans waiting for your sign-off, oldest
            first.
          </p>
        </div>
        <Button
          variant={total > 0 ? "primary" : "default"}
          onClick={openQueue}
          rightSection={
            <ArrowRight2
              size={14}
              color={total > 0 ? "#fff" : brand[700]}
            />
          }
        >
          {total > 0 ? "Review queue" : "Open receipts"}
        </Button>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        loading={approvals.isLoading}
        error={approvals.isError}
        onRetry={() => approvals.refetch()}
        onRowClick={openQueue}
        skeletonRows={3}
        minWidth={640}
        empty={{
          title: "Nothing waiting for approval",
          description:
            "New deposits and withdrawal requests from your managers will queue here.",
        }}
      />
      {total > PREVIEW && (
        <p className="text-sm text-gray-500">
          Showing the {PREVIEW} oldest of {total.toLocaleString()}.{" "}
          <button
            type="button"
            onClick={openQueue}
            className="font-medium text-brand-700 hover:underline"
          >
            See all
          </button>
        </p>
      )}
    </section>
  );
};
