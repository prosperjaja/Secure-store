"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import {
  WmWithdrawal,
  WmWithdrawalListParams,
  WmWithdrawalListResponse,
} from "../../api/types/wm";
import { ManagerListMeta } from "../../api/types/managers";
import { useAuth } from "../../contexts/auth-context";

export const wmWithdrawalsKey = (params?: WmWithdrawalListParams) =>
  ["wm", "withdrawals", params ?? {}] as const;

interface NormalisedList {
  items: WmWithdrawal[];
  meta?: ManagerListMeta;
}

export const useWmWithdrawals = (params?: WmWithdrawalListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedList>({
    queryKey: wmWithdrawalsKey(params),
    queryFn: async () => {
      const { data } = await wmRoutes.withdrawals(params);
      const raw = data.responseData as
        | WmWithdrawalListResponse
        | WmWithdrawal[]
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
