"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Add } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { Column, DataTable } from "../ui/data-table";
import { SearchField } from "../ui/filters";
import { StatusBadge } from "../ui/status-badge";
import { useWmClients } from "../../hooks/wm/use-wm-clients";
import {
  wmClientFullName,
  wmClientId,
  wmClientLastDeposit,
  wmClientOutstandingFee,
} from "../../api/types/wm";
import { formatDate } from "../../lib/format";

interface Client {
  id: string;
  name: string;
  type: string;
  allReceipts: number;
  lastDeposit: string;
  /** Pre-formatted (currency-aware) outstanding fee string. */
  outstandingFee: string;
  status: string;
}

interface RegisteredClientsProps {
  onAddClient: () => void;
}

export const RegisteredClients = ({ onAddClient }: RegisteredClientsProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const { push } = useRouter();

  const { data, isLoading, isError, refetch } = useWmClients({
    page: 1,
    limit: 10,
  });

  const clients = useMemo<Client[]>(
    () =>
      (data?.items ?? []).slice(0, 10).map((c) => ({
        id: wmClientId(c),
        name: wmClientFullName(c) || c.clientCode || "Unnamed client",
        type: (c.type as string) ?? "—",
        allReceipts:
          (c.totalReceipts as number) ?? (c.receiptsCount as number) ?? 0,
        lastDeposit: formatDate(wmClientLastDeposit(c)),
        outstandingFee: wmClientOutstandingFee(c),
        status:
          (c.status ?? "").toUpperCase() === "ACTIVE" ? "ACTIVE" : "INACTIVE",
      })),
    [data]
  );

  const filteredClients = clients.filter((client) =>
    client.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const columns: Column<Client>[] = [
    {
      key: "name",
      header: "Name",
      cell: (c) => (
        <span className="whitespace-nowrap font-medium text-gray-900">
          {c.name}
        </span>
      ),
    },
    {
      key: "type",
      header: "Type",
      hideOnMobile: true,
      cell: (c) => (
        <span className="capitalize">{(c.type || "—").toLowerCase()}</span>
      ),
    },
    {
      key: "receipts",
      header: "Receipts",
      align: "right",
      cell: (c) => c.allReceipts.toLocaleString(),
    },
    {
      key: "lastDeposit",
      header: "Last deposit",
      hideOnMobile: true,
      cell: (c) => <span className="whitespace-nowrap">{c.lastDeposit}</span>,
    },
    {
      key: "fee",
      header: "Outstanding fee",
      align: "right",
      hideOnMobile: true,
      cell: (c) => c.outstandingFee,
    },
    {
      key: "status",
      header: "Status",
      cell: (c) => <StatusBadge status={c.status} />,
    },
  ];

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-semibold tracking-tight text-gray-900">
            Registered clients
          </h2>
          <span className="text-sm text-gray-500 tabular-nums">
            {clients.length}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchField
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search clients"
            className="sm:w-60"
          />
          <Button
            variant="default"
            onClick={onAddClient}
            leftSection={<Add size={16} />}
          >
            Add client
          </Button>
          <Button variant="subtle" onClick={() => push(`/clients`)}>
            See all
          </Button>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={filteredClients}
        getRowId={(c) => c.id}
        loading={isLoading}
        error={isError}
        onRetry={() => refetch()}
        onRowClick={(c) => push(`/clients/${c.id}`)}
        minWidth={560}
        empty={
          searchQuery
            ? { title: "No matching clients", description: "Try a different name." }
            : {
                title: "No clients yet",
                description: "Register your first client to get started.",
              }
        }
      />
    </section>
  );
};
