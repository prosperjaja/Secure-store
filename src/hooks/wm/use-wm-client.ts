"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmClientDetail } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmClientDetailKey = (id?: string | null) =>
  ["wm", "client", id ?? ""] as const;

export const useWmClient = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmClientDetail>({
    queryKey: wmClientDetailKey(id),
    queryFn: async () => {
      const { data } = await wmRoutes.getClient(id as string);
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
  });
};
