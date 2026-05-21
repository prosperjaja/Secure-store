"use client";

import { useQuery } from "@tanstack/react-query";

import { adminReceiptRoutes } from "../../api";
import { AdminReceipt } from "../../api/types/admin-receipts";
import { useAuth } from "../../contexts/auth-context";

export const adminReceiptDetailKey = (id?: string | null) =>
  ["admin", "receipt", id ?? ""] as const;

export const useAdminReceipt = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<AdminReceipt>({
    queryKey: adminReceiptDetailKey(id),
    queryFn: async () => {
      const { data } = await adminReceiptRoutes.detail(id as string);
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
  });
};
