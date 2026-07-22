"use client";

import {
  ReleaseRequest,
  ReleaseRequestStatus,
} from "@/src/api/types/collateral";
import { formatUnit } from "../request-withdrawal/fee-utils";
import {
  ActionButton,
  PILL,
  PillStyle,
  StatusPill,
  TableShell,
  cellClass,
  cellMuted,
  rowClass,
} from "../shared/collateral-ui";

const STATUS_PILLS: Record<ReleaseRequestStatus, PillStyle> = {
  PENDING: PILL.amber("Awaiting Review"),
  APPROVED: PILL.green("Approved"),
  REJECTED: PILL.red("Rejected"),
  CANCELLED: PILL.gray("Cancelled"),
};

const formatDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const linesSummary = (request: ReleaseRequest) => {
  const [first, ...rest] = request.lines;
  if (!first) return "—";
  const label =
    `${first.receipt?.receiptNumber ?? first.lienId} · ${first.quantity} ${formatUnit(first.receipt?.unit)}`.trim();
  return rest.length > 0 ? `${label} +${rest.length} more` : label;
};

type ReleaseRequestTableProps = {
  requests: ReleaseRequest[];
  onApprove: (request: ReleaseRequest) => void;
  onReject: (request: ReleaseRequest) => void;
};

export const ReleaseRequestTable = ({
  requests,
  onApprove,
  onReject,
}: ReleaseRequestTableProps) => {
  return (
    <TableShell
      minWidth={920}
      headers={[
        "Client",
        "Receipts / Quantity",
        "Requested Date",
        "Note",
        "Submitted",
        "Status",
        "",
      ]}
    >
      {requests.map((request) => (
        <tr key={request.id} className={rowClass}>
          <td className={`${cellClass} font-medium`}>{request.client.name}</td>
          <td className={`${cellClass} font-mono text-xs tracking-wide`}>
            {linesSummary(request)}
          </td>
          <td className={cellClass}>{formatDate(request.requestedDate)}</td>
          <td
            className={`${cellMuted} max-w-[200px] truncate`}
            title={request.note ?? undefined}
          >
            {request.note ?? "—"}
          </td>
          <td className={cellMuted}>{formatDate(request.createdAt)}</td>
          <td className="py-3.5 px-4">
            <StatusPill
              style={STATUS_PILLS[request.status] ?? STATUS_PILLS.PENDING}
            />
          </td>
          <td className="py-3.5 px-4">
            {request.status === "PENDING" ? (
              <div className="flex items-center justify-end gap-2">
                <ActionButton
                  variant="primary"
                  size="sm"
                  onClick={() => onApprove(request)}
                >
                  Approve
                </ActionButton>
                <ActionButton
                  variant="ghostDanger"
                  size="sm"
                  onClick={() => onReject(request)}
                >
                  Reject
                </ActionButton>
              </div>
            ) : (
              <span
                className="block text-xs text-[#667085] max-w-[180px] truncate text-right"
                title={request.decisionReason ?? undefined}
              >
                {request.decisionReason ?? "—"}
              </span>
            )}
          </td>
        </tr>
      ))}
    </TableShell>
  );
};
