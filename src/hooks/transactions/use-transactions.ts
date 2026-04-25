"use client";

import { useQuery } from "@tanstack/react-query";
import { transactionRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import { TransactionListParams } from "../../api/types/transactions";

export const transactionsKey = (params?: TransactionListParams) =>
  ["transactions", params ?? {}] as const;

export const useTransactions = (params?: TransactionListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: transactionsKey(params),
    queryFn: async () => {
      const { data } = await transactionRoutes.list(params);
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
