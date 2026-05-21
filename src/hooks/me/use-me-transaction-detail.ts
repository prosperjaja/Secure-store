"use client";

import { useQuery } from "@tanstack/react-query";

import { meRoutes } from "../../api";
import { MeTransactionDetail, MeTransactionType } from "../../api/types/me";
import { useAuth } from "../../contexts/auth-context";

export const meTransactionDetailKey = (
  type: MeTransactionType | string | null | undefined,
  id: string | null | undefined
) => ["me", "transactions", "detail", type ?? null, id ?? null] as const;

export const useMeTransactionDetail = (
  type: MeTransactionType | string | null | undefined,
  id: string | null | undefined
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<MeTransactionDetail>({
    queryKey: meTransactionDetailKey(type, id),
    queryFn: async () => {
      const { data } = await meRoutes.transactionDetail(type!, id!);
      return data.responseData;
    },
    enabled: isAuthenticated && !!type && !!id,
  });
};
