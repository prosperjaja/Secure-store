"use client";

import { useRouter } from "next/navigation";

import { ManagerClient, ManagerListMeta } from "../../api/types/managers";
import { formatDate, formatQty } from "../../lib/format";
import { Column, DataTable } from "../ui/data-table";
import { StatusBadge } from "../ui/status-badge";

type Props = {
  clients: ManagerClient[];
  meta?: ManagerListMeta;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  page: number;
  onPageChange: (page: number) => void;
  managerId: string;
};

const fullName = (c: ManagerClient) =>
  c.name || [c.firstName, c.lastName].filter(Boolean).join(" ").trim() || "—";

const humanize = (s?: string) =>
  s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase().replace(/_/g, " ") : "—";

/**
 * Pick the first defined numeric value across a list of candidates. The
 * BE projection on this endpoint has drifted across deploys — the current
 * contract ships `receiptCount` / `totalQuantityMt`, older tenants may
 * still send `receiptsCount` / `totalWeightMt`. `null` is treated as
 * missing (the BE returns `outstandingFee: null` while unimplemented).
 */
const pickNumber = (
  ...candidates: (number | null | undefined)[]
): number | undefined =>
  candidates.find((v): v is number => typeof v === "number");

const pickString = (
  ...candidates: (string | null | undefined)[]
): string | undefined =>
  candidates.find((v): v is string => typeof v === "string" && v.length > 0);

const num = (n?: number) => (typeof n === "number" ? formatQty(n) : "—");

export const ManagerClientsTable = ({
  clients,
  meta,
  isLoading,
  isError,
  onRetry,
  page,
  onPageChange,
  managerId,
}: Props) => {
  const router = useRouter();

  const columns: Column<ManagerClient>[] = [
    {
      key: "name",
      header: "Client",
      cell: (c) => (
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium text-gray-900">
            {fullName(c)}
          </span>
          <span className="text-xs text-gray-500 tabular-nums">
            {pickString(c.clientCode, c.clientId) ?? "—"}
          </span>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      hideOnMobile: true,
      cell: (c) => humanize(c.type),
    },
    {
      key: "receipts",
      header: "Receipts",
      align: "right",
      cell: (c) =>
        num(pickNumber(c.receiptCount, c.receiptsCount, c.totalReceipts, c.receipts)),
    },
    {
      key: "weight",
      header: "Stored (MT)",
      align: "right",
      cell: (c) =>
        num(
          pickNumber(
            c.totalQuantityMt,
            c.totalWeightMt,
            c.weightMt,
            c.totalWeight,
            c.weight
          )
        ),
    },
    {
      key: "last",
      header: "Last deposit",
      hideOnMobile: true,
      className: "whitespace-nowrap",
      cell: (c) => formatDate(pickString(c.lastDepositAt, c.lastDeposit)),
    },
    {
      key: "fee",
      header: "Outstanding fee",
      align: "right",
      hideOnMobile: true,
      cell: (c) => num(pickNumber(c.outstandingFee, c.fees, c.outstanding)),
    },
    {
      key: "status",
      header: "Status",
      cell: (c) => <StatusBadge status={c.status ?? "INACTIVE"} />,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={clients}
      getRowId={(c) => c.id}
      loading={isLoading}
      error={isError}
      onRetry={onRetry}
      onRowClick={(c) =>
        router.push(`/clients/${c.id}?managerId=${managerId}`)
      }
      skeletonRows={5}
      minWidth={560}
      empty={{
        title: "No clients yet",
        description:
          "Clients appear here once their receipts are stored in warehouses this manager oversees.",
      }}
      pagination={{
        page,
        totalPages: meta?.totalPages ?? 1,
        total: meta?.total,
        onChange: onPageChange,
      }}
    />
  );
};
