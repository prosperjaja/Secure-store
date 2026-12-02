"use client";

import { ReleaseRequest } from "@/src/api/types/collateral";
import { formatDate, formatQtyUnit } from "@/src/lib/format";
import { Column, DataTable, PaginationState } from "../ui/data-table";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";

const LinesSummary = ({ request }: { request: ReleaseRequest }) => {
  const [first, ...rest] = request.lines;
  if (!first) return <>—</>;
  return (
    <div className="flex flex-col">
      <span className="text-gray-900 tabular-nums">
        {first.receipt?.receiptNumber ?? first.lienId}
      </span>
      <span className="text-xs text-gray-500">
        {formatQtyUnit(first.quantity, first.receipt?.unit)}
        {rest.length > 0 ? ` · +${rest.length} more` : ""}
      </span>
    </div>
  );
};

type ReleaseRequestTableProps = {
  requests: ReleaseRequest[];
  onApprove: (request: ReleaseRequest) => void;
  onReject: (request: ReleaseRequest) => void;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  empty?: { title: string; description?: string };
  pagination?: PaginationState;
};

export const ReleaseRequestTable = ({
  requests,
  onApprove,
  onReject,
  loading,
  error,
  onRetry,
  empty,
  pagination,
}: ReleaseRequestTableProps) => {
  const columns: Column<ReleaseRequest>[] = [
    {
      key: "client",
      header: "Client",
      className: "whitespace-nowrap",
      cell: (r) => (
        <div className="flex flex-col">
          <span className="font-medium text-gray-900">{r.client.name}</span>
          <span className="text-xs text-gray-500">
            Submitted {formatDate(r.createdAt)}
          </span>
        </div>
      ),
    },
    {
      key: "lines",
      header: "Receipts",
      className: "whitespace-nowrap",
      cell: (r) => <LinesSummary request={r} />,
    },
    {
      key: "requestedDate",
      header: "Release by",
      className: "whitespace-nowrap",
      cell: (r) => formatDate(r.requestedDate),
    },
    {
      key: "note",
      header: "Note",
      hideOnMobile: true,
      className: "max-w-[200px]",
      cell: (r) => (
        <span
          className="block max-w-[200px] truncate text-gray-500"
          title={r.note ?? undefined}
        >
          {r.note ?? "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) =>
        r.status === "PENDING" ? (
          <StatusBadge status="PENDING" label="Awaiting review" />
        ) : (
          <StatusBadge status={r.status} />
        ),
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
      // `relative` contains the sr-only header so it can't widen the page.
      className: "relative",
      cell: (r) =>
        r.status === "PENDING" ? (
          <div className="flex items-center justify-end gap-1.5">
            <Button
              variant="subtle"
              size="sm"
              className="!text-danger-700 hover:!bg-danger-50"
              onClick={() => onReject(r)}
            >
              Reject
            </Button>
            <Button variant="primary" size="sm" onClick={() => onApprove(r)}>
              Approve
            </Button>
          </div>
        ) : (
          <span
            className="ml-auto block max-w-[180px] truncate text-xs text-gray-500"
            title={r.decisionReason ?? undefined}
          >
            {r.decisionReason ?? "—"}
          </span>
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
      empty={empty}
      pagination={pagination}
      minWidth={760}
    />
  );
};
