"use client";

import { FinancierManagement } from "@/src/components/financier-management";
import { useAuth } from "@/src/contexts/auth-context";
import { UserRole } from "@/src/types/auth";

export default function FinanciersPage() {
  const { user } = useAuth();

  if (
    user &&
    user.role !== UserRole.TENANT_ADMIN &&
    user.role !== UserRole.GLOBAL_ADMIN
  ) {
    return (
      <div className="flex-1 flex items-center justify-center p-10 text-sm text-[#667085]">
        You don&apos;t have access to this page.
      </div>
    );
  }

  return <FinancierManagement />;
}
