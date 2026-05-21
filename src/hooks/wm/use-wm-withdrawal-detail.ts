"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmWithdrawalDetail } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmWithdrawalDetailKey = (id?: string | null) =>
  ["wm", "withdrawal", id ?? ""] as const;

export const useWmWithdrawalDetail = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmWithdrawalDetail>({
    queryKey: wmWithdrawalDetailKey(id),
    queryFn: async () => {
      const { data } = await wmRoutes.withdrawalDetail(id as string);
      return data.responseData ?? ({} as WmWithdrawalDetail);
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
  });
};
