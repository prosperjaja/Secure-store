"use client";

import { useQuery } from "@tanstack/react-query";
import { receiptRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import { ReceiptListParams } from "../../api/types/receipts";

export const receiptsKey = (params?: ReceiptListParams) =>
  ["receipts", params ?? {}] as const;

export const useReceipts = (params?: ReceiptListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: receiptsKey(params),
    queryFn: async () => {
      const { data } = await receiptRoutes.list(params);
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
