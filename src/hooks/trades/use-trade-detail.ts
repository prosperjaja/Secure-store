"use client";

import { useQuery } from "@tanstack/react-query";
import { tradeRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const tradeDetailKey = (id: string | null | undefined) =>
  ["trades", "detail", id ?? null] as const;

export const useTradeDetail = (id: string | null | undefined) => {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: tradeDetailKey(id),
    queryFn: async () => {
      const { data } = await tradeRoutes.detail(id!);
      return data.responseData;
    },
    enabled: isAuthenticated && !!id,
  });
};
