"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmTransactionDetail } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmTransactionDetailKey = (
  type?: string | null,
  id?: string | null
) => ["wm", "transaction", type ?? "", id ?? ""] as const;

export const useWmTransactionDetail = (
  type?: string | null,
  id?: string | null
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmTransactionDetail>({
    queryKey: wmTransactionDetailKey(type, id),
    queryFn: async () => {
      const { data } = await wmRoutes.transactionDetail(
        type as string,
        id as string
      );
      return data.responseData ?? ({} as WmTransactionDetail);
    },
    enabled: isAuthenticated && Boolean(type) && Boolean(id),
    staleTime: 30_000,
  });
};
