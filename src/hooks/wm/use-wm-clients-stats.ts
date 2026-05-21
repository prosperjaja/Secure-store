"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmClientsStats } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmClientsStatsKey = ["wm", "clients", "stats"] as const;

export const useWmClientsStats = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmClientsStats>({
    queryKey: wmClientsStatsKey,
    queryFn: async () => {
      const { data } = await wmRoutes.clientsStats();
      return data.responseData ?? {};
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
