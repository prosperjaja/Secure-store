"use client";

import { NetworkWarehouses } from "@/src/components/network-warehouses";
import { useAuth } from "@/src/contexts/auth-context";
import { UserRole } from "@/src/types/auth";

export default function NetworkWarehousesPage() {
  const { user } = useAuth();

  if (user && user.role !== UserRole.GLOBAL_ADMIN) {
    return (
      <div className="flex-1 flex items-center justify-center p-10 text-sm text-[#667085]">
        You don&apos;t have access to this page.
      </div>
    );
  }

  return <NetworkWarehouses />;
}
