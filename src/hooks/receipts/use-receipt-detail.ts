"use client";

import { useQuery } from "@tanstack/react-query";
import { receiptRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const receiptDetailKey = (id: string | null | undefined) =>
  ["receipts", "detail", id ?? null] as const;

export const useReceiptDetail = (id: string | null | undefined) => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: receiptDetailKey(id),
    queryFn: async () => {
      const { data } = await receiptRoutes.detail(id!);
      return data.responseData;
    },
    enabled: isAuthenticated && !!id,
  });
};
