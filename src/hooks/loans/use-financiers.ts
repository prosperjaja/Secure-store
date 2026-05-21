"use client";

import { useQuery } from "@tanstack/react-query";
import { loanRoutes, wmRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import { Financier } from "../../api/types/loans";
import { WmFinancierRaw } from "../../api/types/wm";

export const FINANCIERS_KEY = ["loans", "financiers"] as const;
export const wmFinanciersKey = ["wm", "financiers"] as const;

/** Map the WM financier shape to the client-self Financier type so step UI
 *  using `tenureMinMonths`/`tenureMaxMonths`/`approvalTimeHours` keeps working. */
const normalizeWmFinancier = (f: WmFinancierRaw): Financier => ({
  id: f.id,
  name: f.name,
  interestRate: f.interestRate ?? 0,
  tenureMinMonths: f.minTenure,
  tenureMaxMonths: f.maxTenure,
  approvalTimeHours: f.approvalTime,
});

/**
 * Financiers list. When `onBehalfClientId` is supplied we use the manager
 * endpoint (the list isn't per-client, but we key by "wm" so its cache stays
 * separate from the client-self cache).
 */
export const useFinanciers = (onBehalfClientId?: string) => {
  const { isAuthenticated } = useAuth();
  const onBehalf = Boolean(onBehalfClientId);

  return useQuery<Financier[]>({
    queryKey: onBehalf ? wmFinanciersKey : FINANCIERS_KEY,
    queryFn: async () => {
      if (onBehalf) {
        const { data } = await wmRoutes.financiers();
        return (data.responseData ?? []).map(normalizeWmFinancier);
      }
      const { data } = await loanRoutes.financiers();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
