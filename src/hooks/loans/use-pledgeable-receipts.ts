"use client";

import { useQuery } from "@tanstack/react-query";
import { loanRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import { PledgeableReceiptsParams } from "../../api/types/loans";

export const pledgeableReceiptsKey = (commodity?: string) =>
  ["loans", "pledgeable-receipts", commodity ?? "all"] as const;

export const usePledgeableReceipts = (params?: PledgeableReceiptsParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: pledgeableReceiptsKey(params?.commodity),
    queryFn: async () => {
      const { data } = await loanRoutes.pledgeableReceipts(params);
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
