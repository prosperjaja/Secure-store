"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import {
  WmTransactionReport,
  WmTransactionReportListResponse,
  WmTransactionReportParams,
} from "../../api/types/wm";
import { ManagerListMeta } from "../../api/types/managers";
import { useAuth } from "../../contexts/auth-context";

export const wmTransactionsKey = (params?: WmTransactionReportParams) =>
  ["wm", "transactions", params ?? {}] as const;

interface NormalisedList {
  items: WmTransactionReport[];
  meta?: ManagerListMeta;
}

export const useWmTransactions = (params?: WmTransactionReportParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedList>({
    queryKey: wmTransactionsKey(params),
    queryFn: async () => {
      const { data } = await wmRoutes.transactions(params);
      const raw = data.responseData as
        | WmTransactionReportListResponse
        | WmTransactionReport[]
        | undefined;

      if (Array.isArray(raw)) return { items: raw };
      return {
        items: Array.isArray(raw?.data) ? raw!.data : [],
        meta: raw?.meta,
      };
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
};
