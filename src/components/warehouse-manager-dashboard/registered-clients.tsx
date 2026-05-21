"use client";

import { useMemo, useState } from "react";
import { Button } from "../ui/mantine/button";
import { TextInput } from "../ui/mantine/TextInput";
import { SearchNormal1, Add } from "iconsax-reactjs";
import { Checkbox } from "../ui/mantine/checkbox";
import clsx from "clsx";
import { useRouter } from "next/navigation";

import { EmptyState } from "../shared/empty-state";

import { useWmClients } from "../../hooks/wm/use-wm-clients";
import {
  wmClientCode,
  wmClientFullName,
  wmClientId,
  wmClientLastDeposit,
  wmClientOutstandingFee,
} from "../../api/types/wm";

interface Client {
  id: string;
  name: string;
  type: string;
  allReceipts: number;
  lastDeposit: string;
  /** Pre-formatted (currency-aware) outstanding fee string. */
  outstandingFee: string;
  status: "active" | "inactive";
}

const fmtDate = (v?: string | null) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString();
};

interface RegisteredClientsProps {
  onAddClient: () => void;
}

export const RegisteredClients = ({ onAddClient }: RegisteredClientsProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const { push } = useRouter();

  const { data, isLoading } = useWmClients({ page: 1, limit: 10 });

  const clients = useMemo<Client[]>(
    () =>
      (data?.items ?? []).slice(0, 10).map((c) => ({
        id: wmClientId(c),
        name: wmClientFullName(c) || wmClientCode(c) || "Unnamed client",
        type: (c.type as string) ?? "—",
        allReceipts:
          (c.totalReceipts as number) ??
          (c.receiptsCount as number) ??
          0,
        lastDeposit: fmtDate(wmClientLastDeposit(c)),
        outstandingFee: wmClientOutstandingFee(c),
        status:
          (c.status ?? "").toUpperCase() === "ACTIVE"
            ? "active"
            : "inactive",
      })),
    [data]
  );

  const filteredClients = clients.filter((client) =>
    client.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleClientSelection = (clientId: string) => {
    setSelectedClients((prev) =>
      prev.includes(clientId)
        ? prev.filter((id) => id !== clientId)
        : [...prev, clientId]
    );
  };

  const toggleAllClients = () => {
    if (selectedClients.length === filteredClients.length) {
      setSelectedClients([]);
    } else {
      setSelectedClients(filteredClients.map((client) => client.id));
    }
  };

  const allSelected =
    selectedClients.length === filteredClients.length &&
    filteredClients.length > 0;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)] overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between p-6 pb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold tracking-tight text-[#101828]">
            Registered clients
          </h3>
          <span className="px-2 py-0.5 bg-[#F9F5FF] text-[#6941C6] text-xs font-semibold rounded-full ring-1 ring-inset ring-[#6941C6]/10 tabular-nums">
            {clients.length}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <TextInput
            rightSection={<SearchNormal1 size={16} color="#667085" />}
            placeholder="Search clients"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            classNames={{ input: "!h-10 !rounded-lg" }}
            w={220}
          />
          <Button
            onClick={onAddClient}
            leftSection={<Add size={18} color="#fff" />}
            classNames={{
              root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !h-10 !px-4 !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0",
            }}
          >
            Add client
          </Button>
          <Button
            onClick={() => push(`/clients`)}
            variant="outline"
            classNames={{
              root: "!border-[#D0D5DD] !text-[#344054] hover:!bg-gray-50 !rounded-lg !h-10",
            }}
          >
            See all
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="w-full min-w-0 overflow-x-auto">
        <table className="w-full min-w-[820px]">
          <thead className="bg-[#FAFAFB] border-y border-gray-100">
            <tr>
              <th className="text-left py-3 px-6">
                <Checkbox
                  checked={allSelected}
                  size="xs"
                  onChange={toggleAllClients}
                />
              </th>
              {[
                "Name",
                "Type",
                "All receipts",
                "Last deposit",
                "Outstanding fee",
                "Status",
                "Action",
              ].map((h) => (
                <th
                  key={h}
                  className="text-left py-3 px-6 text-[11px] font-semibold text-[#475467] uppercase tracking-wider whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-gray-100 last:border-0">
                  {Array.from({ length: 8 }).map((__, c) => (
                    <td key={c} className="py-4 px-6">
                      <div className="h-4 w-16 rounded bg-gray-100 animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : filteredClients.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <EmptyState
                    title={
                      searchQuery
                        ? "No matching clients"
                        : "No clients yet"
                    }
                    description={
                      searchQuery
                        ? "Try a different name."
                        : "Register your first client to get started."
                    }
                  />
                </td>
              </tr>
            ) : (
              filteredClients.map((client, idx) => (
                <tr
                  key={client.id}
                  className={clsx(
                    "border-b border-gray-100 last:border-0 transition-colors hover:!bg-[#F4F3FF]",
                    idx % 2 === 1 && "bg-[#FCFBFF]"
                  )}
                >
                  <td className="py-4 px-6">
                    <Checkbox
                      size="xs"
                      checked={selectedClients.includes(client.id)}
                      onChange={() => toggleClientSelection(client.id)}
                    />
                  </td>
                  <td className="py-4 px-6 text-sm font-semibold text-[#101828] whitespace-nowrap">
                    {client.name}
                  </td>
                  <td className="py-4 px-6 text-sm text-[#475467] capitalize">
                    {(client.type || "—").toLowerCase()}
                  </td>
                  <td className="py-4 px-6 text-sm text-[#475467] tabular-nums">
                    {client.allReceipts}
                  </td>
                  <td className="py-4 px-6 text-sm text-[#475467] whitespace-nowrap">
                    {client.lastDeposit}
                  </td>
                  <td className="py-4 px-6 text-sm text-[#475467] tabular-nums">
                    {client.outstandingFee}
                  </td>
                  <td className="py-4 px-6">
                    <span
                      className={clsx(
                        "inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full ring-1 ring-inset",
                        client.status === "active"
                          ? "bg-[#ECFDF3] text-[#067647] ring-[#067647]/15"
                          : "bg-[#F9FAFB] text-[#475467] ring-[#475467]/15"
                      )}
                    >
                      <span
                        className={clsx(
                          "w-1.5 h-1.5 rounded-full",
                          client.status === "active"
                            ? "bg-[#12B76A]"
                            : "bg-[#667085]"
                        )}
                      />
                      {client.status === "active" ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <button
                      type="button"
                      onClick={() => push(`/clients/${client.id}`)}
                      className="text-sm font-semibold text-[#475467] hover:text-[#5925DC] hover:bg-[#F4F3FF] rounded-lg py-1 px-2.5 inline-flex items-center justify-center cursor-pointer transition-colors"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
