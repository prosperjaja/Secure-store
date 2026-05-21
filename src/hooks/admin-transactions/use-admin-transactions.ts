"use client";

import { useQuery } from "@tanstack/react-query";

import { adminTransactionRoutes } from "../../api";
import {
  AdminTransaction,
  AdminTransactionListMeta,
  AdminTransactionListParams,
} from "../../api/types/admin-transactions";
import { useAuth } from "../../contexts/auth-context";

export const adminTransactionsKey = (params?: AdminTransactionListParams) =>
  ["admin", "transactions", params ?? {}] as const;

interface NormalisedList {
  items: AdminTransaction[];
  meta?: AdminTransactionListMeta;
}

export const useAdminTransactions = (params?: AdminTransactionListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedList>({
    queryKey: adminTransactionsKey(params),
    queryFn: async () => {
      const { data } = await adminTransactionRoutes.list(params);
      const raw = data.responseData;
      return {
        items: Array.isArray(raw?.data) ? raw!.data : [],
        meta: raw?.meta,
      };
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
