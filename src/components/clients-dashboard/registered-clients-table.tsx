"use client";

import { Menu } from "@mantine/core";
import { Edit2, Eye, More } from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import {
  WmClient,
  WM_CLIENT_STATUS_LABELS,
  wmClientCode,
  wmClientFullName,
  wmClientId,
  wmClientLastDeposit,
  wmClientOutstandingFee,
} from "@/src/api/types/wm";
import { ManagerListMeta } from "@/src/api/types/managers";
import { Column, DataTable } from "@/src/components/ui/data-table";
import { StatusBadge } from "@/src/components/ui/status-badge";
import { gray } from "@/src/components/ui/tokens";
import { formatDate } from "@/src/lib/format";

interface RegisteredClientsTableProps {
  clients: WmClient[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  /** True when a search or filter is narrowing the list. */
  filtered?: boolean;
  meta?: ManagerListMeta;
  page: number;
  onPageChange: (page: number) => void;
  onUpdate?: (client: WmClient) => void;
}

export const RegisteredClientsTable = ({
  clients,
  loading,
  error,
  onRetry,
  filtered,
  meta,
  page,
  onPageChange,
  onUpdate,
}: RegisteredClientsTableProps) => {
  const { push } = useRouter();

  const columns: Column<WmClient>[] = [
    {
      key: "code",
      header: "Client ID",
      cell: (c) => (
        <span className="whitespace-nowrap font-medium text-gray-900 tabular-nums">
          {wmClientCode(c) || "—"}
        </span>
      ),
    },
    {
      key: "name",
      header: "Name",
      primary: true,
      cell: (c) => (
        <span className="whitespace-nowrap text-gray-900">
          {wmClientFullName(c) || "—"}
        </span>
      ),
    },
    {
      key: "type",
      header: "Type",
      hideOnMobile: true,
      cell: (c) => (
        <span className="capitalize">
          {(c.type ?? "—").toString().toLowerCase()}
        </span>
      ),
    },
    {
      key: "receipts",
      header: "Receipts",
      align: "right",
      cell: (c) => (c.receiptsCount ?? c.totalReceipts ?? 0).toLocaleString(),
    },
    {
      key: "lastDeposit",
      header: "Last deposit",
      hideOnMobile: true,
      cell: (c) => (
        <span className="whitespace-nowrap">
          {formatDate(wmClientLastDeposit(c))}
        </span>
      ),
    },
    {
      key: "fee",
      header: "Outstanding fee",
      align: "right",
      hideOnMobile: true,
      cell: (c) => (
        <span className="whitespace-nowrap">{wmClientOutstandingFee(c)}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (c) => (
        <StatusBadge
          status={c.status}
          label={WM_CLIENT_STATUS_LABELS[(c.status ?? "").toUpperCase()]}
        />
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
      className: "w-12",
      cell: (c) => {
        const cid = wmClientId(c);
        return (
          <Menu shadow="md" width={180} position="bottom-end">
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
                onClick={() => push(`/clients/${cid}`)}
              >
                View profile
              </Menu.Item>
              {onUpdate && (
                <Menu.Item
                  leftSection={<Edit2 size={16} color={gray[500]} />}
                  onClick={() => onUpdate(c)}
                >
                  Update client
                </Menu.Item>
              )}
            </Menu.Dropdown>
          </Menu>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={clients}
      getRowId={(c) => wmClientId(c)}
      loading={loading}
      error={error}
      onRetry={onRetry}
      onRowClick={(c) => push(`/clients/${wmClientId(c)}`)}
      minWidth={640}
      empty={
        filtered
          ? {
              title: "No clients match these filters",
              description: "Try a different status, type or search.",
            }
          : {
              title: "No clients yet",
              description: "Register a client to get started.",
            }
      }
      pagination={{
        page,
        totalPages: meta?.totalPages ?? 1,
        total: meta?.total,
        onChange: onPageChange,
      }}
    />
  );
};
