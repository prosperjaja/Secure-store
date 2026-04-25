"use client";

import { useQuery } from "@tanstack/react-query";
import { transactionRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const transactionDetailKey = (id: string | null | undefined) =>
  ["transactions", "detail", id ?? null] as const;

export const useTransactionDetail = (id: string | null | undefined) => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: transactionDetailKey(id),
    queryFn: async () => {
      const { data } = await transactionRoutes.detail(id!);
      return data.responseData;
    },
    enabled: isAuthenticated && !!id,
  });
};
