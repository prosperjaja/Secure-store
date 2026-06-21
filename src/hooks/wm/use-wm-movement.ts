"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmMovementParams, WmMovementResponse } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmMovementKey = (params?: WmMovementParams) =>
  ["wm", "dashboard", "movement", params ?? {}] as const;

/**
 * Filterable movement series for the WM dashboard chart. Sends only the
 * keys the caller set so the backend's defaults (6m × monthly × all)
 * apply when nothing's selected. `staleTime` is short — the chart is
 * meant to feel live as the WM tweaks filters.
 */
export const useWmMovement = (params?: WmMovementParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmMovementResponse>({
    queryKey: wmMovementKey(params),
    queryFn: async () => {
      const { data } = await wmRoutes.movement(params);
      return data.responseData;
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
