"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import {
  WmClientTransaction,
  WmClientTransactionsParams,
  WmClientTransactionsResponse,
} from "../../api/types/wm";
import { ManagerListMeta } from "../../api/types/managers";
import { useAuth } from "../../contexts/auth-context";

export const wmClientTransactionsKey = (
  id?: string | null,
  params?: WmClientTransactionsParams
) => ["wm", "client", id ?? "", "transactions", params ?? {}] as const;

interface NormalisedList {
  items: WmClientTransaction[];
  meta?: ManagerListMeta;
}

export const useWmClientTransactions = (
  id?: string | null,
  params?: WmClientTransactionsParams
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedList>({
    queryKey: wmClientTransactionsKey(id, params),
    queryFn: async () => {
      const { data } = await wmRoutes.clientTransactions(id as string, params);
      const raw = data.responseData as
        | WmClientTransactionsResponse
        | WmClientTransaction[]
        | undefined;

      if (Array.isArray(raw)) return { items: raw };
      return {
        items: Array.isArray(raw?.data) ? raw!.data : [],
        meta: raw?.meta,
      };
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
};
