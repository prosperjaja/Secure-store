"use client";

import { useQuery } from "@tanstack/react-query";

import { meRoutes } from "../../api";
import {
  MeTransactionListMeta,
  MeTransactionListParams,
  MeTransactionRow,
} from "../../api/types/me";
import { useAuth } from "../../contexts/auth-context";

export const meTransactionsKey = (params?: MeTransactionListParams) =>
  ["me", "transactions", params ?? {}] as const;

interface NormalisedList {
  items: MeTransactionRow[];
  meta?: MeTransactionListMeta;
}

export const useMeTransactions = (params?: MeTransactionListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedList>({
    queryKey: meTransactionsKey(params),
    queryFn: async () => {
      const { data } = await meRoutes.transactions(params);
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
