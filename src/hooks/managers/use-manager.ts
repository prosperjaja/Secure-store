"use client";

import { useQuery } from "@tanstack/react-query";

import { managerRoutes } from "../../api";
import { Manager } from "../../api/types/managers";
import { useAuth } from "../../contexts/auth-context";

export const managerDetailKey = (id?: string | null) =>
  ["admin", "manager", id ?? ""] as const;

export const useManager = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Manager>({
    queryKey: managerDetailKey(id),
    queryFn: async () => {
      const { data } = await managerRoutes.detail(id as string);
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
  });
};
