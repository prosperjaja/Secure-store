"use client";

import { useState, useMemo } from "react";
import { TextInput } from "@mantine/core";
import { SearchNormal1, ExportSquare } from "iconsax-reactjs";
import {
  TenantRequestTabs,
  TenantRequestTab,
} from "@/src/components/tenant-request/tenant-request-tabs";
import {
  TenantRequestTable,
  TenantRequestItem,
} from "@/src/components/tenant-request/tenant-request-table";
import { Button } from "@/src/components/ui/mantine/button";

const mockTenantRequests: TenantRequestItem[] = [
  {
    id: "1",
    tenantId: "WR-2025-01",
    name: "AgriCorp Pvt Ltd",
    expectedValue: "10M - 15M",
    status: "approved",
    dateRequested: "2024-11-15",
  },
  {
    id: "2",
    tenantId: "WR-2025-01",
    name: "Green Fields Cooperative",
    expectedValue: "10M - 15M",
    status: "pending",
    dateRequested: "2024-11-15",
  },
  {
    id: "3",
    tenantId: "WR-2025-01",
    name: "Cotton Kings Ltd",
    expectedValue: "10M - 15M",
    status: "approved",
    dateRequested: "2024-11-15",
  },
  {
    id: "4",
    tenantId: "WR-2025-01",
    name: "Harvest Moon Farms",
    expectedValue: "10M - 15M",
    status: "pending",
    dateRequested: "2024-11-15",
  },
  {
    id: "5",
    tenantId: "WR-2025-01",
    name: "Cotton Kings Ltd",
    expectedValue: "10M - 15M",
    status: "approved",
    dateRequested: "2024-11-15",
  },
];

export default function TenantRequestPage() {
  const [activeTab, setActiveTab] = useState<TenantRequestTab>("all");

  const filteredTenants = useMemo(() => {
    if (activeTab === "all") return mockTenantRequests;
    return mockTenantRequests.filter((t) => t.status === activeTab);
  }, [activeTab]);

  const counts = useMemo(() => {
    const pending = mockTenantRequests.filter(
      (t) => t.status === "pending"
    ).length;
    const approved = mockTenantRequests.filter(
      (t) => t.status === "approved"
    ).length;
    return {
      all: mockTenantRequests.length,
      pending,
      approved,
    };
  }, []);

  return (
    <div className="flex flex-col h-full p-6 gap-6 overflow-auto bg-[#F9FAFB]">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#101828]">Tenant Request</h1>
        <p className="text-sm text-[#667085] mt-1">
          Review, approve and tenant partnership requests
        </p>
      </div>

      {/* Search and Export */}
      <div className="flex items-center justify-between gap-4">
        <TextInput
          placeholder="Search tenants...."
          leftSection={<SearchNormal1 size={16} color="#667085" />}
          classNames={{
            root: "w-80",
            input: "!h-10 !rounded-lg border-[#D0D5DD]",
          }}
        />

        <Button
          variant="outline"
          leftSection={<ExportSquare size={16} color="#344054" />}
          classNames={{
            root: "!rounded-lg !h-10 !px-4 !border-[#D0D5DD] !text-[#344054] !bg-white hover:!bg-gray-50",
          }}
        >
          Export
        </Button>
      </div>

      {/* Tabs */}
      <TenantRequestTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        counts={counts}
      />

      {/* Table */}
      <TenantRequestTable tenants={filteredTenants} />
    </div>
  );
}
