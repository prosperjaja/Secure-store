"use client";

import { useQuery } from "@tanstack/react-query";

import { dashboardRoutes } from "../../api";
import { SetupStatus } from "../../api/types/dashboard";
import { useAuth } from "../../contexts/auth-context";

export const setupStatusKey = ["admin", "setup-status"] as const;

/**
 * What the organisation still has to set up (tenant admins). Read afresh
 * on each visit: the steps are done on other pages, whose saves don't
 * touch this cache.
 */
export const useSetupStatus = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<SetupStatus>({
    queryKey: setupStatusKey,
    queryFn: async () => {
      const { data } = await dashboardRoutes.setupStatus();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
